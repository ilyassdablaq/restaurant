import { describe, it, expect, vi } from "vitest";

vi.mock("@/integrations/client", () => ({
  supabase: null,
  hasSupabaseConfig: false,
}));

import {
  loadHeroImages,
  addHeroImage,
  deleteHeroImage,
  SQL_HERO_IMAGES_SETUP,
} from "@/hooks/useHeroImages";

// Without Supabase, reads return [] and writes become no-ops (null / void).

describe("loadHeroImages (no Supabase config)", () => {
  it("returns an empty array", async () => {
    expect(await loadHeroImages("rid-1")).toEqual([]);
  });
});

describe("hero writes (no Supabase config)", () => {
  it("addHeroImage returns null", async () => {
    expect(await addHeroImage("rid-1", "https://x/y.jpg", 0)).toBeNull();
  });

  it("deleteHeroImage resolves without throwing", async () => {
    await expect(deleteHeroImage(1)).resolves.toBeUndefined();
  });
});

describe("SQL_HERO_IMAGES_SETUP", () => {
  it("creates the hero_images table with RLS", () => {
    expect(SQL_HERO_IMAGES_SETUP).toContain("hero_images");
    expect(SQL_HERO_IMAGES_SETUP).toContain("row level security");
    expect(SQL_HERO_IMAGES_SETUP).toContain("create policy");
  });
});
