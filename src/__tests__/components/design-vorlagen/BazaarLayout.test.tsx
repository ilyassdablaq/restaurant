import { describe, it, expect } from "vitest";
import { useBazaarColors, DEMO_MENU } from "@/components/design-vorlagen/BazaarLayout.logic";

// Bazaar treats a background as "dark" when it is the default #1a0e00 or its
// red channel is below 0x50 (80). Dark backgrounds get warm cream text; light
// backgrounds get near-black text. Accent/gold tokens are fixed. `dark` is not
// part of the returned palette, so darkness is asserted via the text token.

describe("useBazaarColors", () => {
  it("falls back to #1a0e00 background and #c9843a accent for empty input", () => {
    const C = useBazaarColors("", "");
    expect(C.bg).toBe("#1a0e00");
    expect(C.accent).toBe("#c9843a");
  });

  it("treats the default dark bg as dark → cream text", () => {
    expect(useBazaarColors("#1a0e00", "").text).toBe("#f5e6c8");
  });

  it("treats a low red-channel colour as dark → cream text", () => {
    expect(useBazaarColors("#101010", "").text).toBe("#f5e6c8");
  });

  it("treats a high red-channel colour as light → near-black text", () => {
    expect(useBazaarColors("#fff8f0", "").text).toBe("#1a0e00");
  });

  it("footerBg and gold are constant regardless of bg", () => {
    expect(useBazaarColors("#ffffff", "").footerBg).toBe("#0f0800");
    expect(useBazaarColors("#000000", "").gold).toBe("#c9843a");
  });

  it("echoes a custom accent colour", () => {
    expect(useBazaarColors("#1a0e00", "#abcdef").accent).toBe("#abcdef");
  });
});

// ── DEMO_MENU: the real demo menu built from defaultMenuData ───────────────────
// It keeps at most 3 categories and 6 items each, assigning a placeholder food
// image to every item.

describe("Bazaar DEMO_MENU", () => {
  it("keeps at most 3 categories", () => {
    expect(DEMO_MENU.length).toBeLessThanOrEqual(3);
  });

  it("keeps at most 6 items per category", () => {
    DEMO_MENU.forEach((cat) => {
      expect(cat.items.length).toBeLessThanOrEqual(6);
    });
  });

  it("assigns an image url to every item", () => {
    DEMO_MENU.forEach((cat) => {
      cat.items.forEach((item) => {
        expect(typeof item.image_url).toBe("string");
        expect(item.image_url!.length).toBeGreaterThan(0);
      });
    });
  });
});
