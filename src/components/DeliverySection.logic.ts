// Helpers for DeliverySection — kept in a separate module so the component file
// only exports a component.

export type FieldErrors = Partial<Record<string, string>>;
export const getError = (errors: FieldErrors, field: string) => errors[field];

export type DeliveryProvider = { name: string; url: string };

// A quantity-annotated menu line the guest is ordering (system mode).
export type CartLine = { name: string; price: string; qty: number };

function hexBrightness(hex: string): number {
  let h = (hex || "").replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (h.length < 6) return 200;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

// Mirror of reservationHasDarkBg — decide dark/light scheme from the effective
// background colour (the section's own bg, else the page bg it shows through).
export function deliveryHasDarkBg(deliveryBg: string, pageBg = ""): boolean {
  const bg = (deliveryBg ?? "").trim() || (pageBg ?? "").trim();
  if (!bg) return false;
  return hexBrightness(bg) < 128;
}

// Parse the persisted third-party providers JSON. Drops malformed entries and
// keeps only those with both a name and a URL.
export function parseProviders(json: string | undefined): DeliveryProvider[] {
  try {
    const parsed = JSON.parse(json || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p): p is DeliveryProvider =>
        p && typeof p.name === "string" && typeof p.url === "string" && p.name.trim() !== "" && p.url.trim() !== "")
      .map((p) => ({ name: p.name.trim(), url: p.url.trim() }));
  } catch {
    return [];
  }
}

// Prices are stored as text ("12,90" or "12.90"). Parse to a number for totals.
export function priceToNumber(price: string): number {
  const n = parseFloat(String(price).replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

// Sum the cart lines plus an optional delivery fee. Returns a number (euros).
export function cartTotal(lines: CartLine[], fee: number): number {
  const items = lines.reduce((sum, l) => sum + priceToNumber(l.price) * l.qty, 0);
  return items + (Number.isFinite(fee) ? fee : 0);
}

// Format a number as a German-style price string ("2,50").
export function formatPrice(n: number): string {
  return n.toFixed(2).replace(".", ",");
}
