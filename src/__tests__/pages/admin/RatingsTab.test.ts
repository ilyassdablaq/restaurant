import { describe, it, expect } from "vitest";
import { avg, togglePublishedSet, parsePublishedIds } from "@/pages/admin/RatingsTab.logic";

// ── avg ───────────────────────────────────────────────────────────────────────
// Arithmetic mean of a numeric field across an array of Rating objects, "—" for
// an empty array and one decimal place otherwise.

describe("avg (ratings helper)", () => {
  it("returns '—' for an empty array", () => {
    expect(avg([], "stars_overall")).toBe("—");
  });

  it("returns the single value formatted to one decimal for a single-item array", () => {
    expect(avg([{ stars_overall: 5 }], "stars_overall")).toBe("5.0");
  });

  it("computes the mean of multiple ratings", () => {
    const rows = [{ stars_overall: 4 }, { stars_overall: 5 }, { stars_overall: 3 }];
    expect(avg(rows, "stars_overall")).toBe("4.0");
  });

  it("rounds to one decimal place", () => {
    const rows = [{ stars_overall: 4 }, { stars_overall: 5 }];
    expect(avg(rows, "stars_overall")).toBe("4.5");
  });

  it("works on any numeric key", () => {
    const rows = [{ stars_food: 3 }, { stars_food: 5 }];
    expect(avg(rows, "stars_food")).toBe("4.0");
  });
});

// ── togglePublishedSet ─────────────────────────────────────────────────────────

describe("togglePublishedSet", () => {
  it("adds an id that is not yet in the set", () => {
    expect(togglePublishedSet(new Set(), 42).has(42)).toBe(true);
  });

  it("removes an id that is already in the set", () => {
    expect(togglePublishedSet(new Set([42]), 42).has(42)).toBe(false);
  });

  it("does not mutate the original set", () => {
    const original = new Set([1, 2, 3]);
    togglePublishedSet(original, 2);
    expect(original.has(2)).toBe(true);
  });

  it("preserves other ids when adding", () => {
    const result = togglePublishedSet(new Set([1, 3]), 5);
    expect(result.has(1)).toBe(true);
    expect(result.has(3)).toBe(true);
    expect(result.has(5)).toBe(true);
  });

  it("toggling the same id twice returns to the original state", () => {
    const after1 = togglePublishedSet(new Set([10]), 10);
    const after2 = togglePublishedSet(after1, 10);
    expect(after2.has(10)).toBe(true);
    expect(after2.size).toBe(1);
  });
});

// ── parsePublishedIds ──────────────────────────────────────────────────────────

describe("parsePublishedIds", () => {
  it("parses a JSON array into a Set", () => {
    expect(parsePublishedIds("[1, 2, 3]")).toEqual(new Set([1, 2, 3]));
  });

  it("returns an empty Set for null", () => {
    expect(parsePublishedIds(null)).toEqual(new Set());
  });

  it("returns an empty Set for undefined", () => {
    expect(parsePublishedIds(undefined)).toEqual(new Set());
  });

  it("returns an empty Set for empty string", () => {
    expect(parsePublishedIds("")).toEqual(new Set());
  });

  it("returns an empty Set for invalid JSON", () => {
    expect(parsePublishedIds("{broken")).toEqual(new Set());
  });

  it("returns an empty Set for a JSON null literal", () => {
    expect(parsePublishedIds("null")).toEqual(new Set());
  });

  it("handles a single-element array", () => {
    expect(parsePublishedIds("[99]")).toEqual(new Set([99]));
  });
});
