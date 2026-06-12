import { describe, it, expect } from "vitest";
import {
  getSectionOrder,
  RESTAURANT_SECTIONS,
  VALID_SECTION_KEYS,
} from "@/components/design-vorlagen/RestaurantLayout.logic";

// getSectionOrder parses a persisted JSON array of section keys, drops any key
// that is not a known section, and falls back to the default order on empty /
// invalid input.

const defaultKeys = RESTAURANT_SECTIONS.map((s) => s.key);

describe("getSectionOrder", () => {
  it("returns the default order for invalid JSON", () => {
    expect(getSectionOrder("{not json", RESTAURANT_SECTIONS)).toEqual(defaultKeys);
  });

  it("returns the default order for an empty array", () => {
    expect(getSectionOrder("[]", RESTAURANT_SECTIONS)).toEqual(defaultKeys);
  });

  it("returns the default order when JSON is not an array", () => {
    expect(getSectionOrder('"about"', RESTAURANT_SECTIONS)).toEqual(defaultKeys);
  });

  // Newly-introduced sections ("delivery", then "tgtw") are auto-appended when a
  // persisted order predates them, so they still render for existing restaurants.
  it("honours a valid custom order (appending newer sections)", () => {
    expect(getSectionOrder('["menu","about"]', RESTAURANT_SECTIONS)).toEqual(["menu", "about", "delivery", "tgtw"]);
  });

  it("filters out stale / unknown keys (e.g. stats, locations)", () => {
    const result = getSectionOrder('["menu","stats","locations","faq"]', RESTAURANT_SECTIONS);
    expect(result).toEqual(["menu", "faq", "delivery", "tgtw"]);
  });

  it("falls back to defaults if every key is unknown", () => {
    expect(getSectionOrder('["stats","locations"]', RESTAURANT_SECTIONS)).toEqual(defaultKeys);
  });

  it("preserves the caller-supplied order of valid keys", () => {
    const result = getSectionOrder('["faq","menu","about"]', RESTAURANT_SECTIONS);
    expect(result).toEqual(["faq", "menu", "about", "delivery", "tgtw"]);
  });

  it("every default key is a recognised section", () => {
    defaultKeys.forEach((k) => expect(VALID_SECTION_KEYS.has(k)).toBe(true));
  });
});
