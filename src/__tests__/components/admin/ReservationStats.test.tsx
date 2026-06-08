import { describe, it, expect } from "vitest";
import { buildTimeSeries, type Granularity } from "@/components/admin/reservationStats.utils";

// Fixed "now" so the trailing-12-months axis is deterministic.
const NOW = new Date("2026-06-15T12:00:00");

function sum(series: { guests: number; bookings: number }[]) {
  return series.reduce(
    (acc, p) => ({ guests: acc.guests + p.guests, bookings: acc.bookings + p.bookings }),
    { guests: 0, bookings: 0 },
  );
}

describe("buildTimeSeries", () => {
  it("returns an empty-but-continuous axis when there are no rows", () => {
    const monthly = buildTimeSeries([], "month", NOW);
    // 12 trailing months + current month = 13 buckets
    expect(monthly).toHaveLength(13);
    expect(sum(monthly)).toEqual({ guests: 0, bookings: 0 });
  });

  it("aggregates guests and bookings into the correct month bucket", () => {
    const rows = [
      { date: "2026-06-01", time: "19:00", guests: 4 },
      { date: "2026-06-10", time: "20:00", guests: 2 },
      { date: "2026-05-15", time: "18:00", guests: 3 },
    ];
    const monthly = buildTimeSeries(rows, "month", NOW);
    const june = monthly.find((p) => p.key === "2026-06")!;
    const may = monthly.find((p) => p.key === "2026-05")!;
    expect(june).toMatchObject({ guests: 6, bookings: 2 });
    expect(may).toMatchObject({ guests: 3, bookings: 1 });
  });

  it("sums guests as numbers even when stored as strings", () => {
    const rows = [
      { date: "2026-06-01", time: "19:00", guests: "4" },
      { date: "2026-06-02", time: "19:00", guests: "6" },
    ];
    const june = buildTimeSeries(rows, "month", NOW).find((p) => p.key === "2026-06")!;
    expect(june.guests).toBe(10);
    expect(june.bookings).toBe(2);
  });

  it("groups by ISO week when granularity is 'week'", () => {
    const rows = [
      { date: "2026-06-08", time: "19:00", guests: 2 }, // Mon
      { date: "2026-06-10", time: "19:00", guests: 3 }, // Wed, same week
      { date: "2026-06-15", time: "19:00", guests: 5 }, // next week
    ];
    const weekly = buildTimeSeries(rows, "week", NOW);
    const totals = sum(weekly);
    expect(totals).toEqual({ guests: 10, bookings: 3 });
    // The two same-week rows must land in one bucket of 5 guests / 2 bookings.
    const bucketWith5 = weekly.find((p) => p.guests === 5 && p.bookings === 2);
    expect(bucketWith5).toBeTruthy();
  });

  it("produces a daily bucket per day across ~366 days", () => {
    const daily = buildTimeSeries([], "day", NOW);
    // Trailing year inclusive — 366 or 367 depending on leap boundaries.
    expect(daily.length).toBeGreaterThanOrEqual(365);
    expect(daily.length).toBeLessThanOrEqual(367);
  });

  it("ignores rows without a date or with an invalid date", () => {
    const rows = [
      { date: null, time: "19:00", guests: 4 },
      { date: "not-a-date", time: "19:00", guests: 4 },
      { date: "2026-06-01", time: "19:00", guests: 4 },
    ];
    const totals = sum(buildTimeSeries(rows, "month", NOW));
    expect(totals).toEqual({ guests: 4, bookings: 1 });
  });

  it("keeps buckets in chronological order for every granularity", () => {
    const grans: Granularity[] = ["day", "week", "month"];
    for (const g of grans) {
      const series = buildTimeSeries([], g, NOW);
      const keys = series.map((p) => p.key);
      const sorted = [...keys].sort();
      expect(keys).toEqual(sorted);
    }
  });
});
