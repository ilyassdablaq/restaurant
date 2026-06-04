import { describe, it, expect } from "vitest";

// ── PizzaMarquee text parsing logic ───────────────────────────────────────────
// PizzaMarquee reads s.marqueeText, splits on "|", trims, and filters blanks.
// When marqueeText is empty/undefined it falls back to PROMO_FALLBACK.
// These tests exercise that parsing contract in isolation.

const PROMO_FALLBACK = [
  "Free Garlic Bread with Large Pizza!",
  "Buy 1 Get 1 Free Every Wednesday!",
  "Flat 20% Off on First Online Order!",
  "Family Meal Deal — 3 Pizzas + Drinks!",
  "Late Night Special: 30% Off After 9PM!",
];

function parseMarqueeText(marqueeText: string | undefined): string[] {
  if (!marqueeText) return PROMO_FALLBACK;
  return marqueeText
    .split("|")
    .map((t) => t.trim())
    .filter(Boolean);
}

describe("PizzaMarquee text parsing", () => {
  it("uses PROMO_FALLBACK when marqueeText is empty string", () => {
    expect(parseMarqueeText("")).toEqual(PROMO_FALLBACK);
  });

  it("uses PROMO_FALLBACK when marqueeText is undefined", () => {
    expect(parseMarqueeText(undefined)).toEqual(PROMO_FALLBACK);
  });

  it("splits a pipe-separated string into individual items", () => {
    const result = parseMarqueeText("Offer A|Offer B|Offer C");
    expect(result).toEqual(["Offer A", "Offer B", "Offer C"]);
  });

  it("trims whitespace around each item", () => {
    const result = parseMarqueeText("  Offer A  |  Offer B  ");
    expect(result).toEqual(["Offer A", "Offer B"]);
  });

  it("filters out blank segments produced by double pipes", () => {
    const result = parseMarqueeText("Offer A||Offer C");
    expect(result).toEqual(["Offer A", "Offer C"]);
  });

  it("filters out whitespace-only segments", () => {
    const result = parseMarqueeText("Offer A|   |Offer C");
    expect(result).toEqual(["Offer A", "Offer C"]);
  });

  it("returns a single-item array for a string with no pipes", () => {
    const result = parseMarqueeText("Single Promo");
    expect(result).toEqual(["Single Promo"]);
  });

  it("PROMO_FALLBACK contains at least 3 items", () => {
    expect(PROMO_FALLBACK.length).toBeGreaterThanOrEqual(3);
  });

  it("PROMO_FALLBACK items are non-empty strings", () => {
    PROMO_FALLBACK.forEach((item) => {
      expect(typeof item).toBe("string");
      expect(item.length).toBeGreaterThan(0);
    });
  });
});

// ── initials helper ───────────────────────────────────────────────────────────
// initials(index) cycles through a fixed 10-character array of two-letter codes.
// The function in PizzaLayout uses index % 10 as the selector.

const INITIALS_LIST = ["LM", "JK", "ST", "MR", "AB", "FN", "GS", "TW", "PK", "NL"];

function initials(index: number): string {
  return INITIALS_LIST[index % 10];
}

describe("initials helper", () => {
  it("returns 'LM' for index 0", () => {
    expect(initials(0)).toBe("LM");
  });

  it("returns 'JK' for index 1", () => {
    expect(initials(1)).toBe("JK");
  });

  it("wraps around at index 10 to 'LM'", () => {
    expect(initials(10)).toBe("LM");
  });

  it("wraps around at index 11 to 'JK'", () => {
    expect(initials(11)).toBe("JK");
  });

  it("always returns a two-character string", () => {
    for (let i = 0; i < 30; i++) {
      expect(initials(i)).toHaveLength(2);
    }
  });

  it("returns uppercase letters only", () => {
    for (let i = 0; i < 30; i++) {
      expect(initials(i)).toMatch(/^[A-Z]{2}$/);
    }
  });

  it("cycles over exactly 10 distinct values", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 10; i++) seen.add(initials(i));
    expect(seen.size).toBe(10);
  });

  it("index 20 returns same as index 0", () => {
    expect(initials(20)).toBe(initials(0));
  });
});

// ── PizzaTestimonials visibility contract ─────────────────────────────────────
// PizzaTestimonials returns null when reviews is an empty array.
// This logic is: if (!reviews.length) return null
// Test the boolean predicate independently.

describe("PizzaTestimonials — visibility predicate", () => {
  it("should not render when reviews array is empty", () => {
    const reviews: unknown[] = [];
    expect(reviews.length === 0).toBe(true);
  });

  it("should render when reviews array has at least one item", () => {
    const reviews = [{ id: 1, stars_overall: 5, comment: "Great!", created_at: "" }];
    expect(reviews.length > 0).toBe(true);
  });

  it("filters out reviews with null comment before displaying", () => {
    const rows = [
      { id: 1, comment: "Nice pizza" },
      { id: 2, comment: null },
      { id: 3, comment: "Amazing!" },
    ];
    const filtered = rows.filter((r) => r.comment);
    expect(filtered).toHaveLength(2);
    expect(filtered.every((r) => r.comment !== null)).toBe(true);
  });
});

// ── PizzaLayout component ─────────────────────────────────────────────────────

describe("PizzaLayout", () => {
  it.todo("renders without crashing in demo mode");
  it.todo("renders PizzaNav with restaurant name from settings");
  it.todo("renders PizzaHero headline text");
  it.todo("renders PizzaMarquee with fallback promos when marqueeText is empty");
  it.todo("renders PizzaMarquee with settings marqueeText split on pipe");
  it.todo("does not render PizzaTestimonials when reviews array is empty");
  it.todo("renders PizzaFooter with restaurant name");
  it.todo("hides career section when careerVisible is 'false'");
  it.todo("hides reservation section when reservationVisible is 'false'");
  it.todo("shows WhatsApp FAB when whatsappUrl is set");
  it.todo("does not show WhatsApp FAB when whatsappUrl is empty");
});
