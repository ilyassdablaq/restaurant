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
function hexBrightness(hex: string) {
  const h = (hex || "").replace("#", "");
  if (h.length < 6) return 200;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

function useCafeColors(bgHex: string) {
  const bg = bgHex || "#162b1e";
  const light = hexBrightness(bg) > 128;
  return {
    bg,
    light,
    text:       light ? "#1a1208"             : "#f0ece4",
    textMuted:  light ? "rgba(26,18,8,.55)"   : "rgba(240,236,228,.55)",
    textFaint:  light ? "rgba(26,18,8,.32)"   : "rgba(240,236,228,.32)",
    border:     light ? "rgba(0,0,0,.1)"      : "rgba(255,255,255,.08)",
    bgAlt:      light ? "rgba(0,0,0,.04)"     : "rgba(255,255,255,.04)",
    footerBg:   light ? "#1a1208"             : "#070d09",
    footerText: "#f0ece4",
  };
}

// ── Nav ───────────────────────────────────────────────────────────────────────
const CafeNav = () => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const C = useCafeColors(s.bgColor);
  const ACCENT = "hsl(var(--accent))";

  const go = (id: string) => {
    setOpen(false);
    document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const careerVisible = s.careerVisible !== "false";
  const links = [
    { id: "#about",       label: t("nav.about")    || "About" },
    { id: "#menu",        label: t("nav.menu")     || "Menu" },
    { id: "#gallery",     label: "Gallery" },
    ...(s.showBlogSection ? [{ id: "#blog", label: t("nav.news") || "News" }] : []),
    ...(careerVisible ? [{ id: "#karriere", label: t("nav.career") || "Career" }] : []),
    { id: "#reservation", label: t("hero.reserve") || "Reservation" },
    { id: "#contact",     label: t("nav.contact")  || "Contact" },
  ];

  return (
    <>
      <header style={{
        background: C.bg,
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 50,
        borderBottom: `1px solid ${C.border}`,
      }}>
        <div
          className="flex items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-3.5"
        >
          {/* Left: Reservation pill */}
          <button
            onClick={() => go("#reservation")}
            className="px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-[0.55rem] sm:text-[0.6rem]"
            style={{
              border: `1px solid ${ACCENT}`, color: ACCENT,
              letterSpacing: "0.22em", textTransform: "uppercase",
              borderRadius: 9999, background: "transparent",
              cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0,
            }}
          >
            {t("hero.reserve")}
          </button>

          {/* Center: Brand — flex item so it shares row space and truncates instead of overlapping */}
          <div className="flex-1 min-w-0 text-center px-2" style={{ pointerEvents: "none" }}>
            <p
              className="truncate text-[0.78rem] sm:text-[0.95rem]"
              style={{
                fontFamily: "var(--font-serif)",
                letterSpacing: "0.28em", color: ACCENT,
                textTransform: "uppercase", fontWeight: 600,
                lineHeight: 1.2, margin: 0,
              }}
            >{s.name}</p>
            <p
              className="hidden sm:block truncate"
              style={{
                fontSize: "0.5rem", letterSpacing: "0.28em",
                color: C.textFaint, textTransform: "uppercase", margin: 0,
              }}
            >{s.tagline || "Coffee House"}</p>
          </div>

          {/* Right: Hamburger */}
          <button
            onClick={() => setOpen(!open)} aria-label="Menu"
            style={{ background: "none", border: "none", cursor: "pointer", color: ACCENT, padding: 4, display: "flex", flexShrink: 0 }}
          >
            {open ? <X size={18} /> : <AlignJustify size={18} />}
          </button>
        </div>
      </header>

      {/* Mobile slide-down */}
      {open && (
        <motion.nav
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            position: "fixed", top: 54, left: 0, right: 0,
            zIndex: 49, background: C.bg,
            padding: "0.5rem 1.5rem 1rem",
            borderBottom: `1px solid ${C.border}`,
          }}
        >
          {links.map(({ id, label }) => (
            <div key={id} style={{ borderBottom: `1px solid ${C.border}` }}>
              <button
                onClick={() => go(id)}
                style={{
                  display: "block", width: "100%", textAlign: "left",
                  padding: "0.625rem 0", background: "none", border: "none",
                  color: ACCENT, fontSize: "0.65rem",
                  letterSpacing: "0.22em", textTransform: "uppercase",
                  cursor: "pointer",
                }}
              >
                {label}
              </button>
            </div>
          ))}
        </motion.nav>
      )}
    </>
  );
};

// ── Hero ──────────────────────────────────────────────────────────────────────
const CafeHero = () => {
  const s = useRestaurantSettings();
  const { images: heroImages } = useHeroImages();
  const { t } = useTranslation();
  const C = useCafeColors(s.bgColor);
  const ACCENT = "hsl(var(--accent))";

  // First hero image displayed as centered portrait
  const heroImg = heroImages.length > 0 ? heroImages[0].url : s.heroImageUrl;

  return (
    <section
      id="home"
      style={{
        background: C.bg,
        height: "100svh", minHeight: 680,
        position: "relative", overflow: "hidden",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        paddingTop: 56,
      }}
    >
      {/* Giant stacked "COFFEE" background decoration */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute", inset: 0,
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          overflow: "hidden", pointerEvents: "none",
          gap: 0,
        }}
      >
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(5rem, 17vw, 15rem)",
              fontWeight: 700,
              letterSpacing: "0.06em",
              color: ACCENT,
              opacity: 0.09,
              lineHeight: 0.88,
              userSelect: "none",
              whiteSpace: "nowrap",
            }}
          >
            COFFEE
          </div>
        ))}
      </div>

      {/* Centered portrait image */}
      <div style={{ position: "relative", zIndex: 10, display: "flex", alignItems: "center", justifyContent: "center", flex: 1 }}>
        {heroImg ? (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.1, ease: "easeOut" }}
            style={{
              width: "clamp(160px, 26vw, 320px)",
              aspectRatio: "3/4",
              overflow: "hidden",
              boxShadow: "0 48px 96px rgba(0,0,0,0.55), 0 12px 32px rgba(0,0,0,0.35)",
            }}
          >
            <img
              src={heroImg}
              alt={s.name}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
              fetchPriority="high"
              loading="eager"
            />
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9 }}
            style={{
              width: "clamp(160px, 26vw, 320px)",
              aspectRatio: "3/4",
              background: "rgba(255,255,255,0.04)",
              border: `1px solid ${C.border}`,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >
            <p style={{ color: ACCENT, opacity: 0.35, fontSize: "0.6rem", letterSpacing: "0.3em", textTransform: "uppercase" }}>
              {s.name}
            </p>
          </motion.div>
        )}
      </div>

      {/* Bottom row */}
      <div style={{
        position: "absolute", bottom: "2rem", left: 0, right: 0,
        zIndex: 10, display: "flex",
        justifyContent: "space-between", alignItems: "center",
        padding: "0 2rem",
      }}>
        <motion.p
          initial={{ opacity: 0, x: -14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.9, delay: 0.5 }}
          style={{
            fontStyle: "italic", fontSize: "0.68rem",
            letterSpacing: "0.05em", color: C.textFaint,
            maxWidth: "32%", lineHeight: 1.5,
          }}
        >
          {s.heroDescription || t("hero.description") || "Always freshly roasted specialty coffee"}
        </motion.p>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.6 }}
          style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}
        >
          <span style={{ width: 22, height: 1, background: C.border }} />
          <span style={{ fontSize: "0.5rem", letterSpacing: "0.3em", textTransform: "uppercase", color: C.textFaint }}>scroll</span>
          <span style={{ width: 22, height: 1, background: C.border }} />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.9, delay: 0.5 }}
          style={{
            fontSize: "0.68rem", letterSpacing: "0.2em",
            textTransform: "uppercase", color: C.textFaint,
            textAlign: "right", maxWidth: "32%",
          }}
        >
          {s.heroSubtitle || "Since 1995"}
        </motion.p>
      </div>
    </section>
  );
};

// ── About ─────────────────────────────────────────────────────────────────────
const CafeAbout = () => {
  const { t, i18n } = useTranslation();
  const s = useRestaurantSettings();
  const { translations } = useTranslations();
  const lang = i18n.language.split("-")[0] as SupportedLang;
  const ref = useRef<HTMLElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const C = useCafeColors(s.bgColor);
  const ACCENT = "hsl(var(--accent))";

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
    <section id="about" ref={ref} data-custom-text={s.aboutTextColor ? "1" : undefined} style={{ background: s.aboutBgColor || (C.bgAlt ? undefined : C.bg), ...(s.aboutTextColor ? { color: s.aboutTextColor } : {}) }} className="overflow-hidden">
      <div className="grid md:grid-cols-2" style={{ minHeight: 560 }}>
        {/* Text */}
        <motion.div
          initial={{ opacity: 0, x: -40 }}
          animate={inView ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.85 }}
          className="flex flex-col justify-center px-8 md:px-14 lg:px-20 py-16 md:py-24 order-2 md:order-1"
          style={{ background: s.aboutBgColor || C.bg }}
        >
          <p className="text-xs uppercase font-sans mb-3" style={{ letterSpacing: "0.32em", color: ACCENT }}>{eyebrow}</p>
          <div style={{ width: 32, height: 1, background: ACCENT, opacity: 0.5, marginBottom: "1.5rem" }} />
          <h2 className="font-serif font-bold leading-tight mb-5"
            style={{ fontSize: "clamp(1.75rem, 3.5vw, 2.75rem)", color: C.text }}>
            {s.name} — {title}
          </h2>
          <p className="text-sm font-light leading-relaxed mb-6" style={{ color: C.textMuted }}>{description}</p>

          {quote && (
            <blockquote className="font-serif text-base md:text-lg italic mb-6 pl-4 border-l-2" style={{ color: C.textMuted, borderColor: ACCENT }}>
              {quote}
            </blockquote>
          )}

          <ul className="space-y-3 mb-6">
            {features.map((f, i) => f.title && (
              <li key={i} className="flex gap-3 items-start" style={{ borderBottom: `1px solid ${C.border}`, paddingBottom: "0.75rem" }}>
                <span className="mt-2 w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: ACCENT }} />
                <div>
                  <p className="text-sm font-semibold" style={{ color: C.text }}>{f.title}</p>
                  {f.desc && <p className="text-xs mt-0.5 leading-relaxed" style={{ color: C.textFaint }}>{f.desc}</p>}
                </div>
              </li>
            ))}
          </ul>

          {body && <p className="text-sm font-light leading-relaxed" style={{ color: C.textFaint }}>{body}</p>}
        </motion.div>

        {/* Image */}
        <motion.div
          initial={{ opacity: 0, scale: 1.04 }}
          animate={inView ? { opacity: 1, scale: 1 } : {}}
          transition={{ duration: 1, ease: "easeOut" }}
          className="relative order-1 md:order-2"
          style={{ minHeight: 320 }}
        >
          {s.about1Url ? (
            <img src={s.about1Url} alt={s.name}
              className="absolute inset-0 w-full h-full object-cover"
              loading="lazy" decoding="async" />
          ) : s.about2Url ? (
            <img src={s.about2Url} alt={s.name}
              className="absolute inset-0 w-full h-full object-cover"
              loading="lazy" decoding="async" />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center" style={{ background: C.bgAlt || C.bg }}>
              <div style={{ opacity: 0.15, textAlign: "center" }}>
                <div style={{ width: 48, height: 1, background: ACCENT, margin: "0 auto 0.75rem" }} />
                <p style={{ fontSize: "0.6rem", letterSpacing: "0.3em", textTransform: "uppercase", color: ACCENT }}>{s.name}</p>
                <div style={{ width: 48, height: 1, background: ACCENT, margin: "0.75rem auto 0" }} />
              </div>
            </div>
          )}
          {/* Thin accent line on left edge */}
          <div className="absolute inset-y-0 left-0 w-px hidden md:block" style={{ background: ACCENT, opacity: 0.2 }} />
        </motion.div>
      </div>
    </section>
  );
};

// ── Footer ────────────────────────────────────────────────────────────────────
const CafeFooter = () => {
  const { t } = useTranslation();
  const s = useRestaurantSettings();
  const hours = parsedHours(s.hoursJson);
  const ref = useRef<HTMLElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const C = useCafeColors(s.bgColor);
  const ACCENT = "hsl(var(--accent))";

  return (
    <footer
      ref={ref} id="contact"
      style={{ background: C.footerBg, color: C.footerText }}
      className="py-16 px-8 md:px-16 lg:px-24"
    >
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
        >
          {/* Top: brand + CTA */}
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-8">
            <div>
              <p className="text-xs uppercase tracking-widest mb-3 font-sans" style={{ letterSpacing: "0.35em", color: ACCENT }}>
                {s.footerSubtitle || t("hero.subtitle")}
              </p>
              <h2 className="font-serif font-bold" style={{ fontSize: "clamp(2rem, 5vw, 3.5rem)", color: "#fff" }}>{s.name}</h2>
            </div>
            <a
              href="#reservation"
              onClick={(e) => { e.preventDefault(); document.querySelector("#reservation")?.scrollIntoView({ behavior: "smooth" }); }}
              className="inline-flex items-center gap-3 text-sm font-semibold uppercase self-start md:self-end transition-opacity hover:opacity-70"
              style={{ letterSpacing: "0.15em", color: ACCENT, borderBottom: `2px solid ${ACCENT}`, paddingBottom: 2 }}
            >
              {t("hero.reserve")}
            </a>
          </div>

          <div style={{ height: 1, background: "rgba(255,255,255,0.07)", marginBottom: "3rem" }} />

          {/* Grid */}
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-10 mb-12">
            {/* Contact */}
            <div>
              <p className="text-xs uppercase mb-4 font-sans" style={{ letterSpacing: "0.25em", color: "rgba(255,255,255,0.2)" }}>
                {t("contact.title") || "Kontakt"}
              </p>
              <div className="space-y-3">
                {(s.street || s.city) && (
                  <div className="flex gap-3 items-start">
                    <MapPin size={12} className="mt-0.5 flex-shrink-0" style={{ color: ACCENT }} />
                    <span className="text-sm leading-relaxed" style={{ color: "rgba(240,236,228,0.5)" }}>
                      {s.street}{s.city ? `, ${s.city}` : ""}
                    </span>
                  </div>
                )}
                {s.phone && (
                  <div className="flex gap-3 items-center">
                    <Phone size={12} style={{ color: ACCENT }} />
                    <a href={`tel:${s.phone}`} className="text-sm transition-opacity hover:opacity-80" style={{ color: "rgba(240,236,228,0.5)" }}>
                      {s.phoneDisplay || s.phone}
                    </a>
                  </div>
                )}
                {s.email && (
                  <div className="flex gap-3 items-center">
                    <Mail size={12} style={{ color: ACCENT }} />
                    <a href={`mailto:${s.email}`} className="text-sm transition-opacity hover:opacity-80" style={{ color: "rgba(240,236,228,0.5)" }}>
                      {s.email}
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Hours */}
            {hours.length > 0 && (
              <div>
                <p className="text-xs uppercase mb-4 font-sans" style={{ letterSpacing: "0.25em", color: "rgba(255,255,255,0.2)" }}>
                  {t("footer.hours") || "Öffnungszeiten"}
                </p>
                <div className="space-y-1.5">
                  {hours.map((h, i) => (
                    <div key={i} className="flex justify-between text-sm">
                      <span style={{ color: "rgba(240,236,228,0.55)" }}>{h.day}</span>
                      <span style={{ color: "rgba(240,236,228,0.3)" }}>{h.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Social */}
            <div>
              <p className="text-xs uppercase mb-4 font-sans" style={{ letterSpacing: "0.25em", color: "rgba(255,255,255,0.2)" }}>Social</p>
              <div className="flex gap-5">
                {s.instagramUrl && (
                  <a href={s.instagramUrl} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm transition-opacity hover:opacity-80" style={{ color: "rgba(240,236,228,0.45)" }}>
                    <Instagram size={14} /> Instagram
                  </a>
                )}
                {s.facebookUrl && (
                  <a href={s.facebookUrl} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm transition-opacity hover:opacity-80" style={{ color: "rgba(240,236,228,0.45)" }}>
                    <Facebook size={14} /> Facebook
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Bottom */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 text-xs pt-6"
            style={{ borderTop: "1px solid rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.2)" }}>
            <p>© {new Date().getFullYear()} {s.name}</p>
            <div className="flex gap-5">
              <Link to="/impressum" className="transition-opacity hover:opacity-60">Impressum</Link>
              <Link to="/datenschutz" className="transition-opacity hover:opacity-60">Datenschutz</Link>
            </div>
          </div>
        </motion.div>
      </div>
    </footer>
  );
};

// ── Main Export ───────────────────────────────────────────────────────────────
export const CafeLayout = ({ demo = false }: { demo?: boolean }) => {
  const s = useRestaurantSettings();
  const C = useCafeColors(s.bgColor);
  const careerVisible      = s.careerVisible      !== "false";
  const reservationVisible = s.reservationVisible !== "false";
  const reviewsVisible     = s.reviewsVisible     !== "false";
  const menuVisible        = s.menuVisible        !== "false";

  return (
    <DemoModeContext.Provider value={demo}>
    <div className="min-h-screen" style={{ background: C.bg }}>
      <CafeNav />
      <main id="main">
        <CafeHero />
        <CafeAbout />
        {menuVisible && <MenuSection currency={s.currency} />}
        <GallerySection />
        {s.showBlogSection && <BlogSection />}
        {careerVisible && <CareerSection />}
        {reservationVisible && <ReservationSection demo={demo} />}
        {reviewsVisible && <ReviewsSection />}
      </main>
      <CafeFooter />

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
