import { useEffect, useState, useRef, useContext } from "react";
import { motion, useInView } from "framer-motion";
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

// ── Decoration styles per variant ─────────────────────────────────────────────
function getDecorationStyle(variant: TestimonialVariant, accent: string): React.CSSProperties {
  switch (variant) {
    case "tape":
      return {
        position: "absolute",
        top: -8,
        left: "50%",
        transform: "translateX(-50%) rotate(-2deg)",
        width: 60,
        height: 18,
        background: `${accent}55`,
        borderRadius: 2,
        pointerEvents: "none",
      };
    case "pin":
      return {
        position: "absolute",
        top: -10,
        left: "50%",
        transform: "translateX(-50%)",
        width: 20,
        height: 20,
        borderRadius: "50%",
        background: accent,
        boxShadow: `0 2px 6px ${accent}66`,
        pointerEvents: "none",
      };
    case "staple":
      return {
        position: "absolute",
        top: 8,
        left: 12,
        width: 28,
        height: 10,
        pointerEvents: "none",
        // handled via pseudo elements using inline SVG background
        background: `
          linear-gradient(${accent}cc, ${accent}cc) 0 0/28px 2px no-repeat,
          linear-gradient(${accent}cc, ${accent}cc) 0 8px/28px 2px no-repeat
        `,
      };
    case "clip":
      return {
        position: "absolute",
        top: 0,
        left: 0,
        width: 22,
        height: 22,
        borderTop: `3px solid ${accent}`,
        borderLeft: `3px solid ${accent}`,
        pointerEvents: "none",
      };
    case "tied":
      return {
        position: "absolute",
        top: -6,
        left: "50%",
        transform: "translateX(-50%)",
        width: 0,
        height: 0,
        borderLeft: "8px solid transparent",
        borderRight: "8px solid transparent",
        borderBottom: `10px solid ${accent}`,
        pointerEvents: "none",
        filter: `drop-shadow(0 2px 3px ${accent}55)`,
      };
    case "magnet":
      return {
        position: "absolute",
        top: -8,
        left: "50%",
        transform: "translateX(-50%)",
        width: 44,
        height: 14,
        borderRadius: 6,
        background: accent,
        pointerEvents: "none",
        boxShadow: `0 2px 4px ${accent}55`,
      };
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
  bg = "#f9f6f1",
  text = "#1a1a1a",
  accent = "hsl(var(--accent))",
  eyebrowKey = "reviews.eyebrow",
  titleKey = "reviews.title",
}: TestimonialsSectionProps) {
  const { t } = useTranslation();
  const demo = useContext(DemoModeContext);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref as React.RefObject<Element>, { once: true, margin: "-80px" });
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

  const decStyle = getDecorationStyle(variant, accent);

  return (
    <section
      style={{
        background: bg,
        color: text,
        padding: "6rem 2rem",
      }}
    >
      <div ref={ref} style={{ maxWidth: 1200, margin: "0 auto" }}>
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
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
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.08 * i }}
              style={{
                position: "relative",
                background: "rgba(255,255,255,0.08)",
                border: `1px solid ${text}18`,
                borderRadius: 8,
                padding: "2rem 1.5rem 1.5rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
                backdropFilter: "blur(4px)",
                overflow: "visible",
              }}
            >
              {/* Decoration */}
              <div style={decStyle} aria-hidden />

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
