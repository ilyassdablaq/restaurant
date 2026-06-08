import { describe, it, expect } from "vitest";
import { buildHeroSlides, heroGoToIndex } from "@/components/HeroSection.logic";

// Slide priority: uploaded hero images → single heroImageUrl → per-template demo
// image (demo mode only) → empty. goTo wraps with modular arithmetic, and the
// carousel only auto-advances when there is more than one slide.

describe("HeroSection.buildHeroSlides", () => {
  it("uses uploaded hero images first", () => {
    expect(buildHeroSlides([{ url: "a" }, { url: "b" }], "fallback", true, "cafe")).toEqual(["a", "b"]);
  });

  it("uses the single heroImageUrl when no uploaded images", () => {
    expect(buildHeroSlides([], "single.jpg", true, "cafe")).toEqual(["single.jpg"]);
  });

  it("uses the per-template demo image in demo mode when nothing else is set", () => {
    const slides = buildHeroSlides([], undefined, true, "modern");
    expect(slides).toHaveLength(1);
    expect(slides[0]).toContain("unsplash");
  });

  it("returns an empty list outside demo mode with no images", () => {
    expect(buildHeroSlides([], undefined, false, "modern")).toEqual([]);
  });

  it("returns an empty list for an unknown template in demo mode", () => {
    expect(buildHeroSlides([], undefined, true, "unknown")).toEqual([]);
  });
});

describe("HeroSection.heroGoToIndex wrapping", () => {
  it("wraps a negative index to the end", () => {
    expect(heroGoToIndex(-1, 3)).toBe(2);
  });

  it("wraps an over-large index to the start", () => {
    expect(heroGoToIndex(3, 3)).toBe(0);
  });

  it("keeps an in-range index unchanged", () => {
    expect(heroGoToIndex(1, 3)).toBe(1);
  });
});

describe("HeroSection multiSlide", () => {
  it("is a single slide for zero or one image", () => {
    expect(buildHeroSlides([], "one.jpg", false, "x").length > 1).toBe(false);
  });

  it("is multi-slide for two or more images", () => {
    expect(buildHeroSlides([{ url: "a" }, { url: "b" }], undefined, false, "x").length > 1).toBe(true);
  });
});
