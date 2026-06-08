import { describe, it, expect } from "vitest";
import { hexBrightness, useElegantColors } from "@/components/design-vorlagen/ElegantLayout.logic";

// Brightness uses the perceived-luminance formula (R*299 + G*587 + B*114)/1000.
// A short/empty hex returns the 200 light-bias fallback. Elegant flips text
// tokens around the 128 threshold and defaults the bg to warm cream #f5efe6.

describe("hexBrightness", () => {
  it("returns the 200 fallback for empty or short hex", () => {
    expect(hexBrightness("")).toBe(200);
    expect(hexBrightness("#abc")).toBe(200);
  });

  it("returns 255 for white and 0 for black", () => {
    expect(hexBrightness("#ffffff")).toBe(255);
    expect(hexBrightness("#000000")).toBe(0);
  });

  it("ignores a leading '#'", () => {
    expect(hexBrightness("ffffff")).toBe(hexBrightness("#ffffff"));
  });
});

describe("useElegantColors", () => {
  it("defaults the background to warm cream #f5efe6", () => {
    expect(useElegantColors("").bg).toBe("#f5efe6");
  });

  it("light cream default → dark text", () => {
    const C = useElegantColors("");
    expect(C.light).toBe(true);
    expect(C.text).toBe("#1c1410");
  });

  it("dark background → light text and near-black footer", () => {
    const C = useElegantColors("#000000");
    expect(C.light).toBe(false);
    expect(C.text).toBe("#f5f0e8");
    expect(C.footerBg).toBe("#050505");
  });

  it("footerText stays cream regardless of background", () => {
    expect(useElegantColors("#000000").footerText).toBe("#f5f0e8");
    expect(useElegantColors("#ffffff").footerText).toBe("#f5f0e8");
  });
});
