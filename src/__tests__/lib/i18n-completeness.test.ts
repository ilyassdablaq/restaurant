import { describe, it, expect } from "vitest";
import de from "@/i18n/locales/de.json";
import en from "@/i18n/locales/en.json";
import fr from "@/i18n/locales/fr.json";
import ar from "@/i18n/locales/ar.json";
import es from "@/i18n/locales/es.json";
import it_ from "@/i18n/locales/it.json";

type LocaleFile = Record<string, Record<string, string>>;

const locales: Record<string, LocaleFile> = { de, en, fr, ar, es, it: it_ };

function adminKey(file: LocaleFile, k: string): string | undefined {
  return file["admin"]?.[k];
}

function platformKey(file: LocaleFile, k: string): string | undefined {
  return file["platform_pages"]?.[k];
}

function popupKey(file: LocaleFile, k: string): string | undefined {
  return file["popup"]?.[k];
}

// ─── Billing keys added in the SEPA + invoices session ────────

describe("i18n — admin.billing_upgrade_stripe (all locales)", () => {
  it("de: defined and non-empty", () => { const v = adminKey(de, "billing_upgrade_stripe"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("en: defined and non-empty", () => { const v = adminKey(en, "billing_upgrade_stripe"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("fr: defined and non-empty", () => { const v = adminKey(fr, "billing_upgrade_stripe"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("ar: defined and non-empty", () => { const v = adminKey(ar, "billing_upgrade_stripe"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("es: defined and non-empty", () => { const v = adminKey(es, "billing_upgrade_stripe"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("it: defined and non-empty", () => { const v = adminKey(it_, "billing_upgrade_stripe"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
});

describe("i18n — admin.billing_sepa_hint (all locales)", () => {
  it("de: defined and non-empty", () => { const v = adminKey(de, "billing_sepa_hint"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("en: defined and non-empty", () => { const v = adminKey(en, "billing_sepa_hint"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("fr: defined and non-empty", () => { const v = adminKey(fr, "billing_sepa_hint"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("ar: defined and non-empty", () => { const v = adminKey(ar, "billing_sepa_hint"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("es: defined and non-empty", () => { const v = adminKey(es, "billing_sepa_hint"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("it: defined and non-empty", () => { const v = adminKey(it_, "billing_sepa_hint"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
});

describe("i18n — admin.billing_no_invoices (all locales)", () => {
  it("de: defined and non-empty", () => { const v = adminKey(de, "billing_no_invoices"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("en: defined and non-empty", () => { const v = adminKey(en, "billing_no_invoices"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("fr: defined and non-empty", () => { const v = adminKey(fr, "billing_no_invoices"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("ar: defined and non-empty", () => { const v = adminKey(ar, "billing_no_invoices"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("es: defined and non-empty", () => { const v = adminKey(es, "billing_no_invoices"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("it: defined and non-empty", () => { const v = adminKey(it_, "billing_no_invoices"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
});

describe("i18n — admin.billing_no_invoices_desc (all locales)", () => {
  it("de: defined and non-empty", () => { const v = adminKey(de, "billing_no_invoices_desc"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("en: defined and non-empty", () => { const v = adminKey(en, "billing_no_invoices_desc"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("fr: defined and non-empty", () => { const v = adminKey(fr, "billing_no_invoices_desc"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("ar: defined and non-empty", () => { const v = adminKey(ar, "billing_no_invoices_desc"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("es: defined and non-empty", () => { const v = adminKey(es, "billing_no_invoices_desc"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("it: defined and non-empty", () => { const v = adminKey(it_, "billing_no_invoices_desc"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
});

// ─── Settings invoice shortcut keys ───────────────────────────

describe("i18n — admin.settings_invoices_title (all locales)", () => {
  it("de: defined and non-empty", () => { const v = adminKey(de, "settings_invoices_title"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("en: defined and non-empty", () => { const v = adminKey(en, "settings_invoices_title"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("fr: defined and non-empty", () => { const v = adminKey(fr, "settings_invoices_title"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("ar: defined and non-empty", () => { const v = adminKey(ar, "settings_invoices_title"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("es: defined and non-empty", () => { const v = adminKey(es, "settings_invoices_title"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("it: defined and non-empty", () => { const v = adminKey(it_, "settings_invoices_title"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
});

describe("i18n — admin.settings_invoices_btn (all locales)", () => {
  it("de: defined and non-empty", () => { const v = adminKey(de, "settings_invoices_btn"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("en: defined and non-empty", () => { const v = adminKey(en, "settings_invoices_btn"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("fr: defined and non-empty", () => { const v = adminKey(fr, "settings_invoices_btn"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("ar: defined and non-empty", () => { const v = adminKey(ar, "settings_invoices_btn"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("es: defined and non-empty", () => { const v = adminKey(es, "settings_invoices_btn"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("it: defined and non-empty", () => { const v = adminKey(it_, "settings_invoices_btn"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
});

// ─── FAQ per-section color label (Design tab) ─────────────────

describe("i18n — admin.design_section_faq (all locales)", () => {
  it("de: defined and non-empty", () => { const v = adminKey(de, "design_section_faq"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("en: defined and non-empty", () => { const v = adminKey(en, "design_section_faq"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("fr: defined and non-empty", () => { const v = adminKey(fr, "design_section_faq"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("ar: defined and non-empty", () => { const v = adminKey(ar, "design_section_faq"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("es: defined and non-empty", () => { const v = adminKey(es, "design_section_faq"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("it: defined and non-empty", () => { const v = adminKey(it_, "design_section_faq"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
});

// ─── Yearly reservation stats view keys ───────────────────────

describe("i18n — admin.reservations_stats_by_year (all locales)", () => {
  it("de: defined and non-empty", () => { const v = adminKey(de, "reservations_stats_by_year"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("en: defined and non-empty", () => { const v = adminKey(en, "reservations_stats_by_year"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("fr: defined and non-empty", () => { const v = adminKey(fr, "reservations_stats_by_year"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("ar: defined and non-empty", () => { const v = adminKey(ar, "reservations_stats_by_year"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("es: defined and non-empty", () => { const v = adminKey(es, "reservations_stats_by_year"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
  it("it: defined and non-empty", () => { const v = adminKey(it_, "reservations_stats_by_year"); expect(v).toBeDefined(); expect(v!.trim().length).toBeGreaterThan(0); });
});

describe("i18n — reservation stats granularity units (all locales)", () => {
  const keys = [
    "reservations_stats_group_by",
    "reservations_stats_unit_day",
    "reservations_stats_unit_week",
    "reservations_stats_unit_month",
  ];
  for (const [name, file] of Object.entries({ de, en, fr, ar, es, it: it_ })) {
    it(`${name}: all granularity keys defined and non-empty`, () => {
      for (const k of keys) {
        const v = adminKey(file, k);
        expect(v, `${name}.${k}`).toBeDefined();
        expect(v!.trim().length).toBeGreaterThan(0);
      }
    });
  }
});

// ─── Pop-up announcement feature (admin tab + public modal) ───

describe("i18n — admin.tab_popup (all locales)", () => {
  const locales = { de, en, fr, ar, es, it: it_ };
  for (const [name, file] of Object.entries(locales)) {
    it(`${name}: defined and non-empty`, () => {
      const v = adminKey(file, "tab_popup");
      expect(v, `${name}.tab_popup`).toBeDefined();
      expect(v!.trim().length).toBeGreaterThan(0);
    });
  }
});

describe("i18n — admin.popup_* content & builder keys (all locales)", () => {
  const keys = [
    "popup_section_title",
    "popup_section_desc",
    "popup_visible",
    "popup_hidden",
    "popup_field_title",
    "popup_field_message",
    "popup_title_placeholder",
    "popup_message_placeholder",
    "popup_save_ok",
    "popup_empty_warning",
    "popup_preview_title",
    "popup_field_button_label",
    "popup_field_icon",
    "popup_social_title",
    "popup_social_desc",
    "popup_social_hint",
    "popup_social_none_configured",
  ];
  const locales = { de, en, fr, ar, es, it: it_ };
  for (const [name, file] of Object.entries(locales)) {
    it(`${name}: all popup admin keys defined and non-empty`, () => {
      for (const k of keys) {
        const v = adminKey(file, k);
        expect(v, `${name}.${k}`).toBeDefined();
        expect(v!.trim().length).toBeGreaterThan(0);
      }
    });
  }
});

describe("i18n — admin.popup_icon_* labels match POPUP_ICON_KEYS (all locales)", () => {
  const iconKeys = [
    "megaphone", "bell", "gift", "percent", "star", "sparkles",
    "party", "calendar", "info", "utensils", "heart", "flame",
  ];
  const locales = { de, en, fr, ar, es, it: it_ };
  for (const [name, file] of Object.entries(locales)) {
    it(`${name}: every icon key has a translated label`, () => {
      for (const icon of iconKeys) {
        const v = adminKey(file, `popup_icon_${icon}`);
        expect(v, `${name}.popup_icon_${icon}`).toBeDefined();
        expect(v!.trim().length).toBeGreaterThan(0);
      }
    });
  }
});

describe("i18n — popup.close_btn (public CTA default label, all locales)", () => {
  const locales = { de, en, fr, ar, es, it: it_ };
  for (const [name, file] of Object.entries(locales)) {
    it(`${name}: defined and non-empty`, () => {
      const v = popupKey(file, "close_btn");
      expect(v, `${name}.popup.close_btn`).toBeDefined();
      expect(v!.trim().length).toBeGreaterThan(0);
    });
  }
});

// ─── jobs_intro no longer contains 'small team' phrase ────────

describe("i18n — platform_pages.jobs_intro: 'small team' phrase removed", () => {
  it("de: does not contain 'kleines'",  () => { expect(platformKey(de,  "jobs_intro") ?? "").not.toContain("kleines"); });
  it("en: does not contain 'small'",    () => { expect(platformKey(en,  "jobs_intro") ?? "").not.toContain("small"); });
  it("fr: does not contain 'petite'",   () => { expect(platformKey(fr,  "jobs_intro") ?? "").not.toContain("petite"); });
  it("ar: does not contain 'صغير'",     () => { expect(platformKey(ar,  "jobs_intro") ?? "").not.toContain("صغير"); });
  it("es: does not contain 'pequeño'",  () => { expect(platformKey(es,  "jobs_intro") ?? "").not.toContain("pequeño"); });
  it("it: does not contain 'piccolo'",  () => { expect(platformKey(it_, "jobs_intro") ?? "").not.toContain("piccolo"); });
});

