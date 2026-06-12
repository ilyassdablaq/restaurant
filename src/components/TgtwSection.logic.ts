// Helpers for TgtwSection — kept in a separate module so the component file only
// exports a component.

export type FieldErrors = Partial<Record<string, string>>;
export const getError = (errors: FieldErrors, field: string) => errors[field];

export type TgtwProvider = { name: string; url: string };

function hexBrightness(hex: string): number {
  let h = (hex || "").replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (h.length < 6) return 200;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

// Decide dark/light scheme from the effective background colour (the section's
// own bg, else the page bg it shows through). Mirrors deliveryHasDarkBg.
export function tgtwHasDarkBg(tgtwBg: string, pageBg = ""): boolean {
  const bg = (tgtwBg ?? "").trim() || (pageBg ?? "").trim();
  if (!bg) return false;
  return hexBrightness(bg) < 128;
}

// Parse the persisted third-party providers JSON. Drops malformed entries and
// keeps only those with both a name and a URL.
export function parseProviders(json: string | undefined): TgtwProvider[] {
  try {
    const parsed = JSON.parse(json || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p): p is TgtwProvider =>
        p && typeof p.name === "string" && typeof p.url === "string" && p.name.trim() !== "" && p.url.trim() !== "")
      .map((p) => ({ name: p.name.trim(), url: p.url.trim() }));
  } catch {
    return [];
  }
}

// Format a number as a German-style price string ("4,90").
export function formatPrice(n: number): string {
  return n.toFixed(2).replace(".", ",");
}

// Build the "ab HH:MM bis HH:MM" pickup label from an offer's two time fields.
export function pickupWindow(start: string, end: string): string {
  const s = (start || "").trim();
  const e = (end || "").trim();
  if (s && e) return `${s} – ${e}`;
  return s || e || "";
}
