import { useState, useMemo, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Trash2 } from "lucide-react";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { toast } from "@/components/ui/sonner";
import { ReservationStats } from "@/components/admin/ReservationStats";

type ReservationRow = {
  id: number | string;
  created_at: string | null;
  name: string | null;
  email: string | null;
  date: string | null;
  time: string | null;
  guests: number | string | null;
  notes: string | null;
};

const formatCreatedAt = (value: string | null) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(date);
};

const normalizeGuests = (value: number | string | null) => {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? 0 : parsed;
};

const sortByDateAndTime = (rows: ReservationRow[]) =>
  [...rows].sort((a, b) => {
    const dateA = `${a.date ?? ""}T${a.time ?? "00:00"}`;
    const dateB = `${b.date ?? ""}T${b.time ?? "00:00"}`;
    return new Date(dateA).getTime() - new Date(dateB).getTime();
  });

// Reservations are kept for a full year so the yearly statistics chart has
// real history to draw. Older entries are auto-deleted.
const RETENTION_DAYS = 365;

// Date string "YYYY-MM-DD" that was RETENTION_DAYS ago
function getCutoffDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - RETENTION_DAYS);
  return d.toISOString().split("T")[0];
}

const PAGE_SIZE = 50;

export function ReservationsTab({ restaurantId }: { restaurantId: string }) {
  const { t } = useTranslation();
  const s = useRestaurantSettings(restaurantId);
  const adminEmail = s.email;
  const [rows, setRows] = useState<ReservationRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reservationVisible, setReservationVisible] = useState(true);
  const [isTogglingVisibility, setIsTogglingVisibility] = useState(false);
  const [notifyAdmin, setNotifyAdmin] = useState(true);
  const [isTogglingNotify, setIsTogglingNotify] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | string | null>(null);
  const [deletingId, setDeletingId] = useState<number | string | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  // Full set of (date,time,guests) for the statistics chart — independent of the
  // 50-per-page table pagination, so the yearly view sees every reservation.
  const [statsRows, setStatsRows] = useState<{ date: string | null; time: string | null; guests: number | string | null }[]>([]);

  useEffect(() => {
    if (!hasSupabaseConfig || !supabase || !restaurantId) return;
    supabase
      .from("restaurant_settings")
      .select("key, value")
      .eq("restaurant_id", restaurantId)
      .in("key", ["reservationVisible", "notifyAdminOnReservation"])
      .then(({ data }) => {
        if (!data) return;
        const map = Object.fromEntries(data.map((r: { key: string; value: string }) => [r.key, r.value]));
        if (map["reservationVisible"] !== undefined) setReservationVisible(map["reservationVisible"] !== "false");
        if (map["notifyAdminOnReservation"] !== undefined) setNotifyAdmin(map["notifyAdminOnReservation"] !== "false");
      });
    void loadReservations(0);
    void loadStats();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurantId]);

  const toggleVisibility = async (visible: boolean) => {
    if (!hasSupabaseConfig || !supabase || !restaurantId) return;
    setIsTogglingVisibility(true);
    await supabase
      .from("restaurant_settings")
      .upsert(
        [{ key: "reservationVisible", value: String(visible), restaurant_id: restaurantId }],
        { onConflict: "restaurant_id,key" }
      );
    setReservationVisible(visible);
    setIsTogglingVisibility(false);
  };

  const toggleNotify = async (enabled: boolean) => {
    if (!hasSupabaseConfig || !supabase || !restaurantId) return;
    setIsTogglingNotify(true);
    await supabase
      .from("restaurant_settings")
      .upsert(
        [{ key: "notifyAdminOnReservation", value: String(enabled), restaurant_id: restaurantId }],
        { onConflict: "restaurant_id,key" }
      );
    setNotifyAdmin(enabled);
    setIsTogglingNotify(false);
  };

  const totals = useMemo(() => ({
    reservationCount: rows.length,
    guestCount: rows.reduce((sum, row) => sum + normalizeGuests(row.guests), 0),
  }), [rows]);

  const loadReservations = async (targetPage = page) => {
    if (!hasSupabaseConfig || !supabase) {
      setLoadError(t("admin.error_no_supabase"));
      return;
    }
    if (!restaurantId) {
      setLoadError(t("admin.error_no_restaurant"));
      return;
    }
    setLoadError(null);
    setIsLoading(true);

    // Auto-delete: silently remove reservations whose date is older than the
    // retention window (1 year), keeping a full year of history for statistics.
    const cutoff = getCutoffDate();
    await supabase
      .from("Reservierung")
      .delete()
      .eq("restaurant_id", restaurantId)
      .lt("date", cutoff);

    const columns = "id, created_at, name, email, date, time, guests, notes";
    const from = targetPage * PAGE_SIZE;
    const to = from + PAGE_SIZE; // fetch one extra to detect hasMore

    const response = await supabase
      .from("Reservierung")
      .select(columns)
      .eq("restaurant_id", restaurantId)
      .order("date", { ascending: true })
      .order("time", { ascending: true })
      .range(from, to);

    let { data, error } = response;

    if (error?.message?.toLowerCase().includes("does not exist")) {
      // Legacy databases used the lowercase variant of the table name.
      // The Database type only declares the canonical PascalCase one;
      // we route the fallback through a schema-untyped view of the client.
      type LegacyBuilder = {
        select(cols: string): {
          eq(col: string, val: string): {
            order(col: string, opts: { ascending: boolean }): {
              order(col: string, opts: { ascending: boolean }): {
                range(from: number, to: number): Promise<{ data: ReservationRow[] | null; error: typeof error }>;
              };
            };
          };
        };
      };
      const legacy = supabase as unknown as { from(t: string): LegacyBuilder };
      const retry = await legacy.from("reservierung")
        .select(columns)
        .eq("restaurant_id", restaurantId)
        .order("date", { ascending: true })
        .order("time", { ascending: true })
        .range(from, to);
      // Cast back into the typed query response shape — the rows are read in a
      // single code path below that already normalises with ReservationRow.
      data = retry.data as unknown as typeof data;
      error = retry.error;
    }

    setIsLoading(false);

    if (error) {
      const details = [error.message, error.details, error.hint].filter(Boolean).join(" | ");
      setLoadError(`Fehler: ${details || "Unbekannter Fehler"}`);
      return;
    }

    const fetched = (data ?? []) as ReservationRow[];
    setHasMore(fetched.length > PAGE_SIZE);
    setRows(sortByDateAndTime(fetched.slice(0, PAGE_SIZE)));
    setPage(targetPage);
  };

  // Load all reservations (only the fields the chart needs) so the statistics —
  // especially the yearly line chart — aggregate the full history, not just the
  // current 50-row table page.
  const loadStats = async () => {
    if (!hasSupabaseConfig || !supabase || !restaurantId) return;
    const cols = "date, time, guests";
    const run = (table: string) =>
      (supabase as unknown as {
        from(t: string): {
          select(c: string): {
            eq(col: string, val: string): Promise<{ data: typeof statsRows | null; error: { message?: string } | null }>;
          };
        };
      }).from(table).select(cols).eq("restaurant_id", restaurantId);

    let { data, error } = await run("Reservierung");
    if (error?.message?.toLowerCase().includes("does not exist")) {
      ({ data, error } = await run("reservierung"));
    }
    if (!error && data) setStatsRows(data);
  };

  const deleteReservation = async (id: number | string) => {
    if (!hasSupabaseConfig || !supabase) return;
    setDeletingId(id);
    // Reservierung.id is bigint (number) in the canonical schema; the union
    // here covers legacy rows whose id was loaded as a string.
    const numericId = typeof id === "number" ? id : Number(id);
    await supabase
      .from("Reservierung")
      .delete()
      .eq("id", numericId)
      .eq("restaurant_id", restaurantId);
    setRows(prev => prev.filter(r => r.id !== id));
    void loadStats(); // keep the chart in sync after a deletion
    setConfirmDeleteId(null);
    setDeletingId(null);
    toast.success(t("admin.reservation_deleted", { defaultValue: "Reservierung gelöscht." }));
  };

  const DeleteCell = ({ row }: { row: ReservationRow }) => {
    if (confirmDeleteId === row.id) {
      return (
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="text-xs text-warm-dark/60">{t("admin.reservation_delete_confirm")}</span>
          <button
            type="button"
            onClick={() => void deleteReservation(row.id)}
            disabled={deletingId === row.id}
            className="rounded px-2 py-1 text-xs font-semibold bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
          >
            {t("admin.delete")}
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteId(null)}
            className="rounded px-2 py-1 text-xs font-medium border border-warm-dark/20 text-warm-dark/60 hover:bg-secondary transition-colors"
          >
            {t("admin.cancel")}
          </button>
        </div>
      );
    }
    return (
      <button
        type="button"
        onClick={() => setConfirmDeleteId(row.id)}
        className="rounded p-1.5 text-warm-dark/30 hover:text-red-600 hover:bg-red-50 transition-colors"
        aria-label={t("admin.delete")}
      >
        <Trash2 size={15} />
      </button>
    );
  };

  return (
    <>
      <section className="mb-6 rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-xl font-semibold">{t("admin.reservation_section_title")}</h3>
            <p className="mt-1 text-sm text-warm-dark/55">{t("admin.reservation_section_desc")}</p>
          </div>
          <button
            onClick={() => void toggleVisibility(!reservationVisible)}
            disabled={isTogglingVisibility}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none disabled:opacity-50 ${
              reservationVisible ? "bg-accent" : "bg-warm-dark/20"
            }`}
          >
            <span className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ${
              reservationVisible ? "translate-x-5" : "translate-x-0"
            }`} />
          </button>
        </div>
        <p className="mt-3 text-xs text-warm-dark/40">
          Status: <span className={reservationVisible ? "text-green-600 font-medium" : "text-red-500 font-medium"}>
            {reservationVisible ? t("admin.reservation_visible") : t("admin.reservation_hidden")}
          </span>
        </p>

        <div className="mt-4 border-t border-warm-dark/10 pt-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-warm-dark">{t("admin.reservation_notify_title")}</p>
            <p className="text-xs text-warm-dark/50 mt-0.5">
              {adminEmail
                ? t("admin.reservation_notify_desc", { email: adminEmail })
                : t("admin.reservation_notify_no_email")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void toggleNotify(!notifyAdmin)}
            disabled={isTogglingNotify || !adminEmail}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none disabled:cursor-not-allowed disabled:opacity-40 ${
              notifyAdmin ? "bg-accent" : "bg-warm-dark/20"
            }`}
            role="switch"
            aria-checked={notifyAdmin}
          >
            <span className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ${
              notifyAdmin ? "translate-x-5" : "translate-x-0"
            }`} />
          </button>
        </div>
      </section>

      <section className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-2">
        <article className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
          <p className="text-sm text-warm-dark/65">{t("admin.reservations_total")}</p>
          <p className="mt-1 font-serif text-4xl font-bold">{totals.reservationCount}</p>
        </article>
        <article className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
          <p className="text-sm text-warm-dark/65">{t("admin.guests_total")}</p>
          <p className="mt-1 font-serif text-4xl font-bold">{totals.guestCount}</p>
        </article>
      </section>

      <ReservationStats rows={statsRows.length > 0 ? statsRows : rows} />

      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-semibold">{t("admin.reservations_title")}</h2>
            <p className="mt-0.5 text-xs text-warm-dark/40">{t("admin.reservation_auto_delete_hint")}</p>
          </div>
          <button
            onClick={() => void loadReservations(page)}
            type="button"
            disabled={isLoading}
            className="rounded-sm border border-warm-dark/20 px-4 py-2.5 text-sm font-medium transition-colors hover:bg-warm-dark hover:text-warm-cream disabled:cursor-not-allowed disabled:opacity-60 min-h-[44px]"
          >
            {isLoading ? t("admin.loading") : t("admin.refresh")}
          </button>
        </div>

        {loadError && (
          <p className="mb-4 rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{loadError}</p>
        )}

        {/* Mobile cards */}
        <div className="sm:hidden space-y-3">
          {rows.length === 0 ? (
            <p className="py-6 text-center text-sm text-warm-dark/55">{t("admin.no_reservations")}</p>
          ) : rows.map((row) => (
            <div key={row.id} className="rounded-lg border border-warm-dark/10 bg-warm-cream/40 p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-semibold">{row.name || "-"}</span>
                  <div className="text-sm font-medium text-accent">{row.date || "-"} · {row.time || "-"}</div>
                </div>
                <DeleteCell row={row} />
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                <span className="text-warm-dark/50">{t("admin.col_guests")}</span>
                <span>{row.guests || "-"}</span>
                <span className="text-warm-dark/50">{t("admin.col_email")}</span>
                <span className="truncate">{row.email || "-"}</span>
              </div>
              {row.notes && (
                <p className="text-sm text-warm-dark/60 border-t border-warm-dark/10 pt-2">{row.notes}</p>
              )}
              <p className="text-xs text-warm-dark/35">{formatCreatedAt(row.created_at)}</p>
            </div>
          ))}
        </div>

        {/* Pagination */}
        {(page > 0 || hasMore) && (
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-warm-dark/10 pt-3">
            <button
              type="button"
              onClick={() => void loadReservations(page - 1)}
              disabled={page === 0 || isLoading}
              className="rounded-sm border border-warm-dark/20 px-3 py-1.5 text-sm disabled:opacity-40 hover:bg-warm-dark hover:text-warm-cream transition-colors"
            >
              ← {t("admin.prev_page")}
            </button>
            <span className="text-xs text-warm-dark/50">{t("admin.page")} {page + 1}</span>
            <button
              type="button"
              onClick={() => void loadReservations(page + 1)}
              disabled={!hasMore || isLoading}
              className="rounded-sm border border-warm-dark/20 px-3 py-1.5 text-sm disabled:opacity-40 hover:bg-warm-dark hover:text-warm-cream transition-colors"
            >
              {t("admin.next_page")} →
            </button>
          </div>
        )}

        {/* Desktop table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="min-w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-warm-dark/15 text-warm-dark/70">
                <th className="px-2 py-3 font-medium">{t("admin.col_date")}</th>
                <th className="px-2 py-3 font-medium">{t("admin.col_time")}</th>
                <th className="px-2 py-3 font-medium">{t("admin.col_name")}</th>
                <th className="px-2 py-3 font-medium">{t("admin.col_email")}</th>
                <th className="px-2 py-3 font-medium">{t("admin.col_guests")}</th>
                <th className="px-2 py-3 font-medium">{t("admin.col_notes")}</th>
                <th className="px-2 py-3 font-medium">{t("admin.col_received")}</th>
                <th className="px-2 py-3 font-medium sr-only">{t("admin.delete")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-2 py-6 text-center text-warm-dark/55">
                    {t("admin.no_reservations")}
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="border-b border-warm-dark/10">
                    <td className="px-2 py-3">{row.date || "-"}</td>
                    <td className="px-2 py-3">{row.time || "-"}</td>
                    <td className="px-2 py-3">{row.name || "-"}</td>
                    <td className="px-2 py-3">{row.email || "-"}</td>
                    <td className="px-2 py-3">{row.guests || "-"}</td>
                    <td className="px-2 py-3">{row.notes || "-"}</td>
                    <td className="px-2 py-3">{formatCreatedAt(row.created_at)}</td>
                    <td className="px-2 py-3">
                      <DeleteCell row={row} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
