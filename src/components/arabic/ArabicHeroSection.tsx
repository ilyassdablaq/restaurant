import { motion } from "framer-motion";
import heroImgFallback from "@/assets/restaurant.jpg";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { useTranslation } from "react-i18next";

const ArabicHeroSection = () => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const heroImg = s.heroImageUrl || heroImgFallback;

  const scrollTo = (id: string) => {
    document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="home"
      aria-label={s.heroSubtitle || t("hero.subtitle")}
      className="relative h-screen min-h-[620px] flex items-end justify-center overflow-hidden pb-24"
    >
      {/* LCP image */}
      <img
        src={heroImg}
        alt={`Restaurant ${s.name} – ${s.tagline}`}
        width="1920"
        height="1080"
        decoding="async"
        fetchPriority="high"
        loading="eager"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      <div className="ar-image-overlay" />

      {/* Geometric top accent */}
      <div
        className="absolute top-0 left-0 right-0 h-1"
        style={{ background: "linear-gradient(to right, var(--ar-emerald-dark), var(--ar-gold), var(--ar-emerald-dark))" }}
      />

      <div className="relative z-10 text-center px-4 max-w-4xl w-full">
        {/* Ornament */}
        <motion.div
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ duration: 1 }}
          className="ar-ornament mb-5"
        >
          <span style={{ color: "var(--ar-gold)", fontSize: "1.25rem" }}>✦</span>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="ar-eyebrow mb-4"
        >
          {s.heroSubtitle || t("hero.subtitle")}
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.2 }}
          className="font-['Abril_Fatface'] text-5xl sm:text-6xl md:text-8xl leading-none mb-6"
          style={{ color: "var(--ar-cream)", textShadow: "0 2px 20px rgba(0,0,0,0.5)" }}
        >
          {s.name}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.35 }}
          className="text-base md:text-lg max-w-2xl mx-auto mb-10 font-light"
          style={{ color: "rgba(250,246,238,0.75)", fontFamily: "Cabin, system-ui, sans-serif" }}
        >
          {s.heroDescription || t("hero.description")}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="flex flex-col sm:flex-row gap-4 justify-center"
        >
          <button
            type="button"
            onClick={() => scrollTo("#reservation")}
            aria-label={t("hero.reserve")}
            className="ar-btn-gold"
          >
            {t("hero.reserve")}
          </button>
          <button
            type="button"
            onClick={() => scrollTo("#menu")}
            aria-label={t("hero.view_menu")}
            className="ar-btn-outline"
          >
            {t("hero.view_menu")}
          </button>
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        animate={{ y: [0, 8, 0] }}
        transition={{ repeat: Infinity, duration: 2.2 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 ar-scroll-dot"
        aria-hidden="true"
      />
    </section>
  );
};

export default ArabicHeroSection;
