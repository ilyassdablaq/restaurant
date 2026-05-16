import { motion, useInView } from "framer-motion";
import { useState, useRef } from "react";
import { MapPin, Phone, Mail, Instagram, Facebook, AlignJustify, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings, parsedHours, DemoModeContext } from "@/hooks/useRestaurantSettings";
import { useHeroImages } from "@/hooks/useHeroImages";
import { useTranslations, getTranslation, type SupportedLang } from "@/hooks/useTranslations";
import MenuSection from "./MenuSection";
import GallerySection from "./GallerySection";
import CareerSection from "./CareerSection";
import ReservationSection from "./ReservationSection";
import ReviewsSection from "./ReviewsSection";
import BlogSection from "./BlogSection";
import RatingWidget from "./RatingWidget";

// ── Color helpers ─────────────────────────────────────────────────────────────
function hexBrightness(hex: string): number {
  const h = (hex || "").replace("#", "");
  if (h.length < 6) return 200;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

function useElegantColors(bgColor: string) {
  const bg = bgColor || "#f5efe6";
  const light = hexBrightness(bg) > 128;
  return {
    bg,
    light,
    text:       light ? "#1c1410"               : "#f5f0e8",
    textMuted:  light ? "rgba(28,20,16,.52)"    : "rgba(245,240,232,.52)",
    textFaint:  light ? "rgba(28,20,16,.32)"    : "rgba(245,240,232,.32)",
    border:     light ? "rgba(28,20,16,.09)"    : "rgba(255,255,255,.09)",
    bgAlt:      light ? "rgba(28,20,16,.04)"    : "rgba(255,255,255,.04)",
    footerBg:   light ? "#1c1410"               : "#050505",
    footerText: "#f5f0e8",
  };
}

// ── Hero (Qitchen split-screen) ───────────────────────────────────────────────
const ElegantHero = () => {
  const s = useRestaurantSettings();
  const { images: heroImages } = useHeroImages();
  const { t } = useTranslation();
  const [navOpen, setNavOpen] = useState(false);
  const GOLD = "hsl(var(--accent))";

  // Images: first for left panel, next three for right side panels
  const mainImg   = heroImages.length > 0 ? heroImages[0].url : s.heroImageUrl;
  const panel1Img = heroImages.length > 1 ? heroImages[1].url : (s.about1Url || mainImg);
  const panel2Img = heroImages.length > 2 ? heroImages[2].url : (s.about2Url || mainImg);
  const panel3Img = heroImages.length > 3 ? heroImages[3].url : (s.about2Url || s.about1Url || mainImg);

  const go = (id: string) => {
    setNavOpen(false);
    document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const rightPanels = [
    { img: panel1Img, label: t("nav.menu")    || "Menu",           href: "#menu" },
    { img: panel2Img, label: t("hero.reserve") || "Reservation",   href: "#reservation" },
    { img: panel3Img, label: t("nav.about")   || "Our Restaurant", href: "#about" },
  ];

  return (
    <section
      id="home"
      style={{
        height: "100svh", minHeight: 600,
        display: "flex", position: "relative", overflow: "hidden",
      }}
    >
      {/* ── Overlaid Nav ─────────────────────────────────────────────────── */}
      <nav style={{
        position: "absolute", top: 0, left: 0, right: 0, zIndex: 30,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "1.25rem 2rem",
        background: "linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, transparent 100%)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
          <button
            onClick={() => setNavOpen(!navOpen)} aria-label="Menu"
            style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.8)", display: "flex", padding: 0 }}
          >
            {navOpen ? <X size={18} /> : <AlignJustify size={18} />}
          </button>

          <span style={{
            fontFamily: "var(--font-serif)",
            fontSize: "0.85rem", letterSpacing: "0.25em",
            color: "#fff", fontWeight: 600,
            textTransform: "uppercase",
          }}>{s.name}</span>

          <span style={{ width: 1, height: 14, background: "rgba(255,255,255,0.2)" }} />

          {["#menu", "#about"].map((id) => (
            <button
              key={id}
              onClick={() => go(id)}
              style={{
                background: "none", border: "none", cursor: "pointer",
                color: "rgba(255,255,255,0.6)", fontSize: "0.6rem",
                letterSpacing: "0.2em", textTransform: "uppercase",
              }}
            >
              {id.replace("#", "")}
            </button>
          ))}
        </div>

        <button
          onClick={() => go("#reservation")}
          style={{
            border: "1px solid rgba(255,255,255,0.45)",
            color: "#fff", padding: "0.375rem 1.1rem",
            fontSize: "0.6rem", letterSpacing: "0.2em",
            textTransform: "uppercase", borderRadius: 9999,
            background: "transparent", cursor: "pointer",
          }}
        >
          {t("hero.reserve")}
        </button>
      </nav>

      {/* Nav mobile dropdown */}
      {navOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            position: "absolute", top: 60, left: 0, right: 0, zIndex: 29,
            background: "rgba(0,0,0,0.88)", padding: "1rem 2rem 1.5rem",
          }}
        >
          {["#about", "#menu", "#gallery", "#reservation", "#contact"].map((id) => (
            <div key={id} style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
              <button
                onClick={() => go(id)}
                style={{
                  display: "block", width: "100%", textAlign: "left",
                  padding: "0.625rem 0", background: "none", border: "none",
                  color: "rgba(255,255,255,0.7)", fontSize: "0.65rem",
                  letterSpacing: "0.22em", textTransform: "uppercase",
                  cursor: "pointer",
                }}
              >
                {id.replace("#", "")}
              </button>
            </div>
          ))}
        </motion.div>
      )}

      {/* ── Left: large image (~75%) ──────────────────────────────────────── */}
      <div
        className="relative hidden md:flex flex-col"
        style={{ flex: "0 0 75%", overflow: "hidden" }}
      >
        {mainImg ? (
          <img
            src={mainImg} alt={s.name}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
            fetchPriority="high" loading="eager"
          />
        ) : (
          <div style={{
            position: "absolute", inset: 0,
            background: "linear-gradient(135deg, #1a1510 0%, #2d2418 100%)",
          }} />
        )}

        {/* Gradient overlay — strong at bottom for text readability */}
        <div style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.15) 55%, transparent 100%)",
        }} />

        {/* Restaurant name — bottom left */}
        <div style={{ position: "absolute", bottom: "2.75rem", left: "2.75rem", zIndex: 10 }}>
          <motion.h1
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(2.5rem, 7vw, 6.5rem)",
              fontWeight: 700,
              color: "#fff",
              lineHeight: 0.92,
              letterSpacing: "-0.01em",
              textTransform: "uppercase",
              marginBottom: "1.5rem",
            }}
          >
            {s.name}
          </motion.h1>

          {/* Thin gold line */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.7, delay: 0.7, ease: "easeOut" }}
            style={{ width: 48, height: 1, background: GOLD, marginBottom: "1rem", transformOrigin: "left" }}
          />

          {/* Social + tagline */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.85 }}
            style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}
          >
            {s.instagramUrl && (
              <a href={s.instagramUrl} target="_blank" rel="noopener noreferrer"
                style={{ color: "rgba(255,255,255,0.4)", display: "flex" }}>
                <Instagram size={15} />
              </a>
            )}
            {s.facebookUrl && (
              <a href={s.facebookUrl} target="_blank" rel="noopener noreferrer"
                style={{ color: "rgba(255,255,255,0.4)", display: "flex" }}>
                <Facebook size={15} />
              </a>
            )}
            {(s.heroSubtitle || s.heroDescription) && (
              <span style={{ fontSize: "0.6rem", letterSpacing: "0.22em", color: "rgba(255,255,255,0.35)", textTransform: "uppercase" }}>
                {s.heroSubtitle || s.heroDescription}
              </span>
            )}
          </motion.div>
        </div>
      </div>

      {/* ── Right: 3 stacked panels (~25%) ───────────────────────────────── */}
      <div
        className="hidden md:flex flex-col"
        style={{ flex: "0 0 25%", overflow: "hidden" }}
      >
        {rightPanels.map((panel, i) => (
          <motion.button
            key={i}
            onClick={() => go(panel.href)}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.25 + i * 0.1 }}
            style={{
              flex: 1, position: "relative", overflow: "hidden",
              border: "none", padding: 0, cursor: "pointer",
              borderTop: i > 0 ? "1px solid rgba(255,255,255,0.07)" : "none",
              display: "block",
            }}
            whileHover="hover"
          >
            {panel.img ? (
              <motion.img
                src={panel.img} alt={panel.label}
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
                loading="lazy" decoding="async"
                variants={{ hover: { scale: 1.06 } }}
                transition={{ duration: 0.5 }}
              />
            ) : (
              <div style={{
                position: "absolute", inset: 0,
                background: `rgb(${18 + i * 8},${16 + i * 6},${14 + i * 4})`,
              }} />
            )}

            {/* Panel overlay */}
            <motion.div
              style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.55)" }}
              variants={{ hover: { background: "rgba(0,0,0,0.35)" } }}
              transition={{ duration: 0.3 }}
            />

            {/* Label */}
            <div style={{
              position: "absolute", bottom: "1.25rem", left: "1.25rem",
              zIndex: 10, display: "flex", alignItems: "center", gap: "0.6rem",
            }}>
              <span style={{
                fontSize: "0.6rem", letterSpacing: "0.22em",
                textTransform: "uppercase", color: "#fff", fontWeight: 500,
              }}>
                {panel.label}
              </span>
              <span style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.5)" }}>→</span>
            </div>

            {/* Gold left border accent */}
            <div style={{ position: "absolute", left: 0, inset: "auto 0 0 0", top: 0, width: 1, background: GOLD, opacity: 0.35 }} />
          </motion.button>
        ))}
      </div>

      {/* ── Mobile: full screen image + scroll CTA ────────────────────────── */}
      <div className="md:hidden flex flex-col" style={{ flex: 1, position: "relative" }}>
        {mainImg ? (
          <img
            src={mainImg} alt={s.name}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
            fetchPriority="high" loading="eager"
          />
        ) : (
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg,#1a1510,#2d2418)" }} />
        )}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.15) 60%, transparent 100%)" }} />
        <div style={{ position: "absolute", bottom: "2rem", left: "1.5rem", zIndex: 10 }}>
          <h1
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(2.5rem, 12vw, 5rem)",
              fontWeight: 700, color: "#fff",
              lineHeight: 0.9, textTransform: "uppercase",
              marginBottom: "1rem",
            }}
          >
            {s.name}
          </h1>
          <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.25rem" }}>
            {rightPanels.map((p) => (
              <button
                key={p.href} onClick={() => go(p.href)}
                style={{
                  fontSize: "0.55rem", letterSpacing: "0.18em",
                  textTransform: "uppercase", color: "rgba(255,255,255,0.55)",
                  background: "none", border: "none", cursor: "pointer", padding: 0,
                }}
              >
                {p.label} →
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

// ── About ─────────────────────────────────────────────────────────────────────
const ElegantAbout = () => {
  const { t, i18n } = useTranslation();
  const s = useRestaurantSettings();
  const { translations } = useTranslations();
  const lang = i18n.language.split("-")[0] as SupportedLang;
  const ref = useRef<HTMLElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });
  const C = useElegantColors(s.bgColor);
  const GOLD = "hsl(var(--accent))";

  const tr = (key: string) => getTranslation(translations, "about", "about", key, lang);
  const eyebrow     = tr("eyebrow")     || s.aboutEyebrow     || t("about.eyebrow");
  const title       = tr("title")       || s.aboutTitle       || t("about.tradition");
  const description = tr("description") || s.aboutDescription || t("about.description");
  const quote       = tr("quote")       || s.aboutQuote       || t("about.quote");
  const body        = tr("body")        || s.aboutBody        || t("about.body");
  const features    = [
    { title: tr("feature1_title") || s.feature1Title || t("about.feature1_title"), desc: tr("feature1_desc") || s.feature1Desc || t("about.feature1_desc") },
    { title: tr("feature2_title") || s.feature2Title || t("about.feature2_title"), desc: tr("feature2_desc") || s.feature2Desc || t("about.feature2_desc") },
    { title: tr("feature3_title") || s.feature3Title || t("about.feature3_title"), desc: tr("feature3_desc") || s.feature3Desc || t("about.feature3_desc") },
  ];

  return (
    <section id="about" ref={ref} className="overflow-hidden" style={{ background: C.bg }}>
      <div className="grid md:grid-cols-2" style={{ minHeight: 600 }}>
        {/* Image */}
        <div className="relative" style={{ minHeight: 320 }}>
          {s.about1Url ? (
            <img src={s.about1Url} alt={s.name}
              className="absolute inset-0 w-full h-full object-cover"
              loading="lazy" decoding="async" />
          ) : (
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{ background: C.light
                ? "linear-gradient(135deg,#ede5d8,#d4c4ac)"
                : "linear-gradient(135deg,#1c1710,#2a2015)" }}
            >
              <div style={{ opacity: 0.18, display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem" }}>
                <div style={{ width: 1, height: 40, background: GOLD }} />
                <div style={{ width: 10, height: 10, border: `1px solid ${GOLD}` }} />
                <div style={{ width: 1, height: 40, background: GOLD }} />
              </div>
            </div>
          )}
          <div className="absolute inset-y-0 right-0 w-px hidden md:block" style={{ background: GOLD, opacity: 0.15 }} />
        </div>

        {/* Text */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={inView ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.9, ease: "easeOut" }}
          className="flex flex-col justify-center px-8 md:px-14 lg:px-20 py-16 md:py-24"
          style={{ background: C.bg }}
        >
          <p className="text-xs uppercase font-sans mb-5" style={{ letterSpacing: "0.35em", color: GOLD }}>{eyebrow}</p>
          <div style={{ width: 32, height: 1, background: GOLD, opacity: 0.6, marginBottom: "2rem" }} />
          <h2
            className="font-serif font-bold leading-tight mb-6"
            style={{ fontSize: "clamp(1.75rem,3.5vw,2.75rem)", color: C.text }}
          >
            {s.name} — {title}
          </h2>
          <p className="font-light leading-relaxed text-sm mb-8" style={{ color: C.textMuted }}>{description}</p>

          {quote && (
            <blockquote
              className="font-serif text-base md:text-lg italic mb-8 pl-4 border-l-2"
              style={{ color: C.textMuted, borderColor: GOLD }}
            >
              {quote}
            </blockquote>
          )}

          <ul className="space-y-4 mb-8">
            {features.map((f, i) => f.title && (
              <li key={i} className="flex gap-4 items-start">
                <span className="mt-2 w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: GOLD }} />
                <div>
                  <p className="text-sm font-semibold" style={{ color: C.text }}>{f.title}</p>
                  {f.desc && <p className="text-xs mt-0.5 leading-relaxed" style={{ color: C.textFaint }}>{f.desc}</p>}
                </div>
              </li>
            ))}
          </ul>

          {body && <p className="font-light text-sm leading-relaxed" style={{ color: C.textFaint }}>{body}</p>}
        </motion.div>
      </div>
    </section>
  );
};

// ── Footer ────────────────────────────────────────────────────────────────────
const ElegantFooter = () => {
  const { t } = useTranslation();
  const s = useRestaurantSettings();
  const hours = parsedHours(s.hoursJson);
  const ref = useRef<HTMLElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const C = useElegantColors(s.bgColor);
  const GOLD = "hsl(var(--accent))";

  return (
    <footer
      ref={ref} id="contact"
      style={{ background: C.footerBg, color: C.footerText }}
      className="py-20 px-8 md:px-16 lg:px-24"
    >
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
        >
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-12 mb-16">
            {/* Brand */}
            <div>
              <p className="text-xs uppercase mb-4 font-sans" style={{ letterSpacing: "0.35em", color: GOLD }}>
                {s.footerSubtitle || t("hero.subtitle")}
              </p>
              <h2 className="font-serif text-3xl font-bold mb-2" style={{ color: "#fff" }}>{s.name}</h2>
              {s.tagline && <p className="text-sm font-light mb-6" style={{ color: "rgba(255,255,255,0.3)" }}>{s.tagline}</p>}
              <div className="flex gap-5">
                {s.instagramUrl && (
                  <a href={s.instagramUrl} target="_blank" rel="noopener noreferrer"
                    className="opacity-30 hover:opacity-75 transition-opacity" style={{ color: "#fff" }}>
                    <Instagram size={16} />
                  </a>
                )}
                {s.facebookUrl && (
                  <a href={s.facebookUrl} target="_blank" rel="noopener noreferrer"
                    className="opacity-30 hover:opacity-75 transition-opacity" style={{ color: "#fff" }}>
                    <Facebook size={16} />
                  </a>
                )}
              </div>
            </div>

            {/* Contact */}
            <div>
              <p className="text-xs uppercase mb-5 font-sans" style={{ letterSpacing: "0.25em", color: "rgba(255,255,255,0.2)" }}>
                {t("contact.title") || "Kontakt"}
              </p>
              <div className="space-y-3">
                {(s.street || s.city) && (
                  <div className="flex gap-3 items-start">
                    <MapPin size={12} className="mt-0.5 flex-shrink-0" style={{ color: GOLD }} />
                    <span className="text-sm leading-relaxed" style={{ color: "rgba(245,240,232,0.5)" }}>
                      {s.street}{s.city ? `, ${s.city}` : ""}
                    </span>
                  </div>
                )}
                {s.phone && (
                  <div className="flex gap-3 items-center">
                    <Phone size={12} style={{ color: GOLD }} />
                    <a href={`tel:${s.phone}`} className="text-sm hover:opacity-80 transition-opacity"
                      style={{ color: "rgba(245,240,232,0.5)" }}>
                      {s.phoneDisplay || s.phone}
                    </a>
                  </div>
                )}
                {s.email && (
                  <div className="flex gap-3 items-center">
                    <Mail size={12} style={{ color: GOLD }} />
                    <a href={`mailto:${s.email}`} className="text-sm hover:opacity-80 transition-opacity"
                      style={{ color: "rgba(245,240,232,0.5)" }}>
                      {s.email}
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Hours */}
            {hours.length > 0 && (
              <div>
                <p className="text-xs uppercase mb-5 font-sans" style={{ letterSpacing: "0.25em", color: "rgba(255,255,255,0.2)" }}>
                  {t("footer.hours") || "Öffnungszeiten"}
                </p>
                <div className="space-y-2">
                  {hours.map((h, i) => (
                    <div key={i} className="flex justify-between items-baseline gap-4 text-sm">
                      <span style={{ color: "rgba(245,240,232,0.55)" }}>{h.day}</span>
                      <span className="text-xs" style={{ color: "rgba(245,240,232,0.3)" }}>{h.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div
            className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs"
            style={{ borderTop: "1px solid rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.2)" }}
          >
            <p>© {new Date().getFullYear()} {s.name}</p>
            <div className="flex gap-6">
              <Link to="/impressum" className="hover:opacity-60 transition-opacity">Impressum</Link>
              <Link to="/datenschutz" className="hover:opacity-60 transition-opacity">Datenschutz</Link>
            </div>
          </div>
        </motion.div>
      </div>
    </footer>
  );
};

// ── Main Export ───────────────────────────────────────────────────────────────
export const ElegantLayout = ({ demo = false }: { demo?: boolean }) => {
  const s = useRestaurantSettings();
  const C = useElegantColors(s.bgColor);
  const careerVisible      = s.careerVisible      !== "false";
  const reservationVisible = s.reservationVisible !== "false";
  const reviewsVisible     = s.reviewsVisible     !== "false";
  const menuVisible        = s.menuVisible        !== "false";

  return (
    <DemoModeContext.Provider value={demo}>
    <div className="min-h-screen" style={{ background: C.bg }}>
      {/* No separate Header — nav is embedded inside ElegantHero */}
      <main id="main">
        <ElegantHero />
        <ElegantAbout />
        {menuVisible && <MenuSection currency={s.currency} />}
        <GallerySection />
        <BlogSection />
        {careerVisible && <CareerSection />}
        {reservationVisible && <ReservationSection demo={demo} />}
        {reviewsVisible && <ReviewsSection />}
      </main>
      <ElegantFooter />

      {s.whatsappUrl && (
        <a
          href={s.whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"
          className="fixed right-6 z-50 w-14 h-14 rounded-full shadow-lg hover:scale-105 transition-transform flex items-center justify-center"
          style={{ bottom: reviewsVisible ? "6rem" : "1.5rem", backgroundColor: "#25D366" }}
        >
          <svg viewBox="0 0 32 32" width="30" height="30" fill="white" xmlns="http://www.w3.org/2000/svg">
            <path d="M16 3C8.82 3 3 8.82 3 16c0 2.33.63 4.53 1.73 6.43L3 29l6.72-1.7A13 13 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3zm0 23.6a10.6 10.6 0 0 1-5.4-1.48l-.38-.23-3.99 1.01 1.04-3.88-.25-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.92c-.32-.16-1.88-.93-2.17-1.03-.29-.11-.5-.16-.71.16-.21.32-.81 1.03-1 1.24-.18.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.77-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.55.16-.18.21-.32.32-.53.11-.21.05-.4-.03-.55-.08-.16-.71-1.71-.97-2.34-.26-.61-.52-.53-.71-.54h-.6c-.21 0-.55.08-.84.4-.29.32-1.1 1.07-1.1 2.62 0 1.54 1.12 3.03 1.28 3.24.16.21 2.2 3.36 5.33 4.72.75.32 1.33.51 1.78.65.75.24 1.43.21 1.97.13.6-.09 1.88-.77 2.14-1.51.27-.74.27-1.38.19-1.51-.08-.13-.29-.21-.61-.37z" />
          </svg>
        </a>
      )}
      <RatingWidget />
    </div>
    </DemoModeContext.Provider>
  );
};
