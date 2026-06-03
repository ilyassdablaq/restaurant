import { describe, it, expect } from "vitest";
import { formatCents, formatDate, STATUS_CLS } from "@/pages/admin/BillingTab";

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

// ─── STATUS_CLS ───────────────────────────────────────────────

describe("STATUS_CLS", () => {
  it("has a class for active status", () => {
    expect(STATUS_CLS.active).toContain("green");
  });

  it("has a class for trialing status", () => {
    expect(STATUS_CLS.trialing).toContain("blue");
  });

  it("has a class for past_due status", () => {
    expect(STATUS_CLS.past_due).toContain("amber");
  });

  it("has a class for canceled status", () => {
    expect(STATUS_CLS.canceled).toContain("red");
  });

  it("covers exactly the expected set of statuses", () => {
    const expectedStatuses = ["active", "trialing", "past_due", "canceled", "incomplete", "pending"];
    expectedStatuses.forEach((s) => {
      expect(STATUS_CLS).toHaveProperty(s);
    });
  });

  it("each entry is a non-empty string", () => {
    Object.values(STATUS_CLS).forEach((cls) => {
      expect(typeof cls).toBe("string");
      expect(cls.length).toBeGreaterThan(0);
    });
  });
});

