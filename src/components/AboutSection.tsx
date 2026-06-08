import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { Flame, Wheat, Heart, Coffee, Cake, Leaf } from "lucide-react";
import { CoffeeBeans } from "@/components/CoffeeBeans";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { useTranslations, getTranslation, type SupportedLang } from "@/hooks/useTranslations";
import { StatCards } from "@/components/StatCards";
import { aboutStatsVisible, isCafeTemplate, resolveAboutCopy } from "./AboutSection.logic";

const FadeIn = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay }}
    >
      {children}
    </motion.div>
  );
};

const AboutSection = () => {
  const { t, i18n } = useTranslation();
  const s = useRestaurantSettings();
  const { translations } = useTranslations();
  const lang = i18n.language.split("-")[0] as SupportedLang;
  const statsVisible = aboutStatsVisible(s.statsVisible);

  const tr = (key: string) => getTranslation(translations, "about", "about", key, lang);

  // DB translations take priority, then old settings fallback, then i18n
  const eyebrow     = resolveAboutCopy(tr("eyebrow"),     s.aboutEyebrow,     t("about.eyebrow"));
  const title       = resolveAboutCopy(tr("title"),       s.aboutTitle,       t("about.tradition"));
  const description = resolveAboutCopy(tr("description"), s.aboutDescription, t("about.description"));
  const quote       = resolveAboutCopy(tr("quote"),       s.aboutQuote,       t("about.quote"));
  const body        = resolveAboutCopy(tr("body"),        s.aboutBody,        t("about.body"));

  const isCafe = isCafeTemplate(s.template);

  const restaurantFeatures = [
    { icon: Wheat, title: tr("feature1_title") || s.feature1Title || t("about.feature1_title"), desc: tr("feature1_desc") || s.feature1Desc || t("about.feature1_desc") },
    { icon: Flame, title: tr("feature2_title") || s.feature2Title || t("about.feature2_title"), desc: tr("feature2_desc") || s.feature2Desc || t("about.feature2_desc") },
    { icon: Heart, title: tr("feature3_title") || s.feature3Title || t("about.feature3_title"), desc: tr("feature3_desc") || s.feature3Desc || t("about.feature3_desc") },
  ];

  const cafeFeatures = [
    { icon: Coffee, title: tr("feature1_title") || s.feature1Title || "Handgemachter Kaffee",  desc: tr("feature1_desc") || s.feature1Desc || "Jede Tasse mit Sorgfalt zubereitet." },
    { icon: Cake,   title: tr("feature2_title") || s.feature2Title || "Frische Backwaren",     desc: tr("feature2_desc") || s.feature2Desc || "Täglich frisch gebacken." },
    { icon: Leaf,   title: tr("feature3_title") || s.feature3Title || "Gemütliche Atmosphäre", desc: tr("feature3_desc") || s.feature3Desc || "Ein Ort zum Entspannen und Genießen." },
  ];

  const features = isCafe ? cafeFeatures : restaurantFeatures;

  return (
    <section id="about" className="section-padding relative overflow-hidden" data-custom-text={s.aboutTextColor ? "1" : undefined} style={{ ...(s.aboutBgColor ? { backgroundColor: s.aboutBgColor } : {}), ...(s.aboutTextColor ? { color: s.aboutTextColor } : {}) }}>
      {isCafe && (
        <CoffeeBeans className="absolute bottom-0 left-0 w-72 h-72 text-accent" count={5} size={22} opacity={0.1} />
      )}
      <div className="container mx-auto">
        <FadeIn>
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">{eyebrow}</p>
            <div className="ornament-divider"><span className="ornament-symbol">✦</span></div>
            <div className="section-accent-bar" />
            <h2 className="font-serif text-3xl md:text-5xl font-bold text-foreground mb-6">
              {s.name} – {title}
            </h2>
            <p className="text-muted-foreground font-light leading-relaxed">{description}</p>
          </div>
        </FadeIn>

        <div className="grid md:grid-cols-3 gap-8 mb-20">
          {features.map((f, i) => (
            <FadeIn key={f.title} delay={i * 0.15}>
              <div className="text-center p-8 rounded-sm border border-border/50 hover:border-accent/30 transition-all duration-300 group">
                <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                  <f.icon className="text-accent" size={24} />
                </div>
                <h3 className="font-serif text-xl font-semibold mb-3 text-foreground">{f.title}</h3>
                <p className="text-muted-foreground text-sm font-light leading-relaxed">{f.desc}</p>
              </div>
            </FadeIn>
          ))}
        </div>

        <FadeIn>
          <div className="grid md:grid-cols-2 gap-6 items-center">
            <div className="grid grid-cols-2 gap-4">
              {s.about1Url ? (
                <img
                  src={s.about1Url}
                  alt={`${s.name} – Bild 1`}
                  width="640"
                  height="480"
                  loading="lazy"
                  decoding="async"
                  className="rounded-sm w-full h-64 object-cover"
                />
              ) : (
                <img
                  src={
                    isCafe
                      ? "https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=640&q=80&auto=format&fit=crop"
                      : "https://images.unsplash.com/photo-1424847651672-bf20a4b0982b?w=640&q=80&auto=format&fit=crop"
                  }
                  alt={isCafe ? "Café Atmosphäre" : "Restaurant Atmosphäre"}
                  width="640"
                  height="480"
                  loading="lazy"
                  decoding="async"
                  className="rounded-sm w-full h-64 object-cover"
                />
              )}
              {s.about2Url ? (
                <img
                  src={s.about2Url}
                  alt={`${s.name} – Bild 2`}
                  width="640"
                  height="480"
                  loading="lazy"
                  decoding="async"
                  className="rounded-sm w-full h-64 object-cover mt-8"
                />
              ) : (
                <img
                  src={
                    isCafe
                      ? "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=640&q=80&auto=format&fit=crop"
                      : "https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=640&q=80&auto=format&fit=crop"
                  }
                  alt={isCafe ? "Kaffee & Gebäck" : "Frische Zutaten"}
                  width="640"
                  height="480"
                  loading="lazy"
                  decoding="async"
                  className="rounded-sm w-full h-64 object-cover mt-8"
                />
              )}
            </div>
            <div className="md:pl-12">
              <blockquote className="font-serif text-2xl md:text-3xl italic text-foreground/80 leading-relaxed mb-6">
                {quote}
              </blockquote>
              <p className="text-muted-foreground font-light leading-relaxed">{body}</p>
              {statsVisible && <StatCards s={s} accentColor="hsl(var(--accent))" gap="1.5rem" className="mt-8" />}
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
};

export default AboutSection;
