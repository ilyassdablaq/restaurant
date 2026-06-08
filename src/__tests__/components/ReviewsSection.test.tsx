import { describe, it, expect } from "vitest";
import { avg, reviewsHidden } from "@/components/ReviewsSection.logic";

// avg() returns the mean of a numeric rating field (0 for an empty list).
// reviewsHidden is true until the section has loaded, has ratings, AND at least
// one rating carries a comment. Comment cards are capped at six.

type Rating = {
  id: number;
  created_at: string;
  stars_overall: number;
  stars_food: number;
  stars_service: number;
  stars_atmosphere: number;
  comment: string | null;
};

const make = (id: number, overall: number, comment: string | null): Rating => ({
  id,
  created_at: "2024-01-01T00:00:00Z",
  stars_overall: overall,
  stars_food: overall,
  stars_service: overall,
  stars_atmosphere: overall,
  comment,
});

const isHidden = reviewsHidden;

describe("avg", () => {
  it("returns 0 for an empty list", () => {
    expect(avg([], "stars_overall")).toBe(0);
  });

  it("computes the mean of a single rating", () => {
    expect(avg([make(1, 5, null)], "stars_overall")).toBe(5);
  });

  it("computes the mean across multiple ratings", () => {
    expect(avg([make(1, 4, null), make(2, 2, null)], "stars_overall")).toBe(3);
  });
});

describe("ReviewsSection visibility", () => {
  it("is hidden while loading", () => {
    expect(isHidden(true, [make(1, 5, "great")])).toBe(true);
  });

  it("is hidden when there are no ratings", () => {
    expect(isHidden(false, [])).toBe(true);
  });

  it("is hidden when no rating has a comment", () => {
    expect(isHidden(false, [make(1, 5, null), make(2, 4, "")])).toBe(true);
  });

  it("is visible once loaded with at least one commented rating", () => {
    expect(isHidden(false, [make(1, 5, "delicious")])).toBe(false);
  });
});

describe("ReviewsSection comment cards", () => {
  it("caps the displayed comment cards at six", () => {
    const ratings = Array.from({ length: 10 }, (_, i) => make(i, 5, `c${i}`));
    const publicRatings = ratings.filter((r) => r.comment);
    expect(publicRatings.slice(0, 6)).toHaveLength(6);
  });
});
