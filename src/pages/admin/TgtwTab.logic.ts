// Types + helpers for TgtwTab — kept separate so the component file only
// exports a component.

export type TgtwReservationRow = {
  id: number | string;
  created_at: string | null;
  offer_title: string | null;
  pickup_window: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  quantity: number | null;
  total: number | null;
  status: string | null;
  pickup_code: string | null;
};

export type ProviderRow = { name: string; url: string };

export function parseProviders(json: string | undefined): ProviderRow[] {
  try {
    const parsed = JSON.parse(json || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p) => p && typeof p.name === "string" && typeof p.url === "string")
      .map((p) => ({ name: String(p.name), url: String(p.url) }));
  } catch {
    return [];
  }
}

export function formatCreatedAt(value: string | null): string {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function formatPrice(n: number | null | undefined, currency: string): string {
  const v = typeof n === "number" && Number.isFinite(n) ? n : 0;
  return `${v.toFixed(2).replace(".", ",")} ${currency}`;
}

// Parse a free-typed price string ("4,90" / "4.90") into a number.
export function priceToNumber(price: string): number {
  const n = parseFloat(String(price).replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}
