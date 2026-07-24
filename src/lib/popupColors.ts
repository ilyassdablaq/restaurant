// Shared color math for the pop-up announcement — used by both the public
// PopupAnnouncement modal and the admin PopupTab's live preview, so the two
// never drift out of sync on what a given set of colors renders as.

// Templates can set an arbitrarily dark bgColor (café, bazaar, asia, döner all
// default to near-black), so the card can't rely on the generic --background /
// --foreground tokens — those stay fixed near-black regardless of the
// restaurant's chosen color and would render invisible text on a dark theme.
// Deriving light/dark straight from bgColor keeps the card readable everywhere.
export function hexBrightness(hex: string): number {
  const h = (hex || "").replace("#", "");
  if (h.length < 6) return 255;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return 255;
  return (r * 299 + g * 587 + b * 114) / 1000;
}

export function hexToRgba(hex: string, alpha: number): string {
  const h = (hex || "").replace("#", "");
  if (h.length < 6) return `rgba(0,0,0,${alpha})`;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return `rgba(0,0,0,${alpha})`;
  return `rgba(${r},${g},${b},${alpha})`;
}

export type PopupPalette = {
  cardBg: string;
  cardBorder: string;
  titleColor: string;
  bodyColor: string;
  closeColor: string;
  accent: string;
  accentFg: string;
};

export function getPopupPalette(opts: {
  popupBgColor: string;
  popupTextColor: string;
  popupAccentColor: string;
  siteBgColor: string;
  siteAccentColor: string;
}): PopupPalette {
  const effectiveBg = opts.popupBgColor || opts.siteBgColor || "#ffffff";
  const isDarkBg = hexBrightness(effectiveBg) < 128;
  const cardBg = opts.popupBgColor || (isDarkBg ? "#211f1a" : "#fffdfb");
  const cardBorder = isDarkBg ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.07)";
  const titleColor = opts.popupTextColor || (isDarkBg ? "#f5f0e8" : "#1a1a1a");
  const bodyColor = opts.popupTextColor
    ? hexToRgba(opts.popupTextColor, 0.75)
    : (isDarkBg ? "rgba(245,240,232,0.75)" : "rgba(26,26,26,0.68)");
  const closeColor = opts.popupTextColor
    ? hexToRgba(opts.popupTextColor, 0.5)
    : (isDarkBg ? "rgba(245,240,232,0.45)" : "rgba(26,26,26,0.35)");
  const accent = opts.popupAccentColor || opts.siteAccentColor || "#5f7d66";
  const accentFg = hexBrightness(accent) < 128 ? "#ffffff" : "#1a1a1a";

  return { cardBg, cardBorder, titleColor, bodyColor, closeColor, accent, accentFg };
}
