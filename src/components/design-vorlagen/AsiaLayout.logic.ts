// Pure colour palette and stat-card helper for AsiaLayout — kept in a separate
// module so the component file only exports a component.

export function useAsiaColors(bgHex: string, accentHex: string) {
  const bg = bgHex || "#0d0d0d";
  const accent = accentHex || "#c0392b";
  const dark = parseInt((bg || "#0d0d0d").replace("#", "").slice(0, 2), 16) < 100;
  return {
    bg,
    accent,
    text:       dark ? "#f0ece4"              : "#1a0a00",
    textMuted:  dark ? "rgba(240,236,228,.6)" : "rgba(26,10,0,.55)",
    textFaint:  dark ? "rgba(240,236,228,.3)" : "rgba(26,10,0,.3)",
    border:     dark ? `rgba(192,57,43,.18)`  : `rgba(192,57,43,.2)`,
    cardBg:     dark ? "rgba(255,255,255,.04)": "#fff8f5",
    sectionAlt: dark ? "#1a0808"              : "#fff0ee",
    footerBg:   "#0d0000",
    red:        accent,
    gold:       "#c9a84c",
  };
}

// The "none" shape paints the value with the accent colour; every other shape
// fills a coloured container and uses white value text.
export function statCardValueColor(shape: string, accent: string): string {
  return shape === "none" ? accent : "#fff";
}
