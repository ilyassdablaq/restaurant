// Formatting, sorting and retention helpers for ReservationsTab — kept in a
// separate module so the page file only exports a component.

export type ReservationRow = {
  id: number | string;
  created_at: string | null;
  name: string | null;
  email: string | null;
  date: string | null;
  time: string | null;
  guests: number | string | null;
  notes: string | null;
};

export const formatCreatedAt = (value: string | null) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(date);
};

export const normalizeGuests = (value: number | string | null) => {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? 0 : parsed;
};

export const sortByDateAndTime = (rows: ReservationRow[]) =>
  [...rows].sort((a, b) => {
    const dateA = `${a.date ?? ""}T${a.time ?? "00:00"}`;
    const dateB = `${b.date ?? ""}T${b.time ?? "00:00"}`;
    return new Date(dateA).getTime() - new Date(dateB).getTime();
  });

// Reservations are kept for a full year so the yearly statistics chart has
// real history to draw. Older entries are auto-deleted.
export const RETENTION_DAYS = 365;

// Date string "YYYY-MM-DD" that was RETENTION_DAYS ago
export function getCutoffDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - RETENTION_DAYS);
  return d.toISOString().split("T")[0];
}

export const PAGE_SIZE = 50;
