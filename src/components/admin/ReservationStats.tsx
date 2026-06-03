import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

type Row = {
  date: string | null;
  time: string | null;
  guests: number | string | null;
};

const WEEKDAYS_DE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const HOUR_SLOTS = ["10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22"];

function parseGuests(v: number | string | null): number {
  if (v === null || v === undefined || v === "") return 0;
  const n = Number(v);
  return Number.isNaN(n) ? 0 : n;
}

function Bar({ value, max, label, sub }: { value: number; max: number; label: string; sub: number }) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <div className="flex flex-col items-center gap-1 flex-1 min-w-0">
      <span className="text-[11px] font-semibold text-warm-dark tabular-nums">{value > 0 ? value : ""}</span>
      <div className="w-full flex flex-col justify-end" style={{ height: 72 }}>
        <div
          className="w-full rounded-t-sm transition-all duration-500"
          style={{
            height: `${Math.max(pct, value > 0 ? 4 : 0)}%`,
            background: pct > 60
              ? "var(--color-accent, #c8a96e)"
              : pct > 30
              ? "#d4b87a"
              : "#e5d4ae",
          }}
        />
      </div>
      <span className="text-[11px] text-warm-dark/60 truncate w-full text-center">{label}</span>
      {sub > 0 && <span className="text-[10px] text-warm-dark/35 tabular-nums">{sub}x</span>}
    </div>
  );
}

export function ReservationStats({ rows }: { rows: Row[] }) {
  const { t } = useTranslation();
  const [view, setView] = useState<"day" | "hour">("day");

  const { byDay, byHour, hasData } = useMemo(() => {
    const dayGuests = Array(7).fill(0);
    const dayBookings = Array(7).fill(0);
    const hourGuests: Record<string, number> = {};
    const hourBookings: Record<string, number> = {};
    HOUR_SLOTS.forEach((h) => { hourGuests[h] = 0; hourBookings[h] = 0; });

    let hasData = false;
    for (const row of rows) {
      if (!row.date) continue;
      const d = new Date(`${row.date}T${row.time ?? "12:00"}`);
      if (Number.isNaN(d.getTime())) continue;
      const guests = parseGuests(row.guests);
      const dow = d.getDay();
      dayGuests[dow] += guests;
      dayBookings[dow] += 1;
      const h = String(d.getHours()).padStart(2, "0");
      if (h in hourGuests) {
        hourGuests[h] += guests;
        hourBookings[h] += 1;
      }
      hasData = true;
    }

    return {
      byDay: WEEKDAYS_DE.map((label, i) => ({ label, guests: dayGuests[i], bookings: dayBookings[i] })),
      byHour: HOUR_SLOTS.map((h) => ({ label: `${h}:00`, guests: hourGuests[h], bookings: hourBookings[h] })),
      hasData,
    };
  }, [rows]);

  const bars = view === "day" ? byDay : byHour;
  const maxGuests = Math.max(...bars.map((b) => b.guests), 1);

  return (
    <section className="mb-6 rounded-lg border border-warm-dark/15 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h3 className="font-serif text-lg font-semibold leading-tight">
            {t("admin.reservations_stats_title")}
          </h3>
          <p className="text-xs text-warm-dark/50 mt-0.5">
            {t("admin.reservations_stats_desc")}
          </p>
        </div>
        <div className="flex rounded-sm border border-warm-dark/20 overflow-hidden shrink-0">
          <button
            type="button"
            onClick={() => setView("day")}
            className={`px-3 py-1.5 text-xs font-medium transition-colors ${
              view === "day"
                ? "bg-warm-dark text-warm-cream"
                : "text-warm-dark/60 hover:bg-warm-dark/5"
            }`}
          >
            {t("admin.reservations_stats_by_day")}
          </button>
          <button
            type="button"
            onClick={() => setView("hour")}
            className={`px-3 py-1.5 text-xs font-medium transition-colors border-l border-warm-dark/20 ${
              view === "hour"
                ? "bg-warm-dark text-warm-cream"
                : "text-warm-dark/60 hover:bg-warm-dark/5"
            }`}
          >
            {t("admin.reservations_stats_by_hour")}
          </button>
        </div>
      </div>

      {!hasData ? (
        <p className="py-8 text-center text-sm text-warm-dark/40">
          {t("admin.reservations_stats_empty")}
        </p>
      ) : (
        <>
          <div className="flex items-end gap-1.5 px-1">
            {bars.map((b) => (
              <Bar
                key={b.label}
                label={b.label}
                value={b.guests}
                sub={b.bookings}
                max={maxGuests}
              />
            ))}
          </div>
          <div className="mt-3 flex items-center gap-4 text-[11px] text-warm-dark/45 border-t border-warm-dark/8 pt-3">
            <span className="flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-sm" style={{ background: "var(--color-accent,#c8a96e)" }} />
              {t("admin.reservations_stats_guests")}
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-sm bg-warm-dark/20" />
              {t("admin.reservations_stats_bookings")} (×)
            </span>
          </div>
        </>
      )}
    </section>
  );
}
