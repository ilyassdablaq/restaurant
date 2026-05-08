import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Save, Plus, X } from "lucide-react";
import { loadSettings, saveSettings, parsedHours, type RestaurantSettings } from "@/hooks/useRestaurantSettings";
import { settingsSchema } from "@/lib/schemas";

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

export function SettingsTab({ restaurantId }: { restaurantId: string }) {
  const { t } = useTranslation();
  const [form, setForm] = useState<RestaurantSettings | null>(null);
  const [hours, setHours] = useState<HourRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sqlMissing, setSqlMissing] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    loadSettings(restaurantId).then((s) => {
      setForm(s);
      setHours(parsedHours(s.hoursJson));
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

    const err = await saveSettings(merged, restaurantId);
    setIsSaving(false);

    if (err) {
      if (err.includes("does not exist") || err.includes("relation")) {
        setSqlMissing(true);
        setErrorMsg(t("admin.settings_sql_missing"));
      } else {
        setErrorMsg(`Fehler: ${err}`);
      }
    } else {
      setSuccessMsg(t("admin.settings_saved"));
      setTimeout(() => setSuccessMsg(null), 4000);
    }
  };

  if (isLoading || !form) return <p className="py-10 text-center text-warm-dark/50">{t("admin.settings_loading")}</p>;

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
            </details>
          )}
        </div>
      )}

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

      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-4">{t("admin.settings_restaurant")}</h3>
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
          <div>
            <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.settings_footer_name_color_label")}</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={form.footerNameColor || "#4d7060"}
                onChange={(e) => set("footerNameColor", e.target.value)}
                className="h-9 w-12 cursor-pointer rounded-sm border border-warm-dark/20 bg-white p-0.5"
              />
              <input
                type="text"
                value={form.footerNameColor}
                onChange={(e) => set("footerNameColor", e.target.value)}
                placeholder="#f97316"
                maxLength={20}
                className="flex-1 rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
              />
            </div>
            <div className="mt-2 flex gap-1.5 flex-wrap">
              {[
                { label: "Salbei", color: "#4d7060" },
                { label: "Orange", color: "#f97316" },
                { label: "Rot", color: "#dc2626" },
                { label: "Blau", color: "#2563eb" },
                { label: "Gold", color: "#d4a017" },
                { label: "Lila", color: "#7c3aed" },
              ].map(({ label, color }) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => set("footerNameColor", color)}
                  title={label}
                  className="flex items-center gap-1 rounded-sm border border-warm-dark/15 px-2 py-1 text-xs hover:bg-warm-cream transition-colors"
                >
                  <span className="inline-block h-3 w-3 rounded-full border border-warm-dark/20" style={{ background: color }} />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.settings_philosophy")}</h3>
        <p className="mb-4 text-xs text-warm-dark/50">{t("admin.settings_philosophy_desc")}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("admin.settings_about_eyebrow")} value={form.aboutEyebrow} onChange={(v) => set("aboutEyebrow", v)} placeholder={t("admin.settings_about_eyebrow_placeholder")} />
          <Field label={t("admin.settings_about_title")} value={form.aboutTitle} onChange={(v) => set("aboutTitle", v)} placeholder={t("admin.settings_about_title_placeholder")} />
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.settings_about_description")}</label>
            <textarea rows={2} value={form.aboutDescription} onChange={(e) => set("aboutDescription", e.target.value)} placeholder={t("admin.settings_about_description_placeholder")} className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none resize-none" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.settings_about_quote")}</label>
            <textarea rows={2} value={form.aboutQuote} onChange={(e) => set("aboutQuote", e.target.value)} placeholder={t("admin.settings_about_quote_placeholder")} className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none resize-none" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.settings_about_body")}</label>
            <textarea rows={3} value={form.aboutBody} onChange={(e) => set("aboutBody", e.target.value)} placeholder={t("admin.settings_about_body_placeholder")} className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none resize-none" />
          </div>
        </div>
        <p className="mt-5 mb-3 text-xs font-semibold text-warm-dark/60 uppercase tracking-wide">{t("admin.settings_features")}</p>
        <div className="grid gap-5">
          {([
            { titleKey: "feature1Title" as const, descKey: "feature1Desc" as const, label: t("admin.settings_feature1") },
            { titleKey: "feature2Title" as const, descKey: "feature2Desc" as const, label: t("admin.settings_feature2") },
            { titleKey: "feature3Title" as const, descKey: "feature3Desc" as const, label: t("admin.settings_feature3") },
          ]).map((f) => (
            <div key={f.titleKey} className="rounded-sm border border-warm-dark/10 p-3 grid gap-3 sm:grid-cols-2">
              <p className="sm:col-span-2 text-xs font-medium text-warm-dark/50">{f.label}</p>
              <Field label={t("admin.settings_feature_title")} value={form[f.titleKey]} onChange={(v) => set(f.titleKey, v)} placeholder="z.B. Pasta Fresca" />
              <Field label={t("admin.settings_feature_desc")} value={form[f.descKey]} onChange={(v) => set(f.descKey, v)} placeholder="z.B. Täglich frisch zubereitet..." />
            </div>
          ))}
        </div>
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
