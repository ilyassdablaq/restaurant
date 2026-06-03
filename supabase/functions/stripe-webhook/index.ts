import { createClient } from "@supabase/supabase-js";
import { syncInvoiceToLexoffice } from "../_shared/lexoffice.ts";

async function verifyStripeSignature(
  rawBody: string,
  sigHeader: string,
  secret: string,
): Promise<boolean> {
  const parts = sigHeader.split(",");
  const tPart = parts.find((p) => p.startsWith("t="));
  const v1Parts = parts.filter((p) => p.startsWith("v1="));
  if (!tPart || v1Parts.length === 0) return false;

  const timestamp = tPart.slice(2);
  // Reject if timestamp is more than 5 minutes old
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(signedPayload));
  const computed = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return v1Parts.some((p) => p.slice(3) === computed);
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  if (!webhookSecret || !stripeKey) {
    console.error("Missing Stripe env vars");
    return new Response("Server misconfiguration", { status: 500 });
  }

  const rawBody = await req.text();
  const sigHeader = req.headers.get("stripe-signature") ?? "";

  const valid = await verifyStripeSignature(rawBody, sigHeader, webhookSecret);
  if (!valid) {
    console.warn("Invalid Stripe signature");
    return new Response("Invalid signature", { status: 400 });
  }

  let event: Record<string, unknown>;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const eventType = event.type as string;
  const eventId = event.id as string;

  // Idempotency: skip already-processed events
  const { data: existing } = await supabase
    .from("billing_events")
    .select("id")
    .eq("provider_event_id", eventId)
    .maybeSingle();

  if (existing) {
    return new Response(JSON.stringify({ received: true, skipped: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Record event before processing (audit log)
  await supabase.from("billing_events").insert({
    provider: "stripe",
    event_type: eventType,
    provider_event_id: eventId,
    payload: event,
  });

  const data = event.data as Record<string, unknown>;
  const obj = data?.object as Record<string, unknown>;

  try {
    switch (eventType) {
      case "checkout.session.completed": {
        const subscriptionId = obj.subscription as string;
        const customerId = obj.customer as string;
        console.log("checkout.session.completed — subscriptionId:", subscriptionId, "session metadata:", JSON.stringify(obj.metadata));

        if (!subscriptionId) { console.error("No subscriptionId in session"); break; }

        const subRes = await fetch(`https://api.stripe.com/v1/subscriptions/${subscriptionId}`, {
          headers: { "Authorization": `Bearer ${stripeKey}` },
        });
        const sub = await subRes.json();
        console.log("Subscription status:", sub.status, "metadata:", JSON.stringify(sub.metadata));

        const restaurantId = (sub.metadata as Record<string, string>)?.restaurant_id
          ?? (obj.metadata as Record<string, string>)?.restaurant_id
          ?? obj.client_reference_id as string;

        console.log("Resolved restaurantId:", restaurantId);

        if (!restaurantId) {
          console.error("No restaurant_id found — cannot upgrade plan");
          break;
        }

        const isActive = ["active", "trialing"].includes(sub.status);
        console.log("isActive:", isActive, "— will upgrade restaurant:", restaurantId);

        await supabase.from("subscriptions").upsert({
          restaurant_id: restaurantId,
          provider: "stripe",
          provider_subscription_id: subscriptionId,
          provider_customer_id: customerId,
          status: isActive ? sub.status : "incomplete",
          plan: "pro",
          current_period_start: new Date(sub.current_period_start * 1000).toISOString(),
          current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
          cancel_at_period_end: sub.cancel_at_period_end ?? false,
        }, { onConflict: "provider_subscription_id" });

        if (isActive) {
          const { error: upgradeErr } = await supabase.from("restaurants").update({ plan: "pro" }).eq("id", restaurantId);
          console.log("Restaurant upgrade result — error:", upgradeErr?.message ?? "none");
        }
        break;
      }

      case "customer.subscription.updated": {
        const subscriptionId = obj.id as string;
        const restaurantId = (obj.metadata as Record<string, string>)?.restaurant_id;
        const status = obj.status as string;
        const cancelAtPeriodEnd = obj.cancel_at_period_end as boolean;

        const mappedStatus = ["active", "trialing"].includes(status)
          ? status as "active" | "trialing"
          : status === "past_due" ? "past_due"
          : status === "canceled" ? "canceled"
          : "incomplete";

        await supabase.from("subscriptions")
          .update({
            status: mappedStatus,
            cancel_at_period_end: cancelAtPeriodEnd,
            current_period_start: new Date((obj.current_period_start as number) * 1000).toISOString(),
            current_period_end: new Date((obj.current_period_end as number) * 1000).toISOString(),
          })
          .eq("provider_subscription_id", subscriptionId);

        if (restaurantId) {
          const newPlan = mappedStatus === "active" || mappedStatus === "trialing" ? "pro" : "free";
          await supabase.from("restaurants").update({ plan: newPlan }).eq("id", restaurantId);
          if (newPlan === "free") {
            await supabase.from("custom_domains").delete().eq("restaurant_id", restaurantId);
          }
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscriptionId = obj.id as string;
        const restaurantId = (obj.metadata as Record<string, string>)?.restaurant_id;

        await supabase.from("subscriptions")
          .update({ status: "canceled" })
          .eq("provider_subscription_id", subscriptionId);

        if (restaurantId) {
          await supabase.from("restaurants").update({ plan: "free" }).eq("id", restaurantId);
          await supabase.from("custom_domains").delete().eq("restaurant_id", restaurantId);
        }
        break;
      }

      case "invoice.payment_succeeded": {
        const invoiceObj = obj as Record<string, unknown>;
        const restaurantId = ((invoiceObj.subscription_details as Record<string, unknown>)?.metadata as Record<string, string>)?.restaurant_id;

        if (!restaurantId) break;

        const { data: newInvoice } = await supabase.from("invoices").insert({
          restaurant_id: restaurantId,
          provider: "stripe",
          provider_invoice_id: invoiceObj.id as string,
          amount_cents: invoiceObj.amount_paid as number,
          currency: (invoiceObj.currency as string) ?? "eur",
          status: "paid",
          invoice_pdf_url: invoiceObj.invoice_pdf as string | null,
          invoice_url: invoiceObj.hosted_invoice_url as string | null,
          period_start: invoiceObj.period_start
            ? new Date((invoiceObj.period_start as number) * 1000).toISOString()
            : null,
          period_end: invoiceObj.period_end
            ? new Date((invoiceObj.period_end as number) * 1000).toISOString()
            : null,
        }).select("id").maybeSingle();

        if (newInvoice?.id) {
          await syncInvoiceToLexoffice(supabase, newInvoice.id);
        }
        break;
      }

      case "invoice.payment_failed": {
        const subscriptionId = obj.subscription as string;
        await supabase.from("subscriptions")
          .update({ status: "past_due" })
          .eq("provider_subscription_id", subscriptionId);
        break;
      }

      // SEPA Lastschrift: Mandat bestätigt, Zahlung in Bearbeitung (2-5 Werktage)
      case "invoice.payment_action_required":
      case "payment_intent.processing": {
        const subscriptionId = (obj.subscription ?? (obj.metadata as Record<string, string>)?.subscription_id) as string | undefined;
        if (subscriptionId) {
          await supabase.from("subscriptions")
            .update({ status: "active" })
            .eq("provider_subscription_id", subscriptionId);
        }
        break;
      }

      // SEPA Mandat widerrufen oder ungültig
      case "mandate.updated": {
        const mandateObj = obj as Record<string, unknown>;
        const status = mandateObj.status as string;
        if (status === "inactive") {
          const paymentMethodId = (mandateObj.payment_method as string) ?? null;
          if (paymentMethodId) {
            console.warn(`SEPA mandate inactive for payment method ${paymentMethodId}`);
          }
        }
        break;
      }

      default:
        // Unhandled event types — no action needed
        break;
    }
  } catch (err) {
    console.error(`Error processing ${eventType}:`, err);
    // Return 200 anyway so Stripe doesn't retry — we logged it in billing_events
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
