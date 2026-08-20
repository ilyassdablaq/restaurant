// Pure logic for the "SEO & GEO" admin tab — kept separate from the
// Supabase-backed component so it can be unit-tested in isolation.
import { parseSeoList, stringifySeoList } from "@/lib/seo";

export { parseSeoList, stringifySeoList };

export const SEO_TITLE_RECOMMENDED_MAX = 60;
export const SEO_TITLE_HARD_MAX = 70;
export const SEO_DESC_RECOMMENDED_MAX = 155;
export const SEO_DESC_HARD_MAX = 165;

export const MAX_KEYWORDS = 30;
export const MAX_KEYWORD_LENGTH = 60;

export type SeoLengthStatus = "empty" | "good" | "warn" | "over";

export function titleLengthStatus(title: string): SeoLengthStatus {
  const len = title.trim().length;
  if (len === 0) return "empty";
  if (len <= SEO_TITLE_RECOMMENDED_MAX) return "good";
  if (len <= SEO_TITLE_HARD_MAX) return "warn";
  return "over";
}

export function descriptionLengthStatus(desc: string): SeoLengthStatus {
  const len = desc.trim().length;
  if (len === 0) return "empty";
  if (len <= SEO_DESC_RECOMMENDED_MAX) return "good";
  if (len <= SEO_DESC_HARD_MAX) return "warn";
  return "over";
}

export type KeywordError = "empty" | "duplicate" | "too_long" | "limit_reached";

// Normalizes whitespace, then rejects empty/too-long/duplicate (case-insensitive)
// entries and a hard cap on list length — used by every tag-style SEO field
// (Schlüsselwörter, lokale Schlüsselwörter, alternative Bezeichnungen, Küche).
// Returns the failure reason, or null when `raw` is safe to add.
export function validateKeyword(list: string[], raw: string): KeywordError | null {
  const value = raw.trim().replace(/\s+/g, " ");
  if (!value) return "empty";
  if (value.length > MAX_KEYWORD_LENGTH) return "too_long";
  if (list.length >= MAX_KEYWORDS) return "limit_reached";
  if (list.some((k) => k.toLowerCase() === value.toLowerCase())) return "duplicate";
  return null;
}

// Caller must run validateKeyword() first — this does not re-validate.
export function addKeyword(list: string[], raw: string): string[] {
  return [...list, raw.trim().replace(/\s+/g, " ")];
}

export function removeKeyword(list: string[], index: number): string[] {
  return list.filter((_, i) => i !== index);
}

// Truncates for the Google-result preview card, matching how Google itself
// clips an overlong title/description with an ellipsis.
export function truncateWithEllipsis(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}
