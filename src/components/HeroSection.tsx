import { motion } from "framer-motion";
import { useRestaurantSettings, DemoModeContext } from "@/hooks/useRestaurantSettings";
import { useHeroImages } from "@/hooks/useHeroImages";
import { buildSrcSet, defaultSizes, transformUrl } from "@/lib/imageUrl";
import { useTranslation } from "react-i18next";
import { useState, useEffect, useRef, useCallback, useContext } from "react";
import { CoffeeBeans } from "@/components/CoffeeBeans";

const SLIDE_INTERVAL = 5000;

const HeroContent = ({ slides, isCafe }: { slides: string[]; isCafe: boolean }) => {
  const { t } = useTranslation();
  const s = useRestaurantSettings();
  const scrollTo = (id: string) => document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });

  const onDark = slides.length > 0 || isCafe;
  const textPrimary   = onDark ? "text-warm-cream"    : "text-foreground";
  const textSecondary = onDark ? "text-warm-cream/70" : "text-foreground/60";
  const textBody      = onDark ? "text-warm-cream/80" : "text-foreground/70";
  const btnSecondary  = onDark
    ? "border border-warm-cream/40 text-warm-cream hover:bg-warm-cream/10"
    : "border border-foreground/20 text-foreground hover:bg-foreground/5";

  return (
    <div className="relative z-10 text-center px-4 max-w-4xl">
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className={`${textSecondary} text-sm md:text-base uppercase tracking-[0.3em] mb-4 font-sans`}
      >
        {s.heroSubtitle || t("hero.subtitle")}
      </motion.p>

      <motion.h1
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className={`font-serif text-4xl sm:text-5xl md:text-7xl font-bold ${textPrimary} leading-tight mb-6`}
      >
        {s.tagline} – {s.name}
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.4 }}
        className={`${textBody} text-base md:text-lg max-w-2xl mx-auto mb-10 font-sans font-light`}
      >
        {s.heroDescription || t("hero.description")}
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.6 }}
        className="flex flex-col sm:flex-row gap-4 justify-center"
      >
        <button
          type="button"
          onClick={() => scrollTo("#reservation")}
          aria-label={t("hero.reserve")}
          className="btn-template px-8 py-3.5 bg-accent text-accent-foreground font-medium tracking-wide text-sm uppercase rounded-sm hover:bg-accent/90 transition-all duration-300"
        >
          {t("hero.reserve")}
        </button>
        <button
          type="button"
          onClick={() => scrollTo("#menu")}
          aria-label={t("hero.view_menu")}
          className={`btn-template px-8 py-3.5 ${btnSecondary} font-medium tracking-wide text-sm uppercase rounded-sm transition-all duration-300`}
        >
          {t("hero.view_menu")}
        </button>
      </motion.div>
    </div>
  );
};

const HeroSection = () => {
  const s = useRestaurantSettings();
  const { images: heroImages } = useHeroImages();
  const { t } = useTranslation();

  const heroVideo = s.heroVideoUrl?.trim();
  const isCafe = s.template === "cafe";

  const demo = useContext(DemoModeContext);

  const DEMO_HERO_IMAGES: Record<string, string> = {
    restaurant: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1600&q=80&auto=format&fit=crop",
    cafe:       "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1600&q=80&auto=format&fit=crop",
    elegant:    "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1600&q=80&auto=format&fit=crop",
    modern:     "https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=1600&q=80&auto=format&fit=crop",
  };

  // Build slide list: DB images first, then heroImageUrl, then demo fallback per template
  const slides: string[] = heroImages.length > 0
    ? heroImages.map((i) => i.url)
    : s.heroImageUrl
      ? [s.heroImageUrl]
      : demo && DEMO_HERO_IMAGES[s.template]
        ? [DEMO_HERO_IMAGES[s.template]]
        : [];

  const heroGradient = isCafe
    ? "bg-gradient-to-br from-amber-950 via-stone-800 to-stone-900"
    : "bg-gradient-to-br from-neutral-900 via-stone-900 to-zinc-800";

  const multiSlide = slides.length > 1;

  const [current, setCurrent] = useState(0);
  const [hoverZone, setHoverZone] = useState<"left" | "right" | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const goTo = useCallback((idx: number) => {
    setCurrent((idx + slides.length) % slides.length);
  }, [slides.length]);

  const next = useCallback(() => goTo(current + 1), [current, goTo]);
  const prev = useCallback(() => goTo(current - 1), [current, goTo]);

  // Auto-advance only when multiple slides and no hover
  useEffect(() => {
    if (!multiSlide || hoverZone) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(next, SLIDE_INTERVAL);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [multiSlide, hoverZone, next]);

  // Advance on hover over left/right zone
  const hoverTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const startHover = (zone: "left" | "right") => {
    if (!multiSlide) return;
    setHoverZone(zone);
    hoverTimer.current = setInterval(() => {
      if (zone === "right") { next(); } else { prev(); }
    }, 600);
  };

  const stopHover = () => {
    setHoverZone(null);
    if (hoverTimer.current) { clearInterval(hoverTimer.current); hoverTimer.current = null; }
  };

  return (
    <section
      id="home"
      aria-label={t("hero.subtitle")}
      className="relative h-screen min-h-[600px] flex items-center justify-center overflow-hidden"
    >
      {heroVideo ? (
        <video
          src={heroVideo}
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : slides.length > 0 ? (
        <>
          {slides.map((src, idx) => (
            <img
              key={src}
              src={src}
              alt={`${isCafe ? "Café" : "Restaurant"} ${s.name} – ${s.tagline}`}
              width="1920"
              height="1080"
              decoding="async"
              fetchPriority={idx === 0 ? "high" : "auto"}
              loading={idx === 0 ? "eager" : "lazy"}
              className={`absolute inset-0 w-full h-full object-cover object-[center_25%] md:object-center transition-opacity duration-1000 ${
                idx === current ? "opacity-100" : "opacity-0"
              }`}
            />
          ))}

          {/* Hover zones for sliding — only rendered when multiple slides */}
          {multiSlide && (
            <>
              <div
                className="absolute inset-y-0 left-0 w-1/3 z-20 cursor-w-resize"
                onMouseEnter={() => startHover("left")}
                onMouseLeave={stopHover}
                aria-hidden="true"
              />
              <div
                className="absolute inset-y-0 right-0 w-1/3 z-20 cursor-e-resize"
                onMouseEnter={() => startHover("right")}
                onMouseLeave={stopHover}
                aria-hidden="true"
              />

              {/* Dot indicators */}
              <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-20 flex gap-2" aria-hidden="true">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => goTo(idx)}
                    className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                      idx === current ? "bg-warm-cream w-4" : "bg-warm-cream/40"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </>
      ) : isCafe ? (
        <div className={`absolute inset-0 ${heroGradient}`} aria-hidden="true" />
      ) : (
        /* Restaurant ohne Bild: weißer Hintergrund */
        <div className="absolute inset-0 bg-white" aria-hidden="true" />
      )}

      {slides.length > 0 && <div className="image-overlay" />}

      {isCafe && (
        <>
          <CoffeeBeans className="absolute top-0 left-0 w-52 h-52 text-accent/60" count={4} size={16} opacity={0.35} />
          <CoffeeBeans className="absolute bottom-12 right-0 w-52 h-52 text-accent/60 rotate-180" count={4} size={16} opacity={0.28} />
        </>
      )}

      <HeroContent slides={slides} isCafe={isCafe} />

      <motion.div
        animate={{ y: [0, 8, 0] }}
        transition={{ repeat: Infinity, duration: 2 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10"
        aria-hidden="true"
      >
        <div className="w-5 h-8 border-2 border-warm-cream/40 rounded-full flex items-start justify-center p-1">
          <div className="w-1 h-2 bg-warm-cream/60 rounded-full" />
        </div>
      </motion.div>
    </section>
  );
};

export default HeroSection;
