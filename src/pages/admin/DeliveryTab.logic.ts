// Types + helpers for DeliveryTab — kept separate so the component file only
// exports a component.

export type DeliveryOrderItem = { name: string; price: string; qty: number };

export type DeliveryOrderRow = {
  id: number | string;
  created_at: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  items: DeliveryOrderItem[] | null;
  fee: number | null;
  total: number | null;
  notes: string | null;
  status: string | null;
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

export function summarizeItems(items: DeliveryOrderItem[] | null): string {
  if (!items || items.length === 0) return "-";
  return items.map((i) => `${i.qty}× ${i.name}`).join(", ");
}
