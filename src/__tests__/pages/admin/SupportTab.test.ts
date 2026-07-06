import { describe, it, expect } from "vitest";
import {
  formatDate,
  formatBytes,
  MAX_FILE_SIZE,
  ALLOWED_TYPES,
  CATEGORIES,
  STATUS_CONFIG,
  CATEGORY_LABEL_KEYS,
} from "@/pages/admin/SupportTab.logic";

// ─── formatDate ───────────────────────────────────────────────

describe("formatDate", () => {
  it("includes the year for a valid ISO string", () => {
    expect(formatDate("2024-03-15T10:30:00Z")).toContain("2024");
  });

  it("includes the day for a valid ISO string", () => {
    expect(formatDate("2024-03-15T10:30:00Z")).toContain("15");
  });

  it("returns a non-empty string for any valid date", () => {
    const result = formatDate("2023-12-31T23:59:59Z");
    expect(result.length).toBeGreaterThan(0);
  });

  it("includes the year 2025 for a 2025 date", () => {
    expect(formatDate("2025-01-01T00:00:00Z")).toContain("2025");
  });

  it("includes the hour digits for a midday timestamp", () => {
    const result = formatDate("2024-06-01T12:00:00Z");
    expect(result).toMatch(/1[0-4]/);
  });
});

// ─── formatBytes ──────────────────────────────────────────────

describe("formatBytes", () => {
  it("formats sub-kilobyte values as bytes", () => {
    expect(formatBytes(512)).toBe("512 B");
  });

  it("formats exactly 1023 bytes as B", () => {
    expect(formatBytes(1023)).toBe("1023 B");
  });

  it("formats 1024 bytes as KB", () => {
    expect(formatBytes(1024)).toBe("1.0 KB");
  });

  it("formats 2048 bytes as 2.0 KB", () => {
    expect(formatBytes(2048)).toBe("2.0 KB");
  });

  it("formats 1 048 576 bytes as 1.0 MB", () => {
    expect(formatBytes(1024 * 1024)).toBe("1.0 MB");
  });

  it("formats 5.5 MB correctly", () => {
    expect(formatBytes(5.5 * 1024 * 1024)).toBe("5.5 MB");
  });

  it("formats 0 bytes as '0 B'", () => {
    expect(formatBytes(0)).toBe("0 B");
  });

  it("formats MAX_FILE_SIZE (10 MB) as 10.0 MB", () => {
    expect(formatBytes(MAX_FILE_SIZE)).toBe("10.0 MB");
  });
});

// ─── MAX_FILE_SIZE ────────────────────────────────────────────

describe("MAX_FILE_SIZE", () => {
  it("is exactly 10 MB", () => {
    expect(MAX_FILE_SIZE).toBe(10 * 1024 * 1024);
  });

  it("is a positive integer", () => {
    expect(MAX_FILE_SIZE).toBeGreaterThan(0);
    expect(Number.isInteger(MAX_FILE_SIZE)).toBe(true);
  });
});

// ─── ALLOWED_TYPES ────────────────────────────────────────────

describe("ALLOWED_TYPES", () => {
  it("includes image/jpeg", () => {
    expect(ALLOWED_TYPES).toContain("image/jpeg");
  });

  it("includes image/png", () => {
    expect(ALLOWED_TYPES).toContain("image/png");
  });

  it("includes application/pdf", () => {
    expect(ALLOWED_TYPES).toContain("application/pdf");
  });

  it("includes text/plain", () => {
    expect(ALLOWED_TYPES).toContain("text/plain");
  });

  it("includes image/webp", () => {
    expect(ALLOWED_TYPES).toContain("image/webp");
  });

  it("does not include potentially dangerous types", () => {
    expect(ALLOWED_TYPES).not.toContain("application/javascript");
    expect(ALLOWED_TYPES).not.toContain("text/html");
    expect(ALLOWED_TYPES).not.toContain("application/x-sh");
  });

  it("has at least 5 entries", () => {
    expect(ALLOWED_TYPES.length).toBeGreaterThanOrEqual(5);
  });
});

// ─── CATEGORIES ───────────────────────────────────────────────

describe("CATEGORIES", () => {
  const values = CATEGORIES.map((c) => c.value);
  const labelKeys = CATEGORIES.map((c) => c.labelKey);

  it("contains exactly 6 entries", () => {
    expect(CATEGORIES).toHaveLength(6);
  });

  it("includes 'design' category", () => {
    expect(values).toContain("design");
  });

  it("includes 'features' category", () => {
    expect(values).toContain("features");
  });

  it("includes 'datenschutz' category", () => {
    expect(values).toContain("datenschutz");
  });

  it("includes 'bugs' category", () => {
    expect(values).toContain("bugs");
  });

  it("includes 'technisch' category", () => {
    expect(values).toContain("technisch");
  });

  it("includes 'sonstiges' category", () => {
    expect(values).toContain("sonstiges");
  });

  it("every entry has a non-empty labelKey", () => {
    labelKeys.forEach((labelKey) => {
      expect(labelKey.length).toBeGreaterThan(0);
    });
  });

  it("every entry has a non-empty value", () => {
    values.forEach((value) => {
      expect(value.length).toBeGreaterThan(0);
    });
  });

  it("has no duplicate values", () => {
    const unique = new Set(values);
    expect(unique.size).toBe(values.length);
  });
});

// ─── STATUS_CONFIG ────────────────────────────────────────────

describe("STATUS_CONFIG", () => {
  it("has entry for 'offen'", () => {
    expect(STATUS_CONFIG).toHaveProperty("offen");
  });

  it("has entry for 'in_bearbeitung'", () => {
    expect(STATUS_CONFIG).toHaveProperty("in_bearbeitung");
  });

  it("has entry for 'erledigt'", () => {
    expect(STATUS_CONFIG).toHaveProperty("erledigt");
  });

  it("'offen' labelKey is non-empty string", () => {
    expect(STATUS_CONFIG.offen.labelKey.length).toBeGreaterThan(0);
  });

  it("'in_bearbeitung' cls contains amber", () => {
    expect(STATUS_CONFIG.in_bearbeitung.cls).toContain("amber");
  });

  it("'erledigt' cls contains green", () => {
    expect(STATUS_CONFIG.erledigt.cls).toContain("green");
  });

  it("'offen' cls contains blue", () => {
    expect(STATUS_CONFIG.offen.cls).toContain("blue");
  });

  it("every entry has a defined icon", () => {
    Object.values(STATUS_CONFIG).forEach((cfg) => {
      expect(cfg.icon).toBeDefined();
    });
  });

  it("covers all three statuses", () => {
    const keys = Object.keys(STATUS_CONFIG);
    expect(keys).toContain("offen");
    expect(keys).toContain("in_bearbeitung");
    expect(keys).toContain("erledigt");
    expect(keys).toHaveLength(3);
  });
});

// ─── CATEGORY_LABEL_KEYS ──────────────────────────────────────

describe("CATEGORY_LABEL_KEYS", () => {
  it("maps 'design' to its i18n key", () => {
    expect(CATEGORY_LABEL_KEYS.design).toBe("admin.support_category_design");
  });

  it("maps 'bugs' to its i18n key", () => {
    expect(CATEGORY_LABEL_KEYS.bugs).toBe("admin.support_category_bugs");
  });

  it("maps 'technisch' to a human-readable i18n key", () => {
    expect(CATEGORY_LABEL_KEYS.technisch.length).toBeGreaterThan(5);
  });

  it("maps 'datenschutz' to a non-empty i18n key", () => {
    expect(CATEGORY_LABEL_KEYS.datenschutz.length).toBeGreaterThan(0);
  });

  it("covers all 6 categories", () => {
    const keys = Object.keys(CATEGORY_LABEL_KEYS);
    expect(keys).toHaveLength(6);
  });
});

