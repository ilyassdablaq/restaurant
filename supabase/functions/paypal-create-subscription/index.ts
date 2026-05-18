import { createClient } from "npm:@supabase/supabase-js@2";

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
      return new Response(JSON.stringify({ error: "PayPal not configured" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Authenticate user
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const supabaseClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: { user }, error: authErr } = await supabaseClient.auth.getUser(token);
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: restaurant } = await supabase
      .from("restaurants")
      .select("id, name, plan")
      .eq("owner_user_id", user.id)
      .eq("active", true)
      .maybeSingle();

    if (!restaurant) {
      return new Response(JSON.stringify({ error: "Restaurant not found" }), {
        status: 404,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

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

    if (subscription.error || subscription.name === "UNPROCESSABLE_ENTITY") {
      console.error("PayPal subscription creation failed:", subscription);
      return new Response(JSON.stringify({ error: "Failed to create PayPal subscription" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Find approval URL
    const approvalLink = (subscription.links as Array<{ href: string; rel: string }>)
      ?.find((l) => l.rel === "approve")?.href;

    if (!approvalLink) {
      return new Response(JSON.stringify({ error: "No approval URL returned" }), {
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
