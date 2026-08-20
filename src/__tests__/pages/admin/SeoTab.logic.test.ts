import { describe, it, expect } from "vitest";
import {
  titleLengthStatus, descriptionLengthStatus,
  validateKeyword, addKeyword, removeKeyword, truncateWithEllipsis,
  parseSeoList, stringifySeoList,
  SEO_TITLE_RECOMMENDED_MAX, SEO_TITLE_HARD_MAX,
  SEO_DESC_RECOMMENDED_MAX, SEO_DESC_HARD_MAX,
  MAX_KEYWORDS, MAX_KEYWORD_LENGTH,
} from "@/pages/admin/SeoTab.logic";

describe("titleLengthStatus", () => {
  it("returns empty for blank input", () => {
    expect(titleLengthStatus("")).toBe("empty");
    expect(titleLengthStatus("   ")).toBe("empty");
  });

  it("returns good at or under the recommended max", () => {
    expect(titleLengthStatus("a".repeat(SEO_TITLE_RECOMMENDED_MAX))).toBe("good");
  });

  it("returns warn between recommended and hard max", () => {
    expect(titleLengthStatus("a".repeat(SEO_TITLE_RECOMMENDED_MAX + 1))).toBe("warn");
    expect(titleLengthStatus("a".repeat(SEO_TITLE_HARD_MAX))).toBe("warn");
  });

  it("returns over past the hard max", () => {
    expect(titleLengthStatus("a".repeat(SEO_TITLE_HARD_MAX + 1))).toBe("over");
  });

  it("trims whitespace before measuring", () => {
    expect(titleLengthStatus(`  ${"a".repeat(SEO_TITLE_RECOMMENDED_MAX)}  `)).toBe("good");
  });
});

describe("descriptionLengthStatus", () => {
  it("returns empty for blank input", () => {
    expect(descriptionLengthStatus("")).toBe("empty");
  });

  it("returns good at or under the recommended max", () => {
    expect(descriptionLengthStatus("a".repeat(SEO_DESC_RECOMMENDED_MAX))).toBe("good");
  });

  it("returns warn between recommended and hard max", () => {
    expect(descriptionLengthStatus("a".repeat(SEO_DESC_RECOMMENDED_MAX + 1))).toBe("warn");
  });

  it("returns over past the hard max", () => {
    expect(descriptionLengthStatus("a".repeat(SEO_DESC_HARD_MAX + 1))).toBe("over");
  });
});

describe("validateKeyword", () => {
  it("rejects empty or whitespace-only input", () => {
    expect(validateKeyword([], "")).toBe("empty");
    expect(validateKeyword([], "   ")).toBe("empty");
  });

  it("rejects a keyword over the max length", () => {
    expect(validateKeyword([], "a".repeat(MAX_KEYWORD_LENGTH + 1))).toBe("too_long");
  });

  it("accepts a keyword exactly at the max length", () => {
    expect(validateKeyword([], "a".repeat(MAX_KEYWORD_LENGTH))).toBeNull();
  });

  it("rejects a case-insensitive duplicate", () => {
    expect(validateKeyword(["Pizza Köln"], "pizza köln")).toBe("duplicate");
  });

  it("rejects once the list is at the max count", () => {
    const list = Array.from({ length: MAX_KEYWORDS }, (_, i) => `kw-${i}`);
    expect(validateKeyword(list, "one-more")).toBe("limit_reached");
  });

  it("accepts a valid new keyword", () => {
    expect(validateKeyword(["Pizza Köln"], "Restaurant Dortmund")).toBeNull();
  });
});

describe("addKeyword", () => {
  it("appends the trimmed, whitespace-normalized value", () => {
    expect(addKeyword(["a"], "  b   c  ")).toEqual(["a", "b c"]);
  });

  it("does not mutate the original list", () => {
    const list = ["a"];
    addKeyword(list, "b");
    expect(list).toEqual(["a"]);
  });
});

describe("removeKeyword", () => {
  it("removes the entry at the given index", () => {
    expect(removeKeyword(["a", "b", "c"], 1)).toEqual(["a", "c"]);
  });

  it("leaves the list unchanged for an out-of-range index", () => {
    expect(removeKeyword(["a", "b"], 5)).toEqual(["a", "b"]);
  });
});

describe("truncateWithEllipsis", () => {
  it("returns text unchanged when within the limit", () => {
    expect(truncateWithEllipsis("short", 10)).toBe("short");
  });

  it("truncates and appends an ellipsis when over the limit", () => {
    const result = truncateWithEllipsis("this is a long title", 10);
    expect(result.length).toBe(10);
    expect(result.endsWith("…")).toBe(true);
  });
});

describe("parseSeoList / stringifySeoList", () => {
  it("round-trips a string array", () => {
    const list = ["a", "b", "c"];
    expect(parseSeoList(stringifySeoList(list))).toEqual(list);
  });

  it("returns an empty array for malformed JSON", () => {
    expect(parseSeoList("not-json")).toEqual([]);
  });

  it("returns an empty array for an empty string", () => {
    expect(parseSeoList("")).toEqual([]);
  });

  it("filters out non-string and blank entries", () => {
    expect(parseSeoList(JSON.stringify(["a", "", 5, null, "b"]))).toEqual(["a", "b"]);
  });
});
