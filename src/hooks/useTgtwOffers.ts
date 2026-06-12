import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/client";

// One "Too Good To Waste" offer a restaurant publishes. `type` distinguishes a
// surprise bag ("Überraschungstüte") from a concrete discounted product.
export type TgtwOffer = {
  id: string;
  restaurant_id: string;
  type: "surprise" | "products";
  title: string;
  description: string;
  price: number;
  original_price: number | null;
  quantity: number;
  pickup_start: string;
  pickup_end: string;
  active: boolean;
  sort_order: number;
  created_at: string;
};

export type TgtwOfferDraft = Omit<TgtwOffer, "id" | "restaurant_id" | "created_at">;

// tgtw_offers isn't in the generated Supabase types, so we narrow the client to
// just the query shape we use here (mirrors the Lieferung cast in DeliveryTab).
type OffersQuery = {
  select(cols: string): {
    eq(col: string, val: string): {
      order(col: string, opts: { ascending: boolean }): Promise<{ data: TgtwOffer[] | null; error: { message?: string } | null }>;
    };
  };
  insert(row: Record<string, unknown>): Promise<{ error: { message?: string } | null }>;
  update(row: Record<string, unknown>): {
    eq(col: string, val: string): { eq(col: string, val: string): Promise<{ error: { message?: string } | null }> };
  };
  delete(): {
    eq(col: string, val: string): { eq(col: string, val: string): Promise<{ error: { message?: string } | null }> };
  };
};

const offersTable = () => (supabase as unknown as { from(t: string): OffersQuery }).from("tgtw_offers");

export function emptyTgtwOffer(): TgtwOfferDraft {
  return {
    type: "surprise",
    title: "",
    description: "",
    price: 0,
    original_price: null,
    quantity: 1,
    pickup_start: "",
    pickup_end: "",
    active: true,
    sort_order: 0,
  };
}

export function useTgtwOffers(restaurantId: string) {
  const [offers, setOffers] = useState<TgtwOffer[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!supabase || !restaurantId) { setLoading(false); return; }
    const { data } = await offersTable()
      .select("*")
      .eq("restaurant_id", restaurantId)
      .order("sort_order", { ascending: true });
    setOffers(data ?? []);
    setLoading(false);
  }, [restaurantId]);

  useEffect(() => { void load(); }, [load]);

  const add = async (draft: TgtwOfferDraft): Promise<string | null> => {
    if (!supabase) return "Keine Supabase-Verbindung";
    const { error } = await offersTable().insert({ ...draft, restaurant_id: restaurantId });
    if (error) return error.message ?? "Fehler";
    await load();
    return null;
  };

  const update = async (id: string, draft: Partial<TgtwOfferDraft>): Promise<string | null> => {
    if (!supabase) return "Keine Supabase-Verbindung";
    const { error } = await offersTable().update(draft).eq("id", id).eq("restaurant_id", restaurantId);
    if (error) return error.message ?? "Fehler";
    await load();
    return null;
  };

  const remove = async (id: string): Promise<string | null> => {
    if (!supabase) return "Keine Supabase-Verbindung";
    const { error } = await offersTable().delete().eq("id", id).eq("restaurant_id", restaurantId);
    if (error) return error.message ?? "Fehler";
    await load();
    return null;
  };

  return { offers, loading, add, update, remove, reload: load };
}

// Public load for the customer-facing section — only active offers with stock.
export async function loadTgtwOffers(restaurantId: string | null): Promise<TgtwOffer[]> {
  if (!supabase || !restaurantId) return [];
  const { data } = await offersTable()
    .select("*")
    .eq("restaurant_id", restaurantId)
    .order("sort_order", { ascending: true });
  return (data ?? []).filter((o) => o.active && o.quantity > 0);
}
