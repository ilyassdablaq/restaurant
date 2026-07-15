import { describe, it, expect } from "vitest";
import { resolveVisibleTags, resolveActiveCategory, resolveLegendTags } from "@/components/MenuSection.logic";
import { ALL_MENU_TAGS, type MenuTag } from "@/config/restaurant";

// resolveVisibleTags parses a persisted JSON array; an empty/invalid value means
// "show all tags". resolveActiveCategory returns the matching category, or the
// first as a fallback.

const ALL_KEYS = ALL_MENU_TAGS.map((td) => td.key);

describe("MenuSection.resolveVisibleTags", () => {
  it("shows all tags for an empty array", () => {
    expect(resolveVisibleTags("[]").size).toBe(ALL_KEYS.length);
  });

  it("shows all tags for undefined", () => {
    expect(resolveVisibleTags(undefined).size).toBe(ALL_KEYS.length);
  });

  it("shows all tags for invalid JSON", () => {
    expect(resolveVisibleTags("{broken").size).toBe(ALL_KEYS.length);
  });

  it("honours an explicit subset", () => {
    const tags = resolveVisibleTags('["v","spicy"]');
    expect(tags.has("v")).toBe(true);
    expect(tags.has("spicy")).toBe(true);
    expect(tags.size).toBe(2);
  });
});

describe("MenuSection.resolveActiveCategory", () => {
  const cats = [
    { id: "starters", label: "Starters" },
    { id: "mains", label: "Mains" },
  ];

  it("returns the category matching the active id", () => {
    expect(resolveActiveCategory(cats, "mains")?.id).toBe("mains");
  });

  it("falls back to the first category for an unknown id", () => {
    expect(resolveActiveCategory(cats, "nope")?.id).toBe("starters");
  });

  it("returns undefined for an empty menu", () => {
    expect(resolveActiveCategory([], "x")).toBeUndefined();
  });
});

describe("MenuSection.resolveLegendTags", () => {
  const all = new Set<MenuTag>(ALL_KEYS);
  const menu = (...tags: (MenuTag[] | undefined)[]) => [
    { items: tags.map((t) => ({ tags: t })) },
  ];

  it("lists only tags a dish actually carries", () => {
    expect(resolveLegendTags(menu(["v"], ["spicy"]), all)).toEqual(["v", "spicy"]);
  });

  it("is empty when no dish is tagged", () => {
    expect(resolveLegendTags(menu(undefined, []), all)).toEqual([]);
  });

  it("is empty for an empty menu", () => {
    expect(resolveLegendTags([], all)).toEqual([]);
  });

  it("deduplicates a tag used by several dishes", () => {
    expect(resolveLegendTags(menu(["v"], ["v"], ["v"]), all)).toEqual(["v"]);
  });

  it("omits tags the restaurant hid, even if dishes carry them", () => {
    const visible = new Set<MenuTag>(["v"]);
    expect(resolveLegendTags(menu(["v"], ["spicy"]), visible)).toEqual(["v"]);
  });

  it("orders by ALL_MENU_TAGS, not by dish order", () => {
    expect(resolveLegendTags(menu(["spicy"], ["v"]), all)).toEqual(["v", "spicy"]);
  });
});
