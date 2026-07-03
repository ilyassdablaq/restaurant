import { createClient } from "@supabase/supabase-js";
import { resolveBillingRestaurant, readRestaurantId } from "../_shared/billing.ts";

function buildCorsHeaders(origin: string | null): Record<string, string> {
  const allowed = (Deno.env.get("ALLOWED_ORIGIN") ?? "").split(",").map(s => s.trim()).filter(Boolean);
  const isLocalhost = origin !== null && /^https?:\/\/localhost(:\d+)?$/.test(origin);
  const o = allowed.length === 0 || isLocalhost || (origin !== null && allowed.includes(origin))
    ? (origin ?? "*")
    : allowed[0];
  return {
    "Access-Control-Allow-Origin": o,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Vary": "Origin",
  };
}

async function getPayPalAccessToken(clientId: string, clientSecret: string, sandbox: boolean): Promise<string> {
  const base = sandbox ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com";
  const creds = btoa(`${clientId}:${clientSecret}`);
  const res = await fetch(`${base}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      "Authorization": `Basic ${creds}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  const data = await res.json();
  return data.access_token as string;
}

Deno.serve(async (req: Request) => {
  const cors = buildCorsHeaders(req.headers.get("origin"));

  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const paypalClientId = Deno.env.get("PAYPAL_CLIENT_ID");
    const paypalClientSecret = Deno.env.get("PAYPAL_CLIENT_SECRET");
    const paypalPlanId = Deno.env.get("PAYPAL_PRO_PLAN_ID");
    const sandbox = Deno.env.get("PAYPAL_SANDBOX") !== "false";
    const siteUrl = (Deno.env.get("SITE_URL") ?? req.headers.get("origin") ?? "").replace(/\/$/, "");
    const base = sandbox ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com";

    if (!paypalClientId || !paypalClientSecret || !paypalPlanId) {
      const missing = [
        !paypalClientId && "PAYPAL_CLIENT_ID",
        !paypalClientSecret && "PAYPAL_CLIENT_SECRET",
        !paypalPlanId && "PAYPAL_PRO_PLAN_ID",
      ].filter(Boolean).join(", ");
      console.error("Missing PayPal env vars:", missing);
      return new Response(JSON.stringify({ error: `PayPal nicht konfiguriert. Fehlende Secrets: ${missing}` }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Authenticate user
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) {
      return new Response(JSON.stringify({ error: "Kein Auth-Token übermittelt" }), {
        status: 401,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }
    const supabaseClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: { user }, error: authErr } = await supabaseClient.auth.getUser(token);
    if (authErr || !user) {
      console.error("Auth error:", authErr?.message);
      return new Response(JSON.stringify({ error: `Auth fehlgeschlagen: ${authErr?.message ?? "kein User"}` }), {
        status: 401,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const requestedId = await readRestaurantId(req);
    const resolved = await resolveBillingRestaurant(supabase, user.id, requestedId);
    if (!resolved.ok) {
      return new Response(JSON.stringify({ error: resolved.error }), {
        status: resolved.status,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }
    const restaurant = resolved.restaurant;

    if (restaurant.plan === "pro") {
      return new Response(JSON.stringify({ error: "Already on Pro plan" }), {
        status: 400,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const accessToken = await getPayPalAccessToken(paypalClientId, paypalClientSecret, sandbox);

    // Create PayPal subscription
    const subscriptionPayload = {
      plan_id: paypalPlanId,
      custom_id: restaurant.id,
      subscriber: {
        name: { given_name: restaurant.name },
        email_address: user.email,
      },
      application_context: {
        brand_name: "Rest-OS",
        locale: "de-DE",
        shipping_preference: "NO_SHIPPING",
        user_action: "SUBSCRIBE_NOW",
        return_url: `${siteUrl}/admin?billing=paypal_success`,
        cancel_url: `${siteUrl}/admin?billing=canceled`,
      },
    };

    const subRes = await fetch(`${base}/v1/billing/subscriptions`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "Prefer": "return=representation",
      },
      body: JSON.stringify(subscriptionPayload),
    });

    const subscription = await subRes.json();

    if (!subRes.ok || subscription.name === "UNPROCESSABLE_ENTITY" || subscription.error) {
      console.error("PayPal subscription creation failed:", JSON.stringify(subscription));
      const detail = subscription.message ?? subscription.error ?? subscription.name ?? "Unbekannt";
      return new Response(JSON.stringify({ error: `PayPal: ${detail}` }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Find approval URL
    const approvalLink = (subscription.links as Array<{ href: string; rel: string }>)
      ?.find((l) => l.rel === "approve")?.href;

    if (!approvalLink) {
      console.error("No approve link in PayPal response. Links:", JSON.stringify(subscription.links));
      console.error("Full subscription response:", JSON.stringify(subscription));
      const links = (subscription.links as Array<{ rel: string }> | undefined)?.map(l => l.rel).join(", ") ?? "none";
      return new Response(JSON.stringify({ error: `No approval URL returned. Status: ${subscription.status ?? "?"}, Links: ${links}` }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Store pending subscription in DB
    await supabase.from("subscriptions").upsert({
      restaurant_id: restaurant.id,
      provider: "paypal",
      provider_subscription_id: subscription.id,
      status: "pending",
      plan: "pro",
    }, { onConflict: "provider_subscription_id" });

    return new Response(
      JSON.stringify({ approvalUrl: approvalLink, subscriptionId: subscription.id }),
      { status: 200, headers: { ...cors, "Content-Type": "application/json" } },
    );

  } catch (err) {
    console.error("Unhandled error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }
});
