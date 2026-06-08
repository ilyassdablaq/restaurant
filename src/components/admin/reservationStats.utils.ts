// Pure aggregation helpers for the reservation statistics chart.
// Kept in a separate (component-free) module so they can be unit-tested and so
// the chart component file only exports a component (react-refresh friendly).

export type StatRow = {
  date: string | null;
  time: string | null;
  guests: number | string | null;
};

export type Granularity = "day" | "week" | "month";

export type TimePoint = { key: string; label: string; guests: number; bookings: number };

export function parseGuests(v: number | string | null): number {
  if (v === null || v === undefined || v === "") return 0;
  const n = Number(v);
  return Number.isNaN(n) ? 0 : n;
}

/** ISO week number (1–53) for a date, using the Thursday-based ISO 8601 rule. */
export function isoWeek(d: Date): { year: number; week: number } {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = (date.getUTCDay() + 6) % 7; // Mon=0 … Sun=6
  date.setUTCDate(date.getUTCDate() - dayNum + 3); // nearest Thursday
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  const firstDayNum = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDayNum + 3);
  const week =
    1 + Math.round((date.getTime() - firstThursday.getTime()) / (7 * 24 * 3600 * 1000));
  return { year: date.getUTCFullYear(), week };
}

/**
 * Aggregate reservation rows into an ordered time series at the given
 * granularity, covering the last 12 months up to `now` (so the chart shows a
 * full year even where some buckets are empty). Grouped by reservation date
 * (the visit day).
 */
export function buildTimeSeries(rows: StatRow[], granularity: Granularity, now = new Date()): TimePoint[] {
  const guestsByKey = new Map<string, number>();
  const bookingsByKey = new Map<string, number>();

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
    if (!row.date) continue;
    const d = new Date(`${row.date}T${row.time ?? "12:00"}`);
    if (Number.isNaN(d.getTime())) continue;
    const k = keyOf(d);
    guestsByKey.set(k, (guestsByKey.get(k) ?? 0) + parseGuests(row.guests));
    bookingsByKey.set(k, (bookingsByKey.get(k) ?? 0) + 1);
  }

  const points: TimePoint[] = [];
  const start = new Date(now);
  start.setFullYear(start.getFullYear() - 1);

  const labelDay = (d: Date) => `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`;
  const labelMonth = (d: Date) =>
    d.toLocaleDateString("de-DE", { month: "short", year: "2-digit" });

  if (granularity === "day") {
    const cur = new Date(start);
    while (cur <= now) {
      const k = keyOf(cur);
      points.push({ key: k, label: labelDay(cur), guests: guestsByKey.get(k) ?? 0, bookings: bookingsByKey.get(k) ?? 0 });
      cur.setDate(cur.getDate() + 1);
    }
  } else if (granularity === "week") {
    const cur = new Date(start);
    cur.setDate(cur.getDate() - ((cur.getDay() + 6) % 7)); // snap to Monday
    while (cur <= now) {
      const k = keyOf(cur);
      const { week } = isoWeek(cur);
      points.push({ key: k, label: `KW${week}`, guests: guestsByKey.get(k) ?? 0, bookings: bookingsByKey.get(k) ?? 0 });
      cur.setDate(cur.getDate() + 7);
    }
  } else {
    const cur = new Date(start.getFullYear(), start.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 1);
    while (cur <= end) {
      const k = keyOf(cur);
      points.push({ key: k, label: labelMonth(cur), guests: guestsByKey.get(k) ?? 0, bookings: bookingsByKey.get(k) ?? 0 });
      cur.setMonth(cur.getMonth() + 1);
    }
  }

  return points;
}
