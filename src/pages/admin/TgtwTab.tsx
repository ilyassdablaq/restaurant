import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  Save, Loader2, Trash2, Plus, Sprout, ExternalLink, Package, ShoppingBag, Pencil, X,
} from "lucide-react";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { loadSettings, saveSettings, type RestaurantSettings } from "@/hooks/useRestaurantSettings";
import { useTgtwOffers, emptyTgtwOffer, type TgtwOffer, type TgtwOfferDraft } from "@/hooks/useTgtwOffers";
import { toast } from "@/components/ui/sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { TgtwStats } from "@/components/admin/TgtwStats";
import type { DeliveryStatRow } from "@/components/admin/deliveryStats.utils";
import {
  parseProviders,
  formatCreatedAt,
  formatPrice,
  priceToNumber,
  type TgtwReservationRow,
  type ProviderRow,
} from "./TgtwTab.logic";

// tgtw_reservations isn't in the generated Supabase types — narrow the client.
type ReservationsQuery = {
  select(cols: string): {
    eq(col: string, val: string): {
      order(col: string, opts: { ascending: boolean }): {
        limit(n: number): Promise<{ data: TgtwReservationRow[] | null; error: { message?: string } | null }>;
      };
    };
  };
  delete(): {
    eq(col: string, val: string | number): {
      eq(col: string, val: string): Promise<{ error: { message?: string } | null }>;
    };
  };
};
const reservationsTable = () => (supabase as unknown as { from(t: string): ReservationsQuery }).from("tgtw_reservations");

// ── Editor-local draft (string fields so price/qty inputs behave) ─────────────
type OfferFormDraft = {
  type: "surprise" | "products";
  title: string;
  description: string;
  price: string;
  original_price: string;
  quantity: string;
  pickup_start: string;
  pickup_end: string;
  active: boolean;
};

function offerToForm(o: TgtwOffer): OfferFormDraft {
  return {
    type: o.type === "products" ? "products" : "surprise",
    title: o.title,
    description: o.description,
    price: o.price ? String(o.price).replace(".", ",") : "",
    original_price: o.original_price ? String(o.original_price).replace(".", ",") : "",
    quantity: String(o.quantity ?? 0),
    pickup_start: o.pickup_start,
    pickup_end: o.pickup_end,
    active: o.active,
  };
}

function emptyForm(): OfferFormDraft {
  return {
    type: "surprise", title: "", description: "", price: "", original_price: "",
    quantity: "1", pickup_start: "", pickup_end: "", active: true,
  };
}

function formToDraft(f: OfferFormDraft, sortOrder: number): TgtwOfferDraft {
  const orig = f.original_price.trim() ? priceToNumber(f.original_price) : null;
  return {
    type: f.type,
    title: f.title.trim(),
    description: f.description.trim(),
    price: priceToNumber(f.price),
    original_price: orig,
    quantity: Math.max(0, Math.floor(priceToNumber(f.quantity))),
    pickup_start: f.pickup_start.trim(),
    pickup_end: f.pickup_end.trim(),
    active: f.active,
    sort_order: sortOrder,
  };
}

const inputCls = "w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none";
const labelCls = "mb-1 block text-xs font-medium text-warm-dark/70";

// Pickup times across the whole day in 30-minute steps: 00:00 … 24:00.
const TIME_OPTIONS: string[] = (() => {
  const out: string[] = [];
  for (let h = 0; h <= 24; h++) {
    out.push(`${String(h).padStart(2, "0")}:00`);
    if (h < 24) out.push(`${String(h).padStart(2, "0")}:30`);
  }
  return out;
})();

// ── Shared offer fields (used by both add + edit) ─────────────────────────────
function OfferFields({ draft, set, currency, t }: {
  draft: OfferFormDraft;
  set: <K extends keyof OfferFormDraft>(k: K, v: OfferFormDraft[K]) => void;
  currency: string;
  t: ReturnType<typeof useTranslation>["t"];
}) {
  return (
    <div className="space-y-3">
      {/* Type */}
      <div className="grid sm:grid-cols-2 gap-2">
        {([
          { value: "surprise", icon: <ShoppingBag size={15} />, label: t("admin.tgtw_type_surprise", { defaultValue: "Überraschungstüte" }), desc: t("admin.tgtw_type_surprise_desc", { defaultValue: "Eine gemischte Tüte mit überschüssigen Speisen." }) },
          { value: "products", icon: <Package size={15} />, label: t("admin.tgtw_type_products", { defaultValue: "Einzelne Produkte" }), desc: t("admin.tgtw_type_products_desc", { defaultValue: "Ein konkretes Produkt stark reduziert." }) },
        ] as const).map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => set("type", opt.value)}
            className={`rounded-lg border-2 p-3 text-left transition-all ${draft.type === opt.value ? "border-accent bg-accent/5" : "border-warm-dark/15 hover:border-warm-dark/30"}`}
          >
            <p className={`flex items-center gap-2 font-semibold text-sm ${draft.type === opt.value ? "text-accent" : "text-warm-dark"}`}>{opt.icon} {opt.label}</p>
            <p className="mt-0.5 text-xs text-warm-dark/55">{opt.desc}</p>
          </button>
        ))}
      </div>

      <div>
        <label className={labelCls}>{t("admin.tgtw_offer_title", { defaultValue: "Titel" })}</label>
        <input type="text" value={draft.title} onChange={(e) => set("title", e.target.value)} placeholder={draft.type === "surprise" ? t("admin.tgtw_title_ph_surprise", { defaultValue: "Überraschungstüte" }) : t("admin.tgtw_title_ph_products", { defaultValue: "Frische Brötchen (6 Stück)" })} className={inputCls} maxLength={120} />
      </div>

      <div>
        <label className={labelCls}>{t("admin.tgtw_offer_desc", { defaultValue: "Beschreibung" })}</label>
        <textarea value={draft.description} onChange={(e) => set("description", e.target.value)} rows={2} placeholder={t("admin.tgtw_desc_ph", { defaultValue: "Was kann der Gast erwarten?" })} className={inputCls} maxLength={400} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>{t("admin.tgtw_offer_price", { defaultValue: "Preis" })} ({currency})</label>
          <input type="text" inputMode="decimal" value={draft.price} onChange={(e) => set("price", e.target.value.replace(/[^0-9.,]/g, ""))} placeholder="4,90" className={inputCls + " font-mono"} />
        </div>
        <div>
          <label className={labelCls}>{t("admin.tgtw_offer_orig", { defaultValue: "Originalpreis (optional)" })}</label>
          <input type="text" inputMode="decimal" value={draft.original_price} onChange={(e) => set("original_price", e.target.value.replace(/[^0-9.,]/g, ""))} placeholder="14,90" className={inputCls + " font-mono"} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className={labelCls}>{t("admin.tgtw_offer_qty", { defaultValue: "Menge" })}</label>
          <input type="text" inputMode="numeric" value={draft.quantity} onChange={(e) => set("quantity", e.target.value.replace(/[^0-9]/g, ""))} placeholder="5" className={inputCls + " font-mono"} />
        </div>
        <div>
          <label className={labelCls}>{t("admin.tgtw_offer_from", { defaultValue: "Abholung ab" })}</label>
          <select value={draft.pickup_start} onChange={(e) => set("pickup_start", e.target.value)} className={inputCls + " font-mono"}>
            <option value="">--:--</option>
            {TIME_OPTIONS.map((time) => <option key={time} value={time}>{time}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>{t("admin.tgtw_offer_to", { defaultValue: "bis" })}</label>
          <select value={draft.pickup_end} onChange={(e) => set("pickup_end", e.target.value)} className={inputCls + " font-mono"}>
            <option value="">--:--</option>
            {TIME_OPTIONS.map((time) => <option key={time} value={time}>{time}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}

// ── One existing offer (collapsible edit) ─────────────────────────────────────
function OfferCard({ offer, currency, onSave, onDelete }: {
  offer: TgtwOffer;
  currency: string;
  onSave: (id: string, draft: Partial<TgtwOfferDraft>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<OfferFormDraft>(offerToForm(offer));
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const set = <K extends keyof OfferFormDraft>(k: K, v: OfferFormDraft[K]) => setDraft((p) => ({ ...p, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    await onSave(offer.id, formToDraft(draft, offer.sort_order));
    setSaving(false);
    setOpen(false);
  };

  const TypeIcon = offer.type === "products" ? Package : ShoppingBag;

  return (
    <div className="rounded-lg border border-warm-dark/15 bg-warm-cream/30">
      <div className="flex items-center gap-3 px-4 py-3">
        <TypeIcon size={16} className="shrink-0 text-accent" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-warm-dark">
            {offer.title || t("admin.tgtw_offer_untitled", { defaultValue: "Angebot ohne Titel" })}
            {!offer.active && <span className="ml-2 rounded bg-warm-dark/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-warm-dark/50">{t("admin.tgtw_inactive", { defaultValue: "Inaktiv" })}</span>}
          </p>
          <p className="text-xs text-warm-dark/50">
            {formatPrice(offer.price, currency)} · {t("admin.tgtw_qty_left", { count: offer.quantity, defaultValue: `${offer.quantity} verfügbar` })}
            {(offer.pickup_start || offer.pickup_end) ? ` · ${[offer.pickup_start, offer.pickup_end].filter(Boolean).join("–")}` : ""}
          </p>
        </div>
        <button type="button" onClick={() => setOpen((o) => !o)} className="p-1.5 text-warm-dark/40 transition-colors hover:text-warm-dark" aria-label={t("admin.edit", { defaultValue: "Bearbeiten" })}>
          {open ? <X size={15} /> : <Pencil size={15} />}
        </button>
        {confirmDelete ? (
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <button type="button" onClick={() => void onDelete(offer.id)} className="rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700">{t("admin.delete", { defaultValue: "Löschen" })}</button>
            <button type="button" onClick={() => setConfirmDelete(false)} className="rounded border border-warm-dark/20 px-2 py-1 text-xs text-warm-dark/60 hover:bg-secondary">{t("admin.cancel", { defaultValue: "Abbrechen" })}</button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmDelete(true)} className="p-1.5 text-red-400 transition-colors hover:text-red-600" aria-label={t("admin.delete", { defaultValue: "Löschen" })}>
            <Trash2 size={15} />
          </button>
        )}
      </div>

      {open && (
        <div className="space-y-3 border-t border-warm-dark/10 px-4 py-4">
          <OfferFields draft={draft} set={set} currency={currency} t={t} />
          <label className="flex items-center gap-2 text-sm text-warm-dark/70">
            <input type="checkbox" checked={draft.active} onChange={(e) => set("active", e.target.checked)} className="h-4 w-4 rounded border-warm-dark/30 accent-[hsl(var(--accent))]" />
            {t("admin.tgtw_offer_active", { defaultValue: "Angebot aktiv (für Gäste sichtbar)" })}
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => { setDraft(offerToForm(offer)); setOpen(false); }} className="rounded-sm border border-warm-dark/20 px-3 py-1.5 text-xs text-warm-dark/60 hover:bg-warm-dark/5">{t("admin.cancel", { defaultValue: "Abbrechen" })}</button>
            <button type="button" onClick={() => void handleSave()} disabled={saving} className="flex items-center gap-1.5 rounded-sm bg-accent px-3 py-1.5 text-xs text-accent-foreground hover:bg-accent/90 disabled:opacity-50">
              {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
              {t("admin.tgtw_offer_save", { defaultValue: "Speichern" })}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Offer management (only in "own" mode) ─────────────────────────────────────
function OffersManager({ restaurantId, currency }: { restaurantId: string; currency: string }) {
  const { t } = useTranslation();
  const { offers, loading, add, update, remove } = useTgtwOffers(restaurantId);
  const [showAdd, setShowAdd] = useState(false);
  const [draft, setDraft] = useState<OfferFormDraft>(emptyForm());
  const [adding, setAdding] = useState(false);

  const set = <K extends keyof OfferFormDraft>(k: K, v: OfferFormDraft[K]) => setDraft((p) => ({ ...p, [k]: v }));

  const handleAdd = async () => {
    setAdding(true);
    const base = formToDraft(draft, offers.length);
    const err = await add({ ...emptyTgtwOffer(), ...base, sort_order: offers.length });
    setAdding(false);
    if (err) { toast.error(`Fehler: ${err}`); return; }
    setDraft(emptyForm());
    setShowAdd(false);
    toast.success(t("admin.tgtw_offer_added", { defaultValue: "Angebot erstellt." }));
  };

  return (
    <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl font-semibold">{t("admin.tgtw_offers_title", { defaultValue: "Angebote" })}</h3>
          <p className="mt-0.5 text-xs text-warm-dark/50">{t("admin.tgtw_offers_desc", { defaultValue: "Erstellen Sie Überraschungstüten oder einzelne, stark reduzierte Produkte." })}</p>
        </div>
        <button
          type="button"
          onClick={() => { setShowAdd((s) => !s); setDraft(emptyForm()); }}
          className="flex shrink-0 items-center gap-1.5 rounded-sm border border-warm-dark/20 px-3 py-2 text-sm transition-colors hover:bg-warm-dark hover:text-warm-cream"
        >
          <Plus size={14} /> {t("admin.tgtw_offer_add", { defaultValue: "Angebot hinzufügen" })}
        </button>
      </div>

      {showAdd && (
        <div className="mb-4 space-y-3 rounded-lg border border-accent/30 bg-accent/5 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-warm-dark/60">{t("admin.tgtw_offer_new", { defaultValue: "Neues Angebot" })}</p>
          <OfferFields draft={draft} set={set} currency={currency} t={t} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => { setShowAdd(false); setDraft(emptyForm()); }} className="rounded-sm border border-warm-dark/20 px-3 py-1.5 text-xs text-warm-dark/60 hover:bg-warm-dark/5">{t("admin.cancel", { defaultValue: "Abbrechen" })}</button>
            <button type="button" onClick={() => void handleAdd()} disabled={adding || !draft.title.trim()} className="flex items-center gap-1.5 rounded-sm bg-accent px-3 py-1.5 text-xs text-accent-foreground hover:bg-accent/90 disabled:opacity-50">
              {adding ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} />}
              {t("admin.tgtw_offer_create", { defaultValue: "Erstellen" })}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="py-2 text-xs text-warm-dark/40">{t("admin.loading", { defaultValue: "Lädt…" })}</p>
      ) : offers.length === 0 ? (
        <p className="py-6 text-center text-sm text-warm-dark/55">{t("admin.tgtw_no_offers", { defaultValue: "Noch keine Angebote. Klicke auf „Angebot hinzufügen“." })}</p>
      ) : (
        <div className="space-y-2">
          {offers.map((o) => (
            <OfferCard
              key={o.id}
              offer={o}
              currency={currency}
              onSave={async (id, d) => { const err = await update(id, d); if (err) toast.error(`Fehler: ${err}`); else toast.success(t("admin.tgtw_offer_saved", { defaultValue: "Gespeichert." })); }}
              onDelete={async (id) => { await remove(id); }}
            />
          ))}
        </div>
      )}
    </section>
  );
}

// ── Main tab ──────────────────────────────────────────────────────────────────
export function TgtwTab({ restaurantId }: { restaurantId: string }) {
  const { t } = useTranslation();
  const [form, setForm] = useState<RestaurantSettings | null>(null);
  // Which restaurant `form` was loaded for — see SettingsTab.tsx for why this
  // matters: this tab has no explicit save button, every change autosaves,
  // so a stray edit between a restaurant switch and this load resolving
  // would otherwise save the previous restaurant's values into the new one.
  const [formRestaurantId, setFormRestaurantId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [reservations, setReservations] = useState<TgtwReservationRow[]>([]);
  const [statsRows, setStatsRows] = useState<DeliveryStatRow[]>([]);
  const [resLoading, setResLoading] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | string | null>(null);

  // Skips the auto-save that the initial setForm() after loading would trigger.
  const skipAutoSave = useRef(true);

  useEffect(() => {
    setIsLoading(true);
    loadSettings(restaurantId).then((s) => {
      skipAutoSave.current = true;
      setForm(s);
      setFormRestaurantId(restaurantId);
      setIsLoading(false);
    });
    void loadReservations();
    void loadStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurantId]);

  // Auto-save: like the Reservations/Reviews tabs there is no explicit save
  // button — every change persists on its own, debounced so typing in the
  // provider fields results in a single write per pause.
  useEffect(() => {
    if (!form || formRestaurantId !== restaurantId) return;
    if (skipAutoSave.current) { skipAutoSave.current = false; return; }
    const timer = setTimeout(() => {
      void saveSettings(form, restaurantId).then((err) => {
        if (err) toast.error(`Fehler: ${err}`);
      });
    }, 800);
    return () => clearTimeout(timer);
  }, [form, restaurantId]);

  // Full reservation history (only the fields the charts need) so the yearly view
  // aggregates everything, not just the latest 100 rows shown in the list.
  const loadStats = async () => {
    if (!hasSupabaseConfig || !supabase || !restaurantId) return;
    const { data, error } = await reservationsTable()
      .select("created_at, total")
      .eq("restaurant_id", restaurantId)
      .order("created_at", { ascending: false })
      .limit(2000);
    if (!error && data) {
      setStatsRows(data.map((r) => ({ created_at: r.created_at, total: r.total })));
    }
  };

  const loadReservations = async () => {
    if (!hasSupabaseConfig || !supabase || !restaurantId) return;
    setResLoading(true);
    const { data, error } = await reservationsTable()
      .select("id, created_at, offer_title, pickup_window, name, email, phone, quantity, total, status, pickup_code")
      .eq("restaurant_id", restaurantId)
      .order("created_at", { ascending: false })
      .limit(100);
    setResLoading(false);
    if (!error && data) setReservations(data);
  };

  const set = (key: keyof RestaurantSettings, value: string) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

  const currency = form?.currency || "€";
  const providers: ProviderRow[] = parseProviders(form?.tgtwProvidersJson);
  const setProviders = (next: ProviderRow[]) => set("tgtwProvidersJson", JSON.stringify(next));

  const deleteReservation = async (id: number | string) => {
    if (!hasSupabaseConfig || !supabase) return;
    const numericId = typeof id === "number" ? id : Number(id);
    await reservationsTable().delete().eq("id", numericId).eq("restaurant_id", restaurantId);
    setReservations((prev) => prev.filter((r) => r.id !== id));
    void loadStats();
    setConfirmDeleteId(null);
    toast.success(t("admin.tgtw_res_deleted", { defaultValue: "Reservierung gelöscht." }));
  };

  if (isLoading || !form || formRestaurantId !== restaurantId) {
    return (
      <div className="space-y-6">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="space-y-4 rounded-lg border border-warm-dark/10 bg-white p-6">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
    );
  }

  const sectionCls = "rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm";
  const enabled = form.tgtwVisible === "true";
  const method = form.tgtwMethod === "thirdparty" ? "thirdparty" : "own";

  const Toggle = ({ on, onClick, disabled }: { on: boolean; onClick: () => void; disabled?: boolean }) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      role="switch"
      aria-checked={on}
      className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none disabled:cursor-not-allowed disabled:opacity-40 ${on ? "bg-accent" : "bg-warm-dark/20"}`}
    >
      <span className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ${on ? "translate-x-5" : "translate-x-0"}`} />
    </button>
  );

  return (
    <div className="space-y-6">
      {/* ── Activation ── */}
      <section className={sectionCls}>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="flex items-center gap-2 font-serif text-xl font-semibold">
              <Sprout size={20} className="text-accent" /> {t("admin.tgtw_title", { defaultValue: "Too Good To Waste" })}
            </h3>
            <p className="mt-1 text-sm text-warm-dark/55">
              {t("admin.tgtw_desc", { defaultValue: "Verkaufen Sie überschüssige Lebensmittel vergünstigt – wie bei Too Good To Go. Wenn Sie das nicht anbieten, lassen Sie die Sektion ausgeblendet." })}
            </p>
          </div>
          <Toggle on={enabled} onClick={() => set("tgtwVisible", enabled ? "false" : "true")} />
        </div>
        <p className="mt-3 text-xs text-warm-dark/40">
          Status: <span className={enabled ? "font-medium text-green-600" : "font-medium text-red-500"}>
            {enabled ? t("admin.tgtw_on", { defaultValue: "Sichtbar" }) : t("admin.tgtw_off", { defaultValue: "Ausgeblendet" })}
          </span>
        </p>
      </section>

      {enabled && (
        <>
          {/* ── Method ── */}
          <section className={sectionCls}>
            <h3 className="mb-1 font-serif text-xl font-semibold">{t("admin.tgtw_method_title", { defaultValue: "Verwaltung" })}</h3>
            <p className="mb-4 text-xs text-warm-dark/50">{t("admin.tgtw_method_desc", { defaultValue: "Bieten Sie überschüssige Lebensmittel selbst an oder über einen Drittanbieter?" })}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                { value: "own", label: t("admin.tgtw_method_own", { defaultValue: "Eigenständige Verwaltung" }), desc: t("admin.tgtw_method_own_desc", { defaultValue: "Angebote direkt über Ihre Website – Reservierung & Zahlung bei Abholung." }) },
                { value: "thirdparty", label: t("admin.tgtw_method_thirdparty", { defaultValue: "Drittanbieter" }), desc: t("admin.tgtw_method_thirdparty_desc", { defaultValue: "Too Good To Go, ResQ Club etc." }) },
              ] as const).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => set("tgtwMethod", opt.value)}
                  className={`rounded-lg border-2 p-4 text-left transition-all ${method === opt.value ? "border-accent bg-accent/5" : "border-warm-dark/15 hover:border-warm-dark/30"}`}
                >
                  <p className={`text-sm font-semibold ${method === opt.value ? "text-accent" : "text-warm-dark"}`}>{opt.label}</p>
                  <p className="mt-0.5 text-xs text-warm-dark/55">{opt.desc}</p>
                </button>
              ))}
            </div>
          </section>

          {/* ── Third-party providers ── */}
          {method === "thirdparty" && (
            <section className={sectionCls}>
              <h3 className="mb-1 font-serif text-xl font-semibold">{t("admin.tgtw_providers_title", { defaultValue: "Anbieter" })}</h3>
              <p className="mb-4 text-xs text-warm-dark/50">{t("admin.tgtw_providers_desc", { defaultValue: "Name und Link zu Ihrem Profil beim jeweiligen Anbieter (z. B. Too Good To Go)." })}</p>
              <div className="space-y-3">
                {providers.map((p, idx) => (
                  <div key={idx} className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={p.name}
                      onChange={(e) => { const n = [...providers]; n[idx] = { ...n[idx], name: e.target.value }; setProviders(n); }}
                      placeholder="Too Good To Go"
                      className="flex-1 rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
                    />
                    <input
                      type="url"
                      value={p.url}
                      onChange={(e) => { const n = [...providers]; n[idx] = { ...n[idx], url: e.target.value }; setProviders(n); }}
                      placeholder="https://share.toogoodtogo.com/..."
                      className="flex-[2] rounded-sm border border-warm-dark/20 bg-white px-3 py-2 font-mono text-sm focus:border-accent focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setProviders(providers.filter((_, i) => i !== idx))}
                      className="rounded-sm border border-red-200 px-3 py-2 text-red-500 transition-colors hover:bg-red-50"
                      aria-label={t("admin.delete", { defaultValue: "Löschen" })}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setProviders([...providers, { name: "", url: "" }])}
                  className="flex items-center gap-2 rounded-sm border border-warm-dark/20 px-4 py-2 text-sm font-medium transition-colors hover:bg-secondary"
                >
                  <Plus size={15} /> {t("admin.tgtw_provider_add", { defaultValue: "Anbieter hinzufügen" })}
                </button>
              </div>
              {providers.length > 0 && (
                <p className="mt-4 flex items-center gap-2 text-xs text-warm-dark/45">
                  <ExternalLink size={13} /> {t("admin.tgtw_providers_preview", { defaultValue: "Diese Buttons erscheinen in der Too-Good-To-Waste-Sektion auf Ihrer Website." })}
                </p>
              )}
            </section>
          )}

          {/* ── Own offers ── */}
          {method === "own" && <OffersManager restaurantId={restaurantId} currency={currency} />}

          {/* ── Email notifications ── */}
          <section className={sectionCls}>
            <h3 className="mb-1 font-serif text-xl font-semibold">{t("admin.tgtw_notify_title", { defaultValue: "E-Mail-Benachrichtigungen" })}</h3>
            <p className="mb-4 text-xs text-warm-dark/50">{t("admin.tgtw_notify_desc", { defaultValue: "Bei jeder Reservierung werden E-Mails versendet." })}</p>
            <div className="divide-y divide-warm-dark/10">
              <div className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="text-sm font-medium text-warm-dark">{t("admin.tgtw_notify_admin", { defaultValue: "Admin benachrichtigen" })}</p>
                  <p className="mt-0.5 text-xs text-warm-dark/50">
                    {form.email
                      ? t("admin.tgtw_notify_admin_desc", { email: form.email, defaultValue: `Reservierungen gehen an ${form.email}` })
                      : t("admin.tgtw_notify_no_email", { defaultValue: "Hinterlegen Sie zuerst eine E-Mail unter Einstellungen." })}
                  </p>
                </div>
                <Toggle on={form.notifyAdminOnTgtw !== "false"} onClick={() => set("notifyAdminOnTgtw", form.notifyAdminOnTgtw === "false" ? "true" : "false")} disabled={!form.email} />
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="text-sm font-medium text-warm-dark">{t("admin.tgtw_notify_guest", { defaultValue: "Gast benachrichtigen" })}</p>
                  <p className="mt-0.5 text-xs text-warm-dark/50">{t("admin.tgtw_notify_guest_desc", { defaultValue: "Der Gast erhält eine Reservierungsbestätigung mit Abholcode." })}</p>
                </div>
                <Toggle on={form.notifyGuestOnTgtw !== "false"} onClick={() => set("notifyGuestOnTgtw", form.notifyGuestOnTgtw === "false" ? "true" : "false")} />
              </div>
            </div>
            <p className="mt-3 text-xs text-warm-dark/40">{t("admin.tgtw_design_hint", { defaultValue: "Schrift- und Hintergrundfarbe der Sektion passen Sie im Design-Tab an." })}</p>
          </section>

          {/* ── Statistics ── */}
          {method === "own" && <TgtwStats rows={statsRows} currency={currency} />}

          {/* ── Reservations ── */}
          {method === "own" && (
            <section className={sectionCls}>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="font-serif text-xl font-semibold">{t("admin.tgtw_res_title", { defaultValue: "Reservierungen" })}</h3>
                <button
                  type="button"
                  onClick={() => { void loadReservations(); void loadStats(); }}
                  disabled={resLoading}
                  className="rounded-sm border border-warm-dark/20 px-4 py-2 text-sm font-medium transition-colors hover:bg-warm-dark hover:text-warm-cream disabled:opacity-60"
                >
                  {resLoading ? t("admin.loading", { defaultValue: "Lädt…" }) : t("admin.refresh", { defaultValue: "Aktualisieren" })}
                </button>
              </div>
              <p className="mb-3 text-xs text-warm-dark/40">
                {t("admin.tgtw_dsgvo_hint", { defaultValue: "DSGVO: Kundendaten (Name, Telefon, E-Mail) werden automatisch nach 7 Tagen anonymisiert, Datensätze nach 1 Jahr gelöscht." })}
              </p>
              {reservations.length === 0 ? (
                <p className="py-6 text-center text-sm text-warm-dark/55">{t("admin.tgtw_no_res", { defaultValue: "Noch keine Reservierungen." })}</p>
              ) : (
                <div className="space-y-3">
                  {reservations.map((r) => (
                    <div key={r.id} className="rounded-lg border border-warm-dark/10 bg-warm-cream/40 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-semibold">{r.name || "-"}</span>
                          <span className="ml-2 font-semibold text-accent">{formatPrice(r.total, currency)}</span>
                          {r.pickup_code && <span className="ml-2 rounded bg-accent/10 px-1.5 py-0.5 font-mono text-xs font-semibold text-accent">{r.pickup_code}</span>}
                          <div className="text-xs text-warm-dark/45">{formatCreatedAt(r.created_at)}</div>
                        </div>
                        {confirmDeleteId === r.id ? (
                          <div className="flex items-center gap-1.5 whitespace-nowrap">
                            <button type="button" onClick={() => void deleteReservation(r.id)} className="rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700">{t("admin.delete", { defaultValue: "Löschen" })}</button>
                            <button type="button" onClick={() => setConfirmDeleteId(null)} className="rounded border border-warm-dark/20 px-2 py-1 text-xs font-medium text-warm-dark/60 hover:bg-secondary">{t("admin.cancel", { defaultValue: "Abbrechen" })}</button>
                          </div>
                        ) : (
                          <button type="button" onClick={() => setConfirmDeleteId(r.id)} className="rounded p-1.5 text-warm-dark/30 transition-colors hover:bg-red-50 hover:text-red-600" aria-label={t("admin.delete", { defaultValue: "Löschen" })}>
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                      <p className="mt-2 text-sm text-warm-dark/80">
                        {r.quantity}× {r.offer_title || "-"}
                        {r.pickup_window ? <span className="text-warm-dark/50"> · {t("admin.tgtw_pickup", { defaultValue: "Abholung" })}: {r.pickup_window}</span> : null}
                      </p>
                      <div className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                        <span><span className="text-warm-dark/50">Tel: </span>{r.phone || "-"}</span>
                        <span className="truncate"><span className="text-warm-dark/50">E-Mail: </span>{r.email || "-"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
