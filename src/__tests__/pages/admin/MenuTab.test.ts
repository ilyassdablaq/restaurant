import { describe, it, expect } from "vitest";
import { emptyItem, ITEM_TR_KEYS } from "@/pages/admin/MenuTab.logic";

describe("MenuTab.emptyItem", () => {
  it("starts a new item as active with sort_order 0", () => {
    const item = emptyItem();
    expect(item.active).toBe(true);
    expect(item.sort_order).toBe(0);
  });

  it("starts text fields empty", () => {
    const item = emptyItem();
    expect(item.name).toBe("");
    expect(item.description).toBe("");
    expect(item.price).toBe("");
    expect(item.category_id).toBe("");
  });

  it("leaves tags and image unset (null)", () => {
    const item = emptyItem();
    expect(item.tags).toBeNull();
    expect(item.image_url).toBeNull();
  });

  it("returns a fresh object each call", () => {
    expect(emptyItem()).not.toBe(emptyItem());
  });
});

describe("MenuTab.ITEM_TR_KEYS", () => {
  it("translates the name and description fields", () => {
    expect(ITEM_TR_KEYS).toEqual(["name", "description"]);
  });
});
