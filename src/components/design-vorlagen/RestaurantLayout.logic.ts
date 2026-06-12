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
  { key: "delivery" },
  { key: "tgtw" },
  { key: "faq" },
];

export const VALID_SECTION_KEYS = new Set(RESTAURANT_SECTIONS.map((s) => s.key));

// Parse a persisted JSON array of section keys, drop unknown keys, and fall back
// to the default order on empty / invalid input. Any valid section missing from
// the persisted order (e.g. "delivery", added after a restaurant first saved its
// order) is appended at the end so newly-introduced sections still render.
export function getSectionOrder(json: string, defaults: { key: string }[]): string[] {
  const defaultKeys = defaults.map((d) => d.key);
  // Newly-introduced sections ("delivery", then "tgtw") are auto-appended when
  // missing from a persisted order; other sections keep their existing behaviour.
  const appendMissing = (keys: string[]): string[] => {
    let next = keys.includes("delivery") ? keys : [...keys, "delivery"];
    if (!next.includes("tgtw")) next = [...next, "tgtw"];
    return next;
  };
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const filtered = (parsed as string[]).filter((k) => VALID_SECTION_KEYS.has(k));
      if (filtered.length > 0) return appendMissing(filtered);
    }
  } catch {
    /* fall through */
  }
  return defaultKeys;
}
