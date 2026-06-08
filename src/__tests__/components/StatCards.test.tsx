import { describe, it, expect } from "vitest";
import {
  buildStats,
  statShapeOrDefault as statShape,
  statColorOrAccent as statColor,
  statCardTextColor as cardTextColor,
} from "@/components/StatCards.logic";

// The component builds up to three stats from settings, dropping any whose
// value is blank/whitespace, and renders nothing when none remain. shape falls
// back to "none" and color to the accent colour.

describe("StatCards selection logic", () => {
  it("keeps stats with non-empty values", () => {
    const stats = buildStats([
      { value: "10", label: "Years" },
      { value: "200", label: "Dishes" },
    ]);
    expect(stats).toHaveLength(2);
  });

  it("drops stats with blank or whitespace-only values", () => {
    const stats = buildStats([
      { value: "10", label: "Years" },
      { value: "   ", label: "Empty" },
      { value: "", label: "Blank" },
    ]);
    expect(stats).toHaveLength(1);
    expect(stats[0].label).toBe("Years");
  });

  it("returns an empty list when all values are blank", () => {
    expect(buildStats([{ value: "", label: "a" }, { value: " ", label: "b" }])).toHaveLength(0);
  });
});

describe("StatCards shape/colour defaults", () => {
  it("defaults the shape to 'none'", () => {
    expect(statShape(undefined)).toBe("none");
    expect(statShape("")).toBe("none");
  });

  it("honours an explicit shape", () => {
    expect(statShape("circle")).toBe("circle");
  });

  it("falls back to the accent colour when statColor is unset", () => {
    expect(statColor(undefined, "#c9843a")).toBe("#c9843a");
    expect(statColor("", "#c9843a")).toBe("#c9843a");
  });

  it("honours an explicit statColor", () => {
    expect(statColor("#123456", "#c9843a")).toBe("#123456");
  });

  it("uses the raw colour for text on the 'none' shape, white otherwise", () => {
    expect(cardTextColor("none", "#123456")).toBe("#123456");
    expect(cardTextColor("circle", "#123456")).toBe("#fff");
    expect(cardTextColor("diamond", "#123456")).toBe("#fff");
  });
});
