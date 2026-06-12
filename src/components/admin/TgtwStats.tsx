import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from "recharts";
import {
  ordersByWeekday, buildDeliverySeries, averageOrderValue,
  type DeliveryStatRow, type Granularity,
} from "./deliveryStats.utils";

// tgtw reservations share the delivery stat shape ({ created_at, total }), so we
// reuse the generic aggregation helpers. Only the hour breakdown differs: TGTW
// pickups can happen at any time, so we show the full day (00–23) instead of the
// 09–23 delivery window.
function reservationsByHour(rows: DeliveryStatRow[]): { label: string; orders: number }[] {
  const buckets = Array(24).fill(0);
  for (const r of rows) {
    if (!r.created_at) continue;
    const d = new Date(r.created_at);
    if (Number.isNaN(d.getTime())) continue;
    buckets[d.getHours()] += 1;
  }
  return Array.from({ length: 24 }, (_, h) => ({ label: String(h).padStart(2, "0"), orders: buckets[h] }));
}

function formatEur(n: number, currency: string): string {
  return `${n.toFixed(2).replace(".", ",")} ${currency}`;
}

function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
      <span className="text-[11px] font-semibold text-warm-dark tabular-nums">{value > 0 ? value : ""}</span>
      <div className="flex w-full flex-col justify-end" style={{ height: 72 }}>
        <div
          className="w-full rounded-t-sm transition-all duration-500"
          style={{
            height: `${Math.max(pct, value > 0 ? 4 : 0)}%`,
            background: pct > 60 ? "var(--color-accent, #c8a96e)" : pct > 30 ? "#d4b87a" : "#e5d4ae",
          }}
        />
      </div>
      <span className="w-full truncate text-center text-[10px] text-warm-dark/60">{label}</span>
    </div>
  );
}

export function TgtwStats({ rows, currency }: { rows: DeliveryStatRow[]; currency: string }) {
  const { t } = useTranslation();
  const [view, setView] = useState<"hour" | "weekday" | "week" | "month">("weekday");

  const byHour = useMemo(() => reservationsByHour(rows), [rows]);
  const byWeekday = useMemo(() => ordersByWeekday(rows), [rows]);
  const granularity: Granularity = view === "week" ? "week" : "month";
  const series = useMemo(
    () => (view === "week" || view === "month" ? buildDeliverySeries(rows, granularity) : []),
    [rows, view, granularity],
  );

  const totals = useMemo(() => {
    const revenue = rows.reduce((sum, r) => {
      const n = typeof r.total === "number" ? r.total : parseFloat(String(r.total ?? "0").replace(",", "."));
      return sum + (Number.isFinite(n) ? n : 0);
    }, 0);
    return { count: rows.length, revenue, avg: averageOrderValue(rows) };
  }, [rows]);

  const hasData = rows.length > 0;
  const bars = view === "hour" ? byHour : byWeekday;
  const maxBar = Math.max(...bars.map((b) => b.orders), 1);

  const tabCls = (active: boolean, extra = "") =>
    `px-3 py-1.5 text-xs font-medium transition-colors ${extra} ${
      active ? "bg-warm-dark text-warm-cream" : "text-warm-dark/60 hover:bg-warm-dark/5"
    }`;

  return (
    <section className="mb-6 rounded-lg border border-warm-dark/15 bg-white p-4 shadow-sm sm:p-5">
      {/* KPI row */}
      <div className="mb-5 grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-warm-dark/10 bg-warm-cream/30 p-3 text-center">
          <p className="text-xs text-warm-dark/55">{t("admin.tgtw_stats_count", { defaultValue: "Reservierungen" })}</p>
          <p className="mt-1 font-serif text-2xl font-bold">{totals.count}</p>
        </div>
        <div className="rounded-lg border border-warm-dark/10 bg-warm-cream/30 p-3 text-center">
          <p className="text-xs text-warm-dark/55">{t("admin.tgtw_stats_revenue", { defaultValue: "Umsatz" })}</p>
          <p className="mt-1 font-serif text-2xl font-bold tabular-nums">{formatEur(totals.revenue, currency)}</p>
        </div>
        <div className="rounded-lg border border-warm-dark/10 bg-warm-cream/30 p-3 text-center">
          <p className="text-xs text-warm-dark/55">{t("admin.tgtw_stats_avg", { defaultValue: "Ø Wert" })}</p>
          <p className="mt-1 font-serif text-2xl font-bold tabular-nums">{formatEur(totals.avg, currency)}</p>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-serif text-lg font-semibold leading-tight">
          {t("admin.tgtw_stats_title", { defaultValue: "Reservierungs-Statistiken" })}
        </h3>
        <div className="flex shrink-0 overflow-hidden rounded-sm border border-warm-dark/20">
          <button type="button" onClick={() => setView("hour")} className={tabCls(view === "hour")}>
            {t("admin.tgtw_stats_by_hour", { defaultValue: "Uhrzeit" })}
          </button>
          <button type="button" onClick={() => setView("weekday")} className={tabCls(view === "weekday", "border-l border-warm-dark/20")}>
            {t("admin.tgtw_stats_by_day", { defaultValue: "Tag" })}
          </button>
          <button type="button" onClick={() => setView("week")} className={tabCls(view === "week", "border-l border-warm-dark/20")}>
            {t("admin.tgtw_stats_by_week", { defaultValue: "Woche" })}
          </button>
          <button type="button" onClick={() => setView("month")} className={tabCls(view === "month", "border-l border-warm-dark/20")}>
            {t("admin.tgtw_stats_by_month", { defaultValue: "Monat" })}
          </button>
        </div>
      </div>

      {!hasData ? (
        <p className="py-8 text-center text-sm text-warm-dark/40">
          {t("admin.tgtw_stats_empty", { defaultValue: "Noch keine Daten für Statistiken." })}
        </p>
      ) : view === "week" || view === "month" ? (
        <div style={{ width: "100%", height: 280 }}>
          <ResponsiveContainer>
            <LineChart data={series} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#9c8f7a" }} interval="preserveStartEnd" minTickGap={8} />
              <YAxis tick={{ fontSize: 10, fill: "#9c8f7a" }} allowDecimals={false} width={32} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid rgba(0,0,0,0.1)" }} labelStyle={{ fontWeight: 600 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="orders" name={t("admin.tgtw_stats_count", { defaultValue: "Reservierungen" })} stroke="var(--color-accent, #c8a96e)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
              <Line type="monotone" dataKey="revenue" name={`${t("admin.tgtw_stats_revenue", { defaultValue: "Umsatz" })} (${currency})`} stroke="#8a7355" strokeWidth={1.5} strokeDasharray="4 3" dot={false} activeDot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <>
          <div className="flex items-end gap-1 px-1">
            {bars.map((b) => (
              <Bar key={b.label} label={b.label} value={b.orders} max={maxBar} />
            ))}
          </div>
          <div className="mt-3 flex items-center gap-4 border-t border-warm-dark/8 pt-3 text-[11px] text-warm-dark/45">
            <span className="flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-sm" style={{ background: "var(--color-accent,#c8a96e)" }} />
              {t("admin.tgtw_stats_count", { defaultValue: "Reservierungen" })}
            </span>
            {view === "hour" && <span className="text-warm-dark/35">{t("admin.tgtw_stats_hour_hint", { defaultValue: "Uhrzeit (00–24 Uhr)" })}</span>}
          </div>
        </>
      )}
    </section>
  );
}
