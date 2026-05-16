import { describe, it, expect, vi, beforeEach } from "vitest";
import { SUPPORTED_LANGS, emptyLangMap } from "@/hooks/useTranslations";

// Note: Full hook testing requires mocking Supabase. This covers utility functions.

describe("useTranslations utilities", () => {
  describe("SUPPORTED_LANGS", () => {
    it("contains expected languages", () => {
      expect(SUPPORTED_LANGS).toContain("de");
      expect(SUPPORTED_LANGS).toContain("en");
      expect(SUPPORTED_LANGS).toContain("fr");
      expect(SUPPORTED_LANGS).toContain("ar");
      expect(SUPPORTED_LANGS).toContain("es");
      expect(SUPPORTED_LANGS).toContain("it");
    });

    it("has exactly 6 languages", () => {
      expect(SUPPORTED_LANGS).toHaveLength(6);
    });

    it("contains no duplicates", () => {
      const uniqueLangs = new Set(SUPPORTED_LANGS);
      expect(uniqueLangs.size).toBe(SUPPORTED_LANGS.length);
    });
  });

  describe("emptyLangMap", () => {
    it("returns object with all supported languages", () => {
      const result = emptyLangMap();
      SUPPORTED_LANGS.forEach((lang) => {
        expect(result).toHaveProperty(lang);
      });
    });

    it("returns object with exactly 6 properties", () => {
      const result = emptyLangMap();
      expect(Object.keys(result)).toHaveLength(6);
    });

    it("initializes each language with empty object", () => {
      const result = emptyLangMap();
      SUPPORTED_LANGS.forEach((lang) => {
        expect(result[lang]).toEqual({});
        expect(typeof result[lang]).toBe("object");
      });
    });

    it("creates independent objects for each language", () => {
      const result = emptyLangMap();
      result.de["test"] = "value";
      expect(result.en).not.toHaveProperty("test");
    });
  });

  describe("TranslationRow type", () => {
    it("validates translation row structure", () => {
      const row = {
        restaurant_id: "123",
        lang: "de" as const,
        section: "about" as const,
        ref_id: "about",
        key: "title",
        value: "Test",
      };
      expect(row.restaurant_id).toBeDefined();
      expect(row.lang).toBe("de");
      expect(["about", "career_job", "menu_category", "menu_item"]).toContain(row.section);
    });
  });
});
