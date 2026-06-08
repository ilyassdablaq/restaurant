import { describe, it, expect } from "vitest";
import {
  aboutStatsVisible as statsVisible,
  isCafeTemplate as useCafeFeatures,
  resolveAboutCopy as resolveCopy,
} from "@/components/AboutSection.logic";

// stats are shown unless explicitly disabled ("false"); the feature set switches
// to the café variant when the template is "cafe"; copy resolution falls back
// DB-translation → settings → i18n.

describe("AboutSection.statsVisible", () => {
  it("shows stats by default (undefined)", () => {
    expect(statsVisible(undefined)).toBe(true);
  });

  it("shows stats for any value other than 'false'", () => {
    expect(statsVisible("true")).toBe(true);
    expect(statsVisible("")).toBe(true);
  });

  it("hides stats only for the literal 'false'", () => {
    expect(statsVisible("false")).toBe(false);
  });
});

describe("AboutSection feature variant", () => {
  it("uses café features for the cafe template", () => {
    expect(useCafeFeatures("cafe")).toBe(true);
  });

  it("uses restaurant features for any other template", () => {
    expect(useCafeFeatures("restaurant")).toBe(false);
    expect(useCafeFeatures(undefined)).toBe(false);
  });
});

describe("AboutSection copy resolution priority", () => {
  it("prefers the DB translation", () => {
    expect(resolveCopy("db", "setting", "i18n")).toBe("db");
  });

  it("falls back to the settings value when no translation", () => {
    expect(resolveCopy("", "setting", "i18n")).toBe("setting");
  });

  it("falls back to the i18n value last", () => {
    expect(resolveCopy("", "", "i18n")).toBe("i18n");
  });
});
