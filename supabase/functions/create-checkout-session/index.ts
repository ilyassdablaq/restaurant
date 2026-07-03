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

async function stripePost(path: string, params: Record<string, string>, secretKey: string) {
  const body = new URLSearchParams(params).toString();
  const res = await fetch(`https://api.stripe.com/v1${path}`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  return res.json();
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
    const stripePriceId = Deno.env.get("STRIPE_PRO_PRICE_ID");
    const siteUrl = (Deno.env.get("SITE_URL") ?? req.headers.get("origin") ?? "").replace(/\/$/, "");

    if (!stripeKey || !stripePriceId) {
      return new Response(JSON.stringify({ error: "Stripe not configured" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Authenticate user
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    const supabaseClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: { user }, error: authErr } = await supabaseClient.auth.getUser(token);
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Resolve the selected restaurant (supports owners with several restaurants)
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

    // Get or create Stripe customer
    const { data: billingCustomer } = await supabase
      .from("billing_customers")
      .select("provider_customer_id")
      .eq("restaurant_id", restaurant.id)
      .eq("provider", "stripe")
      .maybeSingle();

    let customerId = billingCustomer?.provider_customer_id;

    if (!customerId) {
      const customer = await stripePost("/customers", {
        email: user.email ?? "",
        name: restaurant.name ?? "",
        "metadata[restaurant_id]": restaurant.id,
      }, stripeKey);

      if (customer.error) {
        console.error("Stripe customer creation failed:", customer.error);
        return new Response(JSON.stringify({ error: "Failed to create customer" }), {
          status: 500,
          headers: { ...cors, "Content-Type": "application/json" },
        });
      }

      customerId = customer.id;
      await supabase.from("billing_customers").upsert({
        restaurant_id: restaurant.id,
        provider: "stripe",
        provider_customer_id: customerId,
      });
    }

    // Create Stripe Checkout session
    // payment_method_types includes sepa_debit for German bank transfer support
    const session = await stripePost("/checkout/sessions", {
      customer: customerId!,
      mode: "subscription",
      "line_items[0][price]": stripePriceId,
      "line_items[0][quantity]": "1",
      success_url: `${siteUrl}/admin?billing=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/admin?billing=canceled`,
      "subscription_data[metadata][restaurant_id]": restaurant.id,
      "allow_promotion_codes": "true",
      "payment_method_types[0]": "card",
      "payment_method_types[1]": "sepa_debit",
      "billing_address_collection": "required",
    }, stripeKey);

    if (session.error) {
      console.error("Stripe session creation failed:", session.error);
      return new Response(JSON.stringify({ error: "Failed to create checkout session" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ url: session.url }), {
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
