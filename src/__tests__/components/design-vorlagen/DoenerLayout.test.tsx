import { describe, it, expect } from "vitest";
import { useDoenerColors, DEMO_MENU } from "@/components/design-vorlagen/DoenerLayout.logic";

// Döner defaults to a dark warm bg (#14100c) and a flame-orange accent (#e8590c).
// "dark" is decided purely on the red channel being below 0x50 (80), matching
// the other layout colour helpers.

describe("useDoenerColors", () => {
  it("defaults bg to #14100c and flame to #e8590c", () => {
    const C = useDoenerColors("", "");
    expect(C.bg).toBe("#14100c");
    expect(C.flame).toBe("#e8590c");
  });

  it("default dark bg → light text", () => {
    expect(useDoenerColors("", "").text).toBe("#f8ead8");
  });

  it("a light bg (high red channel) → dark text", () => {
    expect(useDoenerColors("#fff6ec", "").text).toBe("#1c130b");
  });

  it("flame mirrors the resolved accent", () => {
    expect(useDoenerColors("#14100c", "#ff0000").flame).toBe("#ff0000");
  });

  it("footerBg is constant", () => {
    expect(useDoenerColors("#ffffff", "").footerBg).toBe("#0e0a07");
    expect(useDoenerColors("#000000", "").footerBg).toBe("#0e0a07");
  });
});

describe("DoenerLayout demo menu", () => {
  it("ships döner, shawarma, falafel and sides categories", () => {
    expect(DEMO_MENU.map((c) => c.id)).toEqual(["doener", "shawarma", "falafel", "beilagen"]);
  });

  it("showcases size variants (Klein/Normal/XXL) on the Döner Kebab", () => {
    const kebab = DEMO_MENU[0].items.find((i) => i.name === "Döner Kebab");
    expect(kebab?.variants?.map((v) => v.label)).toEqual(["Klein", "Normal", "XXL"]);
  });

  it("every item has a name, description and price", () => {
    for (const cat of DEMO_MENU) {
      for (const item of cat.items) {
        expect(item.name).toBeTruthy();
        expect(item.description).toBeTruthy();
        expect(item.price).toMatch(/^\d+,\d{2}$/);
      }
    }
  });
});
