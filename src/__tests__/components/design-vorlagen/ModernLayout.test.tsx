import { describe, it, expect } from "vitest";
import { hexBrightness, useModernColors } from "@/components/design-vorlagen/ModernLayout.logic";

// Modern defaults to a white background and a near-black/near-white text pair
// flipped at the 128 brightness threshold.

describe("hexBrightness", () => {
  it("returns the 200 fallback for empty/short hex", () => {
    expect(hexBrightness("")).toBe(200);
    expect(hexBrightness("#12")).toBe(200);
  });

  it("computes 255 for white and 0 for black", () => {
    expect(hexBrightness("#ffffff")).toBe(255);
    expect(hexBrightness("#000000")).toBe(0);
  });
});

describe("useModernColors", () => {
  it("defaults the background to white", () => {
    expect(useModernColors("").bg).toBe("#ffffff");
  });

  it("white default → dark text and light bgAlt", () => {
    const C = useModernColors("");
    expect(C.light).toBe(true);
    expect(C.text).toBe("#111111");
    expect(C.bgAlt).toBe("#f5f5f3");
  });

  it("dark background → light text and dark bgAlt", () => {
    const C = useModernColors("#000000");
    expect(C.light).toBe(false);
    expect(C.text).toBe("#f5f5f5");
    expect(C.bgAlt).toBe("#1a1a1a");
  });

  it("echoes the supplied background hex", () => {
    expect(useModernColors("#123456").bg).toBe("#123456");
  });
});
