import { describe, it, expect } from "vitest";
import { parseVariants, hasVariants, formatVariants } from "@/lib/menuVariants";

describe("parseVariants", () => {
  it("returns [] for null / non-array input", () => {
    expect(parseVariants(null)).toEqual([]);
    expect(parseVariants(undefined)).toEqual([]);
    expect(parseVariants("nope")).toEqual([]);
    expect(parseVariants({ label: "Groß", price: "5" })).toEqual([]);
  });

  it("keeps well-formed entries and trims them", () => {
    expect(parseVariants([{ label: " Klein ", price: " 8,90 " }])).toEqual([
      { label: "Klein", price: "8,90" },
    ]);
  });

  it("drops rows with an empty label or price", () => {
    expect(parseVariants([
      { label: "Klein", price: "8,90" },
      { label: "", price: "9,90" },
      { label: "Groß", price: "" },
      null,
      "garbage",
    ])).toEqual([{ label: "Klein", price: "8,90" }]);
  });

  it("coerces non-string label/price values", () => {
    expect(parseVariants([{ label: 30, price: 12.5 }])).toEqual([
      { label: "30", price: "12.5" },
    ]);
  });
});

describe("hasVariants", () => {
  it("is true only when at least one usable variant exists", () => {
    expect(hasVariants([{ label: "Klein", price: "8,90" }])).toBe(true);
    expect(hasVariants([{ label: "", price: "" }])).toBe(false);
    expect(hasVariants(null)).toBe(false);
  });
});

describe("formatVariants", () => {
  it("joins sizes into a compact line with currency", () => {
    expect(formatVariants([
      { label: "Klein", price: "8,90" },
      { label: "Groß", price: "14,90" },
    ], "€")).toBe("Klein 8,90 · Groß 14,90 €");
  });

  it("omits the currency when empty", () => {
    expect(formatVariants([{ label: "Klein", price: "8,90" }], "")).toBe("Klein 8,90");
  });
});
