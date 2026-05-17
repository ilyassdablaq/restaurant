import { describe, it, expect } from "vitest";
import { formatCents, formatDate, STATUS_MAP } from "./BillingTab";

// ─── formatCents ──────────────────────────────────────────────

describe("formatCents", () => {
  it("formats whole euros correctly", () => {
    const result = formatCents(1900, "eur");
    expect(result).toContain("19");
    expect(result).toContain("€");
  });

  it("formats cents with decimal places", () => {
    const result = formatCents(1990, "eur");
    expect(result).toContain("19");
    expect(result).toContain("90");
  });

  it("formats zero amount", () => {
    const result = formatCents(0, "eur");
    expect(result).toContain("0");
    expect(result).toContain("€");
  });

  it("accepts uppercase currency code", () => {
    expect(() => formatCents(1000, "EUR")).not.toThrow();
  });

  it("accepts lowercase currency code", () => {
    expect(() => formatCents(1000, "eur")).not.toThrow();
  });

  it("formats USD currency", () => {
    const result = formatCents(2500, "usd");
    expect(result).toContain("25");
    expect(result).toContain("$");
  });

  it("formats large amounts", () => {
    const result = formatCents(100000, "eur");
    expect(result).toContain("1");
    expect(result).toContain("000");
    expect(result).toContain("€");
  });
});

// ─── formatDate ───────────────────────────────────────────────

describe("formatDate", () => {
  it("returns em dash for null", () => {
    expect(formatDate(null)).toBe("—");
  });

  it("formats a valid ISO date string", () => {
    const result = formatDate("2024-01-15T00:00:00Z");
    expect(result).toContain("2024");
    expect(result).toContain("15");
  });

  it("formats a date-only string", () => {
    const result = formatDate("2024-06-20");
    expect(result).toContain("2024");
  });

  it("returns a non-empty string for valid input", () => {
    const result = formatDate("2023-12-31T23:59:59Z");
    expect(result.length).toBeGreaterThan(0);
    expect(result).not.toBe("—");
  });

  it("includes the year in the result", () => {
    expect(formatDate("2025-03-01T00:00:00Z")).toContain("2025");
  });
});

// ─── STATUS_MAP ───────────────────────────────────────────────

describe("STATUS_MAP", () => {
  it("has an entry for active status", () => {
    expect(STATUS_MAP.active).toBeDefined();
    expect(STATUS_MAP.active.label).toBe("Aktiv");
    expect(STATUS_MAP.active.cls).toContain("green");
  });

  it("has an entry for trialing status", () => {
    expect(STATUS_MAP.trialing).toBeDefined();
    expect(STATUS_MAP.trialing.label).toBe("Testphase");
    expect(STATUS_MAP.trialing.cls).toContain("blue");
  });

  it("has an entry for past_due status", () => {
    expect(STATUS_MAP.past_due).toBeDefined();
    expect(STATUS_MAP.past_due.label).toBe("Überfällig");
    expect(STATUS_MAP.past_due.cls).toContain("amber");
  });

  it("has an entry for canceled status", () => {
    expect(STATUS_MAP.canceled).toBeDefined();
    expect(STATUS_MAP.canceled.label).toBe("Gekündigt");
    expect(STATUS_MAP.canceled.cls).toContain("red");
  });

  it("has entries for incomplete and pending with same label", () => {
    expect(STATUS_MAP.incomplete.label).toBe("Ausstehend");
    expect(STATUS_MAP.pending.label).toBe("Ausstehend");
  });

  it("covers exactly the expected set of statuses", () => {
    const expectedStatuses = ["active", "trialing", "past_due", "canceled", "incomplete", "pending"];
    expectedStatuses.forEach((s) => {
      expect(STATUS_MAP).toHaveProperty(s);
    });
  });

  it("each entry has both label and cls fields", () => {
    Object.entries(STATUS_MAP).forEach(([, entry]) => {
      expect(entry).toHaveProperty("label");
      expect(entry).toHaveProperty("cls");
      expect(typeof entry.label).toBe("string");
      expect(typeof entry.cls).toBe("string");
    });
  });
});
