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
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    const siteUrl = (Deno.env.get("SITE_URL") ?? req.headers.get("origin") ?? "").replace(/\/$/, "");

    if (!stripeKey) {
      return new Response(JSON.stringify({ error: "Stripe not configured" }), {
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

    const requestedId = await readRestaurantId(req);
    const resolved = await resolveBillingRestaurant(supabase, user.id, requestedId);
    if (!resolved.ok) {
      return new Response(JSON.stringify({ error: resolved.error }), {
        status: resolved.status,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }
    const restaurant = resolved.restaurant;

    const { data: billingCustomer } = await supabase
      .from("billing_customers")
      .select("provider_customer_id")
      .eq("restaurant_id", restaurant.id)
      .eq("provider", "stripe")
      .maybeSingle();

    if (!billingCustomer?.provider_customer_id) {
      return new Response(JSON.stringify({ error: "No Stripe customer found" }), {
        status: 404,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Create Stripe Billing Portal session
    const body = new URLSearchParams({
      customer: billingCustomer.provider_customer_id,
      return_url: `${siteUrl}/admin?tab=abrechnung`,
    }).toString();

    const res = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });
    const portal = await res.json();

    if (portal.error) {
      console.error("Stripe portal error:", portal.error);
      return new Response(JSON.stringify({ error: "Failed to create portal session" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ url: portal.url }), {
      status: 200,
      headers: { ...cors, "Content-Type": "application/json" },
    });

  } catch (err) {
    console.error("Unhandled error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }
});
