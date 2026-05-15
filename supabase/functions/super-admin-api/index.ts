import { createClient } from "npm:@supabase/supabase-js@2";

function corsHeaders(origin: string | null): Record<string, string> {
  const allowed = (Deno.env.get("ALLOWED_ORIGIN") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const isLocal = origin !== null && /^https?:\/\/localhost(:\d+)?$/.test(origin);
  const o = allowed.length === 0 || isLocal || (origin !== null && allowed.includes(origin))
    ? (origin ?? "*") : allowed[0];
  return {
    "Access-Control-Allow-Origin": o,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Vary": "Origin",
  };
}

function json(data: unknown, status = 200, cors: Record<string, string>) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  const cors = corsHeaders(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });

  // Auth check
  const authHeader = req.headers.get("authorization");
  if (!authHeader) return json({ error: "Unauthorized" }, 401, cors);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const token = authHeader.replace("Bearer ", "");
  const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
  if (authErr || !user) return json({ error: "Invalid token" }, 401, cors);

  const { data: saRow } = await supabase
    .from("super_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!saRow) return json({ error: "Forbidden: not a super admin" }, 403, cors);

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* GET requests have no body */ }

  const action = body.action as string | undefined;

  // ── list: all restaurants + owner email ─────────────────────────────
  if (!action || action === "list") {
    const { data: restaurants, error } = await supabase
      .from("restaurants")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) return json({ error: error.message }, 500, cors);

    // Enrich with owner email where possible
    const userIds = (restaurants ?? [])
      .map((r: Record<string, unknown>) => r.owner_user_id)
      .filter(Boolean) as string[];

    let emailMap: Record<string, string> = {};
    if (userIds.length > 0) {
      const { data: listData } = await supabase.auth.admin.listUsers({ perPage: 1000 });
      emailMap = Object.fromEntries(
        (listData?.users ?? [])
          .filter((u: { id: string; email?: string }) => userIds.includes(u.id))
          .map((u: { id: string; email?: string }) => [u.id, u.email ?? ""])
      );
    }

    const enriched = (restaurants ?? []).map((r: Record<string, unknown>) => ({
      ...r,
      owner_email: r.owner_user_id ? (emailMap[r.owner_user_id as string] ?? null) : null,
    }));

    return json({ restaurants: enriched }, 200, cors);
  }

  // ── upgrade: change plan ─────────────────────────────────────────────
  if (action === "upgrade") {
    const { restaurantId, plan } = body;
    if (!restaurantId || !plan) return json({ error: "restaurantId and plan required" }, 422, cors);
    if (!["free", "pro"].includes(plan as string)) return json({ error: "plan must be 'free' or 'pro'" }, 422, cors);

    const { error } = await supabase
      .from("restaurants")
      .update({ plan })
      .eq("id", restaurantId);

    if (error) return json({ error: error.message }, 500, cors);
    return json({ success: true, plan }, 200, cors);
  }

  // ── delete: cascade-remove a restaurant ─────────────────────────────
  if (action === "delete") {
    const { restaurantId } = body;
    if (!restaurantId) return json({ error: "restaurantId required" }, 422, cors);

    // Delete child records first to avoid FK constraint errors
    const tables = [
      "restaurant_settings",
      "menu_items",
      "menu_categories",
      "custom_domains",
      "reservations",
      "reviews",
      "career_listings",
    ];
    for (const table of tables) {
      await supabase.from(table as never).delete().eq("restaurant_id", restaurantId);
    }

    const { error } = await supabase
      .from("restaurants")
      .delete()
      .eq("id", restaurantId);

    if (error) return json({ error: error.message }, 500, cors);
    return json({ success: true }, 200, cors);
  }

  // ── toggle-active: activate / deactivate ─────────────────────────────
  if (action === "toggle-active") {
    const { restaurantId, active } = body;
    if (!restaurantId || typeof active !== "boolean") return json({ error: "restaurantId and active required" }, 422, cors);

    const { error } = await supabase
      .from("restaurants")
      .update({ active })
      .eq("id", restaurantId);

    if (error) return json({ error: error.message }, 500, cors);
    return json({ success: true }, 200, cors);
  }

  return json({ error: "Unknown action" }, 400, cors);
});
