import { describe, it, expect } from "vitest";
import { ACCENT_SWATCHES, BG_SWATCHES } from "@/pages/admin/DesignTab.logic";

// These swatch arrays drive the colour pickers. The important invariants are:
// valid 6-digit hex colours, unique colours within a palette, and (for accent)
// every swatch belonging to a named group.

const HEX = /^#[0-9a-fA-F]{6}$/;

describe("ACCENT_SWATCHES", () => {
  it("only contains valid 6-digit hex colours", () => {
    ACCENT_SWATCHES.forEach((s) => expect(s.color).toMatch(HEX));
  });

  it("has unique colours", () => {
    const colors = ACCENT_SWATCHES.map((s) => s.color);
    expect(new Set(colors).size).toBe(colors.length);
  });

  it("assigns every swatch to a group", () => {
    ACCENT_SWATCHES.forEach((s) => expect(s.group.length).toBeGreaterThan(0));
  });

  it("covers the Neutral, Grün, Warm, Rot and Blau groups", () => {
    const groups = new Set(ACCENT_SWATCHES.map((s) => s.group));
    ["Neutral", "Grün", "Warm", "Rot", "Blau"].forEach((g) => expect(groups.has(g)).toBe(true));
  });
});

describe("BG_SWATCHES", () => {
  it("only contains valid hex colours", () => {
    BG_SWATCHES.forEach((s) => expect(s.color).toMatch(HEX));
  });

  it("offers both a light default and a dark option", () => {
    const colors = BG_SWATCHES.map((s) => s.color);
    expect(colors).toContain("#ffffff");
    expect(colors).toContain("#1a1a1a");
  });
});
