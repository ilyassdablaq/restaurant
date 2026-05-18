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
    const sandbox = Deno.env.get("PAYPAL_SANDBOX") !== "false";
    const base = sandbox ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com";

    if (!paypalClientId || !paypalClientSecret) {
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

    const body = await req.json();
    const subscriptionId = body?.subscription_id as string;
    if (!subscriptionId) {
      return new Response(JSON.stringify({ error: "subscription_id required" }), {
        status: 400,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: restaurant } = await supabase
      .from("restaurants")
      .select("id")
      .eq("owner_user_id", user.id)
      .eq("active", true)
      .maybeSingle();

    if (!restaurant) {
      return new Response(JSON.stringify({ error: "Restaurant not found" }), {
        status: 404,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Verify subscription belongs to this restaurant via our DB
    const { data: existingSub } = await supabase
      .from("subscriptions")
      .select("id, status")
      .eq("provider_subscription_id", subscriptionId)
      .eq("restaurant_id", restaurant.id)
      .maybeSingle();

    if (!existingSub) {
      return new Response(JSON.stringify({ error: "Subscription not found" }), {
        status: 404,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Check status with PayPal
    const accessToken = await getPayPalAccessToken(paypalClientId, paypalClientSecret, sandbox);
    const subRes = await fetch(`${base}/v1/billing/subscriptions/${subscriptionId}`, {
      headers: { "Authorization": `Bearer ${accessToken}` },
    });
    const sub = await subRes.json();

    const paypalStatus = sub.status as string;
    const isActive = paypalStatus === "ACTIVE";

    if (isActive) {
      // Update our DB
      await supabase.from("subscriptions")
        .update({
          status: "active",
          current_period_start: sub.billing_info?.last_payment?.time ?? null,
          current_period_end: sub.billing_info?.next_billing_time ?? null,
        })
        .eq("provider_subscription_id", subscriptionId);

      await supabase.from("restaurants").update({ plan: "pro" }).eq("id", restaurant.id);
    }

    return new Response(
      JSON.stringify({ status: paypalStatus, active: isActive }),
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
