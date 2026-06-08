import { describe, it, expect } from "vitest";
import { SLUG_RE, PASSWORD_RE, toSlug } from "@/pages/RegisterPage.logic";

describe("toSlug", () => {
  it("lowercases and hyphenates spaces", () => {
    expect(toSlug("Bella Italia")).toBe("bella-italia");
  });

  it("strips characters that are not a-z0-9 or hyphen", () => {
    expect(toSlug("Café Lüna!")).toBe("caf-lna");
  });

  it("collapses multiple hyphens", () => {
    expect(toSlug("a   --  b")).toBe("a-b");
  });

  it("trims leading and trailing hyphens", () => {
    expect(toSlug("  -Hello-  ")).toBe("hello");
  });

  it("returns an empty string for symbol-only input", () => {
    expect(toSlug("!!!")).toBe("");
  });
});

describe("SLUG_RE", () => {
  it("accepts a normal slug", () => {
    expect(SLUG_RE.test("bella-italia")).toBe(true);
  });

  it("accepts a single character", () => {
    expect(SLUG_RE.test("a")).toBe(true);
  });

  it("rejects a leading hyphen", () => {
    expect(SLUG_RE.test("-bella")).toBe(false);
  });

  it("rejects a trailing hyphen", () => {
    expect(SLUG_RE.test("bella-")).toBe(false);
  });

  it("rejects uppercase letters", () => {
    expect(SLUG_RE.test("Bella")).toBe(false);
  });

  it("rejects spaces", () => {
    expect(SLUG_RE.test("bella italia")).toBe(false);
  });
});

describe("PASSWORD_RE", () => {
  it("accepts a strong password (lower, upper, digit, 8+)", () => {
    expect(PASSWORD_RE.test("Passw0rd")).toBe(true);
  });

  it("rejects passwords shorter than 8 characters", () => {
    expect(PASSWORD_RE.test("Pas5w0")).toBe(false);
  });

  it("rejects a password without an uppercase letter", () => {
    expect(PASSWORD_RE.test("passw0rd")).toBe(false);
  });

  it("rejects a password without a lowercase letter", () => {
    expect(PASSWORD_RE.test("PASSW0RD")).toBe(false);
  });

  it("rejects a password without a digit", () => {
    expect(PASSWORD_RE.test("Password")).toBe(false);
  });
});
