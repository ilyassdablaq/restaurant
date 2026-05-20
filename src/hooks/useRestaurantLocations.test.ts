import { describe, it, expect, vi } from "vitest";

vi.mock("@/integrations/client", () => ({
  supabase: null,
  hasSupabaseConfig: false,
}));

import { loadLocations } from "@/hooks/useRestaurantLocations";

describe("loadLocations (no Supabase config)", () => {
  it("returns empty array when supabase is null", async () => {
    const result = await loadLocations("rid-1");
    expect(result).toEqual([]);
  });

  it("returns empty array for any restaurantId", async () => {
    const ids = ["", "some-uuid", "00000000-0000-0000-0000-000000000000"];
    for (const id of ids) {
      expect(await loadLocations(id)).toEqual([]);
    }
  });
});

describe("RestaurantLocation type shape", () => {
  it("SQL_LOCATIONS_SETUP is a non-empty string", async () => {
    const { SQL_LOCATIONS_SETUP } = await import("@/hooks/useRestaurantLocations");
    expect(typeof SQL_LOCATIONS_SETUP).toBe("string");
    expect(SQL_LOCATIONS_SETUP.length).toBeGreaterThan(0);
    expect(SQL_LOCATIONS_SETUP).toContain("restaurant_locations");
  });

  it("SQL_LOCATIONS_SETUP contains RLS policy statements", async () => {
    const { SQL_LOCATIONS_SETUP } = await import("@/hooks/useRestaurantLocations");
    expect(SQL_LOCATIONS_SETUP).toContain("row level security");
    expect(SQL_LOCATIONS_SETUP).toContain("create policy");
  });
});
