import { describe, it, expect } from "vitest";
import { ratingSchema, canSubmitRating as canSubmit } from "@/components/RatingWidget.logic";

// Every star field must be an integer 1–5; the comment is optional and capped
// at 1000 chars. canSubmit requires all four star ratings to be set (> 0).

const fullRating = {
  stars_overall: 5,
  stars_food: 4,
  stars_service: 5,
  stars_atmosphere: 3,
};

describe("ratingSchema", () => {
  it("accepts a complete valid rating", () => {
    expect(ratingSchema.safeParse(fullRating).success).toBe(true);
  });

  it("accepts an optional comment", () => {
    expect(ratingSchema.safeParse({ ...fullRating, comment: "Lecker!" }).success).toBe(true);
  });

  it("rejects a zero star value", () => {
    expect(ratingSchema.safeParse({ ...fullRating, stars_overall: 0 }).success).toBe(false);
  });

  it("rejects a star value above 5", () => {
    expect(ratingSchema.safeParse({ ...fullRating, stars_food: 6 }).success).toBe(false);
  });

  it("rejects a non-integer star value", () => {
    expect(ratingSchema.safeParse({ ...fullRating, stars_service: 3.5 }).success).toBe(false);
  });

  it("rejects a comment longer than 1000 characters", () => {
    expect(ratingSchema.safeParse({ ...fullRating, comment: "x".repeat(1001) }).success).toBe(false);
  });

  it("requires every star field to be present", () => {
    expect(ratingSchema.safeParse({ stars_overall: 5 }).success).toBe(false);
  });
});

describe("canSubmit", () => {
  it("is true only when all four ratings are set", () => {
    expect(canSubmit(5, 4, 5, 3)).toBe(true);
  });

  it("is false when any rating is still zero", () => {
    expect(canSubmit(0, 4, 5, 3)).toBe(false);
    expect(canSubmit(5, 0, 5, 3)).toBe(false);
    expect(canSubmit(5, 4, 0, 3)).toBe(false);
    expect(canSubmit(5, 4, 5, 0)).toBe(false);
  });
});
