import { describe, it, expect } from "vitest";
import { CATEGORY_SUGGESTIONS, emptyPostTr } from "@/pages/admin/NewsTab.logic";

const SUPPORTED_LANGS = ["de", "en", "fr", "ar", "es", "it"] as const;

describe("NewsTab.CATEGORY_SUGGESTIONS", () => {
  it("offers a non-empty list of suggestions", () => {
    expect(CATEGORY_SUGGESTIONS.length).toBeGreaterThan(0);
  });

  it("has no duplicates", () => {
    expect(new Set(CATEGORY_SUGGESTIONS).size).toBe(CATEGORY_SUGGESTIONS.length);
  });

  it("includes both German and English suggestions", () => {
    expect(CATEGORY_SUGGESTIONS).toContain("Neuigkeiten");
    expect(CATEGORY_SUGGESTIONS).toContain("News");
  });
});

describe("NewsTab.emptyPostTr", () => {
  it("creates an empty translation entry for every supported language", () => {
    const tr = emptyPostTr();
    SUPPORTED_LANGS.forEach((l) => {
      expect(tr[l]).toEqual({ title: "", excerpt: "", category: "", date: "" });
    });
  });

  it("has exactly six language entries", () => {
    expect(Object.keys(emptyPostTr())).toHaveLength(6);
  });
});
