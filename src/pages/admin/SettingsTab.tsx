import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Save, Plus, X, Globe, CheckCircle2, Clock, Trash2, Zap } from "lucide-react";
import { loadSettings, saveSettings, parsedHours, type RestaurantSettings } from "@/hooks/useRestaurantSettings";
import { logAudit } from "@/hooks/useAuditLog";
import { settingsSchema } from "@/lib/schemas";
import {
  loadTranslations, saveTranslations, SQL_TRANSLATIONS_SETUP,
  SUPPORTED_LANGS, type SupportedLang,
} from "@/hooks/useTranslations";
import { toast } from "@/components/ui/sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/client";
import { ABOUT_KEYS, emptyAboutLang, generateTxtToken, normalizeDomain } from "./SettingsTab.logic";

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

function emptyAboutTranslations(): AboutTranslations {
  return { de: emptyAboutLang(), en: emptyAboutLang(), fr: emptyAboutLang(), ar: emptyAboutLang(), es: emptyAboutLang(), it: emptyAboutLang() };
}

type CustomDomainRecord = { domain: string; verified: boolean; txt_token: string; created_at: string };

function CustomDomainSection({ restaurantId, plan, onNavigateToBilling }: { restaurantId: string; plan?: "free" | "pro" | null; onNavigateToBilling?: () => void }) {
  const { t } = useTranslation();
  const [record, setRecord] = useState<CustomDomainRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(true);
  const [inputDomain, setInputDomain] = useState("");
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    if (!supabase || plan !== "pro") { setLoadingRecord(false); return; }
    void (async () => {
      const { data } = await supabase
        .from("custom_domains")
        .select("domain, verified, txt_token, created_at")
        .eq("restaurant_id", restaurantId)
        .maybeSingle();
      setRecord(data ?? null);
      setLoadingRecord(false);
    })();
  }, [restaurantId, plan]);

  if (plan !== "pro") {
    return (
      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-1">
          <Globe size={16} className="text-warm-dark/40" />
          <h3 className="font-serif text-xl font-semibold">{t("admin.custom_domain_title")}</h3>
        </div>
        <p className="text-sm text-warm-dark/50">{t("admin.custom_domain_pro_only")}</p>
        {onNavigateToBilling && (
          <button
            type="button"
            onClick={onNavigateToBilling}
            className="mt-4 flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-accent-foreground transition-all hover:bg-accent/90"
          >
            <Zap size={15} /> {t("admin.upgrade_to_pro")}
          </button>
        )}
      </section>
    );
  }

  const handleAdd = async () => {
    if (!supabase || !inputDomain.trim()) return;
    const domain = normalizeDomain(inputDomain);
    const domainRe = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/;
    if (!domainRe.test(domain)) {
      toast.error(t("admin.location_error_domain"));
      return;
    }
    setSaving(true);
    const txt_token = generateTxtToken();
    const { error } = await supabase
      .from("custom_domains")
      .upsert({ restaurant_id: restaurantId, domain, verified: false, txt_token }, { onConflict: "restaurant_id" });
    setSaving(false);
    if (error) {
      toast.error(error.message ?? t("admin.custom_domain_error"));
      return;
    }
    setRecord({ domain, verified: false, txt_token, created_at: new Date().toISOString() });
    setInputDomain("");
    toast.success(t("admin.custom_domain_save_ok"));
  };

  const handleVerify = async () => {
    if (!supabase || !record) return;
    setVerifying(true);
    const { data, error } = await supabase.functions.invoke("manage-custom-domain", {
      body: { action: "verify" },
    });
    setVerifying(false);
    if (error) {
      // Function may not be deployed yet — fall back to manual check message
      toast.warning(t("admin.custom_domain_not_verified"));
      return;
    }
    if (data?.error) { toast.error(data.error); return; }
    if (data?.verified) {
      setRecord((prev) => prev ? { ...prev, verified: true } : prev);
      toast.success(t("admin.custom_domain_verified_ok"));
    } else {
      toast.warning(t("admin.custom_domain_not_verified"));
    }
  };

  const handleRemove = async () => {
    if (!supabase) return;
    setRemoving(true);
    await supabase
      .from("custom_domains")
      .delete()
      .eq("restaurant_id", restaurantId);
    setRemoving(false);
    setRecord(null);
    toast.success(t("admin.custom_domain_removed"));
  };

  return (
    <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <Globe size={16} className="text-accent" />
        <h3 className="font-serif text-xl font-semibold">{t("admin.custom_domain_title")}</h3>
      </div>
      <p className="mb-4 text-xs text-warm-dark/50">{t("admin.custom_domain_desc")}</p>

      {loadingRecord ? (
        <Skeleton className="h-9 w-full" />
      ) : record ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-sm border border-warm-dark/20 bg-warm-cream/50 px-4 py-3">
            <span className="flex-1 text-sm font-medium text-warm-dark">{record.domain}</span>
            {record.verified ? (
              <span className="flex items-center gap-1 text-xs font-semibold text-green-600">
                <CheckCircle2 size={13} /> {t("admin.custom_domain_verified")}
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs font-semibold text-amber-600">
                <Clock size={13} /> {t("admin.custom_domain_pending")}
              </span>
            )}
            <button
              onClick={() => void handleRemove()}
              disabled={removing}
              className="ml-2 text-red-400 hover:text-red-600 disabled:opacity-50"
              title={t("admin.custom_domain_remove")}
            >
              <Trash2 size={15} />
            </button>
          </div>

          {!record.verified && (
            <div className="rounded-sm border border-amber-200 bg-amber-50 p-4 text-xs space-y-2">
              <p className="font-semibold text-amber-800">{t("admin.custom_domain_verify_instructions")}</p>
              <div className="space-y-1 text-amber-700">
                <p className="font-medium">{t("admin.custom_domain_cname_label")}</p>
                <p className="font-mono bg-white rounded px-2 py-1">cname.vercel-dns.com</p>
              </div>
              <div className="space-y-1 text-amber-700">
                <p className="font-medium">{t("admin.custom_domain_txt_label")}</p>
                <p className="font-mono bg-white rounded px-2 py-1 break-all">_rest-os-verify.{record.domain}</p>
                <p className="font-mono bg-white rounded px-2 py-1 break-all">rest-os-verify={record.txt_token}</p>
              </div>
              <p className="text-amber-600">{t("admin.custom_domain_verify_hint")}</p>
              <button
                onClick={() => void handleVerify()}
                disabled={verifying}
                className="mt-1 rounded-sm bg-amber-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
              >
                {verifying ? "…" : t("admin.custom_domain_verify")}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            type="text"
            value={inputDomain}
            onChange={(e) => setInputDomain(e.target.value)}
            placeholder={t("admin.custom_domain_placeholder")}
            className="flex-1 rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
            onKeyDown={(e) => { if (e.key === "Enter") void handleAdd(); }}
          />
          <button
            onClick={() => void handleAdd()}
            disabled={saving || !inputDomain.trim()}
            className="rounded-sm bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
          >
            {saving ? "…" : t("admin.custom_domain_add")}
          </button>
        </div>
      )}
    </section>
  );
}


export function SettingsTab({ restaurantId, plan, onNavigateToBilling }: { restaurantId: string; plan?: "free" | "pro" | null; onNavigateToBilling?: () => void }) {
  const { t } = useTranslation();
  const [form, setForm] = useState<RestaurantSettings | null>(null);
  // Which restaurant `form` was loaded for — a super admin switching between
  // restaurants changes the `restaurantId` prop well before the async load
  // below resolves; without this, the previous restaurant's form (and its
  // "Speichern" button, already wired to the *new* restaurantId) stays fully
  // visible and editable for the whole network round-trip, so a save fired
  // in that window silently overwrites the new restaurant with the old one's
  // data. Comparing against the current prop on every render closes that gap
  // immediately, without waiting for the effect to run.
  const [formRestaurantId, setFormRestaurantId] = useState<string | null>(null);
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
      setFormRestaurantId(restaurantId);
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

    // Clear legacy about fields so translations take full priority. The cast
    // is safe: every key in this list maps to a string-typed setting.
    const aboutFieldsToClear = [
      "aboutEyebrow","aboutTitle","aboutDescription","aboutQuote","aboutBody",
      "feature1Title","feature1Desc","feature2Title","feature2Desc","feature3Title","feature3Desc",
    ] as const;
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
      void logAudit({ action: "settings.save", restaurantId });
      setSuccessMsg(t("admin.settings_saved"));
      toast.success(t("admin.settings_saved"));
      setTimeout(() => setSuccessMsg(null), 4000);
    }
  };

  if (isLoading || !form || formRestaurantId !== restaurantId) return (
    <div className="space-y-6">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="rounded-lg border border-warm-dark/10 bg-white p-6 shadow-sm space-y-4">
          <Skeleton className="h-5 w-40" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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

      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3 mb-4">
          <h3 className="font-serif text-xl font-semibold">{t("admin.settings_restaurant")}</h3>
          <button
            onClick={() => void handleSave()}
            disabled={isSaving}
            className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-sm bg-accent px-4 py-2.5 sm:py-2 text-sm font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
          >
            <Save size={14} />
            {isSaving ? t("admin.settings_saving") : t("admin.settings_save")}
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-warm-dark/70">Copyright-Text (Footer)</label>
            <input
              type="text"
              value={form.footerCopyright}
              onChange={(e) => set("footerCopyright", e.target.value)}
              placeholder={`© ${new Date().getFullYear()} ${form.name || "Restaurant"}. Alle Rechte vorbehalten.`}
              className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
            />
            <p className="mt-1 text-xs text-warm-dark/40">Leer lassen für den automatischen Standard (© Jahr Name. Alle Rechte vorbehalten.)</p>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.settings_philosophy")}</h3>
        <p className="mb-4 text-xs text-warm-dark/50">{t("admin.settings_philosophy_desc")}</p>

        {/* Language tabs — six buttons in a row don't fit on phone widths,
            scroll horizontally inside their own container instead of
            spilling the page. */}
        <div className="mb-4 flex gap-1 overflow-x-auto scrollbar-none border-b border-warm-dark/10 pb-1">
          {SUPPORTED_LANGS.map((lng) => (
            <button
              key={lng}
              type="button"
              onClick={() => setAboutLang(lng)}
              className={`shrink-0 px-3 py-1.5 text-xs font-medium rounded-t-sm transition-colors ${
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
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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

              {/* Highlights — immer sichtbar */}
              <p className="mt-5 mb-1 text-xs font-semibold text-warm-dark/60 uppercase tracking-wide">{t("admin.settings_features")}</p>
              <p className="mb-3 text-xs text-warm-dark/40">Drei Stärken oder Features, die im Über-uns-Bereich erscheinen.</p>
              <div className="grid gap-3">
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

      <CustomDomainSection restaurantId={restaurantId} plan={plan} onNavigateToBilling={onNavigateToBilling} />

      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.settings_contact")}</h3>
        <p className="mb-4 text-xs text-warm-dark/50">Hauptkontakt (wird im Footer und im Kontaktbereich angezeigt)</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={t("admin.settings_phone_label")} value={form.phone} onChange={(v) => set("phone", v)} placeholder="+49 000 000000" hint={t("admin.settings_phone_hint")} />
          <Field label={t("admin.settings_phone_display_label")} value={form.phoneDisplay} onChange={(v) => set("phoneDisplay", v)} placeholder="000 000 000" hint={t("admin.settings_phone_display_hint")} />
          <Field label={t("admin.settings_email_label")} value={form.email} onChange={(v) => set("email", v)} type="email" placeholder="info@restaurant.de" />
          <Field label={t("admin.settings_street_label")} value={form.street} onChange={(v) => set("street", v)} placeholder={t("admin.settings_maps_placeholder")} />
          <Field label={t("admin.settings_city_label")} value={form.city} onChange={(v) => set("city", v)} placeholder="12345 Stadt" />
          <Field label={t("admin.settings_maps_label")} value={form.mapsQuery} onChange={(v) => set("mapsQuery", v)} placeholder={t("admin.settings_maps_placeholder")} hint={t("admin.settings_maps_hint")} />
        </div>

      </section>

      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <h3 className="font-serif text-xl font-semibold">{t("admin.settings_hours")}</h3>
          <button onClick={addHourRow} className="flex w-full sm:w-auto items-center justify-center gap-1 rounded-sm border border-warm-dark/20 px-3 py-2 sm:py-1.5 text-sm hover:bg-warm-dark hover:text-warm-cream">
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

      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-4">{t("admin.settings_social")}</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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

      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.settings_legal")}</h3>
        <p className="mb-4 text-xs text-warm-dark/50">{t("admin.settings_legal_desc")}</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
