import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Save, Loader2, Plus, X, Search } from "lucide-react";
import { loadSettings, saveSettings, parsedHours, type RestaurantSettings } from "@/hooks/useRestaurantSettings";
import { logAudit } from "@/hooks/useAuditLog";
import { toast } from "@/components/ui/sonner";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SITE_URL, SEO_CATEGORY_OPTIONS, SEO_PRICE_RANGE_OPTIONS, defaultSeoTitle, defaultSeoDescription,
} from "@/lib/seo";
import {
  parseSeoList, stringifySeoList, validateKeyword, addKeyword, removeKeyword, truncateWithEllipsis,
  titleLengthStatus, descriptionLengthStatus,
  SEO_TITLE_HARD_MAX, SEO_DESC_HARD_MAX, MAX_KEYWORD_LENGTH,
} from "./SeoTab.logic";

const inputCls = "w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none";
const labelCls = "mb-1 block text-xs font-medium text-warm-dark/70";

const STATUS_COLOR: Record<string, string> = {
  empty: "text-warm-dark/30",
  good: "text-green-600",
  warn: "text-amber-600",
  over: "text-red-500",
};

function SectionHeading({ n, title, desc }: { n: number; title: string; desc?: string }) {
  return (
    <div className="mb-4">
      <h3 className="font-serif text-xl font-semibold">
        <span className="text-accent">{n}. </span>{title}
      </h3>
      {desc && <p className="mt-1 text-xs text-warm-dark/50">{desc}</p>}
    </div>
  );
}

function KeywordTagInput({
  label, hint, placeholder, values, onChange,
}: {
  label: string; hint?: string; placeholder?: string;
  values: string[]; onChange: (v: string[]) => void;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState("");

  const handleAdd = () => {
    const error = validateKeyword(values, draft);
    if (error) {
      if (error === "duplicate") toast.error(t("admin.seo_keyword_error_duplicate"));
      else if (error === "too_long") toast.error(t("admin.seo_keyword_error_too_long"));
      else if (error === "limit_reached") toast.error(t("admin.seo_keyword_error_limit"));
      return;
    }
    onChange(addKeyword(values, draft));
    setDraft("");
  };

  return (
    <div>
      <label className={labelCls}>{label}</label>
      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          maxLength={MAX_KEYWORD_LENGTH}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAdd(); } }}
          className={`flex-1 ${inputCls}`}
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!draft.trim()}
          className="flex shrink-0 items-center gap-1 rounded-sm border border-warm-dark/20 px-3 py-2 text-sm hover:bg-warm-dark hover:text-warm-cream disabled:opacity-40"
        >
          <Plus size={14} /> {t("admin.seo_keyword_add")}
        </button>
      </div>
      {hint && <p className="mt-1 text-xs text-warm-dark/40">{hint}</p>}
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {values.length === 0 && <p className="text-xs text-warm-dark/30">{t("admin.seo_keyword_empty")}</p>}
        {values.map((kw, i) => (
          <span
            key={`${kw}-${i}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent"
          >
            {kw}
            <button
              type="button"
              onClick={() => onChange(removeKeyword(values, i))}
              aria-label={t("admin.seo_keyword_remove")}
              className="text-accent/60 hover:text-accent"
            >
              <X size={12} />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

function GooglePreview({ title, description, url }: { title: string; description: string; url: string }) {
  const displayTitle = truncateWithEllipsis(title, SEO_TITLE_HARD_MAX);
  const displayDesc = truncateWithEllipsis(description, SEO_DESC_HARD_MAX);
  return (
    <div className="max-w-xl rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5">
      <div className="flex items-center gap-2.5">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-warm-dark/10 text-[11px] font-semibold text-warm-dark/50">
          {(title || "R").trim().charAt(0).toUpperCase() || "R"}
        </div>
        <p className="truncate text-xs text-[#202124]">{url}</p>
      </div>
      <p className="mt-1.5 truncate text-lg leading-snug text-[#1a0dab]">{displayTitle}</p>
      <p className="mt-0.5 line-clamp-2 text-sm leading-snug text-[#4d5156]">{displayDesc}</p>
    </div>
  );
}

export function SeoTab({
  restaurantId, restaurantSlug, onNavigateToSettings,
}: {
  restaurantId: string;
  restaurantSlug?: string | null;
  onNavigateToSettings?: () => void;
}) {
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  // Which restaurant the fields below were loaded for — see SettingsTab.tsx
  // for why this matters: switching restaurants leaves the previous
  // restaurant's field values active until the async load below resolves,
  // and this tab autosaves on a debounce, so a stray keystroke (or even a
  // pending debounce from before the switch) in that window would save the
  // old restaurant's values into the new restaurant's row.
  const [fieldsRestaurantId, setFieldsRestaurantId] = useState<string | null>(null);

  // ── 1. Grundlegende SEO-Daten ──
  const [seoTitle, setSeoTitle] = useState("");
  const [seoMetaDescription, setSeoMetaDescription] = useState("");
  const [seoMainKeyword, setSeoMainKeyword] = useState("");

  // ── 2. Keywords ──
  const [seoKeywords, setSeoKeywords] = useState<string[]>([]);
  const [seoLocalKeywords, setSeoLocalKeywords] = useState<string[]>([]);
  const [seoAlternateNames, setSeoAlternateNames] = useState<string[]>([]);

  // ── 3. Lokale SEO-Daten / GEO ──
  const [street, setStreet] = useState("");     // geteilt mit Tab "Einstellungen"
  const [city, setCity] = useState("");         // geteilt mit Tab "Einstellungen"
  const [seoDistrict, setSeoDistrict] = useState("");
  const [seoCountry, setSeoCountry] = useState("");
  const [seoCategory, setSeoCategory] = useState("");
  const [seoCuisine, setSeoCuisine] = useState<string[]>([]);
  const [seoPriceRange, setSeoPriceRange] = useState("");
  const [seoLatitude, setSeoLatitude] = useState("");
  const [seoLongitude, setSeoLongitude] = useState("");

  // ── 4. GEO-/KI-Beschreibung ──
  const [seoSearchDescription, setSeoSearchDescription] = useState("");
  const [seoGeoDescription, setSeoGeoDescription] = useState("");

  // Read-only context, shown in an info box and used for the preview/placeholder — edited in "Einstellungen".
  const [context, setContext] = useState({ name: "", template: "restaurant", phone: "", hoursJson: "[]", heroDescription: "" });

  const autoSaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipNextAutoSave = useRef(true);

  useEffect(() => {
    setIsLoading(true);
    loadSettings(restaurantId).then((s) => {
      setSeoTitle(s.seoTitle);
      setSeoMetaDescription(s.seoMetaDescription);
      setSeoMainKeyword(s.seoMainKeyword);
      setSeoKeywords(parseSeoList(s.seoKeywordsJson));
      setSeoLocalKeywords(parseSeoList(s.seoLocalKeywordsJson));
      setSeoAlternateNames(parseSeoList(s.seoAlternateNamesJson));
      setStreet(s.street);
      setCity(s.city);
      setSeoDistrict(s.seoDistrict);
      setSeoCountry(s.seoCountry);
      setSeoCategory(s.seoCategory);
      setSeoCuisine(parseSeoList(s.seoCuisineJson));
      setSeoPriceRange(s.seoPriceRange);
      setSeoLatitude(s.seoLatitude);
      setSeoLongitude(s.seoLongitude);
      setSeoSearchDescription(s.seoSearchDescription);
      setSeoGeoDescription(s.seoGeoDescription);
      setContext({ name: s.name, template: s.template, phone: s.phone, hoursJson: s.hoursJson, heroDescription: s.heroDescription });
      skipNextAutoSave.current = true;
      setFieldsRestaurantId(restaurantId);
      setIsLoading(false);
    });
  }, [restaurantId]);

  const buildSettings = (current: RestaurantSettings): RestaurantSettings => ({
    ...current,
    street,
    city,
    seoTitle,
    seoMetaDescription,
    seoMainKeyword,
    seoKeywordsJson: stringifySeoList(seoKeywords),
    seoLocalKeywordsJson: stringifySeoList(seoLocalKeywords),
    seoAlternateNamesJson: stringifySeoList(seoAlternateNames),
    seoCuisineJson: stringifySeoList(seoCuisine),
    seoCategory,
    seoDistrict,
    seoCountry,
    seoPriceRange,
    seoLatitude,
    seoLongitude,
    seoSearchDescription,
    seoGeoDescription,
  });

  const saveAll = async () => {
    setIsSaving(true);
    const current = await loadSettings(restaurantId);
    const toSave = buildSettings(current);
    const err = await saveSettings(toSave, restaurantId);
    setIsSaving(false);
    return err;
  };

  // Debounced autosave, mirrors PopupTab/DesignTab — a stray field left
  // unsaved is easy to lose otherwise since this tab has many fields.
  useEffect(() => {
    if (isLoading || fieldsRestaurantId !== restaurantId) return;
    if (skipNextAutoSave.current) {
      skipNextAutoSave.current = false;
      return;
    }
    if (autoSaveTimeoutRef.current) clearTimeout(autoSaveTimeoutRef.current);
    autoSaveTimeoutRef.current = setTimeout(() => {
      void saveAll();
    }, 1200);
    return () => {
      if (autoSaveTimeoutRef.current) clearTimeout(autoSaveTimeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    seoTitle, seoMetaDescription, seoMainKeyword, seoKeywords, seoLocalKeywords, seoAlternateNames,
    street, city, seoDistrict, seoCountry, seoCategory, seoCuisine, seoPriceRange, seoLatitude, seoLongitude,
    seoSearchDescription, seoGeoDescription,
  ]);

  const handleSave = async () => {
    const err = await saveAll();
    if (err) {
      toast.error(`Fehler: ${err}`);
    } else {
      void logAudit({ action: "seo.save", restaurantId });
      toast.success(t("admin.seo_save_ok"));
    }
  };

  if (isLoading || fieldsRestaurantId !== restaurantId) {
    return (
      <div className="space-y-6">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="rounded-lg border border-warm-dark/10 bg-white p-6 shadow-sm space-y-4">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
    );
  }

  const fallbackTitle = defaultSeoTitle(context.name, seoCategory, city, context.template);
  const fallbackDescription = context.heroDescription.trim() || defaultSeoDescription(context.name, seoCategory, city, context.template);
  const previewTitle = seoTitle.trim() || fallbackTitle;
  const previewDescription = seoMetaDescription.trim() || fallbackDescription;
  const previewUrl = `${SITE_URL.replace(/^https?:\/\//, "")}${restaurantSlug ? `/?r=${restaurantSlug}` : ""}`;
  const hoursCount = parsedHours(context.hoursJson).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Search size={18} className="text-accent" />
          <h2 className="font-serif text-2xl font-semibold">{t("admin.tab_seo")}</h2>
        </div>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={isSaving}
          className="flex items-center justify-center gap-2 rounded-sm bg-accent px-5 py-2.5 text-sm font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
        >
          {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          {t("admin.settings_save")}
        </button>
      </div>

      {/* 1. Grundlegende SEO-Daten */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm space-y-4">
        <SectionHeading n={1} title={t("admin.seo_section_basic")} desc={t("admin.seo_section_basic_desc")} />
        <div>
          <label className={labelCls}>{t("admin.seo_field_title")}</label>
          <input
            type="text"
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value)}
            placeholder={fallbackTitle}
            maxLength={90}
            className={inputCls}
          />
          <div className="mt-1 flex items-center justify-between">
            <p className="text-xs text-warm-dark/40">{t("admin.seo_title_hint")}</p>
            <p className={`text-xs ${STATUS_COLOR[titleLengthStatus(seoTitle)]}`}>{seoTitle.length}/{SEO_TITLE_HARD_MAX}</p>
          </div>
        </div>
        <div>
          <label className={labelCls}>{t("admin.seo_field_meta_description")}</label>
          <textarea
            rows={3}
            value={seoMetaDescription}
            onChange={(e) => setSeoMetaDescription(e.target.value)}
            placeholder={fallbackDescription}
            maxLength={300}
            className={`${inputCls} resize-none`}
          />
          <div className="mt-1 flex items-center justify-between">
            <p className="text-xs text-warm-dark/40">{t("admin.seo_meta_description_hint")}</p>
            <p className={`text-xs ${STATUS_COLOR[descriptionLengthStatus(seoMetaDescription)]}`}>{seoMetaDescription.length}/{SEO_DESC_HARD_MAX}</p>
          </div>
        </div>
        <div>
          <label className={labelCls}>{t("admin.seo_field_main_keyword")}</label>
          <input
            type="text"
            value={seoMainKeyword}
            onChange={(e) => setSeoMainKeyword(e.target.value)}
            placeholder={t("admin.seo_main_keyword_placeholder")}
            maxLength={80}
            className={inputCls}
          />
          <p className="mt-1 text-xs text-warm-dark/40">{t("admin.seo_field_main_keyword_hint")}</p>
        </div>
      </section>

      {/* 2. Keywords */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm space-y-5">
        <SectionHeading n={2} title={t("admin.seo_section_keywords")} desc={t("admin.seo_section_keywords_desc")} />
        <KeywordTagInput
          label={t("admin.seo_field_keywords")}
          placeholder={t("admin.seo_keywords_placeholder")}
          values={seoKeywords}
          onChange={setSeoKeywords}
        />
        <KeywordTagInput
          label={t("admin.seo_field_local_keywords")}
          placeholder={t("admin.seo_local_keywords_placeholder")}
          values={seoLocalKeywords}
          onChange={setSeoLocalKeywords}
        />
        <KeywordTagInput
          label={t("admin.seo_field_alternate_names")}
          placeholder={t("admin.seo_alternate_names_placeholder")}
          values={seoAlternateNames}
          onChange={setSeoAlternateNames}
        />
      </section>

      {/* 3. Lokale SEO-Daten */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm space-y-4">
        <SectionHeading n={3} title={t("admin.seo_section_local")} desc={t("admin.seo_section_local_desc")} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className={labelCls}>{t("admin.seo_field_street")}</label>
            <input type="text" value={street} onChange={(e) => setStreet(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t("admin.seo_field_city")}</label>
            <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="12345 Stadt" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t("admin.seo_field_district")}</label>
            <input type="text" value={seoDistrict} onChange={(e) => setSeoDistrict(e.target.value)} placeholder={t("admin.seo_district_placeholder")} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t("admin.seo_field_country")}</label>
            <input type="text" value={seoCountry} onChange={(e) => setSeoCountry(e.target.value)} placeholder="Deutschland" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t("admin.seo_field_category")}</label>
            <select value={seoCategory} onChange={(e) => setSeoCategory(e.target.value)} className={inputCls}>
              <option value="">{t("admin.seo_price_range_none")}</option>
              {SEO_CATEGORY_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t("admin.seo_field_price_range")}</label>
            <select value={seoPriceRange} onChange={(e) => setSeoPriceRange(e.target.value)} className={inputCls}>
              <option value="">{t("admin.seo_price_range_none")}</option>
              {SEO_PRICE_RANGE_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
            </select>
          </div>
        </div>
        <p className="text-xs text-warm-dark/40">{t("admin.seo_local_shared_hint")}</p>

        <KeywordTagInput
          label={t("admin.seo_field_cuisine")}
          placeholder={t("admin.seo_cuisine_placeholder")}
          values={seoCuisine}
          onChange={setSeoCuisine}
        />

        <div>
          <label className={labelCls}>{t("admin.seo_field_coordinates")}</label>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text" inputMode="decimal" value={seoLatitude} onChange={(e) => setSeoLatitude(e.target.value)}
              placeholder={t("admin.seo_field_latitude")} maxLength={20} className={inputCls}
            />
            <input
              type="text" inputMode="decimal" value={seoLongitude} onChange={(e) => setSeoLongitude(e.target.value)}
              placeholder={t("admin.seo_field_longitude")} maxLength={20} className={inputCls}
            />
          </div>
          <p className="mt-1 text-xs text-warm-dark/40">{t("admin.seo_coordinates_hint")}</p>
        </div>

        <div className="rounded-sm border border-warm-dark/10 bg-warm-cream/40 p-3.5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-warm-dark/50">{t("admin.seo_local_context_title")}</p>
          <div className="grid gap-1 text-xs text-warm-dark/60 sm:grid-cols-2">
            <p><span className="font-medium">{t("admin.seo_local_context_phone")}:</span> {context.phone || t("admin.seo_local_context_empty")}</p>
            <p><span className="font-medium">{t("admin.seo_local_context_hours")}:</span> {hoursCount > 0 ? `${hoursCount} ${t("admin.seo_local_context_entries")}` : t("admin.seo_local_context_empty")}</p>
          </div>
          {onNavigateToSettings && (
            <button type="button" onClick={onNavigateToSettings} className="mt-2 text-xs font-medium text-accent hover:underline">
              {t("admin.seo_local_context_link")} →
            </button>
          )}
        </div>
      </section>

      {/* 4. GEO-/KI-Beschreibung */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm space-y-4">
        <SectionHeading n={4} title={t("admin.seo_section_geo")} desc={t("admin.seo_section_geo_desc")} />
        <div>
          <label className={labelCls}>{t("admin.seo_field_search_description")}</label>
          <textarea
            rows={3}
            value={seoSearchDescription}
            onChange={(e) => setSeoSearchDescription(e.target.value)}
            className={`${inputCls} resize-none`}
            maxLength={600}
          />
          <p className="mt-1 text-xs text-warm-dark/40">{t("admin.seo_search_description_hint")}</p>
        </div>
        <div>
          <label className={labelCls}>{t("admin.seo_field_geo_description")}</label>
          <textarea
            rows={3}
            value={seoGeoDescription}
            onChange={(e) => setSeoGeoDescription(e.target.value)}
            className={`${inputCls} resize-none`}
            maxLength={600}
          />
          <p className="mt-1 text-xs text-warm-dark/40">{t("admin.seo_geo_description_hint")}</p>
        </div>
      </section>

      {/* 5. Vorschau der Suchmaschinendarstellung */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm">
        <SectionHeading n={5} title={t("admin.seo_section_preview")} desc={t("admin.seo_section_preview_desc")} />
        <GooglePreview title={previewTitle} description={previewDescription} url={previewUrl} />
      </section>

      <div className="flex justify-end">
        <button
          type="button"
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
