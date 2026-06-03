import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Save, Plus, X, Globe, CheckCircle2, Clock, Trash2, MapPin, ChevronDown, ChevronUp } from "lucide-react";
import { loadSettings, saveSettings, parsedHours, type RestaurantSettings } from "@/hooks/useRestaurantSettings";
import { useRestaurantLocations, SQL_LOCATIONS_SETUP, type LocationDraft, type RestaurantLocation } from "@/hooks/useRestaurantLocations";
import { logAudit } from "@/hooks/useAuditLog";
import { settingsSchema } from "@/lib/schemas";
import {
  loadTranslations, saveTranslations, SQL_TRANSLATIONS_SETUP,
  SUPPORTED_LANGS, type SupportedLang,
} from "@/hooks/useTranslations";
import { toast } from "@/components/ui/sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/client";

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

type CustomDomainRecord = { domain: string; verified: boolean; txt_token: string; created_at: string };

function generateTxtToken(): string {
  const arr = new Uint8Array(24);
  crypto.getRandomValues(arr);
  return Array.from(arr).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function normalizeDomain(raw: string): string {
  return raw.toLowerCase().trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
}

function CustomDomainSection({ restaurantId, plan }: { restaurantId: string; plan?: "free" | "pro" | null }) {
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

function emptyDraft(): LocationDraft {
  return { name: "", street: "", city: "", maps_query: "", phone: "", phone_display: "", sort_order: 0 };
}

function LocationRow({
  loc,
  onSave,
  onDelete,
}: {
  loc: RestaurantLocation;
  onSave: (id: string, draft: Partial<LocationDraft>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<LocationDraft>({
    name: loc.name,
    street: loc.street,
    city: loc.city,
    maps_query: loc.maps_query,
    phone: loc.phone,
    phone_display: loc.phone_display,
    sort_order: loc.sort_order,
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { t } = useTranslation();

  const set = (key: keyof LocationDraft, value: string | number) =>
    setDraft((p) => ({ ...p, [key]: value }));

  const handleSave = async () => {
    setSaving(true);
    await onSave(loc.id, draft);
    setSaving(false);
    setOpen(false);
  };

  return (
    <div className="rounded-sm border border-warm-dark/20 bg-warm-cream/30">
      <div className="flex items-center gap-3 px-4 py-3">
        <MapPin size={15} className="text-accent shrink-0" />
        <span className="flex-1 text-sm font-medium text-warm-dark">
          {loc.name || loc.street || t("admin.location_unnamed")}
          {loc.city ? <span className="ml-1 font-normal text-warm-dark/50">· {loc.city}</span> : null}
        </span>
        <button
          onClick={() => setOpen((o) => !o)}
          className="p-1.5 text-warm-dark/40 hover:text-warm-dark transition-colors"
          title={t("admin.location_edit_title")}
        >
          {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>
        <button
          onClick={async () => { setDeleting(true); await onDelete(loc.id); }}
          disabled={deleting}
          className="p-1.5 text-red-400 hover:text-red-600 disabled:opacity-50 transition-colors"
          title={t("admin.location_delete_title")}
        >
          <Trash2 size={15} />
        </button>
      </div>

      {open && (
        <div className="border-t border-warm-dark/10 px-4 py-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("admin.location_name_label")} value={draft.name} onChange={(v) => set("name", v)} placeholder={t("admin.location_name_placeholder")} />
            <Field label={t("admin.location_phone_label")} value={draft.phone} onChange={(v) => set("phone", v)} placeholder="+49 000 000000" />
            <Field label={t("admin.location_phone_display_label")} value={draft.phone_display} onChange={(v) => set("phone_display", v)} placeholder="000 000 000" />
            <Field label={t("admin.location_street_label")} value={draft.street} onChange={(v) => set("street", v)} placeholder={t("admin.location_street_placeholder")} />
            <Field label={t("admin.location_city_label")} value={draft.city} onChange={(v) => set("city", v)} placeholder={t("admin.location_city_placeholder")} />
            <Field label={t("admin.location_maps_label")} value={draft.maps_query} onChange={(v) => set("maps_query", v)} placeholder={t("admin.location_maps_placeholder")} hint={t("admin.location_maps_hint")} />
            <div>
              <label className="mb-1 block text-xs font-medium text-warm-dark/70">Reihenfolge</label>
              <input
                type="number"
                value={draft.sort_order}
                onChange={(e) => set("sort_order", Number(e.target.value))}
                className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
              />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => setOpen(false)}
              className="px-3 py-1.5 text-xs rounded-sm border border-warm-dark/20 text-warm-dark/60 hover:bg-warm-dark/5"
            >
              {t("admin.location_cancel")}
            </button>
            <button
              onClick={() => void handleSave()}
              disabled={saving}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-sm bg-accent text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
            >
              <Save size={12} />
              {saving ? t("admin.location_saving") : t("admin.location_save")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function LocationsSection({ restaurantId }: { restaurantId: string }) {
  const { locations, loading, add, update, remove } = useRestaurantLocations(restaurantId);
  const { t } = useTranslation();
  const [showAdd, setShowAdd] = useState(false);
  const [draft, setDraft] = useState<LocationDraft>(emptyDraft());
  const [adding, setAdding] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const setDraftField = (key: keyof LocationDraft, value: string | number) =>
    setDraft((p) => ({ ...p, [key]: value }));

  const handleAdd = async () => {
    setAdding(true);
    setErrMsg(null);
    const err = await add({ ...draft, sort_order: locations.length });
    setAdding(false);
    if (err) {
      if (err.includes("does not exist") || err.includes("relation")) {
        setErrMsg(`Tabelle fehlt. Bitte SQL ausführen:\n${SQL_LOCATIONS_SETUP}`);
      } else {
        setErrMsg(err);
      }
      return;
    }
    setDraft(emptyDraft());
    setShowAdd(false);
  };

  return (
    <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3 mb-4">
        <div>
          <h3 className="font-serif text-xl font-semibold">Standorte</h3>
          <p className="text-xs text-warm-dark/50 mt-0.5">Mehrere Filialen oder Adressen verwalten</p>
        </div>
        <button
          onClick={() => { setShowAdd((s) => !s); setErrMsg(null); }}
          className="flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-sm border border-warm-dark/20 px-3 py-2 sm:py-1.5 text-sm hover:bg-warm-dark hover:text-warm-cream transition-colors"
        >
          <Plus size={14} /> Standort hinzufügen
        </button>
      </div>

      {errMsg && (
        <div className="mb-3 rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          <p className="font-semibold mb-1">Fehler</p>
          <pre className="whitespace-pre-wrap break-all">{errMsg}</pre>
        </div>
      )}

      {showAdd && (
        <div className="mb-4 rounded-sm border border-accent/30 bg-accent/5 p-4 space-y-3">
          <p className="text-xs font-semibold text-warm-dark/60 uppercase tracking-wide">{t("admin.location_new")}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("admin.location_name_label")} value={draft.name} onChange={(v) => setDraftField("name", v)} placeholder={t("admin.location_name_placeholder")} />
            <Field label={t("admin.location_phone_label")} value={draft.phone} onChange={(v) => setDraftField("phone", v)} placeholder="+49 000 000000" />
            <Field label={t("admin.location_phone_display_label")} value={draft.phone_display} onChange={(v) => setDraftField("phone_display", v)} placeholder="000 000 000" />
            <Field label={t("admin.location_street_label")} value={draft.street} onChange={(v) => setDraftField("street", v)} placeholder={t("admin.location_street_placeholder")} />
            <Field label={t("admin.location_city_label")} value={draft.city} onChange={(v) => setDraftField("city", v)} placeholder={t("admin.location_city_placeholder")} />
            <Field label={t("admin.location_maps_label")} value={draft.maps_query} onChange={(v) => setDraftField("maps_query", v)} placeholder={t("admin.location_maps_placeholder")} hint={t("admin.location_maps_hint")} />
          </div>
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => { setShowAdd(false); setDraft(emptyDraft()); }}
              className="px-3 py-1.5 text-xs rounded-sm border border-warm-dark/20 text-warm-dark/60 hover:bg-warm-dark/5"
            >
              {t("admin.location_cancel")}
            </button>
            <button
              onClick={() => void handleAdd()}
              disabled={adding || !draft.street}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-sm bg-accent text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
            >
              <Plus size={12} />
              {adding ? t("admin.location_saving") : t("admin.location_add")}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-xs text-warm-dark/40 py-2">Lade Standorte…</p>
      ) : locations.length === 0 ? (
        <p className="text-xs text-warm-dark/40 py-2">Noch keine Standorte. Klicke auf „Standort hinzufügen".</p>
      ) : (
        <div className="space-y-2">
          {locations.map((loc) => (
            <LocationRow
              key={loc.id}
              loc={loc}
              onSave={async (id, d) => { await update(id, d); }}
              onDelete={async (id) => { await remove(id); }}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export function SettingsTab({ restaurantId, plan }: { restaurantId: string; plan?: "free" | "pro" | null }) {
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

  if (isLoading || !form) return (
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
          <Field
            label={t("admin.settings_menu_eyebrow_label")}
            value={form.menuEyebrow}
            onChange={(v) => set("menuEyebrow", v)}
            placeholder="z.B. Unsere Küche, La Nostra Cucina …"
            hint={t("admin.settings_menu_eyebrow_hint")}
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
              {/* Statistiken — immer sichtbar */}
              <>
                  <p className="mt-5 mb-1 text-xs font-semibold text-warm-dark/60 uppercase tracking-wide">Statistiken {form?.template === "asia" && <span className="normal-case font-normal text-accent/70">(erscheinen im Asia-Hero & Über-uns)</span>}</p>
                  <p className="mb-3 text-xs text-warm-dark/40">Erscheinen als Zahlen im Hero und im Über-uns-Bereich.</p>
                  <div className="grid gap-3">
                    {([
                      { valueKey: "stat1Value" as const, labelKey: "stat1Label" as const, label: "Statistik 1", tph: "z. B. 20+",   dph: "z. B. Jahre Erfahrung" },
                      { valueKey: "stat2Value" as const, labelKey: "stat2Label" as const, label: "Statistik 2", tph: "z. B. 50+",   dph: "z. B. Gerichte" },
                      { valueKey: "stat3Value" as const, labelKey: "stat3Label" as const, label: "Statistik 3", tph: "z. B. ★ 4.9", dph: "z. B. Google Rating" },
                    ]).map((f) => (
                      <div key={f.valueKey} className="rounded-sm border border-warm-dark/10 p-3 grid gap-3 sm:grid-cols-2">
                        <p className="sm:col-span-2 text-xs font-medium text-warm-dark/50">{f.label}</p>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-warm-dark/70">Wert</label>
                          <input
                            value={form?.[f.valueKey] ?? ""}
                            onChange={(e) => set(f.valueKey, e.target.value)}
                            placeholder={f.tph}
                            className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-warm-dark/70">Beschriftung</label>
                          <input value={form?.[f.labelKey] ?? ""} onChange={(e) => set(f.labelKey, e.target.value)} placeholder={f.dph} className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none" />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Karten-Form & Farbe — nur Asia */}
                  {form?.template === "asia" && (
                    <div className="mt-3 rounded-sm border border-accent/20 bg-accent/5 p-3 space-y-3">
                      <p className="text-xs font-semibold text-warm-dark/60 uppercase tracking-wide">Statistik-Karte <span className="normal-case font-normal text-accent/70">(Asia-Vorlage)</span></p>
                      <div>
                        <label className="mb-2 block text-xs font-medium text-warm-dark/70">Form</label>
                        <div className="flex gap-2 flex-wrap">
                          {([
                            { value: "none",    label: "Keiner",   preview: null },
                            { value: "square",  label: "Würfel",   preview: "rounded-sm" },
                            { value: "circle",  label: "Kreis",    preview: "rounded-full" },
                            { value: "diamond", label: "Raute",    preview: null },
                            { value: "hexagon", label: "Hexagon",  preview: null },
                          ] as { value: string; label: string; preview: string | null }[]).map(({ value, label, preview }) => {
                            const active = (form?.statShape ?? "none") === value;
                            const shapeColor = form?.statColor || "#c0392b";
                            return (
                              <button
                                key={value}
                                type="button"
                                onClick={() => set("statShape", value)}
                                className={`flex flex-col items-center gap-1.5 rounded border px-3 py-2 text-xs transition-colors ${active ? "border-accent bg-accent/5 font-semibold text-accent" : "border-warm-dark/15 text-warm-dark/60 hover:border-warm-dark/30"}`}
                              >
                                {value === "none" ? (
                                  <span className="h-6 w-6 flex items-center justify-center text-warm-dark/30 text-lg">—</span>
                                ) : value === "diamond" ? (
                                  <span className="h-6 w-6 flex items-center justify-center">
                                    <span style={{ width: 18, height: 18, background: active ? shapeColor : "#888", transform: "rotate(45deg)", display: "inline-block", opacity: active ? 1 : 0.4 }} />
                                  </span>
                                ) : value === "hexagon" ? (
                                  <span className="h-6 w-6 flex items-center justify-center">
                                    <svg width="20" height="20" viewBox="0 0 20 20">
                                      <polygon points="10,1 18,5.5 18,14.5 10,19 2,14.5 2,5.5" fill={active ? shapeColor : "#888"} opacity={active ? 1 : 0.4} />
                                    </svg>
                                  </span>
                                ) : (
                                  <span className={`h-6 w-6 ${preview ?? ""}`} style={{ background: active ? shapeColor : "#888", opacity: active ? 1 : 0.4 }} />
                                )}
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      {(form?.statShape ?? "none") !== "none" && (
                        <div>
                          <label className="mb-2 block text-xs font-medium text-warm-dark/70">Kartenfarbe</label>
                          <div className="flex items-center gap-3">
                            <input
                              type="color"
                              value={form?.statColor || "#c0392b"}
                              onChange={(e) => set("statColor", e.target.value)}
                              className="h-9 w-14 cursor-pointer rounded border border-warm-dark/20 p-0.5 bg-white"
                            />
                            <input
                              type="text"
                              value={form?.statColor || ""}
                              onChange={(e) => set("statColor", e.target.value)}
                              placeholder="#c0392b"
                              maxLength={20}
                              className="w-28 rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm font-mono focus:border-accent focus:outline-none"
                            />
                            {form?.statColor && (
                              <button type="button" onClick={() => set("statColor", "")} className="text-xs text-warm-dark/40 hover:text-warm-dark">Zurücksetzen</button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>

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

      <CustomDomainSection restaurantId={restaurantId} plan={plan} />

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

      <LocationsSection restaurantId={restaurantId} />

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
