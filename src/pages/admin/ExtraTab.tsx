import { useState, useEffect } from "react";
import { Reorder, useDragControls } from "framer-motion";
import {
  Save, Loader2, ChevronUp, ChevronDown,
  Plus, Trash2, MapPin, GripVertical,
} from "lucide-react";
import { loadSettings, saveSettings, clearSettingsCache, type RestaurantSettings } from "@/hooks/useRestaurantSettings";
import { useRestaurantLocations, SQL_LOCATIONS_SETUP, type LocationDraft, type RestaurantLocation } from "@/hooks/useRestaurantLocations";
import { loadTranslations, saveTranslations, SUPPORTED_LANGS, type SupportedLang } from "@/hooks/useTranslations";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/sonner";
import { Skeleton } from "@/components/ui/skeleton";

// ── Types ─────────────────────────────────────────────────────────────────────
type FaqItem = { question: string; answer: string };

// Stat label translations — the German label stays the plain settings field
// (stat1Label etc., edited below); these hold overrides for the other languages
// so the label actually changes when a visitor switches language.
const STAT_LABEL_KEYS = ["stat1_label", "stat2_label", "stat3_label"] as const;
type StatLabelTranslations = Record<SupportedLang, { stat1_label: string; stat2_label: string; stat3_label: string }>;
const emptyStatLabelTr = (): StatLabelTranslations => {
  const empty = { stat1_label: "", stat2_label: "", stat3_label: "" };
  return { de: { ...empty }, en: { ...empty }, fr: { ...empty }, ar: { ...empty }, es: { ...empty }, it: { ...empty } };
};

// ── Template section definitions ──────────────────────────────────────────────
const TEMPLATE_SECTIONS: Record<string, { key: string; label: string }[]> = {
  restaurant: [
    { key: "about",        label: "Über uns" },
    { key: "marquee",      label: "Ticker-Band" },
    { key: "menu",         label: "Speisekarte" },
    { key: "testimonials", label: "Bewertungen" },
    { key: "gallery",      label: "Galerie" },
    { key: "blog",         label: "News" },
    { key: "career",       label: "Karriere" },
    { key: "reservation",  label: "Reservierung" },
    { key: "delivery",     label: "Lieferung" },
    { key: "tgtw",         label: "Too Good To Waste" },
    { key: "faq",          label: "FAQ" },
  ],
  cafe: [
    { key: "about",        label: "Über uns" },
    { key: "menu",         label: "Speisekarte" },
    { key: "gallery",      label: "Galerie" },
    { key: "testimonials", label: "Bewertungen" },
    { key: "blog",         label: "News" },
    { key: "career",       label: "Karriere" },
    { key: "reservation",  label: "Reservierung" },
    { key: "delivery",     label: "Lieferung" },
    { key: "tgtw",         label: "Too Good To Waste" },
    { key: "marquee",      label: "Ticker-Band" },
    { key: "faq",          label: "FAQ" },
  ],
  modern: [
    { key: "about",        label: "Über uns" },
    { key: "menu",         label: "Speisekarte" },
    { key: "gallery",      label: "Galerie" },
    { key: "testimonials", label: "Bewertungen" },
    { key: "blog",         label: "News" },
    { key: "hours",        label: "Öffnungszeiten" },
    { key: "career",       label: "Karriere" },
    { key: "reservation",  label: "Reservierung" },
    { key: "delivery",     label: "Lieferung" },
    { key: "tgtw",         label: "Too Good To Waste" },
    { key: "marquee",      label: "Ticker-Band" },
    { key: "faq",          label: "FAQ" },
  ],
  elegant: [
    { key: "about",        label: "Über uns" },
    { key: "menu",         label: "Speisekarte" },
    { key: "gallery",      label: "Galerie" },
    { key: "testimonials", label: "Bewertungen" },
    { key: "blog",         label: "News" },
    { key: "career",       label: "Karriere" },
    { key: "reservation",  label: "Reservierung" },
    { key: "delivery",     label: "Lieferung" },
    { key: "tgtw",         label: "Too Good To Waste" },
    { key: "marquee",      label: "Ticker-Band" },
    { key: "faq",          label: "FAQ" },
  ],
  bazaar: [
    { key: "about",        label: "Über uns" },
    { key: "menu",         label: "Speisekarte" },
    { key: "gallery",      label: "Galerie" },
    { key: "testimonials", label: "Bewertungen" },
    { key: "blog",         label: "News" },
    { key: "career",       label: "Karriere" },
    { key: "reservation",  label: "Reservierung" },
    { key: "delivery",     label: "Lieferung" },
    { key: "tgtw",         label: "Too Good To Waste" },
    { key: "marquee",      label: "Ticker-Band" },
    { key: "faq",          label: "FAQ" },
  ],
  asia: [
    { key: "about",        label: "Über uns" },
    { key: "menu",         label: "Speisekarte" },
    { key: "gallery",      label: "Galerie" },
    { key: "testimonials", label: "Bewertungen" },
    { key: "blog",         label: "News" },
    { key: "career",       label: "Karriere" },
    { key: "reservation",  label: "Reservierung" },
    { key: "delivery",     label: "Lieferung" },
    { key: "tgtw",         label: "Too Good To Waste" },
    { key: "marquee",      label: "Ticker-Band" },
    { key: "faq",          label: "FAQ" },
  ],
  pizza: [
    { key: "about",        label: "Our Story" },
    { key: "menu",         label: "Menü-Karussell" },
    { key: "testimonials", label: "Bewertungen" },
    { key: "gallery",      label: "Galerie" },
    { key: "blog",         label: "News" },
    { key: "career",       label: "Karriere" },
    { key: "reservation",  label: "Reservierung" },
    { key: "delivery",     label: "Lieferung" },
    { key: "tgtw",         label: "Too Good To Waste" },
    { key: "marquee",      label: "Ticker-Band" },
    { key: "faq",          label: "FAQ" },
  ],
};

function getSectionOrder(json: string, defaults: { key: string }[]): string[] {
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as string[];
  } catch { /* fall through */ }
  return defaults.map((d) => d.key);
}

// ── Field helper (shared by LocationRow and LocationsSection) ─────────────────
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

// ── emptyDraft ────────────────────────────────────────────────────────────────
function emptyDraft(): LocationDraft {
  return { name: "", street: "", city: "", maps_query: "", phone: "", phone_display: "", sort_order: 0 };
}

// ── LocationRow ───────────────────────────────────────────────────────────────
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

// ── LocationsSection ──────────────────────────────────────────────────────────
function LocationsSection({
  restaurantId,
  form,
  setForm,
  saveSettings,
}: {
  restaurantId: string;
  form: RestaurantSettings;
  setForm: (f: RestaurantSettings) => void;
  saveSettings: (f: RestaurantSettings, id: string) => Promise<void>;
}) {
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
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl font-semibold">{t("admin.section_locations_title", { defaultValue: "Standorte" })}</h3>
          <p className="text-xs text-warm-dark/50 mt-0.5">{t("admin.section_locations_desc", { defaultValue: "Mehrere Filialen oder Adressen verwalten" })}</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            const next = { ...form, locationsVisible: form.locationsVisible === "false" ? "true" : "false" };
            setForm(next);
            await saveSettings(next, restaurantId);
              clearSettingsCache(restaurantId);
            toast.success(form.locationsVisible === "false" ? "Standorte angezeigt" : "Standorte versteckt");
          }}
          className={`shrink-0 px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
            form.locationsVisible !== "false"
              ? "bg-accent text-accent-foreground hover:bg-accent/90"
              : "bg-warm-dark/10 text-warm-dark hover:bg-warm-dark/20"
          }`}
        >
          {form.locationsVisible !== "false" ? t("admin.section_visible", { defaultValue: "Sichtbar" }) : t("admin.section_hidden", { defaultValue: "Versteckt" })}
        </button>
      </div>

      <div className="mb-3 sm:flex gap-3 items-center">
        <button
          onClick={() => { setShowAdd((s) => !s); setErrMsg(null); }}
          className="w-full sm:w-auto flex items-center justify-center gap-1.5 rounded-sm border border-warm-dark/20 px-3 py-2 text-sm hover:bg-warm-dark hover:text-warm-cream transition-colors"
        >
          <Plus size={14} /> {t("admin.section_locations_add", { defaultValue: "Standort hinzufügen" })}
        </button>
      </div>

      {errMsg && (
        <div className="mb-3 rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          <p className="font-semibold mb-1">{t("admin.error", { defaultValue: "Fehler" })}</p>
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


// ── SectionOrderEditor ────────────────────────────────────────────────────────
// Maps a section key to its i18n label key (reusing the design-tab section
// labels). Anything without a mapping falls back to the hardcoded German label.
const SECTION_LABEL_KEY: Record<string, string> = {
  about: "admin.design_section_about",
  menu: "admin.design_section_menu",
  gallery: "admin.design_section_gallery",
  testimonials: "admin.design_section_testimonials",
  blog: "admin.design_section_news",
  career: "admin.design_section_career",
  reservation: "admin.design_section_reservation",
  delivery: "admin.design_section_delivery",
  tgtw: "admin.design_section_tgtw",
  marquee: "admin.design_section_marquee",
  locations: "admin.design_section_locations",
  faq: "admin.design_section_faq",
  hours: "admin.section_hours",
};

// Every section that renders an eyebrow, mapped to its setting key + the section
// label (reuses the design-tab section labels). Edited together in one card.
const EYEBROW_FIELDS: { key: keyof RestaurantSettings; labelKey: string; placeholder: string }[] = [
  { key: "aboutEyebrow",       labelKey: "admin.design_section_about",        placeholder: "Über uns" },
  { key: "menuEyebrow",        labelKey: "admin.design_section_menu",         placeholder: "Speisekarte" },
  { key: "galleryEyebrow",     labelKey: "admin.design_section_gallery",      placeholder: "Galerie" },
  { key: "reviewsEyebrow",     labelKey: "admin.design_section_testimonials", placeholder: "Bewertungen" },
  { key: "reservationEyebrow", labelKey: "admin.design_section_reservation",  placeholder: "Reservierung" },
  { key: "deliveryEyebrow",    labelKey: "admin.design_section_delivery",     placeholder: "Bestellservice" },
  { key: "tgtwEyebrow",        labelKey: "admin.design_section_tgtw",         placeholder: "Too Good To Waste" },
  { key: "careerEyebrow",      labelKey: "admin.design_section_career",       placeholder: "Karriere" },
  { key: "newsEyebrow",        labelKey: "admin.design_section_news",         placeholder: "News" },
  { key: "contactEyebrow",     labelKey: "admin.design_section_contact",      placeholder: "Kontakt" },
  { key: "faqEyebrow",         labelKey: "admin.design_section_faq",          placeholder: "FAQ" },
];

function SectionOrderEditor({
  form,
  saveField,
}: {
  form: RestaurantSettings;
  saveField: (key: keyof RestaurantSettings, value: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const template = form.template || "restaurant";
  const templateSections = TEMPLATE_SECTIONS[template] ?? TEMPLATE_SECTIONS["restaurant"];

  const currentOrder = getSectionOrder(form.sectionOrder || "", templateSections);
  // Filter to only keys that exist in this template
  const validKeys = new Set(templateSections.map((s) => s.key));
  const persistedKeys = currentOrder.filter((k) => validKeys.has(k));
  // Append any template sections not yet in the order
  templateSections.forEach((s) => {
    if (!persistedKeys.includes(s.key)) persistedKeys.push(s.key);
  });

  // Local order so drag feels instant; synced from props when they change.
  const [order, setOrder] = useState<string[]>(persistedKeys);
  useEffect(() => {
    // Re-sync if the persisted order (or template) changes externally.
    if (JSON.stringify(order) !== JSON.stringify(persistedKeys)) {
      setOrder(persistedKeys);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.sectionOrder, template]);

  const labelOf = (key: string) => {
    const fallback = templateSections.find((s) => s.key === key)?.label ?? key;
    const i18nKey = SECTION_LABEL_KEY[key];
    return i18nKey ? t(i18nKey, { defaultValue: fallback }) : fallback;
  };

  const persist = (next: string[]) => {
    void saveField("sectionOrder", JSON.stringify(next));
  };

  // Drag end: persist whatever order the list settled into.
  const handleReorder = (next: string[]) => setOrder(next);
  const commit = () => {
    if (JSON.stringify(order) !== JSON.stringify(persistedKeys)) persist(order);
  };

  const move = (idx: number, dir: -1 | 1) => {
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= order.length) return;
    const next = [...order];
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
    setOrder(next);
    persist(next);
  };

  return (
    <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm">
      <div className="mb-3">
        <h3 className="font-serif text-xl font-semibold">{t("admin.section_order_title", { defaultValue: "Sektionsreihenfolge" })}</h3>
        <p className="text-xs text-warm-dark/50 mt-0.5">
          {t("admin.section_order_desc_pre", { defaultValue: "Ziehe die Sektionen am Griff" })} <GripVertical size={11} className="inline -mt-0.5 text-warm-dark/40" /> {t("admin.section_order_desc_post", { defaultValue: "in die gewünschte Reihenfolge – oder nutze die Pfeile." })}
        </p>
        <p className="mt-1 text-xs text-warm-dark/40 italic">
          {t("admin.section_order_hint", { defaultValue: "Hero und Footer sind immer an erster/letzter Position und nicht verschiebbar." })}
        </p>
      </div>

      <Reorder.Group axis="y" values={order} onReorder={handleReorder} className="space-y-2">
        {order.map((key, idx) => (
          <SectionOrderRow
            key={key}
            value={key}
            label={labelOf(key)}
            index={idx}
            isFirst={idx === 0}
            isLast={idx === order.length - 1}
            onMove={move}
            onCommit={commit}
          />
        ))}
      </Reorder.Group>
    </section>
  );
}

function SectionOrderRow({
  value, label, index, isFirst, isLast, onMove, onCommit,
}: {
  value: string;
  label: string;
  index: number;
  isFirst: boolean;
  isLast: boolean;
  onMove: (idx: number, dir: -1 | 1) => void;
  onCommit: () => void;
}) {
  const controls = useDragControls();

  return (
    <Reorder.Item
      value={value}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onCommit}
      whileDrag={{ scale: 1.02, boxShadow: "0 8px 24px rgba(0,0,0,0.12)" }}
      className="flex items-center gap-3 rounded-sm border border-warm-dark/15 bg-warm-cream/30 px-3 py-2.5 select-none"
    >
      {/* Drag handle */}
      <button
        type="button"
        onPointerDown={(e) => controls.start(e)}
        className="shrink-0 cursor-grab active:cursor-grabbing touch-none p-0.5 text-warm-dark/30 hover:text-warm-dark transition-colors"
        title="Zum Verschieben ziehen"
        aria-label={`${label} verschieben`}
      >
        <GripVertical size={16} />
      </button>

      {/* Move arrows */}
      <div className="flex flex-col gap-0.5 shrink-0">
        <button
          type="button"
          onClick={() => onMove(index, -1)}
          disabled={isFirst}
          className="p-0.5 rounded text-warm-dark/30 hover:text-warm-dark disabled:opacity-20 transition-colors"
          title="Nach oben"
        >
          <ChevronUp size={14} />
        </button>
        <button
          type="button"
          onClick={() => onMove(index, 1)}
          disabled={isLast}
          className="p-0.5 rounded text-warm-dark/30 hover:text-warm-dark disabled:opacity-20 transition-colors"
          title="Nach unten"
        >
          <ChevronDown size={14} />
        </button>
      </div>

      {/* Position number */}
      <span className="w-5 text-center text-xs text-warm-dark/35 shrink-0 font-mono">{index + 1}</span>

      {/* Section label */}
      <span className="flex-1 text-sm font-medium text-warm-dark">{label}</span>
    </Reorder.Item>
  );
}

// ── Main ExtraTab ─────────────────────────────────────────────────────────────
export function ExtraTab({ restaurantId }: { restaurantId: string }) {
  const { t } = useTranslation();
  const [form, setForm]               = useState<RestaurantSettings | null>(null);
  // Which restaurant `form` was loaded for — see SettingsTab.tsx for why this
  // matters: without it, switching restaurants leaves the previous
  // restaurant's form visible and editable for the whole network round-trip,
  // and saveField() below fires on every field change (not just an explicit
  // Speichern click), so even a stray edit in that window writes the old
  // restaurant's value into the new restaurant's row.
  const [formRestaurantId, setFormRestaurantId] = useState<string | null>(null);
  const [isLoading, setIsLoading]     = useState(true);
  const [isSaving, setIsSaving]       = useState(false);
  const [faqItems, setFaqItems]       = useState<FaqItem[]>([]);
  const [faqDirty, setFaqDirty]       = useState(false);
  const [statTr, setStatTr]           = useState<StatLabelTranslations>(emptyStatLabelTr());
  const [statTrLang, setStatTrLang]   = useState<SupportedLang>("en");

  // Load settings
  useEffect(() => {
    setIsLoading(true);
    Promise.all([loadSettings(restaurantId), loadTranslations(restaurantId)]).then(([s, tr]) => {
      setForm(s);
      try {
        const faq = JSON.parse(s.faqJson || "[]");
        if (Array.isArray(faq)) setFaqItems(faq);
      } catch { /* use default */ }
      const filled = emptyStatLabelTr();
      for (const lang of SUPPORTED_LANGS) {
        for (const key of STAT_LABEL_KEYS) {
          filled[lang][key] = tr[lang][`about:about:${key}`] ?? "";
        }
      }
      setStatTr(filled);
      setFormRestaurantId(restaurantId);
      setIsLoading(false);
    });
  }, [restaurantId]);

  // Persist a single key immediately (for order & other changes)
  const saveField = async (key: keyof RestaurantSettings, value: string) => {
    if (!form) return;
    const next = { ...form, [key]: value };
    setForm(next);
    await saveSettings(next, restaurantId);
    clearSettingsCache(restaurantId);
  };

  // Save FAQ
  const saveFaq = async () => {
    if (!form) return;
    setIsSaving(true);
    await saveField("faqJson", JSON.stringify(faqItems));
    setFaqDirty(false);
    setIsSaving(false);
    toast.success("FAQ gespeichert");
  };

  const addFaqItem = () => {
    setFaqItems(prev => [...prev, { question: "", answer: "" }]);
    setFaqDirty(true);
  };

  const updateFaq = (i: number, field: keyof FaqItem, val: string) => {
    setFaqItems(prev => prev.map((item, idx) => idx === i ? { ...item, [field]: val } : item));
    setFaqDirty(true);
  };

  const removeFaq = (i: number) => {
    setFaqItems(prev => prev.filter((_, idx) => idx !== i));
    setFaqDirty(true);
  };

  if (isLoading || !form || formRestaurantId !== restaurantId) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="rounded-lg border border-warm-dark/10 bg-white p-4">
            <Skeleton className="h-8 w-full" />
          </div>
        ))}
      </div>
    );
  }

  const inputCls = "w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none";
  const labelCls = "mb-1 block text-xs font-medium text-warm-dark/70";

  return (
    <div className="space-y-4">

      {/* Intro */}
      <div className="rounded-lg border border-warm-dark/15 bg-warm-cream/40 px-4 py-3">
        <p className="text-xs text-warm-dark/60 leading-relaxed">
          {t("admin.extra_intro", { defaultValue: "Verwalte die Reihenfolge aller Sektionen auf deiner Website. Nutze die Pfeile um zu sortieren und die Toggle-Buttons um Sektionen ein-/auszublenden." })}
        </p>
      </div>

      {/* ── Section Order Editor ── */}
      {form && <SectionOrderEditor form={form} saveField={saveField} />}

      {/* ── Section Eyebrows ── */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm">
        <div className="mb-3">
          <h3 className="font-serif text-xl font-semibold">{t("admin.eyebrows_title", { defaultValue: "Eyebrows der Sektionen" })}</h3>
          <p className="mt-0.5 text-xs text-warm-dark/50">
            {t("admin.eyebrows_desc", { defaultValue: "Die kleine Überschrift über jedem Sektionstitel. Leer lassen, um den Standardtext zu verwenden." })}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {EYEBROW_FIELDS.map((f) => (
            <div key={f.key}>
              <label className={labelCls}>{t(f.labelKey, { defaultValue: f.placeholder })}</label>
              <input
                type="text"
                value={(form[f.key] as string) || ""}
                placeholder={f.placeholder}
                onChange={(e) => setForm((prev) => (prev ? { ...prev, [f.key]: e.target.value } : prev))}
                onBlur={() => void saveField(f.key, (form[f.key] as string) || "")}
                className={inputCls}
              />
            </div>
          ))}
        </div>
      </section>

      {/* ── Locations Section ── */}
      <LocationsSection restaurantId={restaurantId} form={form} setForm={setForm} saveSettings={saveSettings} />

      {/* ── Stats Editor ── */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl font-semibold">{t("admin.section_stats_title", { defaultValue: "Statistiken" })}</h3>
            <p className="text-xs text-warm-dark/50 mt-0.5">
              {t("admin.section_stats_desc", { defaultValue: "Bearbeite die drei Statistiken, die in deinem Template angezeigt werden." })}
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!form) return;
              const next = { ...form, statsVisible: form.statsVisible === "false" ? "true" : "false" };
              setForm(next);
              await saveSettings(next, restaurantId);
              clearSettingsCache(restaurantId);
              toast.success(form.statsVisible === "false" ? "Statistiken angezeigt" : "Statistiken versteckt");
            }}
            className={`shrink-0 px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
              form.statsVisible !== "false"
                ? "bg-accent text-accent-foreground hover:bg-accent/90"
                : "bg-warm-dark/10 text-warm-dark hover:bg-warm-dark/20"
            }`}
          >
            {form.statsVisible !== "false" ? t("admin.section_visible", { defaultValue: "Sichtbar" }) : t("admin.section_hidden", { defaultValue: "Versteckt" })}
          </button>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {([
            { vk: "stat1Value", lk: "stat1Label", label: "Stat 1" },
            { vk: "stat2Value", lk: "stat2Label", label: "Stat 2" },
            { vk: "stat3Value", lk: "stat3Label", label: "Stat 3" },
          ] as { vk: keyof RestaurantSettings; lk: keyof RestaurantSettings; label: string }[]).map(({ vk, lk, label }) => (
            <div key={label}>
              <label className={labelCls}>{label}</label>
              <input type="text" value={(form[vk] as string) || ""} placeholder="20+"
                onChange={e => setForm(f => f ? { ...f, [vk]: e.target.value } : f)}
                className={inputCls + " mb-1"} />
              <input type="text" value={(form[lk] as string) || ""} placeholder="Jahre"
                onChange={e => setForm(f => f ? { ...f, [lk]: e.target.value } : f)}
                className={inputCls} />
            </div>
          ))}
        </div>

        {/* Beschriftungen in anderen Sprachen — der deutsche Text oben bleibt
            die Basis; hier wird nur die Übersetzung für andere Sprachen gepflegt. */}
        <div className="mt-5 border-t border-warm-dark/10 pt-4">
          <p className="mb-1 text-xs font-semibold text-warm-dark/60 uppercase tracking-wide">
            {t("admin.section_stats_translations_title", { defaultValue: "Beschriftungen in anderen Sprachen" })}
          </p>
          <p className="mb-3 text-xs text-warm-dark/40">
            {t("admin.section_stats_translations_desc", { defaultValue: "Leer lassen, um den deutschen Text zu verwenden." })}
          </p>
          <div className="mb-3 flex gap-1 overflow-x-auto scrollbar-none border-b border-warm-dark/10 pb-1">
            {SUPPORTED_LANGS.filter((lng) => lng !== "de").map((lng) => (
              <button
                key={lng}
                type="button"
                onClick={() => setStatTrLang(lng)}
                className={`shrink-0 px-3 py-1.5 text-xs font-medium rounded-t-sm transition-colors ${
                  statTrLang === lng ? "bg-accent text-accent-foreground" : "text-warm-dark/50 hover:text-warm-dark"
                }`}
              >
                {t(`admin.lang_${lng}`)}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-3">
            {([
              { key: "stat1_label" as const, lk: "stat1Label" as const, label: "Stat 1" },
              { key: "stat2_label" as const, lk: "stat2Label" as const, label: "Stat 2" },
              { key: "stat3_label" as const, lk: "stat3Label" as const, label: "Stat 3" },
            ]).map(({ key, lk, label }) => (
              <div key={key}>
                <label className={labelCls}>{label}</label>
                <input
                  type="text"
                  value={statTr[statTrLang][key]}
                  placeholder={(form[lk] as string) || ""}
                  onChange={(e) => setStatTr((prev) => ({ ...prev, [statTrLang]: { ...prev[statTrLang], [key]: e.target.value } }))}
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={async () => {
            if (!form) return;
            setIsSaving(true);
            await saveSettings(form, restaurantId);
            clearSettingsCache(restaurantId);
            const trRows: Parameters<typeof saveTranslations>[0] = [];
            for (const lang of SUPPORTED_LANGS) {
              if (lang === "de") continue;
              for (const key of STAT_LABEL_KEYS) {
                trRows.push({ lang, section: "about", ref_id: "about", key, value: statTr[lang][key] });
              }
            }
            await saveTranslations(trRows, restaurantId);
            setIsSaving(false);
            toast.success("Statistiken gespeichert");
          }}
          className="mt-4 flex items-center gap-2 rounded-sm bg-accent px-3 py-2 text-xs font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
          disabled={isSaving}
        >
          {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
          {t("admin.settings_save", { defaultValue: "Speichern" })}
        </button>
      </section>

      {/* ── Marquee Editor ── */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl font-semibold">{t("admin.section_marquee_title", { defaultValue: "Ticker-Band" })}</h3>
            <p className="text-xs text-warm-dark/50 mt-0.5">
              {t("admin.section_marquee_desc", { defaultValue: "Ein horizontales Laufband mit deinen Angeboten und News." })}
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!form) return;
              const next = { ...form, marqueeVisible: form.marqueeVisible === "false" ? "true" : "false" };
              setForm(next);
              await saveSettings(next, restaurantId);
              clearSettingsCache(restaurantId);
              clearSettingsCache(restaurantId);
              toast.success(form.marqueeVisible === "false" ? "Ticker-Band angezeigt" : "Ticker-Band versteckt");
            }}
            className={`shrink-0 px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
              form.marqueeVisible !== "false"
                ? "bg-accent text-accent-foreground hover:bg-accent/90"
                : "bg-warm-dark/10 text-warm-dark hover:bg-warm-dark/20"
            }`}
          >
            {form.marqueeVisible !== "false" ? t("admin.section_visible", { defaultValue: "Sichtbar" }) : t("admin.section_hidden", { defaultValue: "Versteckt" })}
          </button>
        </div>
        <div>
          <label className={labelCls}>{t("admin.marquee_text_label", { defaultValue: "Ticker-Text" })}</label>
          <input
            type="text"
            value={(form.marqueeText as string) || ""}
            placeholder="Angebot 1 | Angebot 2 | Angebot 3"
            onChange={e => setForm(f => f ? { ...f, marqueeText: e.target.value } : f)}
            className={inputCls}
          />
          <p className="mt-1 text-xs text-warm-dark/40">
            {t("admin.marquee_sep_pre", { defaultValue: "Einträge mit" })} <code className="bg-warm-dark/8 px-1 rounded">|</code> {t("admin.marquee_sep_post", { defaultValue: "trennen" })}
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            if (!form) return;
            setIsSaving(true);
            await saveSettings(form, restaurantId);
              clearSettingsCache(restaurantId);
            setIsSaving(false);
            toast.success("Ticker-Band gespeichert");
          }}
          className="mt-4 flex items-center gap-2 rounded-sm bg-accent px-3 py-2 text-xs font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
          disabled={isSaving}
        >
          {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
          {t("admin.settings_save", { defaultValue: "Speichern" })}
        </button>
      </section>

      {/* ── FAQ Editor ── */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 sm:p-5 shadow-sm">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl font-semibold">{t("admin.section_faq_title", { defaultValue: "FAQ" })}</h3>
            <p className="text-xs text-warm-dark/50 mt-0.5">
              {t("admin.section_faq_desc", { defaultValue: "Häufig gestellte Fragen und Antworten für deine Website." })}
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!form) return;
              const next = { ...form, faqVisible: form.faqVisible === "false" ? "true" : "false" };
              setForm(next);
              await saveSettings(next, restaurantId);
              clearSettingsCache(restaurantId);
              clearSettingsCache(restaurantId);
              toast.success(form.faqVisible === "false" ? "FAQ angezeigt" : "FAQ versteckt");
            }}
            className={`shrink-0 px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
              form.faqVisible !== "false"
                ? "bg-accent text-accent-foreground hover:bg-accent/90"
                : "bg-warm-dark/10 text-warm-dark hover:bg-warm-dark/20"
            }`}
          >
            {form.faqVisible !== "false" ? t("admin.section_visible", { defaultValue: "Sichtbar" }) : t("admin.section_hidden", { defaultValue: "Versteckt" })}
          </button>
        </div>

        {/* Eyebrow + Titel der Sektion (wie bei den anderen Sektionen) */}
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>{t("admin.faq_eyebrow_label", { defaultValue: "Eyebrow (kleine Überschrift)" })}</label>
            <input
              type="text"
              value={form.faqEyebrow || ""}
              placeholder="FAQ"
              onChange={e => setForm(f => f ? { ...f, faqEyebrow: e.target.value } : f)}
              onBlur={() => void saveField("faqEyebrow", form.faqEyebrow || "")}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>{t("admin.faq_title_label", { defaultValue: "Titel" })}</label>
            <input
              type="text"
              value={form.faqTitle || ""}
              placeholder="Häufig gestellte Fragen"
              onChange={e => setForm(f => f ? { ...f, faqTitle: e.target.value } : f)}
              onBlur={() => void saveField("faqTitle", form.faqTitle || "")}
              className={inputCls}
            />
          </div>
        </div>

        <div className="space-y-4">
          {faqItems.length === 0 && (
            <p className="text-xs text-warm-dark/40 italic">{t("admin.faq_empty", { defaultValue: "Noch keine FAQ-Einträge. Klicke auf „Frage hinzufügen“." })}</p>
          )}
          {faqItems.map((item, i) => (
            <div key={i} className="rounded-sm border border-warm-dark/15 p-3 space-y-2 bg-warm-cream/20">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-warm-dark/50 uppercase tracking-wide">{t("admin.faq_question", { defaultValue: "Frage" })} {i + 1}</span>
                <button type="button" onClick={() => removeFaq(i)}
                  className="p-1 text-red-400 hover:text-red-600 transition-colors" title={t("admin.remove", { defaultValue: "Entfernen" })}>
                  <Trash2 size={13} />
                </button>
              </div>
              <div>
                <label className={labelCls}>{t("admin.faq_question_label", { defaultValue: "Frage" })}</label>
                <input type="text" value={item.question} placeholder={t("admin.faq_question_ph", { defaultValue: "Wie kann ich reservieren?" })}
                  onChange={e => updateFaq(i, "question", e.target.value)}
                  className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>{t("admin.faq_answer_label", { defaultValue: "Antwort" })}</label>
                <textarea value={item.answer} placeholder={t("admin.faq_answer_ph", { defaultValue: "Sie können online, telefonisch oder per E-Mail reservieren." })}
                  onChange={e => updateFaq(i, "answer", e.target.value)}
                  rows={3} className={inputCls + " resize-none"} />
              </div>
            </div>
          ))}
          <div className="flex items-center gap-3 pt-1">
            <button type="button" onClick={addFaqItem}
              className="flex items-center gap-2 rounded-sm border border-warm-dark/20 px-3 py-2 text-xs hover:bg-warm-dark hover:text-warm-cream transition-colors">
              <Plus size={13} /> {t("admin.faq_add", { defaultValue: "Frage hinzufügen" })}
            </button>
            {faqDirty && (
              <button type="button" onClick={() => void saveFaq()}
                disabled={isSaving}
                className="flex items-center gap-2 rounded-sm bg-accent px-3 py-2 text-xs font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50">
                {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                {t("admin.faq_save", { defaultValue: "FAQ speichern" })}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
