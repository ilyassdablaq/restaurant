import { motion } from "framer-motion";
import heroImgFallback from "@/assets/restaurant.jpg";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { useTranslation } from "react-i18next";

const HeroSection = () => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const heroImg = s.heroImageUrl || heroImgFallback;
  const heroVideo = s.heroVideoUrl?.trim();

  const scrollTo = (id: string) => {
    document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="home"
      aria-label={t("hero.subtitle")}
      className="relative h-screen min-h-[600px] flex items-center justify-center overflow-hidden"
    >
      {heroVideo ? (
        /* Hero video — autoplay, muted, loop, no controls */
        <video
          src={heroVideo}
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        /* LCP image — eager + fetchpriority high */
        <img
          src={heroImg}
          alt={`Restaurant ${s.name} – ${s.tagline}`}
          width="1920"
          height="1080"
          decoding="async"
          fetchPriority="high"
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover object-[center_25%] md:object-center"
        />
      )}
      <div className="image-overlay" />

      <div className="relative z-10 text-center px-4 max-w-4xl">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-warm-cream/70 text-sm md:text-base uppercase tracking-[0.3em] mb-4 font-sans"
        >
          {s.heroSubtitle || t("hero.subtitle")}
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="font-serif text-4xl sm:text-5xl md:text-7xl font-bold text-warm-cream leading-tight mb-6"
        >
          {s.tagline} – {s.name}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="text-warm-cream/80 text-base md:text-lg max-w-2xl mx-auto mb-10 font-sans font-light"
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
            className="btn-template px-8 py-3.5 border border-warm-cream/40 text-warm-cream font-medium tracking-wide text-sm uppercase rounded-sm hover:bg-warm-cream/10 transition-all duration-300"
          >
            {t("hero.view_menu")}
          </button>
        </motion.div>
      </div>

      <motion.div
        animate={{ y: [0, 8, 0] }}
        transition={{ repeat: Infinity, duration: 2 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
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
