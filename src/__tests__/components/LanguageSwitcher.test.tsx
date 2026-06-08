import { describe, it, expect } from "vitest";
import { resolveEnabledLangs as resolveLangs } from "@/components/LanguageSwitcher.logic";

// The switcher parses a comma-separated enabledLanguages setting (falling back
// to de/en/fr/ar), intersects it with the supported ALL_LANGS list, and hides
// itself entirely when one language or fewer remains.

const shouldHide = (langs: unknown[]) => langs.length <= 1;

describe("LanguageSwitcher language resolution", () => {
  it("defaults to de/en/fr/ar when no setting is provided", () => {
    expect(resolveLangs().map((l) => l.code)).toEqual(["de", "en", "fr", "ar"]);
  });

  it("parses a comma-separated list", () => {
    expect(resolveLangs("de,es,it").map((l) => l.code)).toEqual(["de", "es", "it"]);
  });

  it("trims whitespace around codes", () => {
    expect(resolveLangs(" de , en ").map((l) => l.code)).toEqual(["de", "en"]);
  });

  it("ignores unknown codes", () => {
    expect(resolveLangs("de,xx,zz").map((l) => l.code)).toEqual(["de"]);
  });

  it("preserves the ALL_LANGS display order, not the input order", () => {
    expect(resolveLangs("it,de,en").map((l) => l.code)).toEqual(["de", "en", "it"]);
  });
});

describe("LanguageSwitcher visibility", () => {
  it("hides when zero or one language is enabled", () => {
    expect(shouldHide(resolveLangs("de"))).toBe(true);
    expect(shouldHide(resolveLangs("only-unknown"))).toBe(true);
  });

  it("shows when two or more languages are enabled", () => {
    expect(shouldHide(resolveLangs("de,en"))).toBe(false);
  });
});
