import type { SupabaseClient } from "@supabase/supabase-js";

export type ResolvedRestaurant = { id: string; name: string | null; plan: string | null };
export type ResolveResult =
  | { ok: true; restaurant: ResolvedRestaurant }
  | { ok: false; status: number; error: string };

/**
 * Resolve which restaurant a billing request applies to.
 *
 * A user can own several restaurants (multi-template ownership), so we must NOT
 * use `.maybeSingle()` on the owner lookup — that errors as soon as there is
 * more than one row, which previously surfaced as "Restaurant not found" and a
 * broken billing tab. The client sends the currently-selected `restaurantId`;
 * we load exactly that one and authorise the caller (its owner, or a super
 * admin). When no id is given we fall back to the caller's earliest restaurant
 * so single-restaurant accounts keep working unchanged.
 */
export async function resolveBillingRestaurant(
  admin: SupabaseClient,
  userId: string,
  requestedId: string | null | undefined,
): Promise<ResolveResult> {
  if (requestedId) {
    const { data: r } = await admin
      .from("restaurants")
      .select("id, name, plan, owner_user_id")
      .eq("id", requestedId)
      .eq("active", true)
      .maybeSingle();
    if (!r) return { ok: false, status: 404, error: "Restaurant not found" };

    if (r.owner_user_id !== userId) {
      const { data: sa } = await admin
        .from("super_admins")
        .select("user_id")
        .eq("user_id", userId)
        .maybeSingle();
      if (!sa) return { ok: false, status: 403, error: "Forbidden" };
    }
    return { ok: true, restaurant: { id: r.id, name: r.name, plan: r.plan } };
  }

  // No explicit selection — pick the caller's earliest restaurant. Uses a
  // list+limit(1) rather than maybeSingle so multiple ownership never errors.
  const { data: list } = await admin
    .from("restaurants")
    .select("id, name, plan")
    .eq("owner_user_id", userId)
    .eq("active", true)
    .order("created_at", { ascending: true })
    .limit(1);
  const r = list?.[0];
  if (!r) return { ok: false, status: 404, error: "Restaurant not found" };
  return { ok: true, restaurant: { id: r.id, name: r.name, plan: r.plan } };
}

/** Read an optional restaurant_id from the request (query string or JSON body). */
export async function readRestaurantId(req: Request): Promise<string | null> {
  const fromQuery = new URL(req.url).searchParams.get("restaurant_id");
  if (fromQuery) return fromQuery;
  if (req.method === "POST") {
    try {
      const body = await req.clone().json();
      const id = (body as Record<string, unknown>)?.restaurant_id;
      return typeof id === "string" && id.length > 0 ? id : null;
    } catch { /* no / invalid body — fall through */ }
  }
  return null;
}
