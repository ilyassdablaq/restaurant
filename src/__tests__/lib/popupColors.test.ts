import { describe, it, expect } from "vitest";
import { hexBrightness, hexToRgba, getPopupPalette } from "@/lib/popupColors";

describe("hexBrightness", () => {
  it("returns 255 for an empty string", () => {
    expect(hexBrightness("")).toBe(255);
  });

  it("returns 255 for a hex shorter than 6 digits", () => {
    expect(hexBrightness("#fff")).toBe(255);
  });

  it("returns 255 for non-hex characters", () => {
    expect(hexBrightness("#zzzzzz")).toBe(255);
  });

  it("computes 0 for pure black", () => {
    expect(hexBrightness("#000000")).toBe(0);
  });

  it("computes 255 for pure white", () => {
    expect(hexBrightness("#ffffff")).toBe(255);
  });

  it("accepts a hex without the leading '#'", () => {
    expect(hexBrightness("ffffff")).toBe(255);
  });

  it("weighs green highest (ITU-R BT.601 luma)", () => {
    const green = hexBrightness("#00ff00");
    const red = hexBrightness("#ff0000");
    const blue = hexBrightness("#0000ff");
    expect(green).toBeGreaterThan(red);
    expect(red).toBeGreaterThan(blue);
  });
});

describe("hexToRgba", () => {
  it("converts black with the given alpha", () => {
    expect(hexToRgba("#000000", 0.5)).toBe("rgba(0,0,0,0.5)");
  });

  it("converts white with the given alpha", () => {
    expect(hexToRgba("#ffffff", 0.75)).toBe("rgba(255,255,255,0.75)");
  });

  it("falls back to black for an invalid hex", () => {
    expect(hexToRgba("#zz", 0.5)).toBe("rgba(0,0,0,0.5)");
  });

  it("falls back to black for an empty string", () => {
    expect(hexToRgba("", 0.3)).toBe("rgba(0,0,0,0.3)");
  });

  it("accepts a hex without the leading '#'", () => {
    expect(hexToRgba("ff0000", 1)).toBe("rgba(255,0,0,1)");
  });
});

describe("getPopupPalette", () => {
  const noOverrides = { popupBgColor: "", popupTextColor: "", popupAccentColor: "" };

  it("uses a light card + dark text when the site background is light", () => {
    const p = getPopupPalette({ ...noOverrides, siteBgColor: "#ffffff", siteAccentColor: "" });
    expect(p.cardBg).toBe("#fffdfb");
    expect(p.titleColor).toBe("#1a1a1a");
  });

  it("uses a dark card + light text when the site background is dark", () => {
    const p = getPopupPalette({ ...noOverrides, siteBgColor: "#162b1e", siteAccentColor: "" });
    expect(p.cardBg).toBe("#211f1a");
    expect(p.titleColor).toBe("#f5f0e8");
  });

  it("falls back to white when no site background is set", () => {
    const p = getPopupPalette({ ...noOverrides, siteBgColor: "", siteAccentColor: "" });
    expect(p.cardBg).toBe("#fffdfb");
  });

  it("falls back to the sage default accent when no accent is configured anywhere", () => {
    const p = getPopupPalette({ ...noOverrides, siteBgColor: "#ffffff", siteAccentColor: "" });
    expect(p.accent).toBe("#5f7d66");
  });

  it("uses the site accentColor when no popup-specific override is set", () => {
    const p = getPopupPalette({ ...noOverrides, siteBgColor: "#ffffff", siteAccentColor: "#c0392b" });
    expect(p.accent).toBe("#c0392b");
  });

  it("lets a custom popupAccentColor override the site accentColor", () => {
    const p = getPopupPalette({
      popupBgColor: "",
      popupTextColor: "",
      popupAccentColor: "#111111",
      siteBgColor: "#ffffff",
      siteAccentColor: "#c0392b",
    });
    expect(p.accent).toBe("#111111");
  });

  it("picks white accent-foreground text for a dark accent", () => {
    const p = getPopupPalette({ ...noOverrides, popupAccentColor: "#111111", siteBgColor: "#ffffff", siteAccentColor: "" });
    expect(p.accentFg).toBe("#ffffff");
  });

  it("picks dark accent-foreground text for a light accent", () => {
    const p = getPopupPalette({ ...noOverrides, popupAccentColor: "#f5f0e8", siteBgColor: "#ffffff", siteAccentColor: "" });
    expect(p.accentFg).toBe("#1a1a1a");
  });

  it("lets a custom popupBgColor override the derived light/dark card background", () => {
    const p = getPopupPalette({
      popupBgColor: "#0000ff",
      popupTextColor: "",
      popupAccentColor: "",
      siteBgColor: "#ffffff",
      siteAccentColor: "",
    });
    expect(p.cardBg).toBe("#0000ff");
  });

  it("derives card darkness from popupBgColor when set, ignoring siteBgColor", () => {
    // Site is light, but an explicit dark popupBgColor should still flip the
    // border/close-color derivation to the dark branch.
    const p = getPopupPalette({
      popupBgColor: "#111111",
      popupTextColor: "",
      popupAccentColor: "",
      siteBgColor: "#ffffff",
      siteAccentColor: "",
    });
    expect(p.cardBorder).toBe("rgba(255,255,255,0.12)");
  });

  it("lets a custom popupTextColor override the derived title color", () => {
    const p = getPopupPalette({
      popupBgColor: "",
      popupTextColor: "#0000ff",
      popupAccentColor: "",
      siteBgColor: "#ffffff",
      siteAccentColor: "",
    });
    expect(p.titleColor).toBe("#0000ff");
    expect(p.bodyColor).toBe("rgba(0,0,255,0.75)");
    expect(p.closeColor).toBe("rgba(0,0,255,0.5)");
  });

  it("returns all seven palette fields", () => {
    const p = getPopupPalette({ ...noOverrides, siteBgColor: "#ffffff", siteAccentColor: "" });
    expect(Object.keys(p).sort()).toEqual(
      ["accent", "accentFg", "bodyColor", "cardBg", "cardBorder", "closeColor", "titleColor"].sort()
    );
  });
});
