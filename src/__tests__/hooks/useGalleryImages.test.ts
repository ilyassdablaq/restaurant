import { describe, it, expect, vi } from "vitest";

vi.mock("@/integrations/client", () => ({
  supabase: null,
  hasSupabaseConfig: false,
}));

import {
  loadGalleryImages,
  addGalleryImage,
  deleteGalleryImage,
  updateGalleryOrder,
  SQL_GALLERY_SETUP,
} from "@/hooks/useGalleryImages";

// Without Supabase, reads return [] and writes become no-ops (null / void).

describe("loadGalleryImages (no Supabase config)", () => {
  it("returns an empty array", async () => {
    expect(await loadGalleryImages("rid-1")).toEqual([]);
  });
});

describe("gallery writes (no Supabase config)", () => {
  it("addGalleryImage returns null", async () => {
    expect(await addGalleryImage("rid-1", "https://x/y.jpg", 0)).toBeNull();
  });

  it("deleteGalleryImage resolves without throwing", async () => {
    await expect(deleteGalleryImage(1)).resolves.toBeUndefined();
  });

  it("updateGalleryOrder resolves without throwing", async () => {
    await expect(updateGalleryOrder(1, 5)).resolves.toBeUndefined();
  });
});

describe("SQL_GALLERY_SETUP", () => {
  it("creates the gallery_images table with RLS", () => {
    expect(SQL_GALLERY_SETUP).toContain("gallery_images");
    expect(SQL_GALLERY_SETUP).toContain("row level security");
    expect(SQL_GALLERY_SETUP).toContain("create policy");
  });
});
