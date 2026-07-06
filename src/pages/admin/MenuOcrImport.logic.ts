// Reine Logik für den OCR-Import der Speisekarte — getrennt von der Komponente,
// damit Preis-Normalisierung, Kategorie-Matching und Auswahl-Zählung testbar sind.
import type { MenuCategoryRow } from "@/integrations/types";

/** Antwort-Form der menu-ocr Edge Function. */
export type OcrVariant = { label: string; price: string };
export type OcrItem = { name: string; description: string; price: string; variants: OcrVariant[] };
export type OcrCategory = { name: string; items: OcrItem[] };

/** Review-Zustand: erkannte Daten + Auswahl/Zuordnung des Admins. */
export type ReviewItem = OcrItem & { selected: boolean };
export type ReviewCategory = {
  name: string;
  /** Ziel: id einer bestehenden Kategorie oder "" für "neu anlegen". */
  targetCategoryId: string;
  items: ReviewItem[];
};

// Gleiche Regel wie PRICE_RE in lib/schemas.ts (dort nicht exportiert).
export const OCR_PRICE_RE = /^\d+([.,]\d{1,2})?$/;

/** Währungszeichen/Whitespace entfernen, "12.90" → "12,90" (deutsches Format). */
export function normalizeOcrPrice(raw: string): string {
  const p = raw.replace(/[€$£\s]|EUR|CHF/gi, "").trim();
  return /^\d+\.\d{1,2}$/.test(p) ? p.replace(".", ",") : p;
}

/** Gültig = Preis passt, oder mindestens eine Variante mit gültigem Preis. */
export function isItemValid(item: OcrItem): boolean {
  if (!item.name.trim()) return false;
  const validVariants = item.variants.filter(
    (v) => v.label.trim() && OCR_PRICE_RE.test(normalizeOcrPrice(v.price)),
  );
  if (validVariants.length > 0) return true;
  return OCR_PRICE_RE.test(normalizeOcrPrice(item.price));
}

/** Bestehende Kategorie per Label finden (case-insensitiv), sonst "" = neu anlegen. */
export function matchCategoryId(label: string, categories: MenuCategoryRow[]): string {
  const needle = label.trim().toLowerCase();
  return categories.find((c) => c.label.trim().toLowerCase() === needle)?.id ?? "";
}

/** Kategorie-ID für neu anzulegende Kategorien — gleiches Muster wie saveCat im MenuTab. */
export function buildNewCategoryId(restaurantId: string, label: string): string {
  return `${restaurantId}_${label.trim().toLowerCase().replace(/\s+/g, "_")}`;
}

/** OCR-Ergebnis in Review-Zustand überführen (alles Gültige vorausgewählt). */
export function toReviewState(categories: OcrCategory[], existing: MenuCategoryRow[]): ReviewCategory[] {
  return categories.map((cat) => ({
    name: cat.name,
    targetCategoryId: matchCategoryId(cat.name, existing),
    items: cat.items.map((it) => ({
      ...it,
      price: normalizeOcrPrice(it.price),
      variants: it.variants.map((v) => ({ label: v.label, price: normalizeOcrPrice(v.price) })),
      selected: isItemValid(it),
    })),
  }));
}

/** Anzahl der Gerichte, die beim Import tatsächlich übernommen würden. */
export function countImportable(review: ReviewCategory[]): number {
  return review.reduce(
    (sum, cat) => sum + cat.items.filter((it) => it.selected && isItemValid(it)).length,
    0,
  );
}
