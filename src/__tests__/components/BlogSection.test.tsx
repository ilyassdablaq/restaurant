import { describe, it, expect } from "vitest";
import { resolveBasePosts } from "@/components/BlogSection.logic";

// Real saved posts (valid non-empty JSON array) always win. Otherwise the
// per-language demo fallback is used only in demo mode; outside demo mode the
// section returns null. Invalid JSON behaves like "no saved posts".

describe("BlogSection.resolveBasePosts", () => {
  it("uses saved posts when a non-empty JSON array is stored", () => {
    const saved = [{ date: "Mai", category: "X", title: "Real", excerpt: "e" }];
    expect(resolveBasePosts(JSON.stringify(saved), false, false, "de")).toEqual(saved);
  });

  it("returns demo posts in demo mode with no saved posts", () => {
    const posts = resolveBasePosts(undefined, true, false, "de");
    expect(posts).not.toBeNull();
    expect(posts!.length).toBeGreaterThan(0);
  });

  it("serves a different demo set for the café template", () => {
    const restaurant = resolveBasePosts(undefined, true, false, "de");
    const cafe = resolveBasePosts(undefined, true, true, "de");
    expect(cafe![0].title).not.toBe(restaurant![0].title);
  });

  it("returns null outside demo mode when there are no saved posts", () => {
    expect(resolveBasePosts(undefined, false, false, "de")).toBeNull();
  });

  it("returns null outside demo mode for an empty saved array", () => {
    expect(resolveBasePosts("[]", false, false, "de")).toBeNull();
  });

  it("treats invalid JSON like no saved posts (demo fallback)", () => {
    expect(resolveBasePosts("{broken", true, false, "de")).not.toBeNull();
  });

  it("treats invalid JSON as null outside demo mode", () => {
    expect(resolveBasePosts("{broken", false, false, "de")).toBeNull();
  });
});
