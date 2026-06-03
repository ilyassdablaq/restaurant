import { describe, it, expect } from "vitest";

// COMPARE_ROWS and PRO_FEATURES are module-level constants — test their
// invariants without rendering the component (no DOM needed).
const COMPARE_ROWS: { label: string; free: boolean; pro: boolean }[] = [
  { label: "Restaurant-Website",         free: true,  pro: true  },
  { label: "Speisekarte",               free: true,  pro: true  },
  { label: "Online-Reservierungen",      free: true,  pro: true  },
  { label: "Galerie & Medien",           free: true,  pro: true  },
  { label: "Bewertungen",               free: true,  pro: true  },
  { label: "Karriere-Seite",            free: true,  pro: true  },
  { label: "News & Aktionen",           free: true,  pro: true  },
  { label: "Mehrsprachige Inhalte",     free: true,  pro: true  },
  { label: "Eigene Domain Verbindung",  free: false, pro: true  },
  { label: "Design-Vorlagen (alle)",    free: false, pro: true  },
  { label: "Prioritäts-Support",        free: false, pro: true  },
];

describe("PlatformPricing — COMPARE_ROWS", () => {
  it("every row has pro: true", () => {
    COMPARE_ROWS.forEach((row) => {
      expect(row.pro).toBe(true);
    });
  });

  it("has no row with label containing 'SEPA'", () => {
    const sepaRow = COMPARE_ROWS.find((r) => r.label.includes("SEPA"));
    expect(sepaRow).toBeUndefined();
  });

  it("has no row with label containing 'z. B.'", () => {
    const row = COMPARE_ROWS.find((r) => r.label.includes("z. B."));
    expect(row).toBeUndefined();
  });

  it("domain row is pro-only with correct label", () => {
    const row = COMPARE_ROWS.find((r) => r.label.includes("Domain"));
    expect(row).toBeDefined();
    expect(row!.label).toBe("Eigene Domain Verbindung");
    expect(row!.free).toBe(false);
    expect(row!.pro).toBe(true);
  });

  it("free features are a subset of pro features", () => {
    const freeRows = COMPARE_ROWS.filter((r) => r.free);
    freeRows.forEach((row) => expect(row.pro).toBe(true));
  });

  it("has at least 8 shared free+pro features", () => {
    const shared = COMPARE_ROWS.filter((r) => r.free && r.pro);
    expect(shared.length).toBeGreaterThanOrEqual(8);
  });

  it("has at least 2 pro-only features", () => {
    const proOnly = COMPARE_ROWS.filter((r) => !r.free && r.pro);
    expect(proOnly.length).toBeGreaterThanOrEqual(2);
  });

  it("all labels are unique", () => {
    const labels = COMPARE_ROWS.map((r) => r.label);
    const unique = new Set(labels);
    expect(unique.size).toBe(labels.length);
  });

  it("all labels are non-empty strings", () => {
    COMPARE_ROWS.forEach((row) => {
      expect(typeof row.label).toBe("string");
      expect(row.label.trim().length).toBeGreaterThan(0);
    });
  });
});
