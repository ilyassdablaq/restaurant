import { describe, it, expect } from "vitest";
import { POPUP_ICONS, POPUP_ICON_KEYS, getPopupIcon } from "@/lib/popupIcons";
import { Megaphone } from "lucide-react";

describe("POPUP_ICON_KEYS", () => {
  it("is not empty", () => {
    expect(POPUP_ICON_KEYS.length).toBeGreaterThan(0);
  });

  it("has no duplicate keys", () => {
    expect(new Set(POPUP_ICON_KEYS).size).toBe(POPUP_ICON_KEYS.length);
  });

  it("includes the default 'megaphone' key", () => {
    expect(POPUP_ICON_KEYS).toContain("megaphone");
  });

  it("every key resolves to a component registered in POPUP_ICONS", () => {
    POPUP_ICON_KEYS.forEach((key) => {
      expect(POPUP_ICONS[key]).toBeDefined();
    });
  });
});

describe("getPopupIcon", () => {
  it("returns the Megaphone icon for the 'megaphone' key", () => {
    expect(getPopupIcon("megaphone")).toBe(Megaphone);
  });

  it("returns a distinct component for each registered key", () => {
    const resolved = POPUP_ICON_KEYS.map((key) => getPopupIcon(key));
    expect(new Set(resolved).size).toBe(POPUP_ICON_KEYS.length);
  });

  it("falls back to Megaphone for an unknown key", () => {
    expect(getPopupIcon("not-a-real-icon")).toBe(Megaphone);
  });

  it("falls back to Megaphone for an empty string", () => {
    expect(getPopupIcon("")).toBe(Megaphone);
  });
});
