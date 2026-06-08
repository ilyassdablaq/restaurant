import { describe, it, expect } from "vitest";
import { useAsiaColors, statCardValueColor } from "@/components/design-vorlagen/AsiaLayout.logic";

// Asia defaults to a near-black bg (#0d0d0d) and a deep-red accent (#c0392b).
// "dark" is decided purely on the red channel being below 0x64 (100). The
// palette does not expose a `dark` flag, so darkness is asserted via the text.

describe("useAsiaColors", () => {
  it("defaults bg to #0d0d0d and accent to #c0392b", () => {
    const C = useAsiaColors("", "");
    expect(C.bg).toBe("#0d0d0d");
    expect(C.accent).toBe("#c0392b");
  });

  it("default near-black bg is dark → light text", () => {
    expect(useAsiaColors("", "").text).toBe("#f0ece4");
  });

  it("a light bg (high red channel) → dark text", () => {
    expect(useAsiaColors("#fff8f5", "").text).toBe("#1a0a00");
  });

  it("red token mirrors the resolved accent", () => {
    expect(useAsiaColors("#0d0d0d", "#ff0000").red).toBe("#ff0000");
  });

  it("footerBg and gold are constant", () => {
    expect(useAsiaColors("#ffffff", "").footerBg).toBe("#0d0000");
    expect(useAsiaColors("#000000", "").gold).toBe("#c9a84c");
  });

  it("boundary: red channel exactly 100 (0x64) is not dark → dark text", () => {
    expect(useAsiaColors("#646464", "").text).toBe("#1a0a00");
  });
});

describe("AsiaLayout StatCard value colour", () => {
  it("uses the accent colour when shape is 'none'", () => {
    expect(statCardValueColor("none", "#c0392b")).toBe("#c0392b");
  });

  it("uses white for circle, diamond and other shapes", () => {
    ["circle", "diamond", "square"].forEach((shape) => {
      expect(statCardValueColor(shape, "#c0392b")).toBe("#fff");
    });
  });
});
