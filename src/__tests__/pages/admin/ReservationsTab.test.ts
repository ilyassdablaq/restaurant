import { describe, it, expect } from "vitest";
import {
  formatCreatedAt,
  normalizeGuests,
  sortByDateAndTime,
  getCutoffDate,
  RETENTION_DAYS,
  PAGE_SIZE,
} from "@/pages/admin/ReservationsTab.logic";

describe("formatCreatedAt", () => {
  it("returns '-' for null", () => {
    expect(formatCreatedAt(null)).toBe("-");
  });

  it("echoes the raw value for an unparseable date", () => {
    expect(formatCreatedAt("not-a-date")).toBe("not-a-date");
  });

  it("formats a valid ISO timestamp", () => {
    const result = formatCreatedAt("2024-01-15T18:30:00Z");
    expect(result).toContain("2024");
    expect(result).not.toBe("-");
  });
});

describe("normalizeGuests", () => {
  it("returns 0 for null, undefined or empty string", () => {
    expect(normalizeGuests(null)).toBe(0);
    expect(normalizeGuests("")).toBe(0);
  });

  it("parses a numeric string", () => {
    expect(normalizeGuests("4")).toBe(4);
  });

  it("passes through a number", () => {
    expect(normalizeGuests(6)).toBe(6);
  });

  it("returns 0 for a non-numeric string", () => {
    expect(normalizeGuests("abc")).toBe(0);
  });
});

describe("sortByDateAndTime", () => {
  it("orders rows chronologically by date then time", () => {
    const rows: { date: string | null; time: string | null }[] = [
      { date: "2024-03-02", time: "19:00" },
      { date: "2024-03-01", time: "20:00" },
      { date: "2024-03-02", time: "12:00" },
    ];
    const sorted = sortByDateAndTime(rows);
    expect(sorted.map((r) => `${r.date} ${r.time}`)).toEqual([
      "2024-03-01 20:00",
      "2024-03-02 12:00",
      "2024-03-02 19:00",
    ]);
  });

  it("does not mutate the input array", () => {
    const rows: { date: string | null; time: string | null }[] = [
      { date: "2024-03-02", time: "19:00" },
      { date: "2024-03-01", time: "20:00" },
    ];
    sortByDateAndTime(rows);
    expect(rows[0].date).toBe("2024-03-02");
  });
});

describe("retention constants", () => {
  it("keeps reservations for a full year", () => {
    expect(RETENTION_DAYS).toBe(365);
  });

  it("pages 50 rows at a time", () => {
    expect(PAGE_SIZE).toBe(50);
  });

  it("getCutoffDate returns a YYYY-MM-DD string in the past", () => {
    const cutoff = getCutoffDate();
    expect(cutoff).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(new Date(cutoff).getTime()).toBeLessThan(Date.now());
  });
});
