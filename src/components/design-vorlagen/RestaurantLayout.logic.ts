// Section-order resolution for RestaurantLayout — kept in a separate module so
// the component file only exports a component.

export const RESTAURANT_SECTIONS = [
  { key: "about" },
  { key: "marquee" },
  { key: "menu" },
  { key: "testimonials" },
  { key: "gallery" },
  { key: "blog" },
  { key: "career" },
  { key: "reservation" },
  { key: "faq" },
];

export const VALID_SECTION_KEYS = new Set(RESTAURANT_SECTIONS.map((s) => s.key));

// Parse a persisted JSON array of section keys, drop unknown keys, and fall back
// to the default order on empty / invalid input.
export function getSectionOrder(json: string, defaults: { key: string }[]): string[] {
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const filtered = (parsed as string[]).filter((k) => VALID_SECTION_KEYS.has(k));
      if (filtered.length > 0) return filtered;
    }
  } catch {
    /* fall through */
  }
  return defaults.map((d) => d.key);
}
