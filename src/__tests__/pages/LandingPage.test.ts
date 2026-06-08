import { describe, it, expect } from "vitest";
import { toSlug, LANGS, CARD_W, CARD_GAP } from "@/pages/LandingPage.logic";

describe("LandingPage.toSlug", () => {
  it("slugifies a restaurant name", () => {
    expect(toSlug("Trattoria Roma")).toBe("trattoria-roma");
  });

  it("drops non-ascii and punctuation", () => {
    expect(toSlug("Köln Bistro #1")).toBe("kln-bistro-1");
  });

  it("returns empty for blank input", () => {
    expect(toSlug("   ")).toBe("");
  });
});

describe("LandingPage.LANGS", () => {
  it("offers exactly de, en and ar", () => {
    expect(LANGS.map((l) => l.code)).toEqual(["de", "en", "ar"]);
  });

  it("gives every language a non-empty label", () => {
    LANGS.forEach((l) => expect(l.label.length).toBeGreaterThan(0));
  });
});

describe("LandingPage carousel metrics", () => {
  it("uses a fixed card width and gap", () => {
    expect(CARD_W).toBe(340);
    expect(CARD_GAP).toBe(24);
  });

  it("derives a positive per-card stride", () => {
    expect(CARD_W + CARD_GAP).toBe(364);
  });
});
