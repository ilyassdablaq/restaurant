import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/client";

export type RestaurantLocation = {
  id: string;
  restaurant_id: string;
  name: string;
  street: string;
  city: string;
  maps_query: string;
  phone: string;
  phone_display: string;
  sort_order: number;
  created_at: string;
};

export type LocationDraft = Omit<RestaurantLocation, "id" | "restaurant_id" | "created_at">;

export const SQL_LOCATIONS_SETUP = `create table if not exists public.restaurant_locations (
  id            uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  name          text not null default '',
  street        text not null default '',
  city          text not null default '',
  maps_query    text not null default '',
  phone         text not null default '',
  phone_display text not null default '',
  sort_order    integer not null default 0,
  created_at    timestamp with time zone default now()
);
alter table public.restaurant_locations enable row level security;
create policy "public_read_locations" on public.restaurant_locations for select to anon using (true);
create policy "auth_all_locations" on public.restaurant_locations for all to authenticated using (true) with check (true);`;

export function useRestaurantLocations(restaurantId: string) {
  const [locations, setLocations] = useState<RestaurantLocation[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!supabase) { setLoading(false); return; }
    const { data } = await (supabase as any)
      .from("restaurant_locations")
      .select("*")
      .eq("restaurant_id", restaurantId)
      .order("sort_order", { ascending: true });
    setLocations(data ?? []);
    setLoading(false);
  }, [restaurantId]);

  useEffect(() => { void load(); }, [load]);

  const add = async (draft: LocationDraft): Promise<string | null> => {
    if (!supabase) return "Keine Supabase-Verbindung";
    const { error } = await (supabase as any)
      .from("restaurant_locations")
      .insert({ ...draft, restaurant_id: restaurantId });
    if (error) return error.message;
    await load();
    return null;
  };

  const update = async (id: string, draft: Partial<LocationDraft>): Promise<string | null> => {
    if (!supabase) return "Keine Supabase-Verbindung";
    const { error } = await (supabase as any)
      .from("restaurant_locations")
      .update(draft)
      .eq("id", id)
      .eq("restaurant_id", restaurantId);
    if (error) return error.message;
    await load();
    return null;
  };

  const remove = async (id: string): Promise<string | null> => {
    if (!supabase) return "Keine Supabase-Verbindung";
    const { error } = await (supabase as any)
      .from("restaurant_locations")
      .delete()
      .eq("id", id)
      .eq("restaurant_id", restaurantId);
    if (error) return error.message;
    await load();
    return null;
  };

  return { locations, loading, add, update, remove, reload: load };
}

export async function loadLocations(restaurantId: string): Promise<RestaurantLocation[]> {
  if (!supabase) return [];
  const { data } = await (supabase as any)
    .from("restaurant_locations")
    .select("*")
    .eq("restaurant_id", restaurantId)
    .order("sort_order", { ascending: true });
  return data ?? [];
}
