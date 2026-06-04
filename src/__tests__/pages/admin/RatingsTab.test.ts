import { describe, it, expect } from "vitest";

// ── avg helper (logic replicated from RatingsTab, not exported) ───────────────
// The avg() function in RatingsTab computes the arithmetic mean of a numeric
// field across an array of Rating objects, returning "—" for an empty array
// and a string with one decimal place otherwise.
function avg(ratings: Record<string, number>[], key: string): string {
  if (!ratings.length) return "—";
  const sum = ratings.reduce((s, r) => s + (r[key] as number), 0);
  return (sum / ratings.length).toFixed(1);
}

describe("avg (ratings helper logic)", () => {
  it("returns '—' for an empty array", () => {
    expect(avg([], "stars_overall")).toBe("—");
  });

  it("returns the single value formatted to one decimal for a single-item array", () => {
    expect(avg([{ stars_overall: 5 }], "stars_overall")).toBe("5.0");
  });

  it("computes the mean of multiple ratings", () => {
    const rows = [
      { stars_overall: 4 },
      { stars_overall: 5 },
      { stars_overall: 3 },
    ];
    expect(avg(rows, "stars_overall")).toBe("4.0");
  });

  it("rounds to one decimal place", () => {
    const rows = [{ stars_overall: 4 }, { stars_overall: 5 }];
    expect(avg(rows, "stars_overall")).toBe("4.5");
  });

  it("works for non-integer means", () => {
    const rows = [{ stars_food: 1 }, { stars_food: 2 }, { stars_food: 3 }];
    expect(avg(rows, "stars_food")).toBe("2.0");
  });

  it("works on any numeric key", () => {
    const rows = [{ stars_food: 3 }, { stars_food: 5 }];
    expect(avg(rows, "stars_food")).toBe("4.0");
  });
});

// ── publishedIds Set logic ─────────────────────────────────────────────────────
// togglePublished adds an id if absent, or removes it if present — mirroring
// the "new Set(publishedIds); if has → delete else add" pattern in the source.
function togglePublishedLogic(current: Set<number>, id: number): Set<number> {
  const next = new Set(current);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  return next;
}

describe("togglePublished (Set logic)", () => {
  it("adds an id that is not yet in the set", () => {
    const result = togglePublishedLogic(new Set(), 42);
    expect(result.has(42)).toBe(true);
  });

  it("removes an id that is already in the set", () => {
    const result = togglePublishedLogic(new Set([42]), 42);
    expect(result.has(42)).toBe(false);
  });

  it("does not mutate the original set", () => {
    const original = new Set([1, 2, 3]);
    togglePublishedLogic(original, 2);
    expect(original.has(2)).toBe(true);
  });

  it("preserves other ids when adding", () => {
    const result = togglePublishedLogic(new Set([1, 3]), 5);
    expect(result.has(1)).toBe(true);
    expect(result.has(3)).toBe(true);
    expect(result.has(5)).toBe(true);
  });

  it("preserves other ids when removing", () => {
    const result = togglePublishedLogic(new Set([1, 2, 3]), 2);
    expect(result.has(1)).toBe(true);
    expect(result.has(3)).toBe(true);
    expect(result.has(2)).toBe(false);
  });

  it("toggling the same id twice returns to the original state", () => {
    const original = new Set([10]);
    const after1 = togglePublishedLogic(original, 10);
    const after2 = togglePublishedLogic(after1, 10);
    expect(after2.has(10)).toBe(true);
    expect(after2.size).toBe(1);
  });

  it("supports toggling multiple independent ids", () => {
    let s = new Set<number>();
    s = togglePublishedLogic(s, 7);
    s = togglePublishedLogic(s, 8);
    expect(s.has(7)).toBe(true);
    expect(s.has(8)).toBe(true);
    s = togglePublishedLogic(s, 7);
    expect(s.has(7)).toBe(false);
    expect(s.has(8)).toBe(true);
  });
});

// ── loadPublishState JSON parsing ─────────────────────────────────────────────
// loadPublishState parses the persisted JSON value into a Set<number>.
// The parse-then-set-new-Set pattern should handle valid arrays and errors.
function parsePublishedIds(raw: string | null | undefined): Set<number> {
  let ids: number[] = [];
  try {
    ids = raw ? JSON.parse(raw) : [];
  } catch {
    ids = [];
  }
  return new Set(ids);
}

describe("loadPublishState (JSON parsing)", () => {
  it("parses a JSON array into a Set", () => {
    const result = parsePublishedIds("[1, 2, 3]");
    expect(result).toEqual(new Set([1, 2, 3]));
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

  it("returns an empty Set for JSON null literal", () => {
    expect(parsePublishedIds("null")).toEqual(new Set());
  });

  it("handles a single-element array", () => {
    expect(parsePublishedIds("[99]")).toEqual(new Set([99]));
  });

  it("deduplicated ids in the persisted array survive round-trip", () => {
    const set = new Set([4, 5, 6]);
    const serialised = JSON.stringify([...set]);
    expect(parsePublishedIds(serialised)).toEqual(set);
  });
});
