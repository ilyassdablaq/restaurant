// Theme + job-filter logic for CareerSection — kept in a separate module so the
// component file only exports a component.

export function hexBrightness(hex: string): number {
  const h = (hex || "").replace("#", "");
  if (h.length < 6) return 200;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

const DARK_TEMPLATES = ["cafe", "bazaar", "asia"];

// A dark theme is driven by an explicit careerBgColor (brightness < 128) or,
// when no colour is set, by the template being inherently dark.
export function careerIsDark(careerBgColor: string | undefined, template: string | undefined): boolean {
  return careerBgColor ? hexBrightness(careerBgColor) < 128 : DARK_TEMPLATES.includes(template ?? "");
}

export const selectActiveJobs = <T extends { active: boolean }>(jobs: T[]): T[] =>
  jobs.filter((j) => j.active);
