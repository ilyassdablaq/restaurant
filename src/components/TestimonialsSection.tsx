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

    // Heftklammer — Metall-Look mit Glanz und Schatten
    case "staple":
      return (
        <div style={{ ...base, top: 10, left: 14, display: "flex", flexDirection: "column", gap: 5 }}>
          {[0, 1].map(i => (
            <div key={i} style={{
              width: 32, height: 3,
              background: "linear-gradient(to bottom, #d0d0d0, #888, #bbb)",
              borderRadius: 1.5,
              boxShadow: "0 1px 3px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.5)",
              border: "0.5px solid rgba(0,0,0,0.2)",
            }} />
          ))}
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

    // Schleife / Schnur — buntes Band mit Schleife oben
    case "tied":
      return (
        <div style={{ ...base, top: -18, left: "50%", transform: "translateX(-50%)" }}>
          {/* Linke Schleifen-Hälfte */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 2 }}>
            <div style={{
              width: 22, height: 14,
              background: `radial-gradient(ellipse at 60% 40%, ${accent}dd, ${accent}88)`,
              borderRadius: "50% 20% 50% 20%",
              transform: "rotate(-20deg)",
              boxShadow: `1px 2px 5px rgba(0,0,0,0.25), inset 0 1px 2px rgba(255,255,255,0.3)`,
            }} />
            {/* Knoten */}
            <div style={{
              width: 10, height: 10, borderRadius: "50%",
              background: `radial-gradient(circle at 35% 35%, ${accent}ff, ${accent}cc)`,
              boxShadow: `0 2px 4px rgba(0,0,0,0.3)`,
              flexShrink: 0,
            }} />
            {/* Rechte Schleifen-Hälfte */}
            <div style={{
              width: 22, height: 14,
              background: `radial-gradient(ellipse at 40% 40%, ${accent}dd, ${accent}88)`,
              borderRadius: "20% 50% 20% 50%",
              transform: "rotate(20deg)",
              boxShadow: `1px 2px 5px rgba(0,0,0,0.25), inset 0 1px 2px rgba(255,255,255,0.3)`,
            }} />
          </div>
          {/* Herabhängende Enden */}
          <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 1 }}>
            {["-8deg", "8deg"].map((rot, i) => (
              <div key={i} style={{
                width: 4, height: 10,
                background: `linear-gradient(to bottom, ${accent}cc, ${accent}55)`,
                borderRadius: "0 0 3px 3px",
                transform: `rotate(${rot})`,
              }} />
            ))}
          </div>
        </div>
      );

    // Magnet — roter Hufeisenmagnet mit Metallpolen
    case "magnet":
      return (
        <div style={{ ...base, top: -20, left: "50%", transform: "translateX(-50%)" }}>
          {/* Hufeisen-Körper */}
          <div style={{
            width: 44, height: 28,
            background: `linear-gradient(to bottom, ${accent}ff 0%, ${accent}cc 60%, ${accent}99 100%)`,
            borderRadius: "22px 22px 0 0",
            boxShadow: `0 4px 10px rgba(0,0,0,0.35), inset 0 2px 4px rgba(255,255,255,0.25), inset 0 -2px 4px rgba(0,0,0,0.2)`,
            position: "relative",
            border: `1.5px solid ${accent}aa`,
          }}>
            {/* Innen-Ausschnitt */}
            <div style={{
              position: "absolute", bottom: 0, left: "50%",
              transform: "translateX(-50%)",
              width: 20, height: 20,
              background: "inherit",
              borderRadius: "10px 10px 0 0",
              boxShadow: "inset 0 2px 6px rgba(0,0,0,0.3)",
            }} />
          </div>
          {/* Metallpole links & rechts */}
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: -1 }}>
            {["#e8e8e8", "#e8e8e8"].map((c, i) => (
              <div key={i} style={{
                width: 11, height: 7,
                background: `linear-gradient(to bottom, #f5f5f5, ${c}, #aaa)`,
                borderRadius: "0 0 3px 3px",
                boxShadow: "0 2px 4px rgba(0,0,0,0.3)",
                border: "0.5px solid rgba(0,0,0,0.15)",
              }} />
            ))}
          </div>
        </div>
      );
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
