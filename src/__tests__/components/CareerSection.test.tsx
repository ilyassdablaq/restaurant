import { describe, it, expect } from "vitest";
import { careerIsDark as isDark, selectActiveJobs as activeJobs } from "@/components/CareerSection.logic";

// Only active jobs render. The dark theme is driven by an explicit careerBgColor
// (brightness < 128) or, when none is set, by the template being one of the
// inherently dark templates.

describe("CareerSection.isDark", () => {
  it("is dark when an explicit careerBgColor is dark", () => {
    expect(isDark("#101010", "restaurant")).toBe(true);
  });

  it("is light when an explicit careerBgColor is light, even on a dark template", () => {
    expect(isDark("#ffffff", "cafe")).toBe(false);
  });

  it("falls back to template darkness when no colour is set", () => {
    expect(isDark(undefined, "cafe")).toBe(true);
    expect(isDark(undefined, "bazaar")).toBe(true);
    expect(isDark(undefined, "asia")).toBe(true);
  });

  it("is light for non-dark templates with no colour", () => {
    expect(isDark(undefined, "restaurant")).toBe(false);
    expect(isDark(undefined, "modern")).toBe(false);
    expect(isDark(undefined, undefined)).toBe(false);
  });
});

describe("CareerSection active jobs", () => {
  it("keeps only active jobs", () => {
    const jobs = [
      { active: true },
      { active: false },
      { active: true },
    ];
    expect(activeJobs(jobs)).toHaveLength(2);
  });

  it("returns an empty list when no job is active", () => {
    expect(activeJobs([{ active: false }])).toHaveLength(0);
  });
});
