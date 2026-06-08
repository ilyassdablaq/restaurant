// Rating aggregation + visibility logic for ReviewsSection — kept in a separate
// module so the component file only exports a component.

export type Rating = {
  id: number;
  created_at: string;
  stars_overall: number;
  stars_food: number;
  stars_service: number;
  stars_atmosphere: number;
  comment: string | null;
};

export function avg(ratings: Rating[], key: keyof Rating): number {
  if (!ratings.length) return 0;
  return ratings.reduce((sum, r) => sum + (r[key] as number), 0) / ratings.length;
}

// The section is hidden until it has loaded, has ratings, and at least one of
// them carries a comment.
export function reviewsHidden(isLoading: boolean, ratings: Pick<Rating, "comment">[]): boolean {
  const publicRatings = ratings.filter((r) => r.comment);
  return isLoading || ratings.length === 0 || publicRatings.length === 0;
}
