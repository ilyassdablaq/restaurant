import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { Star, Flame, HandHeart } from "lucide-react";
import { useTranslation } from "react-i18next";
import pastaImgFallback from "@/assets/pasta-fresh.jpg";
import pizzaImgFallback from "@/assets/pizza-oven.jpg";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { useTranslations, getTranslation, type SupportedLang } from "@/hooks/useTranslations";

const FadeIn = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.7, delay }}
    >
      {children}
    </motion.div>
  );
};

const ArabicAboutSection = () => {
  const { t, i18n } = useTranslation();
  const s = useRestaurantSettings();
  const { translations } = useTranslations();
  const lang = i18n.language.split("-")[0] as SupportedLang;

  const tr = (key: string) => getTranslation(translations, "about", "about", key, lang);

  const eyebrow     = tr("eyebrow")     || s.aboutEyebrow     || t("about.eyebrow");
  const title       = tr("title")       || s.aboutTitle       || t("about.tradition");
  const description = tr("description") || s.aboutDescription || t("about.description");
  const quote       = tr("quote")       || s.aboutQuote       || t("about.quote");
  const body        = tr("body")        || s.aboutBody        || t("about.body");

  const features = [
    {
      icon: Star,
      title: tr("feature1_title") || s.feature1Title || t("about.feature1_title"),
      desc:  tr("feature1_desc")  || s.feature1Desc  || t("about.feature1_desc"),
    },
    {
      icon: Flame,
      title: tr("feature2_title") || s.feature2Title || t("about.feature2_title"),
      desc:  tr("feature2_desc")  || s.feature2Desc  || t("about.feature2_desc"),
    },
    {
      icon: HandHeart,
      title: tr("feature3_title") || s.feature3Title || t("about.feature3_title"),
      desc:  tr("feature3_desc")  || s.feature3Desc  || t("about.feature3_desc"),
    },
  ];

  return (
    <section id="about" className="ar-section ar-bg-cream ar-pattern-top">
      <div className="container mx-auto">
        <FadeIn>
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="ar-eyebrow mb-3">{eyebrow}</p>
            <div className="ar-ornament mb-5">
              <span style={{ color: "var(--ar-gold)" }}>✦</span>
            </div>
            <h2
              className="font-['Abril_Fatface'] text-3xl md:text-5xl mb-6 leading-tight"
              style={{ color: "var(--ar-dark)" }}
            >
              {s.name}
              <span
                className="block text-2xl md:text-3xl mt-2 font-['Cabin'] font-normal italic"
                style={{ color: "var(--ar-emerald)" }}
              >
                {title}
              </span>
            </h2>
            <p style={{ color: "var(--ar-muted)", fontFamily: "Cabin, system-ui, sans-serif", lineHeight: 1.8 }}>
              {description}
            </p>
          </div>
        </FadeIn>

        {/* Feature cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-20">
          {features.map((f, i) => (
            <FadeIn key={f.title} delay={i * 0.15}>
              <div className="ar-feature-card p-8 text-center group">
                <div
                  className="w-16 h-16 mx-auto mb-5 rounded-full flex items-center justify-center transition-colors duration-300"
                  style={{ background: "rgba(201,168,76,0.1)" }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(201,168,76,0.2)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(201,168,76,0.1)")}
                >
                  <f.icon size={26} style={{ color: "var(--ar-gold)" }} />
                </div>
                <h3
                  className="font-['Abril_Fatface'] text-xl mb-3"
                  style={{ color: "var(--ar-dark)" }}
                >
                  {f.title}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--ar-muted)", fontFamily: "Cabin, system-ui, sans-serif" }}>
                  {f.desc}
                </p>
              </div>
            </FadeIn>
          ))}
        </div>

        {/* Story section */}
        <FadeIn>
          <div className="grid md:grid-cols-2 gap-10 items-center">
            {/* Images */}
            <div className="grid grid-cols-2 gap-4">
              <img
                src={s.about1Url || pastaImgFallback}
                alt={`Spezialität – ${s.name}`}
                width="640"
                height="480"
                loading="lazy"
                decoding="async"
                className="w-full h-64 object-cover rounded"
                style={{ border: "2px solid rgba(201,168,76,0.25)" }}
              />
              <img
                src={s.about2Url || pizzaImgFallback}
                alt={`Tradition – ${s.name}`}
                width="640"
                height="480"
                loading="lazy"
                decoding="async"
                className="w-full h-64 object-cover rounded mt-8"
                style={{ border: "2px solid rgba(201,168,76,0.25)" }}
              />
            </div>

            {/* Text */}
            <div className="md:pl-10">
              {/* Gold bar */}
              <div
                className="w-12 h-1 mb-6 rounded"
                style={{ background: "linear-gradient(to right, var(--ar-gold), var(--ar-emerald))" }}
              />
              <blockquote
                className="font-['Abril_Fatface'] text-2xl md:text-3xl leading-relaxed mb-6 italic"
                style={{ color: "var(--ar-emerald-dark)" }}
              >
                {quote}
              </blockquote>
              <p className="leading-relaxed" style={{ color: "var(--ar-muted)", fontFamily: "Cabin, system-ui, sans-serif", lineHeight: 1.8 }}>
                {body}
              </p>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
};

export default ArabicAboutSection;
