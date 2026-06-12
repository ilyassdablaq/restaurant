import { describe, it, expect } from "vitest";
import {
  getError,
  tgtwHasDarkBg,
  parseProviders,
  formatPrice,
  pickupWindow,
} from "@/components/TgtwSection.logic";

// parseProviders keeps only well-formed { name, url } pairs and trims them.
describe("parseProviders", () => {
  it("returns [] for empty / undefined input", () => {
    expect(parseProviders(undefined)).toEqual([]);
    expect(parseProviders("")).toEqual([]);
    expect(parseProviders("[]")).toEqual([]);
  });

  it("returns [] for malformed JSON", () => {
    expect(parseProviders("not-json{{")).toEqual([]);
  });

  it("returns [] when the JSON is not an array", () => {
    expect(parseProviders('{"name":"x","url":"y"}')).toEqual([]);
  });

  it("keeps valid entries and trims whitespace", () => {
    const json = JSON.stringify([{ name: "  Too Good To Go ", url: " https://x.de " }]);
    expect(parseProviders(json)).toEqual([{ name: "Too Good To Go", url: "https://x.de" }]);
  });

  it("drops entries missing a name or url", () => {
    const json = JSON.stringify([
      { name: "ok", url: "https://ok.de" },
      { name: "", url: "https://no-name.de" },
      { name: "no-url", url: "" },
      { name: "no-url-field" },
    ]);
    expect(parseProviders(json)).toEqual([{ name: "ok", url: "https://ok.de" }]);
  });
});

// tgtwHasDarkBg decides the colour scheme from the effective background.
describe("tgtwHasDarkBg", () => {
  it("returns true for a dark hex", () => {
    expect(tgtwHasDarkBg("#111111")).toBe(true);
  });

  it("returns false for a light hex", () => {
    expect(tgtwHasDarkBg("#ffffff")).toBe(false);
  });

  it("returns false when no colour is given", () => {
    expect(tgtwHasDarkBg("")).toBe(false);
  });

  it("falls back to the page background when the section bg is empty", () => {
    expect(tgtwHasDarkBg("", "#000000")).toBe(true);
    expect(tgtwHasDarkBg("", "#fafafa")).toBe(false);
  });

  it("supports 3-digit shorthand hex", () => {
    expect(tgtwHasDarkBg("#000")).toBe(true);
    expect(tgtwHasDarkBg("#fff")).toBe(false);
  });
});

// formatPrice renders a German-style price string.
describe("formatPrice", () => {
  it("formats with two decimals and a comma separator", () => {
    expect(formatPrice(4.9)).toBe("4,90");
    expect(formatPrice(14)).toBe("14,00");
    expect(formatPrice(0)).toBe("0,00");
  });
});

// pickupWindow joins the two time fields into a readable range.
describe("pickupWindow", () => {
  it("joins start and end with an en dash", () => {
    expect(pickupWindow("18:00", "20:00")).toBe("18:00 – 20:00");
  });

  it("returns the single value when only one side is set", () => {
    expect(pickupWindow("18:00", "")).toBe("18:00");
    expect(pickupWindow("", "20:00")).toBe("20:00");
  });

  it("returns an empty string when neither is set", () => {
    expect(pickupWindow("", "")).toBe("");
  });

  it("trims surrounding whitespace", () => {
    expect(pickupWindow("  18:00 ", " 20:00 ")).toBe("18:00 – 20:00");
  });
});

describe("getError", () => {
  it("returns the message for a field that has one", () => {
    expect(getError({ name: "Pflichtfeld" }, "name")).toBe("Pflichtfeld");
  });

  it("returns undefined for a field without an error", () => {
    expect(getError({ name: "x" }, "email")).toBeUndefined();
  });
});
