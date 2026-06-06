import { useEffect, useState, useContext } from "react";
import { motion } from "framer-motion";
import { Star, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { DemoModeContext } from "@/hooks/useRestaurantSettings";
import { getTenantId } from "@/hooks/useTenant";

export type TestimonialVariant = "tape" | "pin" | "staple" | "clip" | "tied" | "magnet";

type Rating = {
  id: number;
  created_at: string;
  stars_overall: number;
  comment: string | null;
};

const DEMO_REVIEWS: Rating[] = [
  { id: 1, created_at: "2024-11-01T12:00:00Z", stars_overall: 5, comment: "Absolut fantastisches Erlebnis! Das Essen war frisch, der Service herzlich und die Atmosphäre einzigartig. Wir kommen definitiv wieder!" },
  { id: 2, created_at: "2024-10-15T18:30:00Z", stars_overall: 5, comment: "Wunderschöne Stimmung und unglaublich leckeres Essen. Jeder Gang war ein Highlight – so ein Restaurantbesuch ist selten." },
  { id: 3, created_at: "2024-09-20T20:00:00Z", stars_overall: 4, comment: "Sehr gute Qualität und freundliche Bedienung. Die Portionen waren großzügig und der Preis mehr als gerechtfertigt." },
  { id: 4, created_at: "2024-08-05T19:00:00Z", stars_overall: 5, comment: "Ein echtes Highlight in der Stadt! Die Küche ist authentisch und liebevoll zubereitet. Sehr empfehlenswert." },
  { id: 5, created_at: "2024-07-12T13:00:00Z", stars_overall: 5, comment: "Perfekter Abend! Ambiente, Essen und Wein – alles hat gestimmt. Unser Lieblingsrestaurant seit Langem." },
  { id: 6, created_at: "2024-06-30T21:00:00Z", stars_overall: 4, comment: "Tolle Auswahl, schneller Service und ein gemütliches Ambiente. Sehr zu empfehlen für jeden Anlass." },
];

const INITIALS = ["MA", "LK", "RS", "TN", "JP", "CB"];

function StarsRow({ value, accent }: { value: number; accent: string }) {
  return (
    <div style={{ display: "flex", gap: 3 }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          size={13}
          style={{
            fill: s <= Math.round(value) ? accent : "none",
            color: s <= Math.round(value) ? accent : "rgba(0,0,0,0.2)",
          }}
        />
      ))}
    </div>
  );
}

// ── 3D Decoration elements per variant ───────────────────────────────────────
function Decoration({ variant, accent }: { variant: TestimonialVariant; accent: string }) {
  const base: React.CSSProperties = { position: "absolute", pointerEvents: "none", zIndex: 3 };

  switch (variant) {

    // Klebeband — halbtransparent, leicht rotiert, mit Glanzstreifen
    case "tape":
      return (
        <div style={{
          ...base,
          top: -14, left: "50%",
          transform: "translateX(-50%) rotate(-3deg)",
          width: 72, height: 22,
          background: `linear-gradient(135deg, ${accent}40 0%, ${accent}70 40%, ${accent}50 60%, ${accent}30 100%)`,
          borderRadius: 3,
          boxShadow: `0 2px 6px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.35)`,
          border: `1px solid ${accent}50`,
          backdropFilter: "blur(1px)",
        }}>
          {/* Glanzstreifen */}
          <div style={{
            position: "absolute", top: 3, left: 8, right: 8, height: 4,
            background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.5), transparent)",
            borderRadius: 2,
          }} />
        </div>
      );

    // Reißzwecke — 3D mit Kugelkopf und Nadel-Schatten
    case "pin":
      return (
        <div style={{ ...base, top: -16, left: "50%", transform: "translateX(-50%)" }}>
          {/* Nadelkopf */}
          <div style={{
            width: 20, height: 20, borderRadius: "50%",
            background: `radial-gradient(circle at 35% 35%, ${accent}ff, ${accent}aa)`,
            boxShadow: `0 3px 8px rgba(0,0,0,0.35), inset 0 -2px 4px rgba(0,0,0,0.2), inset 0 1px 2px rgba(255,255,255,0.4)`,
            border: `1.5px solid ${accent}cc`,
          }} />
          {/* Nadel-Schatten */}
          <div style={{
            position: "absolute", bottom: -8, left: "50%",
            transform: "translateX(-50%)",
            width: 4, height: 10,
            background: "linear-gradient(to bottom, rgba(0,0,0,0.25), transparent)",
            borderRadius: "0 0 3px 3px",
            filter: "blur(1px)",
          }} />
        </div>
      );

    // Heftklammer — echte U-förmige Klammer aus Metall
    case "staple":
      return (
        <div style={{ ...base, top: -10, left: "50%", transform: "translateX(-50%)" }}>
          {/* U-Körper der Klammer */}
          <div style={{
            width: 36, height: 18,
            border: "4px solid transparent",
            borderTop: "4px solid #aaa",
            borderLeft: "4px solid #c0c0c0",
            borderRight: "4px solid #c0c0c0",
            borderBottom: "none",
            borderRadius: "4px 4px 0 0",
            background: "transparent",
            position: "relative",
            filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.35))",
          }}>
            {/* Glanzlinie oben */}
            <div style={{
              position: "absolute", top: -4, left: 4, right: 4, height: 2,
              background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.7), transparent)",
              borderRadius: 1,
            }} />
          </div>
          {/* Zwei Füße der Klammer */}
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            {[0, 1].map(i => (
              <div key={i} style={{
                width: 4, height: 6,
                background: "linear-gradient(to bottom, #b0b0b0, #888)",
                boxShadow: "0 2px 3px rgba(0,0,0,0.3)",
              }} />
            ))}
          </div>
        </div>
      );

    // Büroklammer — seitlich oben, 3D-Metallic
    case "clip":
      return (
        <div style={{ ...base, top: -10, right: 14 }}>
          {/* Äußere Kurve */}
          <div style={{
            width: 14, height: 48,
            border: "3px solid transparent",
            borderImage: "linear-gradient(to bottom, #bbb, #888, #bbb) 1",
            borderRadius: "6px 6px 0 0",
            background: "linear-gradient(to right, #ccc, #f0f0f0, #bbb)",
            backgroundClip: "padding-box",
            boxShadow: "2px 0 6px rgba(0,0,0,0.25), inset -1px 0 2px rgba(255,255,255,0.6)",
            position: "relative",
          }}>
            {/* Innere Kurve */}
            <div style={{
              position: "absolute", top: 6, left: 2, right: 2, bottom: 0,
              border: "2px solid rgba(0,0,0,0.15)",
              borderRadius: "4px 4px 0 0",
              background: "linear-gradient(to right, #e8e8e8, #fff, #ddd)",
            }} />
          </div>
        </div>
      );

    // Kein Dekor — saubere Karte ohne Aufsatz
    case "tied":
      return null;

    // Magnet — klassischer Hufeisenmagnet mit rot/blau Polen
    case "magnet": {
      const magnetW = 52, magnetH = 34, thickness = 12, innerGap = 20;
      return (
        <div style={{ ...base, top: -magnetH - 4, left: "50%", transform: "translateX(-50%)", width: magnetW }}>
          {/* Gebogener Körper oben — zwei Hälften links/rechts + Brücke */}
          <svg width={magnetW} height={magnetH} viewBox={`0 0 ${magnetW} ${magnetH}`} style={{ display: "block", filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.4))" }}>
            <defs>
              <linearGradient id="mg-left" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#d32f2f" />
                <stop offset="60%" stopColor="#ef5350" />
                <stop offset="100%" stopColor="#c62828" />
              </linearGradient>
              <linearGradient id="mg-right" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#1565c0" />
                <stop offset="60%" stopColor="#42a5f5" />
                <stop offset="100%" stopColor="#0d47a1" />
              </linearGradient>
              <linearGradient id="mg-top" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#d32f2f" />
                <stop offset="48%" stopColor="#b71c1c" />
                <stop offset="52%" stopColor="#0d47a1" />
                <stop offset="100%" stopColor="#1565c0" />
              </linearGradient>
            </defs>
            {/* Rechtes Bein (Blau) */}
            <rect x={magnetW - thickness} y={0} width={thickness} height={magnetH} rx={thickness / 2} fill="url(#mg-right)" />
            {/* Linkes Bein (Rot) */}
            <rect x={0} y={0} width={thickness} height={magnetH} rx={thickness / 2} fill="url(#mg-left)" />
            {/* Brücke oben */}
            <rect x={0} y={0} width={magnetW} height={thickness} rx={thickness / 2} fill="url(#mg-top)" />
            {/* Glanzstreifen */}
            <rect x={4} y={2} width={magnetW - 8} height={3} rx={1.5} fill="rgba(255,255,255,0.25)" />
          </svg>
        </div>
      );
    }
  }
}

// ── Main component ────────────────────────────────────────────────────────────
interface TestimonialsSectionProps {
  variant?: TestimonialVariant;
  bg?: string;
  text?: string;
  accent?: string;
  /** i18n key for the section eyebrow. Defaults to "reviews.eyebrow" */
  eyebrowKey?: string;
  /** i18n key for the section heading. Defaults to "reviews.title" */
  titleKey?: string;
}

export default function TestimonialsSection({
  variant = "tape",
  bg = "#f5f5f5",
  text = "#1a1a1a",
  accent = "hsl(var(--accent))",
  eyebrowKey = "reviews.eyebrow",
  titleKey = "reviews.title",
}: TestimonialsSectionProps) {
  const { t } = useTranslation();
  const demo = useContext(DemoModeContext);
  const [reviews, setReviews] = useState<Rating[]>([]);

  useEffect(() => {
    if (demo) {
      setReviews(DEMO_REVIEWS);
      return;
    }
    if (!hasSupabaseConfig || !supabase) return;

    const restaurantId = getTenantId();
    if (!restaurantId) return;

    supabase
      .from("restaurant_settings")
      .select("value")
      .eq("key", "publishedRatingIds")
      .eq("restaurant_id", restaurantId)
      .maybeSingle()
      .then(async ({ data }) => {
        let ids: number[] = [];
        try { ids = data?.value ? JSON.parse(data.value) : []; } catch { ids = []; }
        if (!ids.length) { setReviews([]); return; }

        const { data: rows } = await supabase!
          .from("ratings")
          .select("id, stars_overall, comment, created_at")
          .in("id", ids)
          .not("comment", "is", null)
          .order("created_at", { ascending: false })
          .limit(6);
        setReviews((rows ?? []).filter((r) => r.comment));
      });
  }, [demo]);

  if (!demo && !reviews.length) return null;

  return (
    <section
      style={{
        background: bg,
        color: text,
        padding: "6rem 2rem",
      }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          style={{ textAlign: "center", marginBottom: "3.5rem" }}
        >
          <p style={{
            fontSize: "0.65rem",
            fontWeight: 700,
            letterSpacing: "0.28em",
            textTransform: "uppercase",
            color: accent,
            marginBottom: "0.75rem",
          }}>
            {t(eyebrowKey)}
          </p>
          <h2 style={{
            fontFamily: "var(--font-heading, Georgia, serif)",
            fontSize: "clamp(1.8rem, 4vw, 3rem)",
            fontWeight: 700,
            color: text,
            margin: 0,
            lineHeight: 1.15,
          }}>
            {t(titleKey)}
          </h2>
        </motion.div>

        {/* Cards grid */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
          gap: "2rem",
        }}>
          {reviews.slice(0, 6).map((r, i) => (
            <motion.article
              key={r.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08 * i }}
              style={{
                position: "relative",
                background: "rgba(255,255,255,0.92)",
                border: `1px solid rgba(0,0,0,0.08)`,
                borderRadius: 10,
                padding: "2.25rem 1.5rem 1.5rem",
                marginTop: "1rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
                overflow: "visible",
                boxShadow: "0 4px 20px rgba(0,0,0,0.08), 0 1px 4px rgba(0,0,0,0.04)",
              }}
            >
              {/* 3D Decoration */}
              <Decoration variant={variant} accent={accent} />

              {/* Stars */}
              <StarsRow value={r.stars_overall} accent={accent} />

              {/* Quote */}
              <p style={{
                fontSize: "0.85rem",
                lineHeight: 1.75,
                color: text,
                opacity: 0.85,
                flex: 1,
                fontStyle: "italic",
                margin: 0,
              }}>
                &ldquo;{r.comment}&rdquo;
              </p>

              {/* Reviewer row */}
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                paddingTop: "0.75rem",
                borderTop: `1px solid ${text}14`,
              }}>
                {/* Avatar */}
                <div style={{
                  width: 34,
                  height: 34,
                  borderRadius: "50%",
                  background: accent,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  color: "#fff",
                  fontSize: "0.6rem",
                  fontWeight: 800,
                  letterSpacing: "0.05em",
                }}>
                  {INITIALS[i % INITIALS.length]}
                </div>
                <div>
                  <p style={{ fontSize: "0.75rem", fontWeight: 600, color: text, margin: 0 }}>
                    {r.created_at
                      ? new Date(r.created_at).toLocaleDateString("de-DE", { month: "short", year: "numeric" })
                      : "Gast"}
                  </p>
                  <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
                    <MapPin size={10} style={{ color: accent }} />
                    <span style={{ fontSize: "0.6rem", color: text, opacity: 0.5 }}>Verified Guest</span>
                  </div>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
