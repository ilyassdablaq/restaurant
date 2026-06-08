import { describe, it, expect } from "vitest";
import {
  normalizeDomain,
  generateTxtToken,
  ABOUT_KEYS,
  emptyAboutLang,
} from "@/pages/admin/SettingsTab.logic";

describe("normalizeDomain", () => {
  it("lowercases the domain", () => {
    expect(normalizeDomain("Example.COM")).toBe("example.com");
  });

  it("strips an http:// scheme", () => {
    expect(normalizeDomain("http://example.com")).toBe("example.com");
  });

  it("strips an https:// scheme", () => {
    expect(normalizeDomain("https://example.com")).toBe("example.com");
  });

  it("removes a trailing slash", () => {
    expect(normalizeDomain("https://example.com/")).toBe("example.com");
  });

  it("trims surrounding whitespace", () => {
    expect(normalizeDomain("  example.com  ")).toBe("example.com");
  });
});

describe("generateTxtToken", () => {
  it("returns a 48-character hex string (24 bytes)", () => {
    const token = generateTxtToken();
    expect(token).toMatch(/^[0-9a-f]{48}$/);
  });

  it("produces a different token each call", () => {
    expect(generateTxtToken()).not.toBe(generateTxtToken());
  });
});

describe("emptyAboutLang / ABOUT_KEYS", () => {
  it("has an entry for every about key", () => {
    const empty = emptyAboutLang();
    ABOUT_KEYS.forEach((key) => expect(empty).toHaveProperty(key, ""));
  });

  it("ABOUT_KEYS has no duplicates", () => {
    expect(new Set(ABOUT_KEYS).size).toBe(ABOUT_KEYS.length);
  });
});
