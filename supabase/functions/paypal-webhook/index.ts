import { createClient } from "@supabase/supabase-js";
import { syncInvoiceToLexoffice } from "../_shared/lexoffice.ts";

async function getPayPalAccessToken(clientId: string, clientSecret: string, sandbox: boolean): Promise<string> {
  const base = sandbox ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com";
  const res = await fetch(`${base}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      "Authorization": `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  const data = await res.json();
  return data.access_token as string;
}

async function verifyPayPalWebhook(
  headers: Record<string, string>,
  rawBody: string,
  webhookId: string,
  accessToken: string,
  sandbox: boolean,
): Promise<boolean> {
  const base = sandbox ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com";
  const verifyPayload = {
    auth_algo: headers["paypal-auth-algo"],
    cert_url: headers["paypal-cert-url"],
    transmission_id: headers["paypal-transmission-id"],
    transmission_sig: headers["paypal-transmission-sig"],
    transmission_time: headers["paypal-transmission-time"],
    webhook_id: webhookId,
    webhook_event: JSON.parse(rawBody),
  };

  const res = await fetch(`${base}/v1/notifications/verify-webhook-signature`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(verifyPayload),
  });
  const result = await res.json();
  return result.verification_status === "SUCCESS";
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const paypalClientId = Deno.env.get("PAYPAL_CLIENT_ID");
  const paypalClientSecret = Deno.env.get("PAYPAL_CLIENT_SECRET");
  const paypalWebhookId = Deno.env.get("PAYPAL_WEBHOOK_ID");
  const sandbox = Deno.env.get("PAYPAL_SANDBOX") !== "false";

  if (!paypalClientId || !paypalClientSecret || !paypalWebhookId) {
    console.error("Missing PayPal env vars");
    return new Response("Server misconfiguration", { status: 500 });
  }

  const rawBody = await req.text();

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

  const eventId = event.id as string;
  const eventType = event.event_type as string;

  // Idempotency check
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

  // Verify webhook signature with PayPal
  try {
    const accessToken = await getPayPalAccessToken(paypalClientId, paypalClientSecret, sandbox);
    const headerMap: Record<string, string> = {};
    for (const [k, v] of req.headers.entries()) {
      headerMap[k.toLowerCase()] = v;
    }
    const valid = await verifyPayPalWebhook(headerMap, rawBody, paypalWebhookId, accessToken, sandbox);
    if (!valid) {
      console.warn("Invalid PayPal webhook signature for event:", eventId);
      return new Response("Invalid signature", { status: 400 });
    }
  } catch (err) {
    console.error("PayPal signature verification failed:", err);
    return new Response("Signature verification failed", { status: 400 });
  }

  // Record in audit log
  await supabase.from("billing_events").insert({
    provider: "paypal",
    event_type: eventType,
    provider_event_id: eventId,
    payload: event,
  });

  const resource = event.resource as Record<string, unknown>;

  try {
    switch (eventType) {
      case "BILLING.SUBSCRIPTION.ACTIVATED": {
        const subscriptionId = resource.id as string;
        const restaurantId = resource.custom_id as string;

        await supabase.from("subscriptions").upsert({
          restaurant_id: restaurantId,
          provider: "paypal",
          provider_subscription_id: subscriptionId,
          status: "active",
          plan: "pro",
          current_period_start: resource.start_time as string ?? null,
          current_period_end: (resource.billing_info as Record<string, unknown>)?.next_billing_time as string ?? null,
        }, { onConflict: "provider_subscription_id" });

        await supabase.from("restaurants").update({ plan: "pro" }).eq("id", restaurantId);
        break;
      }

      case "BILLING.SUBSCRIPTION.CANCELLED":
      case "BILLING.SUBSCRIPTION.EXPIRED":
      case "BILLING.SUBSCRIPTION.SUSPENDED": {
        const subscriptionId = resource.id as string;
        const restaurantId = resource.custom_id as string;
        const newStatus = eventType === "BILLING.SUBSCRIPTION.SUSPENDED" ? "past_due" : "canceled";

        await supabase.from("subscriptions")
          .update({ status: newStatus })
          .eq("provider_subscription_id", subscriptionId);

        if (newStatus === "canceled" && restaurantId) {
          await supabase.from("restaurants").update({ plan: "free" }).eq("id", restaurantId);
          await supabase.from("custom_domains").delete().eq("restaurant_id", restaurantId);
        }
        break;
      }

      case "PAYMENT.SALE.COMPLETED": {
        // Payment received for subscription cycle
        const billingAgreementId = resource.billing_agreement_id as string;
        if (!billingAgreementId) break;

        const { data: sub } = await supabase
          .from("subscriptions")
          .select("id, restaurant_id")
          .eq("provider_subscription_id", billingAgreementId)
          .maybeSingle();

        if (!sub) break;

        const amountValue = (resource.amount as Record<string, string>)?.total;
        const currency = (resource.amount as Record<string, string>)?.currency;

        const { data: newInvoice } = await supabase.from("invoices").insert({
          restaurant_id: sub.restaurant_id,
          subscription_id: sub.id,
          provider: "paypal",
          provider_invoice_id: resource.id as string,
          amount_cents: Math.round(parseFloat(amountValue ?? "0") * 100),
          currency: (currency ?? "EUR").toLowerCase(),
          status: "paid",
        }).select("id").maybeSingle();

        if (newInvoice?.id) {
          await syncInvoiceToLexoffice(supabase, newInvoice.id);
        }
        break;
      }

      default:
        break;
    }
  } catch (err) {
    console.error(`Error processing PayPal event ${eventType}:`, err);
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
