import { useTranslation } from "react-i18next";
import type { RestaurantSettings } from "@/hooks/useRestaurantSettings";
import { useTranslations, getTranslation, type SupportedLang } from "@/hooks/useTranslations";
import {
  buildStats,
  statShapeOrDefault,
  statColorOrAccent,
  statCardTextColor,
  type Stat,
} from "./StatCards.logic";

function SingleCard({ value, label, shape, color }: { value: string; label: string; shape: string; color: string }) {
  const textColor = statCardTextColor(shape, color);
  const mutedColor = shape === "none" ? `${color}80` : "rgba(255,255,255,.75)";

  const inner = (
    <>
      <p style={{ fontFamily: "var(--font-serif)", fontSize: "1.6rem", fontWeight: 700, color: textColor, margin: 0, lineHeight: 1 }}>{value}</p>
      <p style={{ fontSize: "0.6rem", color: mutedColor, textTransform: "uppercase", letterSpacing: "0.15em", margin: "0.3rem 0 0" }}>{label}</p>
    </>
  );

  if (shape === "none") return <div>{inner}</div>;

  if (shape === "circle") return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 96, height: 96, borderRadius: "50%", background: color, padding: "0.5rem", textAlign: "center" }}>{inner}</div>
  );

  if (shape === "diamond") return (
    <div style={{ position: "relative", width: 100, height: 100, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", inset: 0, background: color, transform: "rotate(45deg)", borderRadius: 4 }} />
      <div style={{ position: "relative", zIndex: 1, textAlign: "center" }}>{inner}</div>
    </div>
  );

  if (shape === "hexagon") return (
    <div style={{ position: "relative", width: 100, height: 90, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width="100" height="90" viewBox="0 0 100 90" style={{ position: "absolute", inset: 0 }}>
        <polygon points="50,2 96,26 96,74 50,98 4,74 4,26" fill={color} />
      </svg>
      <div style={{ position: "relative", zIndex: 1, textAlign: "center" }}>{inner}</div>
    </div>
  );

  // square
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 96, height: 96, borderRadius: 4, background: color, padding: "0.5rem", textAlign: "center" }}>{inner}</div>
  );
}

type Props = {
  s: RestaurantSettings;
  accentColor: string;
  gap?: string;
  className?: string;
};

export function StatCards({ s, accentColor, gap = "2rem", className }: Props) {
  const { i18n } = useTranslation();
  const { translations } = useTranslations();
  const lang = i18n.language.split("-")[0] as SupportedLang;
  const trLabel = (key: string) => getTranslation(translations, "about", "about", key, lang);

  const stats: Stat[] = buildStats([
    { value: s.stat1Value, label: trLabel("stat1_label") || s.stat1Label },
    { value: s.stat2Value, label: trLabel("stat2_label") || s.stat2Label },
    { value: s.stat3Value, label: trLabel("stat3_label") || s.stat3Label },
  ]);

  if (stats.length === 0) return null;

  const shape = statShapeOrDefault(s.statShape);
  const color = statColorOrAccent(s.statColor, accentColor);

  return (
    <div className={className} style={{ display: "flex", gap, flexWrap: "wrap", alignItems: "center" }}>
      {stats.map(({ value, label }) => (
        <SingleCard key={label} value={value} label={label} shape={shape} color={color} />
      ))}
    </div>
  );
}
