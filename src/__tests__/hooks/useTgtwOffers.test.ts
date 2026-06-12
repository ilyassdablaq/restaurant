import { describe, it, expect, vi } from "vitest";
import type { TgtwOffer } from "@/hooks/useTgtwOffers";

// A tiny fixture set: one orderable offer, one inactive, one sold out.
const ROWS: TgtwOffer[] = [
  { id: "1", restaurant_id: "r", type: "surprise", title: "Tüte", description: "", price: 5, original_price: 15, quantity: 3, pickup_start: "18:00", pickup_end: "20:00", active: true, sort_order: 0, created_at: "" },
  { id: "2", restaurant_id: "r", type: "products", title: "Inaktiv", description: "", price: 2, original_price: null, quantity: 5, pickup_start: "", pickup_end: "", active: false, sort_order: 1, created_at: "" },
  { id: "3", restaurant_id: "r", type: "surprise", title: "Ausverkauft", description: "", price: 4, original_price: null, quantity: 0, pickup_start: "", pickup_end: "", active: true, sort_order: 2, created_at: "" },
];

// Mock the Supabase client so the query chain resolves to our fixture rows.
vi.mock("@/integrations/client", () => ({
  hasSupabaseConfig: true,
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          order: () => Promise.resolve({ data: ROWS, error: null }),
        }),
      }),
    }),
  },
}));

import { emptyTgtwOffer, loadTgtwOffers } from "@/hooks/useTgtwOffers";

describe("emptyTgtwOffer", () => {
  it("defaults to a surprise bag, in stock and active", () => {
    const o = emptyTgtwOffer();
    expect(o.type).toBe("surprise");
    expect(o.quantity).toBe(1);
    expect(o.active).toBe(true);
    expect(o.price).toBe(0);
    expect(o.original_price).toBeNull();
    expect(o.title).toBe("");
  });
});

describe("loadTgtwOffers", () => {
  it("returns [] when no restaurantId is given", async () => {
    expect(await loadTgtwOffers(null)).toEqual([]);
  });

  it("returns only active offers that still have stock", async () => {
    const offers = await loadTgtwOffers("r");
    expect(offers.map((o) => o.id)).toEqual(["1"]);
  });
});
