// Field-error lookup, theme + guests helpers for ReservationSection — kept in a
// separate module so the component file only exports a component.

export type FieldErrors = Partial<Record<string, string>>;

export const getError = (errors: FieldErrors, field: string) => errors[field];

// Any custom reservation background that is not white triggers the dark scheme.
export function reservationHasDarkBg(reservationBg: string): boolean {
  const bg = (reservationBg ?? "").trim();
  return Boolean(bg && bg !== "#ffffff" && bg !== "#fff");
}

// guests is a client-side enum ("1"…"8" | "more"); the DB column is an integer.
// "more" represents "more than 8" → map it to 9 so the cast succeeds.
export const guestsToInt = (guests: string) => (guests === "more" ? 9 : Number(guests));
