// Slug helper, language list and carousel metrics for LandingPage — kept in a
// separate module so the page file only exports a component.

export function toSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export const LANGS = [
  { code: "de", label: "Deutsch" },
  { code: "en", label: "English" },
  { code: "ar", label: "العربية" },
];

export const CARD_W = 340;
export const CARD_GAP = 24;
