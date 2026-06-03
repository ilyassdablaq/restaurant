import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock supabase before importing the module under test
vi.mock("@/integrations/client", () => ({
  supabase: null, // null = no Supabase config, safe no-op path
  hasSupabaseConfig: false,
}));

import { logAudit, loadAuditLog } from "@/hooks/useAuditLog";

describe("logAudit (no Supabase config)", () => {
  it("resolves without throwing when supabase is null", async () => {
    await expect(
      logAudit({ action: "settings.save", restaurantId: "rid-1" })
    ).resolves.toBeUndefined();
  });

  it("resolves for all defined action types", async () => {
    const actions = [
      "settings.save",
      "menu.item.create",
      "menu.item.update",
      "menu.item.delete",
      "menu.category.create",
      "menu.category.update",
      "menu.category.delete",
      "career.job.create",
      "career.job.update",
      "career.job.delete",
      "location.create",
      "location.update",
      "location.delete",
      "media.upload",
      "reservation.status_change",
    ] as const;

    for (const action of actions) {
      await expect(
        logAudit({ action, restaurantId: "rid-1" })
      ).resolves.toBeUndefined();
    }
  });

  it("accepts optional entity and entityId fields", async () => {
    await expect(
      logAudit({
        action: "menu.item.delete",
        restaurantId: "rid-1",
        entity: "menu_items",
        entityId: "42",
        meta: { name: "Margherita" },
      })
    ).resolves.toBeUndefined();
  });
});

describe("loadAuditLog (no Supabase config)", () => {
  it("returns empty array when supabase is null", async () => {
    const result = await loadAuditLog("rid-1");
    expect(result).toEqual([]);
  });

  it("accepts custom limit param without throwing", async () => {
    const result = await loadAuditLog("rid-1", 50);
    expect(Array.isArray(result)).toBe(true);
  });
});
