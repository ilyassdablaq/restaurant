import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";

type MarqueeBandProps = {
  /** Fallback background color when marqueeBgColor is not set */
  defaultBg: string;
  /** Fallback text color when marqueeTextColor is not set */
  defaultText: string;
  /** Separator icon rendered between items */
  separator?: React.ReactNode;
  /** Extra inline styles for the outer wrapper */
  wrapperStyle?: React.CSSProperties;
  /** Extra inline styles for each item span */
  itemStyle?: React.CSSProperties;
};

const KEYFRAMES = `
  @keyframes marqueeBandScroll {
    0%   { transform: translateX(0); }
    100% { transform: translateX(-50%); }
  }
`;

let injected = false;

export function MarqueeBand({
  defaultBg,
  defaultText,
  separator,
  wrapperStyle,
  itemStyle,
}: MarqueeBandProps) {
  const s = useRestaurantSettings();

  // Respect the visibility toggle, then require text content
  if (s.marqueeVisible === "false") return null;
  if (!s.marqueeText?.trim()) return null;

  const items = s.marqueeText.split("|").map(t => t.trim()).filter(Boolean);
  if (!items.length) return null;

  // Inject keyframe once
  if (!injected && typeof document !== "undefined") {
    const el = document.createElement("style");
    el.id = "marquee-band-keyframe";
    if (!document.getElementById("marquee-band-keyframe")) {
      el.textContent = KEYFRAMES;
      document.head.appendChild(el);
    }
    injected = true;
  }

  const bg   = s.marqueeBgColor  || defaultBg;
  const text = s.marqueeTextColor || defaultText;
  const doubled = [...items, ...items];

  return (
    <div style={{
      background: bg,
      overflow: "hidden",
      whiteSpace: "nowrap",
      padding: "0.75rem 0",
      ...wrapperStyle,
    }}>
      <div style={{
        display: "inline-flex",
        animation: "marqueeBandScroll 24s linear infinite",
      }}>
        {doubled.map((item, i) => (
          <span key={i} style={{
            display: "inline-flex", alignItems: "center",
            gap: "1.5rem", paddingRight: "3rem",
            fontSize: "0.82rem", color: text,
            fontWeight: 500, letterSpacing: "0.04em",
            ...itemStyle,
          }}>
            {separator ?? <span style={{ opacity: 0.5, fontSize: "0.6rem" }}>✦</span>}
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
