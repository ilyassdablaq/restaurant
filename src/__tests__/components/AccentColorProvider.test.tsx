import { describe, it, expect } from "vitest";
import { hexToHsl } from "@/components/AccentColorProvider.logic";

// hexToHsl converts a #rrggbb hex string into the "H S% L%" tokens used for CSS
// custom properties. Returns null for anything that is not a valid 6-digit hex.

describe("hexToHsl", () => {
  it("returns null for an invalid hex (wrong length)", () => {
    expect(hexToHsl("#abc")).toBeNull();
    expect(hexToHsl("#12345")).toBeNull();
  });

  it("returns null for non-hex characters", () => {
    expect(hexToHsl("#zzzzzz")).toBeNull();
  });

  it("accepts a hex without the leading '#'", () => {
    expect(hexToHsl("ffffff")).toBe("0 0% 100%");
  });

  it("converts white to 0% saturation, 100% lightness", () => {
    expect(hexToHsl("#ffffff")).toBe("0 0% 100%");
  });

  it("converts black to 0% lightness", () => {
    expect(hexToHsl("#000000")).toBe("0 0% 0%");
  });

  it("converts pure red to hue 0", () => {
    expect(hexToHsl("#ff0000")).toBe("0 100% 50%");
  });

  it("converts pure green to hue 120", () => {
    expect(hexToHsl("#00ff00")).toBe("120 100% 50%");
  });

  it("converts pure blue to hue 240", () => {
    expect(hexToHsl("#0000ff")).toBe("240 100% 50%");
  });

  it("returns the H S% L% token format", () => {
    expect(hexToHsl("#c9843a")).toMatch(/^\d+ \d+% \d+%$/);
  });
});
