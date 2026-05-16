import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Save, Plus, X, UtensilsCrossed, Coffee, Check, Sparkles } from "lucide-react";
import { loadSettings, saveSettings, parsedHours, type RestaurantSettings } from "@/hooks/useRestaurantSettings";
import { settingsSchema } from "@/lib/schemas";
import {
  loadTranslations, saveTranslations, SQL_TRANSLATIONS_SETUP,
  SUPPORTED_LANGS, type SupportedLang,
} from "@/hooks/useTranslations";
import { toast } from "@/components/ui/sonner";
import { Skeleton } from "@/components/ui/skeleton";

type TemplateKey = "restaurant" | "cafe" | "elegant";

const TEMPLATE_PRESETS: Record<TemplateKey, Partial<import("@/hooks/useRestaurantSettings").RestaurantSettings>> = {
  restaurant: {
    template: "restaurant",
    accentColor: "#7a9e7e",
    bgColor: "#f5f7f5",
    buttonStyle: "square",
    ornamentStyle: "none",
    heroSubtitle: "Pizza · Pasta · Grill · Bar",
    footerSubtitle: "Pizza · Pasta · Grill · Bar",
    menuSectionTitle: "",
  },
  cafe: {
    template: "cafe",
    accentColor: "#c9a227",
    bgColor: "#162b1e",
    buttonStyle: "rounded",
    ornamentStyle: "none",
    heroSubtitle: "Since 1995",
    footerSubtitle: "Specialty Coffee House",
    menuSectionTitle: "Getränke & Snacks",
  },
  elegant: {
    template: "elegant",
    accentColor: "#8b5e3c",
    bgColor: "#f5efe6",
    buttonStyle: "square",
    ornamentStyle: "lines",
    heroSubtitle: "Fine Dining · Élégance · Excellence",
    footerSubtitle: "Fine Dining · Élégance · Excellence",
    menuSectionTitle: "",
  },
};

const SQL_SETTINGS_SETUP = `create table public.restaurant_settings (
  key text primary key,
  value text not null default ''
);
alter table public.restaurant_settings enable row level security;
create policy "public_read_settings" on public.restaurant_settings for select to anon using (true);
create policy "auth_write_settings" on public.restaurant_settings for all to authenticated using (true) with check (true);`;

type HourRow = { day: string; time: string };

function Field({
  label, value, onChange, type = "text", placeholder, hint,
}: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; hint?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-warm-dark/70">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
      />
      {hint && <p className="mt-1 text-xs text-warm-dark/40">{hint}</p>}
    </div>
  );
}

type AboutTranslations = Record<SupportedLang, {  // includes es, it via SupportedLang
  eyebrow: string; title: string; description: string; quote: string; body: string;
  feature1_title: string; feature1_desc: string;
  feature2_title: string; feature2_desc: string;
  feature3_title: string; feature3_desc: string;
}>;

const ABOUT_KEYS = ["eyebrow","title","description","quote","body","feature1_title","feature1_desc","feature2_title","feature2_desc","feature3_title","feature3_desc"] as const;

function emptyAboutLang() {
  return { eyebrow:"", title:"", description:"", quote:"", body:"", feature1_title:"", feature1_desc:"", feature2_title:"", feature2_desc:"", feature3_title:"", feature3_desc:"" };
}

function emptyAboutTranslations(): AboutTranslations {
  return { de: emptyAboutLang(), en: emptyAboutLang(), fr: emptyAboutLang(), ar: emptyAboutLang(), es: emptyAboutLang(), it: emptyAboutLang() };
}

export function SettingsTab({ restaurantId }: { restaurantId: string }) {
  const { t } = useTranslation();
  const [form, setForm] = useState<RestaurantSettings | null>(null);
  const [hours, setHours] = useState<HourRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sqlMissing, setSqlMissing] = useState(false);
  const [aboutLang, setAboutLang] = useState<SupportedLang>("de");
  const [aboutTr, setAboutTr] = useState<AboutTranslations>(emptyAboutTranslations());

  useEffect(() => {
    setIsLoading(true);
    Promise.all([
      loadSettings(restaurantId),
      loadTranslations(restaurantId),
    ]).then(([s, tr]) => {
      setForm(s);
      setHours(parsedHours(s.hoursJson));
      // Mapping from translation key → old settings field (migration fallback for DE)
      const legacyMap: Record<string, keyof typeof s> = {
        eyebrow:       "aboutEyebrow",
        title:         "aboutTitle",
        description:   "aboutDescription",
        quote:         "aboutQuote",
        body:          "aboutBody",
        feature1_title: "feature1Title",
        feature1_desc:  "feature1Desc",
        feature2_title: "feature2Title",
        feature2_desc:  "feature2Desc",
        feature3_title: "feature3Title",
        feature3_desc:  "feature3Desc",
      };
      const filled = emptyAboutTranslations();
      for (const lang of SUPPORTED_LANGS) {
        for (const key of ABOUT_KEYS) {
          const v = tr[lang][`about:about:${key}`];
          // If no translation yet, pre-fill DE with the old settings value
          const fallback = lang === "de" ? (s[legacyMap[key]] as string ?? "") : "";
          (filled[lang] as Record<string, string>)[key] = v || fallback;
        }
      }
      setAboutTr(filled);
      setIsLoading(false);
    });
  }, [restaurantId]);

  const set = (key: keyof RestaurantSettings, value: string) =>
    setForm((prev) => prev ? { ...prev, [key]: value } : prev);

  const setHourRow = (i: number, field: keyof HourRow, value: string) =>
    setHours((prev) => prev.map((r, idx) => idx === i ? { ...r, [field]: value } : r));

  const addHourRow = () => setHours((prev) => [...prev, { day: "", time: "" }]);
  const removeHourRow = (i: number) => setHours((prev) => prev.filter((_, idx) => idx !== i));

  const handleSave = async () => {
    if (!form) return;

    const merged: RestaurantSettings = { ...form, hoursJson: JSON.stringify(hours) };
    const parsed = settingsSchema.safeParse(merged);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      setErrorMsg(`${firstError.path[0]}: ${firstError.message}`);
      return;
    }

    setIsSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    // Clear legacy about fields so translations take full priority
    const aboutFieldsToClear: (keyof RestaurantSettings)[] = [
      "aboutEyebrow","aboutTitle","aboutDescription","aboutQuote","aboutBody",
      "feature1Title","feature1Desc","feature2Title","feature2Desc","feature3Title","feature3Desc",
    ];
    const mergedCleared = { ...merged };
    for (const k of aboutFieldsToClear) mergedCleared[k] = "";
    // Keep footerNameColor in sync with accentColor so Footer component stays consistent
    if (mergedCleared.accentColor) mergedCleared.footerNameColor = mergedCleared.accentColor;

    const err = await saveSettings(mergedCleared, restaurantId);

    // Save about translations
    const trRows: Parameters<typeof saveTranslations>[0] = [];
    for (const lang of SUPPORTED_LANGS) {
      for (const key of ABOUT_KEYS) {
        trRows.push({ lang, section: "about", ref_id: "about", key, value: (aboutTr[lang] as Record<string, string>)[key] ?? "" });
      }
    }
    const trErr = await saveTranslations(trRows, restaurantId);

    setIsSaving(false);

    const combinedErr = err || trErr;
    if (combinedErr) {
      if (combinedErr.includes("does not exist") || combinedErr.includes("relation")) {
        setSqlMissing(true);
        setErrorMsg(t("admin.settings_sql_missing"));
        toast.error(t("admin.settings_sql_missing"));
      } else {
        setErrorMsg(`Fehler: ${combinedErr}`);
        toast.error(`Fehler: ${combinedErr}`);
      }
    } else {
      setSuccessMsg(t("admin.settings_saved"));
      toast.success(t("admin.settings_saved"));
      setTimeout(() => setSuccessMsg(null), 4000);
    }
  };

  if (isLoading || !form) return (
    <div className="space-y-6">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="rounded-lg border border-warm-dark/10 bg-white p-6 shadow-sm space-y-4">
          <Skeleton className="h-5 w-40" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      {successMsg && (
        <div className="rounded-sm border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{successMsg}</div>
      )}
      {errorMsg && (
        <div className="rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMsg}
          {sqlMissing && (
            <details className="mt-3">
              <summary className="cursor-pointer font-semibold">SQL-Setup</summary>
              <pre className="mt-2 overflow-x-auto rounded bg-red-100 p-3 text-xs">{SQL_SETTINGS_SETUP}</pre>
              <pre className="mt-2 overflow-x-auto rounded bg-red-100 p-3 text-xs">{SQL_TRANSLATIONS_SETUP}</pre>
            </details>
          )}
        </div>
      )}

      {/* ── Template-Auswahl ── */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-1">Design-Vorlage</h3>
        <p className="mb-5 text-xs text-warm-dark/50">
          Wähle eine Vorlage, um Farben, Texte und Stile passend vorzubefüllen. Alle Felder bleiben danach bearbeitbar.
        </p>
        <div className="grid sm:grid-cols-3 gap-4">
          {(["restaurant", "cafe", "elegant"] as TemplateKey[]).map((tpl) => {
            const active = (form.template || "restaurant") === tpl;
            const meta = {
              restaurant: {
                label: "Restaurant",
                desc: "Speisekarte · Reservierung · Galerie · Karriere",
                swatches: ["#7a9e7e", "#f5f7f5"],
                badge: "Eckig",
                icon: <UtensilsCrossed size={22} className={active ? "text-accent" : "text-warm-dark/50"} />,
              },
              cafe: {
                label: "Café",
                desc: "Getränkekarte · Öffnungszeiten · Kuchen · Atmosphäre",
                swatches: ["#6b4226", "#faf3eb"],
                badge: "Rund",
                icon: <Coffee size={22} className={active ? "text-accent" : "text-warm-dark/50"} />,
              },
              elegant: {
                label: "Elegant",
                desc: "Dark · Sophisticated · Fine Dining",
                swatches: ["#c9973a", "#111111"],
                badge: "Lines",
                icon: <Sparkles size={22} className={active ? "text-accent" : "text-warm-dark/50"} />,
              },
            }[tpl];
            return (
              <button
                key={tpl}
                type="button"
                onClick={() => {
                  const preset = TEMPLATE_PRESETS[tpl];
                  setForm((prev) => prev ? { ...prev, ...preset } : prev);
                  toast.success(`Vorlage „${meta.label}" angewendet – bitte speichern.`);
                }}
                className={`relative flex flex-col items-start gap-3 rounded-lg border-2 p-4 text-left transition-all ${
                  active
                    ? "border-accent bg-accent/5"
                    : "border-warm-dark/15 hover:border-warm-dark/30 hover:bg-warm-cream/30"
                }`}
              >
                {active && (
                  <span className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-foreground">
                    <Check size={11} strokeWidth={3} />
                  </span>
                )}
                <div className={`flex h-10 w-10 items-center justify-center rounded-full ${active ? "bg-accent/15" : "bg-warm-dark/8"}`}>
                  {meta.icon}
                </div>
                <div>
                  <p className={`font-semibold text-sm ${active ? "text-accent" : "text-warm-dark"}`}>
                    {meta.label}
                  </p>
                  <p className="mt-0.5 text-xs text-warm-dark/55 leading-relaxed">
                    {meta.desc}
                  </p>
                </div>
                <div className="flex gap-1.5 flex-wrap mt-1 items-center">
                  {meta.swatches.map((color) => (
                    <span
                      key={color}
                      className="inline-block h-4 w-4 rounded-full border border-warm-dark/20"
                      style={{ background: color }}
                      title={color}
                    />
                  ))}
                  <span className="text-xs text-warm-dark/40 border border-warm-dark/15 rounded px-1.5 py-0.5">
                    {meta.badge}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-serif text-xl font-semibold">{t("admin.settings_restaurant")}</h3>
          <button
            onClick={() => void handleSave()}
            disabled={isSaving}
            className="flex items-center gap-2 rounded-sm bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
          >
            <Save size={14} />
            {isSaving ? t("admin.settings_saving") : t("admin.settings_save")}
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("admin.settings_name_label")} value={form.name} onChange={(v) => set("name", v)} placeholder={t("admin.settings_name_placeholder")} />
          <Field label={t("admin.settings_tagline_label")} value={form.tagline} onChange={(v) => set("tagline", v)} placeholder={t("admin.settings_tagline_placeholder")} />
          <div>
            <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.settings_currency_label")}</label>
            <input
              type="text"
              value={form.currency}
              onChange={(e) => set("currency", e.target.value)}
              placeholder="€"
              maxLength={10}
              className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
            />
            <p className="mt-1 text-xs text-warm-dark/40">{t("admin.settings_currency_hint")}</p>
          </div>
          <Field label={t("admin.settings_hero_subtitle_label")} value={form.heroSubtitle} onChange={(v) => set("heroSubtitle", v)} placeholder={t("admin.settings_hero_subtitle_placeholder")} />
          <Field
            label={t("admin.settings_menu_section_title_label")}
            value={form.menuSectionTitle}
            onChange={(v) => set("menuSectionTitle", v)}
            placeholder={t("admin.settings_menu_section_title_placeholder")}
            hint={t("admin.settings_menu_section_title_hint")}
          />
          <Field
            label="Speisekarten-Eyebrow"
            value={form.menuEyebrow}
            onChange={(v) => set("menuEyebrow", v)}
            placeholder="z.B. Unsere Küche, La Nostra Cucina …"
            hint="Kleiner Text über dem Speisekarten-Titel (leer = kein Text)"
          />
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.settings_hero_description_label")}</label>
            <textarea
              rows={2}
              value={form.heroDescription}
              onChange={(e) => set("heroDescription", e.target.value)}
              placeholder={t("admin.settings_hero_description_placeholder")}
              className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none resize-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.settings_footer_subtitle_label")}</label>
            <input
              type="text"
              value={form.footerSubtitle}
              onChange={(e) => set("footerSubtitle", e.target.value)}
              placeholder={t("admin.settings_footer_subtitle_placeholder")}
              className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
            />
            <p className="mt-1 text-xs text-warm-dark/40">{t("admin.settings_footer_subtitle_hint")}</p>
          </div>
        </div>
      </section>

      {/* ── Design & Stil ── */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.settings_design")}</h3>
        <p className="mb-5 text-xs text-warm-dark/50">{t("admin.settings_design_desc")}</p>

        <div className="space-y-6">
          {/* Accent color */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-warm-dark/70 uppercase tracking-wide">
              {t("admin.settings_accent_color")}
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={form.accentColor || form.footerNameColor || "#4d7060"}
                onChange={(e) => set("accentColor", e.target.value)}
                className="h-10 w-14 cursor-pointer rounded border border-warm-dark/20 p-0.5 bg-white"
              />
              <input
                type="text"
                value={form.accentColor}
                onChange={(e) => set("accentColor", e.target.value)}
                placeholder="#4d7060"
                maxLength={20}
                className="w-32 rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm font-mono focus:border-accent focus:outline-none"
              />
            </div>
            <div className="mt-3 flex gap-2 flex-wrap">
              {[
                { label: "Salbei",    color: "#4d7060" },
                { label: "Smaragd",   color: "#1a6b4a" },
                { label: "Gold",      color: "#c9a84c" },
                { label: "Terrakotta",color: "#c0622b" },
                { label: "Bordeaux",  color: "#8b1a2e" },
                { label: "Indigo",    color: "#3730a3" },
                { label: "Türkis",    color: "#0e7490" },
                { label: "Lila",      color: "#7c3aed" },
              ].map(({ label, color }) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => set("accentColor", color)}
                  title={label}
                  className={`flex items-center gap-1.5 rounded-sm border px-2.5 py-1.5 text-xs transition-colors hover:bg-warm-cream ${
                    form.accentColor === color ? "border-warm-dark/50 font-semibold" : "border-warm-dark/15"
                  }`}
                >
                  <span className="inline-block h-3 w-3 rounded-full border border-warm-dark/20" style={{ background: color }} />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Background color */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-warm-dark/70 uppercase tracking-wide">
              {t("admin.settings_bg_color")}
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={form.bgColor || "#fdf8f3"}
                onChange={(e) => set("bgColor", e.target.value)}
                className="h-10 w-14 cursor-pointer rounded border border-warm-dark/20 p-0.5 bg-white"
              />
              <input
                type="text"
                value={form.bgColor}
                onChange={(e) => set("bgColor", e.target.value)}
                placeholder="#fdf8f3"
                maxLength={20}
                className="w-32 rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm font-mono focus:border-accent focus:outline-none"
              />
              {form.bgColor && (
                <button
                  type="button"
                  onClick={() => set("bgColor", "")}
                  className="text-xs text-warm-dark/40 hover:text-warm-dark transition-colors"
                >
                  {t("admin.settings_bg_reset")}
                </button>
              )}
            </div>
            <div className="mt-3 flex gap-2 flex-wrap">
              {[
                { label: "Warm Creme",  color: "#fdf8f3" },
                { label: "Weiß",        color: "#ffffff" },
                { label: "Hellgrau",    color: "#f5f5f5" },
                { label: "Sand",        color: "#f5ede0" },
                { label: "Mintgrün",    color: "#f0f7f4" },
                { label: "Lavendel",    color: "#f3f0f9" },
                { label: "Dunkel",      color: "#1a1a1a" },
              ].map(({ label, color }) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => set("bgColor", color)}
                  title={label}
                  className={`flex items-center gap-1.5 rounded-sm border px-2.5 py-1.5 text-xs transition-colors hover:bg-warm-cream ${
                    form.bgColor === color ? "border-warm-dark/50 font-semibold" : "border-warm-dark/15"
                  }`}
                >
                  <span className="inline-block h-3 w-3 rounded-full border border-warm-dark/20" style={{ background: color }} />
                  {label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-warm-dark/40">{t("admin.settings_bg_hint")}</p>
          </div>

          {/* Button style */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-warm-dark/70 uppercase tracking-wide">
              {t("admin.settings_button_style")}
            </label>
            <div className="flex gap-3 flex-wrap">
              {([
                { value: "square",  label: t("admin.settings_btn_square"),  preview: "rounded-sm" },
                { value: "rounded", label: t("admin.settings_btn_rounded"), preview: "rounded-lg" },
                { value: "pill",    label: t("admin.settings_btn_pill"),    preview: "rounded-full" },
              ] as const).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => set("buttonStyle", opt.value)}
                  className={`flex flex-col items-center gap-2 rounded border px-4 py-3 text-xs transition-colors ${
                    form.buttonStyle === opt.value
                      ? "border-accent bg-accent/5 font-semibold text-accent"
                      : "border-warm-dark/15 text-warm-dark/60 hover:border-warm-dark/30"
                  }`}
                >
                  <span
                    className={`inline-flex items-center px-4 py-1.5 text-xs font-medium bg-accent text-accent-foreground ${opt.preview}`}
                    style={{ minWidth: "5rem", justifyContent: "center" }}
                  >
                    {opt.label}
                  </span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Ornament style */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-warm-dark/70 uppercase tracking-wide">
              {t("admin.settings_ornament_style")}
            </label>
            <div className="flex gap-3 flex-wrap">
              {([
                { value: "none",     label: t("admin.settings_ornament_none"),     icon: "—" },
                { value: "lines",    label: t("admin.settings_ornament_lines"),    icon: "── ── ──" },
                { value: "oriental", label: t("admin.settings_ornament_oriental"), icon: "── ✦ ──" },
              ] as const).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => set("ornamentStyle", opt.value)}
                  className={`flex flex-col items-center gap-2 rounded border px-4 py-3 text-xs transition-colors min-w-[80px] ${
                    form.ornamentStyle === opt.value
                      ? "border-accent bg-accent/5 font-semibold text-accent"
                      : "border-warm-dark/15 text-warm-dark/60 hover:border-warm-dark/30"
                  }`}
                >
                  <span className="font-mono text-sm tracking-widest text-warm-dark/50">{opt.icon}</span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-warm-dark/40">{t("admin.settings_ornament_hint")}</p>
          </div>

          {/* Language selection */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-warm-dark/70 uppercase tracking-wide">
              {t("admin.settings_enabled_languages")}
            </label>
            <div className="flex gap-3 flex-wrap">
              {([
                { code: "de", label: t("admin.lang_de") },
                { code: "en", label: t("admin.lang_en") },
                { code: "fr", label: t("admin.lang_fr") },
                { code: "ar", label: t("admin.lang_ar") },
                { code: "es", label: t("admin.lang_es") },
                { code: "it", label: t("admin.lang_it") },
              ]).map(({ code, label }) => {
                const enabled = (form.enabledLanguages || "de,en,fr,ar").split(",").map((l) => l.trim());
                const isOn = enabled.includes(code);
                const toggle = () => {
                  const next = isOn
                    ? enabled.filter((l) => l !== code)
                    : [...enabled, code];
                  if (next.length === 0) return;
                  set("enabledLanguages", next.join(","));
                };
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={toggle}
                    className={`flex items-center gap-2 rounded border px-4 py-2.5 text-xs transition-colors ${
                      isOn
                        ? "border-accent bg-accent/5 font-semibold text-accent"
                        : "border-warm-dark/15 text-warm-dark/40 hover:border-warm-dark/30"
                    }`}
                  >
                    <span className={`inline-block h-2 w-2 rounded-full ${isOn ? "bg-accent" : "bg-warm-dark/20"}`} />
                    {label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-warm-dark/40">{t("admin.settings_enabled_languages_hint")}</p>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.settings_philosophy")}</h3>
        <p className="mb-4 text-xs text-warm-dark/50">{t("admin.settings_philosophy_desc")}</p>

        {/* Language tabs */}
        <div className="mb-4 flex gap-1 border-b border-warm-dark/10 pb-1">
          {SUPPORTED_LANGS.map((lng) => (
            <button
              key={lng}
              type="button"
              onClick={() => setAboutLang(lng)}
              className={`px-3 py-1.5 text-xs font-medium rounded-t-sm transition-colors ${
                aboutLang === lng ? "bg-accent text-accent-foreground" : "text-warm-dark/50 hover:text-warm-dark"
              }`}
            >
              {t(`admin.lang_${lng}`)}
            </button>
          ))}
        </div>

        {SUPPORTED_LANGS.map((lng) => {
          const at = aboutTr[lng];
          const setAt = (key: keyof typeof at, v: string) =>
            setAboutTr((prev) => ({ ...prev, [lng]: { ...prev[lng], [key]: v } }));
          return (
            <div key={lng} className={lng === aboutLang ? "" : "hidden"}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.settings_about_eyebrow")}</label>
                  <input value={at.eyebrow} onChange={(e) => setAt("eyebrow", e.target.value)} placeholder={t("admin.settings_about_eyebrow_placeholder")} className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.settings_about_title")}</label>
                  <input value={at.title} onChange={(e) => setAt("title", e.target.value)} placeholder={t("admin.settings_about_title_placeholder")} className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.settings_about_description")}</label>
                  <textarea rows={2} value={at.description} onChange={(e) => setAt("description", e.target.value)} placeholder={t("admin.settings_about_description_placeholder")} className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none resize-none" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.settings_about_quote")}</label>
                  <textarea rows={2} value={at.quote} onChange={(e) => setAt("quote", e.target.value)} placeholder={t("admin.settings_about_quote_placeholder")} className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none resize-none" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.settings_about_body")}</label>
                  <textarea rows={3} value={at.body} onChange={(e) => setAt("body", e.target.value)} placeholder={t("admin.settings_about_body_placeholder")} className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none resize-none" />
                </div>
              </div>
              <p className="mt-5 mb-3 text-xs font-semibold text-warm-dark/60 uppercase tracking-wide">{t("admin.settings_features")}</p>
              <div className="grid gap-5">
                {([
                  { titleKey: "feature1_title" as const, descKey: "feature1_desc" as const, label: t("admin.settings_feature1") },
                  { titleKey: "feature2_title" as const, descKey: "feature2_desc" as const, label: t("admin.settings_feature2") },
                  { titleKey: "feature3_title" as const, descKey: "feature3_desc" as const, label: t("admin.settings_feature3") },
                ]).map((f) => (
                  <div key={f.titleKey} className="rounded-sm border border-warm-dark/10 p-3 grid gap-3 sm:grid-cols-2">
                    <p className="sm:col-span-2 text-xs font-medium text-warm-dark/50">{f.label}</p>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.settings_feature_title")}</label>
                      <input value={at[f.titleKey]} onChange={(e) => setAt(f.titleKey, e.target.value)} className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.settings_feature_desc")}</label>
                      <input value={at[f.descKey]} onChange={(e) => setAt(f.descKey, e.target.value)} className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-4">{t("admin.settings_contact")}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("admin.settings_phone_label")} value={form.phone} onChange={(v) => set("phone", v)} placeholder="+49 000 000000" hint={t("admin.settings_phone_hint")} />
          <Field label={t("admin.settings_phone_display_label")} value={form.phoneDisplay} onChange={(v) => set("phoneDisplay", v)} placeholder="000 000 000" hint={t("admin.settings_phone_display_hint")} />
          <Field label={t("admin.settings_email_label")} value={form.email} onChange={(v) => set("email", v)} type="email" placeholder="info@restaurant.de" />
          <Field label={t("admin.settings_street_label")} value={form.street} onChange={(v) => set("street", v)} placeholder={t("admin.settings_maps_placeholder")} />
          <Field label={t("admin.settings_city_label")} value={form.city} onChange={(v) => set("city", v)} placeholder="12345 Stadt" />
          <Field label={t("admin.settings_maps_label")} value={form.mapsQuery} onChange={(v) => set("mapsQuery", v)} placeholder={t("admin.settings_maps_placeholder")} hint={t("admin.settings_maps_hint")} />
        </div>
      </section>

      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-serif text-xl font-semibold">{t("admin.settings_hours")}</h3>
          <button onClick={addHourRow} className="flex items-center gap-1 rounded-sm border border-warm-dark/20 px-3 py-1.5 text-sm hover:bg-warm-dark hover:text-warm-cream">
            <Plus size={14} /> {t("admin.settings_hours_add")}
          </button>
        </div>
        <div className="space-y-2">
          {hours.map((row, i) => (
            <div key={i} className="flex gap-2 items-center">
              <input value={row.day} onChange={(e) => setHourRow(i, "day", e.target.value)} placeholder={t("admin.settings_hours_day_placeholder")} className="flex-1 rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none" />
              <input value={row.time} onChange={(e) => setHourRow(i, "time", e.target.value)} placeholder={t("admin.settings_hours_time_placeholder")} className="flex-1 rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none" />
              <button onClick={() => removeHourRow(i)} className="p-2 text-red-400 hover:text-red-600"><X size={15} /></button>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-warm-dark/40">{t("admin.settings_hours_hint")}</p>
      </section>

      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-4">{t("admin.settings_social")}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("admin.settings_instagram_label")} value={form.instagramUrl} onChange={(v) => set("instagramUrl", v)} placeholder="https://instagram.com/..." />
          <Field label={t("admin.settings_facebook_label")} value={form.facebookUrl} onChange={(v) => set("facebookUrl", v)} placeholder="https://facebook.com/..." />
          <Field
            label={t("admin.settings_whatsapp_label")}
            value={form.whatsappUrl}
            onChange={(v) => set("whatsappUrl", v)}
            placeholder="https://wa.me/49123456789"
            hint={t("admin.settings_whatsapp_hint")}
          />
        </div>
      </section>

      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.settings_legal")}</h3>
        <p className="mb-4 text-xs text-warm-dark/50">{t("admin.settings_legal_desc")}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("admin.settings_company_label")} value={form.companyName} onChange={(v) => set("companyName", v)} placeholder="Muster GmbH" />
          <Field label={t("admin.settings_manager_label")} value={form.geschaeftsfuehrer} onChange={(v) => set("geschaeftsfuehrer", v)} placeholder="Max Mustermann" />
          <Field label={t("admin.settings_legal_street_label")} value={form.legalStreet} onChange={(v) => set("legalStreet", v)} placeholder="Musterstraße 1" />
          <Field label={t("admin.settings_legal_city_label")} value={form.legalCity} onChange={(v) => set("legalCity", v)} placeholder="12345 Musterstadt" />
          <Field label={t("admin.settings_legal_phone_label")} value={form.legalPhone} onChange={(v) => set("legalPhone", v)} placeholder="+49 000 000000" />
          <Field label={t("admin.settings_legal_email_label")} value={form.legalEmail} onChange={(v) => set("legalEmail", v)} type="email" placeholder="info@restaurant.de" />
          <Field label={t("admin.settings_hr_label")} value={form.hrNummer} onChange={(v) => set("hrNummer", v)} placeholder="HRB 00000" />
          <Field label={t("admin.settings_tax_label")} value={form.steuernummer} onChange={(v) => set("steuernummer", v)} placeholder="000/0000/0000" />
          <Field label={t("admin.settings_vat_label")} value={form.ustId} onChange={(v) => set("ustId", v)} placeholder="DE000000000" />
        </div>
      </section>

      <div className="flex justify-end">
        <button
          onClick={() => void handleSave()}
          disabled={isSaving}
          className="flex items-center gap-2 rounded-sm bg-accent px-6 py-3 text-sm font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
        >
          <Save size={16} />
          {isSaving ? t("admin.settings_saving") : t("admin.settings_save")}
        </button>
      </div>
    </div>
  );
}
