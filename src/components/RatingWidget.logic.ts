// Rating validation + submit-gate logic for RatingWidget — kept in a separate
// module so the component file only exports a component.
import { z } from "zod";

export const ratingSchema = z.object({
  stars_overall: z.number().int().min(1).max(5),
  stars_food: z.number().int().min(1).max(5),
  stars_service: z.number().int().min(1).max(5),
  stars_atmosphere: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

export type RatingData = z.infer<typeof ratingSchema>;

// The submit button is enabled only once all four star ratings are set (> 0).
export function canSubmitRating(overall: number, food: number, service: number, atmosphere: number): boolean {
  return overall > 0 && food > 0 && service > 0 && atmosphere > 0;
}
