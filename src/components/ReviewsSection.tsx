import { useEffect, useState, useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";

type Rating = {
  id: number;
  created_at: string;
  stars_overall: number;
  stars_food: number;
  stars_service: number;
  stars_atmosphere: number;
  comment: string | null;
};

function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          size={size}
          className={s <= Math.round(value) ? "fill-accent text-accent" : "fill-none text-warm-dark/20"}
        />
      ))}
    </div>
  );
}

function avg(ratings: Rating[], key: keyof Rating): number {
  if (!ratings.length) return 0;
  return ratings.reduce((sum, r) => sum + (r[key] as number), 0) / ratings.length;
}

export default function ReviewsSection() {
  const { t } = useTranslation();
  const s = useRestaurantSettings();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!hasSupabaseConfig || !supabase) { setIsLoading(false); return; }
    (supabase as any)
      .from("ratings")
      .select("id, created_at, stars_overall, stars_food, stars_service, stars_atmosphere, comment")
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }: any) => {
        setRatings(data ?? []);
        setIsLoading(false);
      });
  }, []);

  const publicRatings = ratings.filter((r) => r.comment);
  const avgOverall = avg(ratings, "stars_overall");

  if (isLoading || ratings.length === 0 || publicRatings.length === 0) return null;

  return (
    <section id="reviews" className="section-padding" data-custom-text={s.reviewsTextColor ? "1" : undefined} style={{ ...(s.reviewsBgColor ? { backgroundColor: s.reviewsBgColor } : {}), ...(s.reviewsTextColor ? { color: s.reviewsTextColor } : {}) }} ref={ref}>
      <div className="container mx-auto max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">
            {t("reviews.eyebrow")}
          </p>
          <h2 className="font-serif text-3xl md:text-5xl font-bold text-warm-dark">
            {t("reviews.title")}
          </h2>

          {/* Overall score */}
          <div className="mt-6 inline-flex flex-col items-center gap-2">
            <span className="font-serif text-5xl font-bold text-warm-dark">{avgOverall.toFixed(1)}</span>
            <Stars value={avgOverall} size={20} />
            <span className="text-sm text-warm-dark/60">
              {t("reviews.based_on", { count: ratings.length })}
            </span>
          </div>

          {/* Category averages */}
          <div className="mt-6 flex flex-wrap justify-center gap-6">
            {[
              { label: t("rating.food"), value: avg(ratings, "stars_food") },
              { label: t("rating.service"), value: avg(ratings, "stars_service") },
              { label: t("rating.atmosphere"), value: avg(ratings, "stars_atmosphere") },
            ].map((cat) => (
              <div key={cat.label} className="flex flex-col items-center gap-1">
                <Stars value={cat.value} size={14} />
                <span className="text-xs text-warm-dark/60">{cat.label}</span>
                <span className="text-sm font-semibold text-warm-dark">{cat.value.toFixed(1)}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Comment cards */}
        {publicRatings.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {publicRatings.slice(0, 6).map((r, i) => (
              <motion.article
                key={r.id}
                initial={{ opacity: 0, y: 20 }}
                animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: 0.1 * i }}
                className="rounded-2xl border border-warm-dark/10 bg-white p-5 shadow-sm flex flex-col gap-3"
              >
                <Stars value={r.stars_overall} size={14} />
                <p className="text-sm text-warm-dark/80 leading-relaxed flex-1">
                  &ldquo;{r.comment}&rdquo;
                </p>
                <div className="flex items-center gap-3 pt-1 border-t border-warm-dark/8 text-xs text-warm-dark/40">
                  <div className="flex gap-2">
                    <span>{t("rating.food")} {r.stars_food}★</span>
                    <span>{t("rating.service")} {r.stars_service}★</span>
                    <span>{t("rating.atmosphere")} {r.stars_atmosphere}★</span>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
