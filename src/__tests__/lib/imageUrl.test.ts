import { describe, it, expect } from "vitest";
import { transformUrl, buildSrcSet, defaultSizes } from "@/lib/imageUrl";

const SUPABASE_IMG = "https://abc.supabase.co/storage/v1/object/public/media/restaurants/r1/hero.jpg";
const EXTERNAL = "https://images.unsplash.com/photo-123.jpg";
const EMPTY = "";

describe("transformUrl", () => {
  it("returns empty string unchanged", () => {
    expect(transformUrl(EMPTY)).toBe(EMPTY);
  });

  it("returns non-Supabase URL unchanged", () => {
    expect(transformUrl(EXTERNAL)).toBe(EXTERNAL);
    expect(transformUrl(EXTERNAL, { width: 400 })).toBe(EXTERNAL);
  });

  it("rewrites Supabase URL to render/image endpoint", () => {
    const result = transformUrl(SUPABASE_IMG, { width: 800 });
    expect(result).toContain("/storage/v1/render/image/public/");
    expect(result).toContain("width=800");
  });

  it("strips original query params before transforming", () => {
    const withQuery = SUPABASE_IMG + "?t=123456";
    const result = transformUrl(withQuery, { width: 400 });
    expect(result).not.toContain("t=123456");
    expect(result).toContain("width=400");
  });

  it("includes quality param when provided", () => {
    const result = transformUrl(SUPABASE_IMG, { quality: 75 });
    expect(result).toContain("quality=75");
  });

  it("includes format param when provided", () => {
    const result = transformUrl(SUPABASE_IMG, { format: "webp" });
    expect(result).toContain("format=webp");
  });

  it("omits params that are not provided", () => {
    const result = transformUrl(SUPABASE_IMG, { width: 400 });
    expect(result).not.toContain("quality=");
    expect(result).not.toContain("format=");
  });

  it("returns no query string when no options given", () => {
    const result = transformUrl(SUPABASE_IMG);
    expect(result).not.toContain("?");
  });

  it("preserves the base hostname", () => {
    const result = transformUrl(SUPABASE_IMG, { width: 800 });
    expect(result.startsWith("https://abc.supabase.co")).toBe(true);
  });
});

describe("buildSrcSet", () => {
  it("returns empty string for non-Supabase URL", () => {
    expect(buildSrcSet(EXTERNAL)).toBe("");
  });

  it("returns empty string for empty src", () => {
    expect(buildSrcSet(EMPTY)).toBe("");
  });

  it("generates one entry per width", () => {
    const result = buildSrcSet(SUPABASE_IMG, [400, 800]);
    const parts = result.split(",").map((s) => s.trim());
    expect(parts).toHaveLength(2);
    expect(parts[0]).toContain("400w");
    expect(parts[1]).toContain("800w");
  });

  it("uses default widths [400, 800, 1200] when not specified", () => {
    const result = buildSrcSet(SUPABASE_IMG);
    expect(result).toContain("400w");
    expect(result).toContain("800w");
    expect(result).toContain("1200w");
  });

  it("includes webp format in each entry", () => {
    const result = buildSrcSet(SUPABASE_IMG, [400]);
    expect(result).toContain("format=webp");
  });
});

describe("defaultSizes", () => {
  it("returns a string containing vw and px units", () => {
    const result = defaultSizes();
    expect(result).toContain("vw");
    expect(result).toContain("px");
  });

  it("includes custom maxWidthPx", () => {
    expect(defaultSizes(600)).toContain("600px");
  });
});
