// Pure aggregation helpers for the delivery statistics charts. Component-free so
// they can be unit-tested and keep the chart file react-refresh friendly.

export type DeliveryStatRow = {
  created_at: string | null;
  total: number | string | null;
};

export type Granularity = "day" | "week" | "month";
export type TimePoint = { key: string; label: string; orders: number; revenue: number };

export function parseTotal(v: number | string | null): number {
  if (v === null || v === undefined || v === "") return 0;
  const n = typeof v === "number" ? v : parseFloat(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

/** ISO week number (1–53), Thursday-based ISO 8601 rule. */
export function isoWeek(d: Date): { year: number; week: number } {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - dayNum + 3);
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  const firstDayNum = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDayNum + 3);
  const week = 1 + Math.round((date.getTime() - firstThursday.getTime()) / (7 * 24 * 3600 * 1000));
  return { year: date.getUTCFullYear(), week };
}

/** Count of orders per hour of day (0–23). */
export function ordersByHour(rows: DeliveryStatRow[]): { label: string; orders: number }[] {
  const buckets = Array(24).fill(0);
  for (const r of rows) {
    if (!r.created_at) continue;
    const d = new Date(r.created_at);
    if (Number.isNaN(d.getTime())) continue;
    buckets[d.getHours()] += 1;
  }
  // Show a sensible window (09:00–23:00) where deliveries actually happen.
  const slots = Array.from({ length: 15 }, (_, i) => i + 9); // 9..23
  return slots.map((h) => ({ label: `${String(h).padStart(2, "0")}`, orders: buckets[h] }));
}

/** Count of orders per weekday (Mon–Sun). */
export function ordersByWeekday(rows: DeliveryStatRow[]): { label: string; orders: number }[] {
  const labels = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
  const buckets = Array(7).fill(0);
  for (const r of rows) {
    if (!r.created_at) continue;
    const d = new Date(r.created_at);
    if (Number.isNaN(d.getTime())) continue;
    buckets[(d.getDay() + 6) % 7] += 1; // Mon=0 … Sun=6
  }
  return labels.map((label, i) => ({ label, orders: buckets[i] }));
}

/**
 * Order-count + revenue time series at the given granularity, covering the last
 * 12 months up to `now`. Grouped by created_at (the order day).
 */
export function buildDeliverySeries(rows: DeliveryStatRow[], granularity: Granularity, now = new Date()): TimePoint[] {
  const ordersByKey = new Map<string, number>();
  const revenueByKey = new Map<string, number>();

  const keyOf = (d: Date): string => {
    if (granularity === "day") {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }
    if (granularity === "week") {
      const { year, week } = isoWeek(d);
      return `${year}-W${String(week).padStart(2, "0")}`;
    }
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  };

  for (const row of rows) {
    if (!row.created_at) continue;
    const d = new Date(row.created_at);
    if (Number.isNaN(d.getTime())) continue;
    const k = keyOf(d);
    ordersByKey.set(k, (ordersByKey.get(k) ?? 0) + 1);
    revenueByKey.set(k, (revenueByKey.get(k) ?? 0) + parseTotal(row.total));
  }

  const points: TimePoint[] = [];
  const start = new Date(now);
  start.setFullYear(start.getFullYear() - 1);

  const labelDay = (d: Date) => `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`;
  const labelMonth = (d: Date) => d.toLocaleDateString("de-DE", { month: "short", year: "2-digit" });

  if (granularity === "day") {
    const cur = new Date(start);
    while (cur <= now) {
      const k = keyOf(cur);
      points.push({ key: k, label: labelDay(cur), orders: ordersByKey.get(k) ?? 0, revenue: Math.round(revenueByKey.get(k) ?? 0) });
      cur.setDate(cur.getDate() + 1);
    }
  } else if (granularity === "week") {
    const cur = new Date(start);
    cur.setDate(cur.getDate() - ((cur.getDay() + 6) % 7));
    while (cur <= now) {
      const k = keyOf(cur);
      const { week } = isoWeek(cur);
      points.push({ key: k, label: `KW${week}`, orders: ordersByKey.get(k) ?? 0, revenue: Math.round(revenueByKey.get(k) ?? 0) });
      cur.setDate(cur.getDate() + 7);
    }
  } else {
    const cur = new Date(start.getFullYear(), start.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 1);
    while (cur <= end) {
      const k = keyOf(cur);
      points.push({ key: k, label: labelMonth(cur), orders: ordersByKey.get(k) ?? 0, revenue: Math.round(revenueByKey.get(k) ?? 0) });
      cur.setMonth(cur.getMonth() + 1);
    }
  }

  return points;
}

/** Average order value across all rows (0 when no rows). */
export function averageOrderValue(rows: DeliveryStatRow[]): number {
  const totals = rows.map((r) => parseTotal(r.total)).filter((n) => n > 0);
  if (totals.length === 0) return 0;
  return totals.reduce((a, b) => a + b, 0) / totals.length;
}
