// Pure colour helpers for ElegantLayout — kept in a separate module so the
// component file only exports a component (Fast Refresh friendly) and the logic
// can be imported directly by tests.

export function hexBrightness(hex: string): number {
  const h = (hex || "").replace("#", "");
  if (h.length < 6) return 200;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

export function useElegantColors(bgColor: string) {
  const bg = bgColor || "#f5efe6";
  const light = hexBrightness(bg) > 128;
  return {
    bg,
    light,
    text:       light ? "#1c1410"               : "#f5f0e8",
    textMuted:  light ? "rgba(28,20,16,.52)"    : "rgba(245,240,232,.52)",
    textFaint:  light ? "rgba(28,20,16,.32)"    : "rgba(245,240,232,.32)",
    border:     light ? "rgba(28,20,16,.09)"    : "rgba(255,255,255,.09)",
    bgAlt:      light ? "rgba(28,20,16,.04)"    : "rgba(255,255,255,.04)",
    footerBg:   light ? "#1c1410"               : "#050505",
    footerText: "#f5f0e8",
  };
}
