import { describe, it, expect } from "vitest";
import {
  formatDate,
  formatBytes,
  STATUS_CONFIG,
  CATEGORY_LABELS,
  CATEGORY_OPTIONS,
  STATUS_OPTIONS,
} from "@/pages/admin/SupportAdminTab.logic";

// ─── formatDate ───────────────────────────────────────────────

describe("formatDate (admin)", () => {
  it("includes the year for a valid ISO string", () => {
    expect(formatDate("2024-06-10T08:00:00Z")).toContain("2024");
  });

  it("includes the day number", () => {
    expect(formatDate("2024-06-10T08:00:00Z")).toContain("10");
  });

  it("returns a non-empty string", () => {
    expect(formatDate("2023-01-01T00:00:00Z").length).toBeGreaterThan(0);
  });

  it("handles a January date", () => {
    expect(formatDate("2025-01-31T12:00:00Z")).toContain("2025");
  });

  it("handles a December date", () => {
    expect(formatDate("2024-12-25T00:00:00Z")).toContain("2024");
  });
});

// ─── formatBytes ──────────────────────────────────────────────

describe("formatBytes (admin)", () => {
  it("formats 0 as '0 B'", () => {
    expect(formatBytes(0)).toBe("0 B");
  });

  it("formats 500 bytes as '500 B'", () => {
    expect(formatBytes(500)).toBe("500 B");
  });

  it("formats 1023 bytes as '1023 B'", () => {
    expect(formatBytes(1023)).toBe("1023 B");
  });

  it("formats 1024 bytes as '1.0 KB'", () => {
    expect(formatBytes(1024)).toBe("1.0 KB");
  });

  it("formats 1536 bytes as '1.5 KB'", () => {
    expect(formatBytes(1536)).toBe("1.5 KB");
  });

  it("formats 1 048 576 bytes (1 MB) as '1.0 MB'", () => {
    expect(formatBytes(1024 * 1024)).toBe("1.0 MB");
  });

  it("formats 2.5 MB correctly", () => {
    expect(formatBytes(2.5 * 1024 * 1024)).toBe("2.5 MB");
  });

  it("formats 10 MB correctly", () => {
    expect(formatBytes(10 * 1024 * 1024)).toBe("10.0 MB");
  });
});

// ─── STATUS_CONFIG ────────────────────────────────────────────

describe("STATUS_CONFIG (admin)", () => {
  it("defines 'offen' with blue styling", () => {
    expect(STATUS_CONFIG.offen.cls).toContain("blue");
  });

  it("defines 'in_bearbeitung' with amber styling", () => {
    expect(STATUS_CONFIG.in_bearbeitung.cls).toContain("amber");
  });

  it("defines 'erledigt' with green styling", () => {
    expect(STATUS_CONFIG.erledigt.cls).toContain("green");
  });

  it("every status has a non-empty label", () => {
    (["offen", "in_bearbeitung", "erledigt"] as const).forEach((s) => {
      expect(STATUS_CONFIG[s].label.length).toBeGreaterThan(0);
    });
  });

  it("every status has a defined icon", () => {
    Object.values(STATUS_CONFIG).forEach((cfg) => {
      expect(cfg.icon).toBeDefined();
    });
  });

  it("covers all three ticket statuses", () => {
    expect(Object.keys(STATUS_CONFIG)).toHaveLength(3);
  });

  it("'offen' label is 'Offen'", () => {
    expect(STATUS_CONFIG.offen.label).toBe("Offen");
  });

  it("'erledigt' label is 'Erledigt'", () => {
    expect(STATUS_CONFIG.erledigt.label).toBe("Erledigt");
  });
});

// ─── CATEGORY_LABELS ──────────────────────────────────────────

describe("CATEGORY_LABELS (admin)", () => {
  it("maps 'design' to 'Design'", () => {
    expect(CATEGORY_LABELS.design).toBe("Design");
  });

  it("maps 'features' to 'Features'", () => {
    expect(CATEGORY_LABELS.features).toBe("Features");
  });

  it("maps 'datenschutz' to a non-empty string", () => {
    expect(CATEGORY_LABELS.datenschutz.length).toBeGreaterThan(0);
  });

  it("maps 'bugs' to 'Bugs'", () => {
    expect(CATEGORY_LABELS.bugs).toBe("Bugs");
  });

  it("maps 'technisch' to a longer human label", () => {
    expect(CATEGORY_LABELS.technisch.length).toBeGreaterThan(5);
  });

  it("maps 'sonstiges' to a non-empty string", () => {
    expect(CATEGORY_LABELS.sonstiges.length).toBeGreaterThan(0);
  });

  it("covers all 6 categories", () => {
    expect(Object.keys(CATEGORY_LABELS)).toHaveLength(6);
  });

  it("has no undefined values", () => {
    Object.values(CATEGORY_LABELS).forEach((v) => {
      expect(v).toBeDefined();
    });
  });
});

// ─── CATEGORY_OPTIONS ─────────────────────────────────────────

describe("CATEGORY_OPTIONS", () => {
  it("has 'all' as first option", () => {
    expect(CATEGORY_OPTIONS[0].value).toBe("all");
  });

  it("contains 7 entries (all + 6 categories)", () => {
    expect(CATEGORY_OPTIONS).toHaveLength(7);
  });

  it("every option has a non-empty label", () => {
    CATEGORY_OPTIONS.forEach((o) => {
      expect(o.label.length).toBeGreaterThan(0);
    });
  });

  it("every option has a non-empty value", () => {
    CATEGORY_OPTIONS.forEach((o) => {
      expect(o.value.length).toBeGreaterThan(0);
    });
  });

  it("includes 'bugs' as a value", () => {
    const values = CATEGORY_OPTIONS.map((o) => o.value);
    expect(values).toContain("bugs");
  });

  it("includes 'design' as a value", () => {
    const values = CATEGORY_OPTIONS.map((o) => o.value);
    expect(values).toContain("design");
  });

  it("has no duplicate values", () => {
    const values = CATEGORY_OPTIONS.map((o) => o.value);
    expect(new Set(values).size).toBe(values.length);
  });
});

// ─── STATUS_OPTIONS ───────────────────────────────────────────

describe("STATUS_OPTIONS", () => {
  it("has 'all' as first option", () => {
    expect(STATUS_OPTIONS[0].value).toBe("all");
  });

  it("contains 4 entries (all + 3 statuses)", () => {
    expect(STATUS_OPTIONS).toHaveLength(4);
  });

  it("includes 'offen' as a value", () => {
    const values = STATUS_OPTIONS.map((o) => o.value);
    expect(values).toContain("offen");
  });

  it("includes 'in_bearbeitung' as a value", () => {
    const values = STATUS_OPTIONS.map((o) => o.value);
    expect(values).toContain("in_bearbeitung");
  });

  it("includes 'erledigt' as a value", () => {
    const values = STATUS_OPTIONS.map((o) => o.value);
    expect(values).toContain("erledigt");
  });

  it("every option has a non-empty label", () => {
    STATUS_OPTIONS.forEach((o) => {
      expect(o.label.length).toBeGreaterThan(0);
    });
  });

  it("has no duplicate values", () => {
    const values = STATUS_OPTIONS.map((o) => o.value);
    expect(new Set(values).size).toBe(values.length);
  });
});

// ─── Type shapes ──────────────────────────────────────────────

describe("Ticket type shape", () => {
  it("status values are exactly the three expected", () => {
    const statuses = STATUS_OPTIONS.map((o) => o.value).filter((v) => v !== "all");
    expect(statuses).toEqual(["offen", "in_bearbeitung", "erledigt"]);
  });

  it("category values match CATEGORY_LABELS keys", () => {
    const fromOptions = CATEGORY_OPTIONS
      .map((o) => o.value)
      .filter((v) => v !== "all")
      .sort();
    const fromLabels = Object.keys(CATEGORY_LABELS).sort();
    expect(fromOptions).toEqual(fromLabels);
  });
});

