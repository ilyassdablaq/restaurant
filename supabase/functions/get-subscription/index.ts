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
  // Accept GET (legacy) and POST (carries the selected restaurant_id in its body).
  if (req.method !== "GET" && req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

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

    // Get active subscription (prefer active over pending)
    const { data: subscription } = await supabase
      .from("subscriptions")
      .select("id, provider, provider_subscription_id, status, plan, current_period_start, current_period_end, cancel_at_period_end, created_at")
      .eq("restaurant_id", restaurant.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    // Get invoices
    const { data: invoices } = await supabase
      .from("invoices")
      .select("id, provider, amount_cents, currency, status, invoice_pdf_url, invoice_url, period_start, period_end, created_at")
      .eq("restaurant_id", restaurant.id)
      .order("created_at", { ascending: false })
      .limit(24);

    return new Response(
      JSON.stringify({
        plan: restaurant.plan ?? "free",
        subscription: subscription ?? null,
        invoices: invoices ?? [],
      }),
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
