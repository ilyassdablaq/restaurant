import { describe, it, expect } from "vitest";
import {
  parseProviders,
  formatCreatedAt,
  formatPrice,
  priceToNumber,
} from "@/pages/admin/TgtwTab.logic";

describe("parseProviders", () => {
  it("returns [] for empty / malformed input", () => {
    expect(parseProviders(undefined)).toEqual([]);
    expect(parseProviders("not-json")).toEqual([]);
    expect(parseProviders('{"name":"x"}')).toEqual([]);
  });

  it("keeps entries with a name and url (admin form allows blanks while editing)", () => {
    const json = JSON.stringify([
      { name: "Too Good To Go", url: "https://x.de" },
      { name: "", url: "" },
    ]);
    expect(parseProviders(json)).toEqual([
      { name: "Too Good To Go", url: "https://x.de" },
      { name: "", url: "" },
    ]);
  });

  it("drops entries with a non-string field", () => {
    const json = JSON.stringify([{ name: 1, url: "https://x.de" }]);
    expect(parseProviders(json)).toEqual([]);
  });
});

describe("priceToNumber", () => {
  it("parses comma decimals", () => {
    expect(priceToNumber("4,90")).toBe(4.9);
  });

  it("parses dot decimals", () => {
    expect(priceToNumber("4.90")).toBe(4.9);
  });

  it("returns 0 for empty or garbage input", () => {
    expect(priceToNumber("")).toBe(0);
    expect(priceToNumber("abc")).toBe(0);
  });
});

describe("formatPrice", () => {
  it("formats a number with the given currency", () => {
    expect(formatPrice(4.9, "€")).toBe("4,90 €");
    expect(formatPrice(12, "CHF")).toBe("12,00 CHF");
  });

  it("treats null/undefined as 0", () => {
    expect(formatPrice(null, "€")).toBe("0,00 €");
    expect(formatPrice(undefined, "€")).toBe("0,00 €");
  });
});

describe("formatCreatedAt", () => {
  it("returns a dash for null or invalid dates", () => {
    expect(formatCreatedAt(null)).toBe("-");
    expect(formatCreatedAt("not-a-date")).toBe("-");
  });

  it("formats a valid ISO timestamp to a non-empty string", () => {
    const out = formatCreatedAt("2026-06-12T18:30:00.000Z");
    expect(out).not.toBe("-");
    expect(out).toMatch(/\d/);
  });
});
