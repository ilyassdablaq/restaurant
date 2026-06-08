// Pure colour helpers for ModernLayout — see ElegantLayout.logic.ts for the
// rationale behind the separate module.

export function hexBrightness(hex: string) {
  const h = (hex || "").replace("#", "");
  if (h.length < 6) return 200;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

export function useModernColors(bgHex: string) {
  const bg = bgHex || "#ffffff";
  const light = hexBrightness(bg) > 128;
  return {
    bg,
    light,
    text:      light ? "#111111"             : "#f5f5f5",
    textMuted: light ? "rgba(17,17,17,.5)"   : "rgba(245,245,245,.5)",
    textFaint: light ? "rgba(17,17,17,.25)"  : "rgba(245,245,245,.25)",
    border:    light ? "rgba(17,17,17,.10)"  : "rgba(255,255,255,.10)",
    bgAlt:     light ? "#f5f5f3"             : "#1a1a1a",
    footerBg:  light ? "#0f0f0f"             : "#050505",
  };
}
