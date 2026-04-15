import { FormEvent, useMemo, useState } from "react";
import { hasSupabaseConfig, supabase } from "@/integrations/client";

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
  return new Intl.DateTimeFormat("de-DE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

const normalizeGuests = (value: number | string | null) => {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = Number(value);
  if (Number.isNaN(parsed)) return 0;
  return parsed;
};

const sortByDateAndTime = (rows: ReservationRow[]) => {
  return [...rows].sort((a, b) => {
    const dateA = `${a.date ?? ""}T${a.time ?? "00:00"}`;
    const dateB = `${b.date ?? ""}T${b.time ?? "00:00"}`;
    return new Date(dateA).getTime() - new Date(dateB).getTime();
  });
};

const AdminDashboard = () => {
  const [inputPassword, setInputPassword] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [rows, setRows] = useState<ReservationRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const configuredPassword = import.meta.env.VITE_ADMIN_DASHBOARD_PASSWORD;

  const totals = useMemo(() => {
    const reservationCount = rows.length;
    const guestCount = rows.reduce((sum, row) => sum + normalizeGuests(row.guests), 0);
    return { reservationCount, guestCount };
  }, [rows]);

  const loadReservations = async () => {
    if (!hasSupabaseConfig || !supabase) {
      setLoadError("Supabase ist nicht konfiguriert. Bitte VITE_SUPABASE_* Variablen pruefen.");
      return;
    }

    setLoadError(null);
    setIsLoading(true);

    const columns = "id, created_at, name, email, date, time, guests, notes";
    let response = await (supabase as any)
      .from("Reservierung")
      .select(columns)
      .order("date", { ascending: true })
      .order("time", { ascending: true });

    let { data, error } = response;

    if (error?.message?.toLowerCase().includes("does not exist")) {
      response = await (supabase as any)
        .from("reservierung")
        .select(columns)
        .order("date", { ascending: true })
        .order("time", { ascending: true });
      data = response.data;
      error = response.error;
    }

    setIsLoading(false);

    if (error) {
      const details = [error.message, error.details, error.hint].filter(Boolean).join(" | ");
      setLoadError(
        `Reservierungen konnten nicht geladen werden: ${details || "Unbekannter Fehler"}. Stelle sicher, dass eine SELECT-RLS-Policy fuer anon existiert.`,
      );
      return;
    }

    setRows(sortByDateAndTime((data ?? []) as ReservationRow[]));
  };

  const handleLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginError(null);

    if (!configuredPassword) {
      setLoginError("VITE_ADMIN_DASHBOARD_PASSWORD fehlt in der .env Datei.");
      return;
    }

    if (inputPassword !== configuredPassword) {
      setLoginError("Passwort ist falsch.");
      return;
    }

    setIsAuthenticated(true);
    void loadReservations();
  };

  return (
    <main className="min-h-screen bg-warm-cream px-4 py-8 text-warm-dark sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-accent">Farina Admin</p>
            <h1 className="font-serif text-3xl font-bold sm:text-4xl">Reservierungs Dashboard</h1>
            <p className="mt-2 text-sm text-warm-dark/70">
              Uebersicht aller eingegangenen Reservierungen ohne Supabase Login.
            </p>
          </div>
          <a
            href="/"
            className="rounded-sm border border-warm-dark/20 px-4 py-2 text-sm font-medium transition-colors hover:bg-warm-dark hover:text-warm-cream"
          >
            Zur Website
          </a>
        </div>

        {!isAuthenticated ? (
          <section className="mx-auto max-w-md rounded-lg border border-warm-dark/15 bg-white p-6 shadow-sm">
            <h2 className="font-serif text-2xl font-semibold">Zugang</h2>
            <p className="mt-2 text-sm text-warm-dark/70">
              Bitte Admin-Passwort eingeben, um die Reservierungen zu sehen.
            </p>

            <form onSubmit={handleLogin} className="mt-5 space-y-3">
              <input
                type="password"
                value={inputPassword}
                onChange={(event) => setInputPassword(event.target.value)}
                placeholder="Admin Passwort"
                className="w-full rounded-sm border border-warm-dark/20 bg-warm-cream px-4 py-2.5 text-sm focus:border-accent focus:outline-none"
                required
              />
              {loginError && (
                <p className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {loginError}
                </p>
              )}
              <button
                type="submit"
                className="w-full rounded-sm bg-warm-dark px-4 py-2.5 text-sm font-medium text-warm-cream transition-colors hover:bg-warm-dark/90"
              >
                Einloggen
              </button>
            </form>
          </section>
        ) : (
          <>
            <section className="mb-6 grid gap-4 sm:grid-cols-2">
              <article className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
                <p className="text-sm text-warm-dark/65">Gesamte Reservierungen</p>
                <p className="mt-1 font-serif text-4xl font-bold">{totals.reservationCount}</p>
              </article>
              <article className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
                <p className="text-sm text-warm-dark/65">Gesamte Personen</p>
                <p className="mt-1 font-serif text-4xl font-bold">{totals.guestCount}</p>
              </article>
            </section>

            <section className="rounded-lg border border-warm-dark/15 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-2xl font-semibold">Reservierungen</h2>
                <button
                  onClick={() => void loadReservations()}
                  type="button"
                  disabled={isLoading}
                  className="rounded-sm border border-warm-dark/20 px-4 py-2 text-sm font-medium transition-colors hover:bg-warm-dark hover:text-warm-cream disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoading ? "Laedt..." : "Aktualisieren"}
                </button>
              </div>

              {loadError && (
                <p className="mb-4 rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {loadError}
                </p>
              )}

              <div className="overflow-x-auto">
                <table className="min-w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-warm-dark/15 text-warm-dark/70">
                      <th className="px-2 py-3 font-medium">Datum</th>
                      <th className="px-2 py-3 font-medium">Uhrzeit</th>
                      <th className="px-2 py-3 font-medium">Name</th>
                      <th className="px-2 py-3 font-medium">E-Mail</th>
                      <th className="px-2 py-3 font-medium">Personen</th>
                      <th className="px-2 py-3 font-medium">Wuensche</th>
                      <th className="px-2 py-3 font-medium">Eingang</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-2 py-6 text-center text-warm-dark/55">
                          Keine Reservierungen gefunden.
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
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
};

export default AdminDashboard;