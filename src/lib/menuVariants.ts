// Shared helpers for menu-item size variants (Klein / Medium / Groß …).
//
// The `variants` column on menu_items is jsonb, so it arrives as `unknown`
// (or Supabase's `Json` type). Every consumer — the public MenuSection, each
// design template and the admin form — funnels the raw value through
// parseVariants() so the shape is validated in exactly one place.
import type { MenuVariant } from "@/config/restaurant";

/**
 * Normalise a raw jsonb value into a clean list of {label, price} entries.
 * Non-arrays, non-objects and rows with an empty label or price are dropped,
 * so callers can treat a non-empty result as "this dish has real sizes".
 */
export function parseVariants(raw: unknown): MenuVariant[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((v) => {
      if (!v || typeof v !== "object") return null;
      const label = String((v as Record<string, unknown>).label ?? "").trim();
      const price = String((v as Record<string, unknown>).price ?? "").trim();
      return label && price ? { label, price } : null;
    })
    .filter((v): v is MenuVariant => v !== null);
}

/** True when the dish has at least one usable size variant. */
export function hasVariants(raw: unknown): boolean {
  return parseVariants(raw).length > 0;
}

/**
 * Compact one-line rendering, e.g. "Klein 8,90 · Groß 14,90 €".
 * Used by templates that only have room for a single price line.
 */
export function formatVariants(variants: MenuVariant[], currency = "€"): string {
  return variants.map((v) => `${v.label} ${v.price}`).join(" · ") + (currency ? ` ${currency}` : "");
}
