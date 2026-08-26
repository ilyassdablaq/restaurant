import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Trash2, Plus, Truck, Phone, ListOrdered, ExternalLink } from "lucide-react";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { loadSettings, saveSettings, type RestaurantSettings } from "@/hooks/useRestaurantSettings";
import { toast } from "@/components/ui/sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { DeliveryStats } from "@/components/admin/DeliveryStats";
import type { DeliveryStatRow } from "@/components/admin/deliveryStats.utils";
import {
  parseProviders,
  formatCreatedAt,
  formatPrice,
  summarizeItems,
  type DeliveryOrderRow,
  type ProviderRow,
} from "./DeliveryTab.logic";

type LieferungQuery = {
  select(cols: string): {
    eq(col: string, val: string): {
      order(col: string, opts: { ascending: boolean }): {
        limit(n: number): Promise<{ data: DeliveryOrderRow[] | null; error: { message?: string } | null }>;
      };
    };
  };
  delete(): {
    eq(col: string, val: string | number): {
      eq(col: string, val: string): Promise<{ error: { message?: string } | null }>;
    };
  };
};

const lieferungTable = () => (supabase as unknown as { from(t: string): LieferungQuery }).from("Lieferung");

export function DeliveryTab({ restaurantId }: { restaurantId: string }) {
  const { t } = useTranslation();
  const [form, setForm] = useState<RestaurantSettings | null>(null);
  // Which restaurant `form` was loaded for — see SettingsTab.tsx for why this
  // matters: this tab has no explicit save button, every change autosaves,
  // so a stray edit between a restaurant switch and this load resolving
  // would otherwise save the previous restaurant's values into the new one.
  const [formRestaurantId, setFormRestaurantId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [orders, setOrders] = useState<DeliveryOrderRow[]>([]);
  const [statsRows, setStatsRows] = useState<DeliveryStatRow[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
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
    void loadOrders();
    void loadStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurantId]);

  // Auto-save: like the Reservations/Reviews tabs there is no explicit save
  // button — every change persists on its own, debounced so typing in the
  // notes/provider fields results in a single write per pause.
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

  // Full order history (only the fields the charts need) so the yearly view
  // aggregates everything, not just the latest 100 rows shown in the table.
  const loadStats = async () => {
    if (!hasSupabaseConfig || !supabase || !restaurantId) return;
    const { data, error } = await lieferungTable()
      .select("created_at, total")
      .eq("restaurant_id", restaurantId)
      .order("created_at", { ascending: false })
      .limit(2000);
    if (!error && data) {
      setStatsRows(data.map((r) => ({ created_at: r.created_at, total: r.total })));
    }
  };

  const loadOrders = async () => {
    if (!hasSupabaseConfig || !supabase || !restaurantId) return;
    setOrdersLoading(true);
    const { data, error } = await lieferungTable()
      .select("id, created_at, name, email, phone, address, items, fee, total, notes, status")
      .eq("restaurant_id", restaurantId)
      .order("created_at", { ascending: false })
      .limit(100);
    setOrdersLoading(false);
    if (!error && data) setOrders(data);
  };

  const set = (key: keyof RestaurantSettings, value: string) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

  const currency = form?.currency || "€";
  const providers: ProviderRow[] = parseProviders(form?.deliveryProvidersJson);

  const setProviders = (next: ProviderRow[]) =>
    set("deliveryProvidersJson", JSON.stringify(next));

  const deleteOrder = async (id: number | string) => {
    if (!hasSupabaseConfig || !supabase) return;
    const numericId = typeof id === "number" ? id : Number(id);
    await lieferungTable().delete().eq("id", numericId).eq("restaurant_id", restaurantId);
    setOrders((prev) => prev.filter((o) => o.id !== id));
    void loadStats();
    setConfirmDeleteId(null);
    toast.success(t("admin.delivery_order_deleted", { defaultValue: "Bestellung gelöscht." }));
  };

  if (isLoading || !form || formRestaurantId !== restaurantId) {
    return (
      <div className="space-y-6">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="rounded-lg border border-warm-dark/10 bg-white p-6 space-y-4">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
    );
  }

  const sectionCls = "rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm";
  const labelCls = "mb-2 block text-xs font-semibold text-warm-dark/70 uppercase tracking-wide";
  const enabled = form.deliveryVisible === "true";
  const method = form.deliveryMethod === "thirdparty" ? "thirdparty" : "own";
  const ownMode = form.deliveryOwnMode === "system" ? "system" : "phone";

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
      {/* ── Aktivierung ── */}
      <section className={sectionCls}>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-xl font-semibold flex items-center gap-2">
              <Truck size={20} className="text-accent" /> {t("admin.delivery_title", { defaultValue: "Lieferung" })}
            </h3>
            <p className="mt-1 text-sm text-warm-dark/55">
              {t("admin.delivery_desc", { defaultValue: "Aktivieren Sie die Liefer-Sektion auf Ihrer Website. Wenn Sie keine Lieferung anbieten, lassen Sie sie ausgeblendet." })}
            </p>
          </div>
          <Toggle on={enabled} onClick={() => set("deliveryVisible", enabled ? "false" : "true")} />
        </div>
        <p className="mt-3 text-xs text-warm-dark/40">
          Status: <span className={enabled ? "text-green-600 font-medium" : "text-red-500 font-medium"}>
            {enabled ? t("admin.delivery_on", { defaultValue: "Sichtbar" }) : t("admin.delivery_off", { defaultValue: "Ausgeblendet" })}
          </span>
        </p>
      </section>

      {enabled && (
        <>
          {/* ── Liefermethode ── */}
          <section className={sectionCls}>
            <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.delivery_method_title", { defaultValue: "Liefermethode" })}</h3>
            <p className="mb-4 text-xs text-warm-dark/50">{t("admin.delivery_method_desc", { defaultValue: "Wie werden Bestellungen abgewickelt?" })}</p>
            <div className="grid sm:grid-cols-2 gap-3">
              {([
                { value: "own", label: t("admin.delivery_method_own", { defaultValue: "Eigene Lieferung" }), desc: t("admin.delivery_method_own_desc", { defaultValue: "Das Restaurant liefert selbst." }) },
                { value: "thirdparty", label: t("admin.delivery_method_thirdparty", { defaultValue: "Drittanbieter" }), desc: t("admin.delivery_method_thirdparty_desc", { defaultValue: "Lieferando, Uber Eats etc." }) },
              ] as const).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => set("deliveryMethod", opt.value)}
                  className={`rounded-lg border-2 p-4 text-left transition-all ${method === opt.value ? "border-accent bg-accent/5" : "border-warm-dark/15 hover:border-warm-dark/30"}`}
                >
                  <p className={`font-semibold text-sm ${method === opt.value ? "text-accent" : "text-warm-dark"}`}>{opt.label}</p>
                  <p className="mt-0.5 text-xs text-warm-dark/55">{opt.desc}</p>
                </button>
              ))}
            </div>
          </section>

          {/* ── Eigene Lieferung: Bestellart ── */}
          {method === "own" && (
            <section className={sectionCls}>
              <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.delivery_ownmode_title", { defaultValue: "Bestellart" })}</h3>
              <p className="mb-4 text-xs text-warm-dark/50">{t("admin.delivery_ownmode_desc", { defaultValue: "Wie sollen Gäste bestellen?" })}</p>
              <div className="grid sm:grid-cols-2 gap-3">
                {([
                  { value: "phone", icon: <Phone size={16} />, label: t("admin.delivery_mode_phone", { defaultValue: "Telefonische Bestellung" }), desc: t("admin.delivery_mode_phone_desc", { defaultValue: "Gäste rufen direkt an." }) },
                  { value: "system", icon: <ListOrdered size={16} />, label: t("admin.delivery_mode_system", { defaultValue: "Bestellung über das System" }), desc: t("admin.delivery_mode_system_desc", { defaultValue: "Gäste wählen Gerichte aus — Barzahlung bei Lieferung." }) },
                ] as const).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => set("deliveryOwnMode", opt.value)}
                    className={`rounded-lg border-2 p-4 text-left transition-all ${ownMode === opt.value ? "border-accent bg-accent/5" : "border-warm-dark/15 hover:border-warm-dark/30"}`}
                  >
                    <p className={`flex items-center gap-2 font-semibold text-sm ${ownMode === opt.value ? "text-accent" : "text-warm-dark"}`}>{opt.icon} {opt.label}</p>
                    <p className="mt-0.5 text-xs text-warm-dark/55">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* ── Drittanbieter ── */}
          {method === "thirdparty" && (
            <section className={sectionCls}>
              <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.delivery_providers_title", { defaultValue: "Lieferpartner" })}</h3>
              <p className="mb-4 text-xs text-warm-dark/50">{t("admin.delivery_providers_desc", { defaultValue: "Name und Link zu Ihrem Profil bei jedem Anbieter." })}</p>
              <div className="space-y-3">
                {providers.map((p, idx) => (
                  <div key={idx} className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={p.name}
                      onChange={(e) => { const n = [...providers]; n[idx] = { ...n[idx], name: e.target.value }; setProviders(n); }}
                      placeholder="Lieferando"
                      className="flex-1 rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
                    />
                    <input
                      type="url"
                      value={p.url}
                      onChange={(e) => { const n = [...providers]; n[idx] = { ...n[idx], url: e.target.value }; setProviders(n); }}
                      placeholder="https://lieferando.de/..."
                      className="flex-[2] rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm font-mono focus:border-accent focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setProviders(providers.filter((_, i) => i !== idx))}
                      className="rounded-sm border border-red-200 px-3 py-2 text-red-500 hover:bg-red-50 transition-colors"
                      aria-label={t("admin.delete", { defaultValue: "Löschen" })}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setProviders([...providers, { name: "", url: "" }])}
                  className="flex items-center gap-2 rounded-sm border border-warm-dark/20 px-4 py-2 text-sm font-medium hover:bg-secondary transition-colors"
                >
                  <Plus size={15} /> {t("admin.delivery_provider_add", { defaultValue: "Lieferpartner hinzufügen" })}
                </button>
              </div>
            </section>
          )}

          {/* ── Liefergebühren ── */}
          <section className={sectionCls}>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-serif text-xl font-semibold">{t("admin.delivery_fee_title", { defaultValue: "Liefergebühren" })}</h3>
                <p className="mt-1 text-sm text-warm-dark/55">{t("admin.delivery_fee_desc", { defaultValue: "Erheben Sie eine Liefergebühr? Ohne Gebühr wird die Lieferung als kostenlos angezeigt." })}</p>
              </div>
              <Toggle on={form.deliveryFeeEnabled === "true"} onClick={() => set("deliveryFeeEnabled", form.deliveryFeeEnabled === "true" ? "false" : "true")} />
            </div>
            {form.deliveryFeeEnabled === "true" && (
              <div className="mt-4">
                <label className={labelCls}>{t("admin.delivery_fee_amount", { defaultValue: "Gebühr" })}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={form.deliveryFee}
                    onChange={(e) => set("deliveryFee", e.target.value.replace(/[^0-9.,]/g, ""))}
                    placeholder="2,50"
                    className="w-32 rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm font-mono focus:border-accent focus:outline-none"
                  />
                  <span className="text-sm text-warm-dark/60">{currency}</span>
                </div>
              </div>
            )}
          </section>

          {/* ── Lieferhinweise ── */}
          <section className={sectionCls}>
            <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.delivery_notes_title", { defaultValue: "Lieferhinweise" })}</h3>
            <p className="mb-3 text-xs text-warm-dark/50">{t("admin.delivery_notes_desc", { defaultValue: "Individuelle Hinweise für Gäste — eine Zeile pro Hinweis. Z. B. Lieferzeiten, Mindestbestellwert, Liefergebiet." })}</p>
            <textarea
              value={form.deliveryNotes}
              onChange={(e) => set("deliveryNotes", e.target.value)}
              rows={5}
              placeholder={"Keine Lieferung am Wochenende\nLieferung nur zwischen 18:00 und 23:00 Uhr\nMindestbestellwert: 15 €\nLiefergebiet auf 5 km begrenzt"}
              className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
            />
          </section>

          {/* ── E-Mail-Benachrichtigungen ── */}
          <section className={sectionCls}>
            <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.delivery_notify_title", { defaultValue: "E-Mail-Benachrichtigungen" })}</h3>
            <p className="mb-4 text-xs text-warm-dark/50">{t("admin.delivery_notify_desc", { defaultValue: "Bei jeder bestätigten Bestellung werden E-Mails versendet." })}</p>
            <div className="divide-y divide-warm-dark/10">
              <div className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="text-sm font-medium text-warm-dark">{t("admin.delivery_notify_admin", { defaultValue: "Admin benachrichtigen" })}</p>
                  <p className="text-xs text-warm-dark/50 mt-0.5">
                    {form.email
                      ? t("admin.delivery_notify_admin_desc", { email: form.email, defaultValue: `Bestellungen gehen an ${form.email}` })
                      : t("admin.delivery_notify_no_email", { defaultValue: "Hinterlegen Sie zuerst eine E-Mail unter Einstellungen." })}
                  </p>
                </div>
                <Toggle on={form.notifyAdminOnDelivery !== "false"} onClick={() => set("notifyAdminOnDelivery", form.notifyAdminOnDelivery === "false" ? "true" : "false")} disabled={!form.email} />
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="text-sm font-medium text-warm-dark">{t("admin.delivery_notify_guest", { defaultValue: "Gast benachrichtigen" })}</p>
                  <p className="text-xs text-warm-dark/50 mt-0.5">{t("admin.delivery_notify_guest_desc", { defaultValue: "Der Gast erhält eine Bestellbestätigung per E-Mail." })}</p>
                </div>
                <Toggle on={form.notifyGuestOnDelivery !== "false"} onClick={() => set("notifyGuestOnDelivery", form.notifyGuestOnDelivery === "false" ? "true" : "false")} />
              </div>
            </div>
            <p className="mt-3 text-xs text-warm-dark/40">{t("admin.delivery_design_hint", { defaultValue: "Schrift- und Hintergrundfarbe der Sektion passen Sie im Design-Tab an." })}</p>
          </section>

          {/* ── Statistiken + Bestellungen (System-Bestellungen) ── */}
          {method === "own" && ownMode === "system" && (
            <DeliveryStats rows={statsRows} currency={currency} />
          )}

          {method === "own" && ownMode === "system" && (
            <section className={sectionCls}>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="font-serif text-xl font-semibold">{t("admin.delivery_orders_title", { defaultValue: "Bestellungen" })}</h3>
                <button
                  type="button"
                  onClick={() => { void loadOrders(); void loadStats(); }}
                  disabled={ordersLoading}
                  className="rounded-sm border border-warm-dark/20 px-4 py-2 text-sm font-medium transition-colors hover:bg-warm-dark hover:text-warm-cream disabled:opacity-60"
                >
                  {ordersLoading ? t("admin.loading", { defaultValue: "Lädt…" }) : t("admin.refresh", { defaultValue: "Aktualisieren" })}
                </button>
              </div>

              <p className="mb-3 text-xs text-warm-dark/40">
                {t("admin.delivery_dsgvo_hint", { defaultValue: "DSGVO: Kundendaten (Name, Telefon, E-Mail, Adresse, Notizen) werden automatisch nach 7 Tagen anonymisiert. Anonyme Statistikdaten bleiben max. 1 Jahr." })}
              </p>
              {orders.length === 0 ? (
                <p className="py-6 text-center text-sm text-warm-dark/55">{t("admin.delivery_no_orders", { defaultValue: "Noch keine Bestellungen." })}</p>
              ) : (
                <div className="space-y-3">
                  {orders.map((o) => (
                    <div key={o.id} className="rounded-lg border border-warm-dark/10 bg-warm-cream/40 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-semibold">{o.name || "-"}</span>
                          <span className="ml-2 text-accent font-semibold">{formatPrice(o.total, currency)}</span>
                          <div className="text-xs text-warm-dark/45">{formatCreatedAt(o.created_at)}</div>
                        </div>
                        {confirmDeleteId === o.id ? (
                          <div className="flex items-center gap-1.5 whitespace-nowrap">
                            <button type="button" onClick={() => void deleteOrder(o.id)} className="rounded px-2 py-1 text-xs font-semibold bg-red-600 text-white hover:bg-red-700">{t("admin.delete", { defaultValue: "Löschen" })}</button>
                            <button type="button" onClick={() => setConfirmDeleteId(null)} className="rounded px-2 py-1 text-xs font-medium border border-warm-dark/20 text-warm-dark/60 hover:bg-secondary">{t("admin.cancel", { defaultValue: "Abbrechen" })}</button>
                          </div>
                        ) : (
                          <button type="button" onClick={() => setConfirmDeleteId(o.id)} className="rounded p-1.5 text-warm-dark/30 hover:text-red-600 hover:bg-red-50 transition-colors" aria-label={t("admin.delete", { defaultValue: "Löschen" })}>
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                      <p className="mt-2 text-sm text-warm-dark/80">{summarizeItems(o.items)}</p>
                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-sm">
                        <span><span className="text-warm-dark/50">Tel: </span>{o.phone || "-"}</span>
                        <span className="truncate"><span className="text-warm-dark/50">E-Mail: </span>{o.email || "-"}</span>
                        <span className="sm:col-span-2"><span className="text-warm-dark/50">Adresse: </span>{o.address || "-"}</span>
                      </div>
                      {o.notes && <p className="mt-2 border-t border-warm-dark/10 pt-2 text-sm text-warm-dark/60">{o.notes}</p>}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ── Vorschau-Hinweis Drittanbieter ── */}
          {method === "thirdparty" && providers.length > 0 && (
            <p className="flex items-center gap-2 text-xs text-warm-dark/45">
              <ExternalLink size={13} /> {t("admin.delivery_providers_preview", { defaultValue: "Diese Buttons erscheinen in der Liefer-Sektion auf Ihrer Website." })}
            </p>
          )}
        </>
      )}
    </div>
  );
}
