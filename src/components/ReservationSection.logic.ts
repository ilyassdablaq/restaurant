// Field-error lookup, theme + guests helpers for ReservationSection — kept in a
// separate module so the component file only exports a component.

export type FieldErrors = Partial<Record<string, string>>;

export const getError = (errors: FieldErrors, field: string) => errors[field];

function hexBrightness(hex: string): number {
  let h = (hex || "").replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join(""); // #222 → #222222
  if (h.length < 6) return 200;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

// Decide the dark/light scheme for the reservation section from the *effective*
// background brightness: the section's own reservationBg if set, otherwise the
// page background it shows through (the template bgColor). Brightness-based so a
// dark template (Café/Bazaar/Asia) flips to the dark scheme while a light
// section colour (e.g. the cream Pizza reservation) stays on the light scheme.
export function reservationHasDarkBg(reservationBg: string, pageBg = ""): boolean {
  const bg = (reservationBg ?? "").trim() || (pageBg ?? "").trim();
  if (!bg) return false;
  return hexBrightness(bg) < 128;
}

// guests is a client-side enum ("1"…"8" | "more"); the DB column is an integer.
// "more" represents "more than 8" → map it to 9 so the cast succeeds.
export const guestsToInt = (guests: string) => (guests === "more" ? 9 : Number(guests));
