import { motion, useInView } from "framer-motion";
import { useState, useRef, useEffect, useContext } from "react";
import { MapPin, Phone, Mail, Instagram, Facebook, AlignJustify, X, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings, parsedHours, DemoModeContext } from "@/hooks/useRestaurantSettings";
import { MarqueeBand } from "@/components/MarqueeBand";
import { useHeroImages } from "@/hooks/useHeroImages";
import { loadLocations, type RestaurantLocation } from "@/hooks/useRestaurantLocations";
import { getTenantId } from "@/hooks/useTenant";
import { useTranslations, getTranslation, type SupportedLang } from "@/hooks/useTranslations";
import MenuSection from "../MenuSection";
import GallerySection from "../GallerySection";
import CareerSection from "../CareerSection";
import ReservationSection from "../ReservationSection";
import BlogSection from "../BlogSection";
import RatingWidget from "../RatingWidget";
import { StatCards } from "@/components/StatCards";
import TestimonialsSection, { type TestimonialVariant } from "@/components/TestimonialsSection";
import Seo from "@/components/Seo";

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
  const leftLinks = [
    { id: "#menu",    label: t("nav.menu")    || "Menu" },
    { id: "#about",   label: t("nav.about")   || "About Us" },
    ...(s.showBlogSection ? [{ id: "#blog", label: t("nav.news") || "News" }] : []),
  ];
  const rightLinks = [
    ...(careerVisible ? [{ id: "#karriere", label: t("nav.career") || "Career" }] : []),
    { id: "#reservation", label: t("hero.reserve") || "Reservation" },
    { id: "#contact",     label: t("nav.contact")  || "Contact" },
  ];
  const allLinks = [...leftLinks, ...rightLinks];

  return (
    <>
      <header style={{
        background: "transparent",
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 50,
      }}>
        <div style={{
          maxWidth: 1280, margin: "0 auto",
          padding: "0 2rem", height: 64,
          display: "flex", alignItems: "center", justifyContent: "center",
          position: "relative",
        }}>
          {/* Left links — desktop */}
          <nav className="hidden md:flex items-center gap-8" style={{ position: "absolute", left: "2rem" }}>
            {leftLinks.map(({ id, label }) => (
              <button key={id} onClick={() => go(id)} style={{
                background: "none", border: "none", cursor: "pointer",
                fontSize: "0.82rem", fontWeight: 500,
                color: C.text, letterSpacing: "0.02em",
                transition: "opacity 0.2s", padding: 0,
              }}
              onMouseEnter={e => (e.currentTarget.style.opacity = "0.6")}
              onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
              >{label}</button>
            ))}
          </nav>

          {/* Center: Logo circle */}
          <button onClick={() => go("#home")} style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}>
            <div style={{
              width: 44, height: 44, borderRadius: "50%",
              background: C.text,
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 2px 12px rgba(0,0,0,0.2)",
            }}>
              <span style={{
                fontFamily: "var(--font-serif)",
                fontSize: "1rem", fontWeight: 700,
                color: C.bg, letterSpacing: "0.02em",
                lineHeight: 1,
              }}>
                {(s.name || "C").charAt(0).toUpperCase()}
              </span>
            </div>
          </button>

          {/* Right links — desktop */}
          <nav className="hidden md:flex items-center gap-8" style={{ position: "absolute", right: "2rem" }}>
            {rightLinks.map(({ id, label }) => (
              <button key={id} onClick={() => go(id)} style={{
                background: "none", border: "none", cursor: "pointer",
                fontSize: "0.82rem", fontWeight: 500,
                color: C.text, letterSpacing: "0.02em",
                transition: "opacity 0.2s", padding: 0,
              }}
              onMouseEnter={e => (e.currentTarget.style.opacity = "0.6")}
              onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
              >{label}</button>
            ))}
          </nav>

          {/* Mobile hamburger */}
          <button onClick={() => setOpen(!open)} className="md:hidden"
            style={{
              position: "absolute", right: "1.5rem",
              background: "none", border: "none", cursor: "pointer",
              color: C.text, padding: 4,
            }}>
            {open ? <X size={20} /> : <AlignJustify size={20} />}
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            position: "fixed", top: 64, left: 0, right: 0, bottom: 0,
            zIndex: 49, background: C.bg,
            display: "flex", flexDirection: "column",
            padding: "1.5rem 2rem 3rem",
            overflowY: "auto",
          }}
        >
          {allLinks.map(({ id, label }) => (
            <button key={id} onClick={() => go(id)} style={{
              display: "block", width: "100%", textAlign: "left",
              background: "none", border: "none", cursor: "pointer",
              padding: "1rem 0", borderBottom: `1px solid ${C.border}`,
              fontSize: "1.1rem", fontWeight: 600, color: C.text,
            }}>{label}</button>
          ))}
        </motion.div>
      )}
    </>
  );
};

// ── Hero ──────────────────────────────────────────────────────────────────────
const CAFE_CUP_IMGS = [
  "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=400&q=80&auto=format&fit=crop",
];

const CafeHero = () => {
  const s = useRestaurantSettings();
  const { images: heroImages } = useHeroImages();
  const { t } = useTranslation();
  const C = useCafeColors(s.bgColor);
  const ACCENT = "hsl(var(--accent))";

  const go = (id: string) => document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });

  // Use uploaded images if available, else fallback to demo cups
  const cupImgs = heroImages.length >= 3
    ? heroImages.slice(0, 3).map(i => i.url)
    : heroImages.length > 0
    ? [heroImages[0].url, CAFE_CUP_IMGS[1], CAFE_CUP_IMGS[2]]
    : CAFE_CUP_IMGS;

  return (
    <section
      id="home"
      style={{
        background: C.bg,
        height: "100svh", minHeight: 680,
        position: "relative", overflow: "hidden",
        display: "flex", flexDirection: "column",
        alignItems: "center",
      }}
    >
      {/* Content — vertically centered in upper 60% */}
      <div style={{
        flex: "0 0 auto",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        textAlign: "center",
        paddingTop: "clamp(80px, 18vh, 140px)",
        paddingBottom: "2rem",
        paddingLeft: "1.5rem", paddingRight: "1.5rem",
        zIndex: 2, position: "relative",
        width: "100%",
      }}>
        {/* Big headline */}
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "clamp(3rem, 8vw, 6.5rem)",
            fontWeight: 700,
            lineHeight: 1.05,
            color: C.text,
            margin: 0,
            maxWidth: 700,
            letterSpacing: "-0.02em",
          }}
        >
          {s.name
            ? `${s.name}`
            : t("hero.title") || "Life Begins\nAfter Coffee"}
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.2 }}
          style={{
            marginTop: "1.25rem",
            fontSize: "clamp(0.85rem, 1.8vw, 1rem)",
            color: C.textMuted,
            lineHeight: 1.6,
            maxWidth: 480,
            fontWeight: 300,
          }}
        >
          {s.heroDescription || t("hero.description") || "Because great coffee is the start of something even greater."}
        </motion.p>

        {/* Pill buttons */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.35 }}
          style={{ display: "flex", gap: "0.85rem", marginTop: "2rem", flexWrap: "wrap", justifyContent: "center" }}
        >
          <button
            onClick={() => go("#menu")}
            style={{
              background: C.text, color: C.bg,
              border: "none", borderRadius: 9999,
              padding: "0.7rem 1.8rem",
              fontSize: "0.82rem", fontWeight: 600,
              cursor: "pointer", letterSpacing: "0.02em",
              transition: "opacity 0.2s",
            }}
            onMouseEnter={e => (e.currentTarget.style.opacity = "0.85")}
            onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
          >
            {t("nav.menu") || "Explore Menu"}
          </button>
          <button
            onClick={() => go("#reservation")}
            style={{
              background: "transparent", color: C.text,
              border: `2px solid ${C.text}`, borderRadius: 9999,
              padding: "0.7rem 1.8rem",
              fontSize: "0.82rem", fontWeight: 600,
              cursor: "pointer", letterSpacing: "0.02em",
              transition: "opacity 0.2s",
            }}
            onMouseEnter={e => (e.currentTarget.style.opacity = "0.65")}
            onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
          >
            {t("hero.reserve") || "Our Locations"}
          </button>
        </motion.div>
      </div>

      {/* Coffee cups rising from the bottom */}
      <div style={{
        position: "absolute", bottom: 0, left: 0, right: 0,
        display: "flex", alignItems: "flex-end", justifyContent: "center",
        gap: "clamp(1rem, 4vw, 3rem)",
        paddingLeft: "5vw", paddingRight: "5vw",
        zIndex: 1, pointerEvents: "none",
      }}>
        {cupImgs.map((src, i) => {
          const isCenter = i === 1;
          const translateY = isCenter ? "0%" : "12%";
          const scale = isCenter ? 1 : 0.82;
          const delay = [0.5, 0.3, 0.6][i];
          const height = isCenter
            ? "clamp(220px, 38vh, 420px)"
            : "clamp(170px, 28vh, 320px)";

          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 60 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.1, delay, ease: "easeOut" }}
              style={{
                transform: `translateY(${translateY}) scale(${scale})`,
                transformOrigin: "bottom center",
                height, flexShrink: 0,
                width: "clamp(120px, 16vw, 200px)",
              }}
            >
              <img
                src={src}
                alt=""
                style={{
                  width: "100%", height: "100%",
                  objectFit: "cover", objectPosition: "center bottom",
                  borderRadius: "clamp(8px,2vw,20px) clamp(8px,2vw,20px) 0 0",
                  boxShadow: isCenter
                    ? "0 -16px 48px rgba(0,0,0,0.25)"
                    : "0 -8px 24px rgba(0,0,0,0.15)",
                }}
                loading="eager"
                fetchPriority={isCenter ? "high" : "auto"}
              />
            </motion.div>
          );
        })}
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
    <section id="about" ref={ref} data-custom-text={s.aboutTextColor ? "1" : undefined} style={{ background: s.aboutBgColor || C.bg, ...(s.aboutTextColor ? { color: s.aboutTextColor } : {}) }} className="overflow-hidden">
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
          <StatCards s={s} accentColor={ACCENT} gap="1.5rem" className="mt-6" />
        </motion.div>

        {/* Image */}
        <motion.div
          initial={{ opacity: 0, scale: 1.04 }}
          animate={inView ? { opacity: 1, scale: 1 } : {}}
          transition={{ duration: 1, ease: "easeOut" }}
          className="relative order-1 md:order-2"
          style={{ minHeight: 320 }}
        >
          <img
            src={s.about1Url || s.about2Url || "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=1200&q=80&auto=format&fit=crop"}
            alt={s.name}
            className="absolute inset-0 w-full h-full object-cover"
            loading="lazy" decoding="async"
          />
          {/* Thin accent line on left edge */}
          <div className="absolute inset-y-0 left-0 w-px hidden md:block" style={{ background: ACCENT, opacity: 0.2 }} />
        </motion.div>
      </div>
    </section>
  );
};

// ── Locations (only shown when 2+ branches exist) ─────────────────────────────
const CafeLocations = () => {
  const demo = useContext(DemoModeContext);
  const s = useRestaurantSettings();
  const C = useCafeColors(s.bgColor);
  const ACCENT = "hsl(var(--accent))";
  const [locations, setLocations] = useState<RestaurantLocation[]>([]);

  useEffect(() => {
    if (demo) return;
    loadLocations(getTenantId()).then(setLocations);
  }, [demo]);

  if (locations.length < 2) return null;

  return (
    <section id="locations" style={{ background: s.locationsBgColor || C.footerBg, color: s.locationsTextColor || C.footerText, padding: "6rem 2rem" }}>
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ marginBottom: "3rem" }}>
          <p style={{
            fontSize: "0.65rem", fontWeight: 600, letterSpacing: "0.35em",
            textTransform: "uppercase", color: ACCENT, marginBottom: "0.75rem",
          }}>
            Find Us
          </p>
          <h2 style={{
            fontFamily: "var(--font-serif)",
            fontSize: "clamp(2rem, 4vw, 3rem)",
            fontWeight: 700, color: "#f0ece4", lineHeight: 1.1, margin: 0,
          }}>
            Unsere Standorte
          </h2>
          <div style={{ width: 32, height: 1, background: ACCENT, opacity: 0.5, marginTop: "1rem" }} />
        </div>

        {/* Cards grid */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
          gap: "1.5rem",
        }}>
          {locations.map((loc, i) => (
            <motion.div
              key={loc.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: i * 0.08 }}
              style={{
                background: "rgba(255,255,255,0.04)",
                border: `1px solid rgba(255,255,255,0.08)`,
                borderRadius: "clamp(8px,1.5vw,16px)",
                padding: "1.75rem",
              }}
            >
              {/* Number badge */}
              <div style={{
                width: 32, height: 32, borderRadius: "50%",
                background: ACCENT, display: "flex",
                alignItems: "center", justifyContent: "center",
                marginBottom: "1rem",
              }}>
                <span style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "0.85rem", color: "#fff", fontWeight: 700, lineHeight: 1,
                }}>{i + 1}</span>
              </div>

              {loc.name && (
                <h3 style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "1.1rem", fontWeight: 700,
                  color: "#f0ece4", marginBottom: "0.75rem", lineHeight: 1.2,
                }}>
                  {loc.name}
                </h3>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "1.25rem" }}>
                {(loc.street || loc.city) && (
                  <div style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}>
                    <MapPin size={12} style={{ color: ACCENT, flexShrink: 0, marginTop: 2 }} />
                    <span style={{ fontSize: "0.82rem", color: "rgba(240,236,228,0.55)", lineHeight: 1.5 }}>
                      {loc.street}{loc.city ? `, ${loc.city}` : ""}
                    </span>
                  </div>
                )}
                {loc.phone && (
                  <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
                    <Phone size={12} style={{ color: ACCENT }} />
                    <a href={`tel:${loc.phone}`} style={{
                      fontSize: "0.82rem", color: "rgba(240,236,228,0.55)",
                      textDecoration: "none", transition: "opacity 0.2s",
                    }}>
                      {loc.phone_display || loc.phone}
                    </a>
                  </div>
                )}
              </div>

              {loc.maps_query && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.maps_query)}`}
                  target="_blank" rel="noopener noreferrer"
                  style={{
                    display: "inline-flex", alignItems: "center", gap: "0.4rem",
                    fontSize: "0.7rem", fontWeight: 600,
                    letterSpacing: "0.12em", textTransform: "uppercase",
                    color: ACCENT, textDecoration: "none",
                    borderBottom: `1px solid ${ACCENT}`, paddingBottom: "1px",
                    transition: "opacity 0.2s",
                  }}
                  onMouseEnter={e => (e.currentTarget.style.opacity = "0.7")}
                  onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
                >
                  Route planen <ArrowRight size={11} />
                </a>
              )}
            </motion.div>
          ))}
        </div>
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
            <p>{s.footerCopyright || `© ${new Date().getFullYear()} ${s.name}. ${t("contact.rights") || "Alle Rechte vorbehalten."}`}</p>
            <div className="flex gap-5">
              <Link to="/impressum" className="transition-opacity hover:opacity-60">{t("contact.imprint") || "Impressum"}</Link>
              <Link to="/datenschutz" className="transition-opacity hover:opacity-60">{t("contact.privacy") || "Datenschutz"}</Link>
            </div>
          </div>
        </motion.div>
      </div>
    </footer>
  );
};

// ── Section order helpers ─────────────────────────────────────────────────────
const CAFE_SECTIONS = [
  { key: "about" },
  { key: "menu" },
  { key: "gallery" },
  { key: "testimonials" },
  { key: "blog" },
  { key: "career" },
  { key: "reservation" },
  { key: "marquee" },
  { key: "stats" },
  { key: "locations" },
  { key: "faq" },
];

function getCafeSectionOrder(json: string): string[] {
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as string[];
  } catch { /* fall through */ }
  return CAFE_SECTIONS.map((d) => d.key);
}

// ── Main Export ───────────────────────────────────────────────────────────────
export const CafeLayout = ({ demo = false }: { demo?: boolean }) => {
  const s = useRestaurantSettings();
  const C = useCafeColors(s.bgColor);
  const ACCENT = "hsl(var(--accent))";
  const [locations, setLocations] = useState<RestaurantLocation[]>([]);

  const careerVisible      = s.careerVisible      !== "false";
  const reservationVisible = s.reservationVisible !== "false";
  const menuVisible        = s.menuVisible        !== "false";
  const marqueeVisible     = s.marqueeVisible     !== "false";
  const statsVisible       = s.statsVisible       !== "false";
  const locationsVisible   = s.locationsVisible   !== "false";
  const faqVisible         = s.faqVisible         !== "false";

  useEffect(() => {
    if (demo) return;
    loadLocations(getTenantId()).then(setLocations);
  }, [demo]);

  const sectionOrder = getCafeSectionOrder(s.sectionOrder);

  const renderSection = (key: string) => {
    switch (key) {
      case "about":
        return <CafeAbout key="about" />;
      case "menu":
        return menuVisible ? <MenuSection key="menu" currency={s.currency} /> : null;
      case "gallery":
        return <GallerySection key="gallery" />;
      case "testimonials":
        return (
          <TestimonialsSection
            key="testimonials"
            variant={(s.testimonialStyle || "tape") as TestimonialVariant}
            bg={s.testimonialsBgColor || C.bg}
            text={s.testimonialsTextColor || C.text}
            accent={ACCENT}
          />
        );
      case "blog":
        return s.showBlogSection ? <BlogSection key="blog" /> : null;
      case "career":
        return careerVisible ? <CareerSection key="career" /> : null;
      case "reservation":
        return reservationVisible ? <ReservationSection key="reservation" demo={demo} /> : null;
      case "marquee":
        return marqueeVisible ? (
          <MarqueeBand
            key="marquee"
            defaultBg={C.footerBg}
            defaultText="rgba(240,236,228,0.7)"
            wrapperStyle={{ borderTop: `1px solid ${C.border}` }}
          />
        ) : null;
      case "stats":
        return statsVisible ? (
          <section key="stats" style={{ background: C.footerBg, padding: "4rem 2rem" }}>
            <div style={{ maxWidth: 1280, margin: "0 auto" }}>
              <StatCards s={s} accentColor={ACCENT} gap="2rem" />
            </div>
          </section>
        ) : null;
      case "locations":
        return locationsVisible && locations.length > 0 ? (
          <section key="locations" style={{ background: C.footerBg, padding: "4rem 2rem" }}>
            <div style={{ maxWidth: 1280, margin: "0 auto" }}>
              <h2 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "2rem", fontFamily: "var(--font-serif)", color: C.footerText }}>Unsere Standorte</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "2rem" }}>
                {locations.map(loc => (
                  <div key={loc.id} style={{ border: `1px solid ${C.border}`, borderRadius: "8px", padding: "1.5rem", background: C.bg }}>
                    {loc.name && <h3 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: "0.5rem", fontFamily: "var(--font-serif)", color: C.text }}>{loc.name}</h3>}
                    {loc.street && <p style={{ fontSize: "0.9rem", color: C.textMuted }}>{loc.street}</p>}
                    {loc.city && <p style={{ fontSize: "0.9rem", color: C.textMuted }}>{loc.city}</p>}
                    {loc.phone && <p style={{ fontSize: "0.9rem", marginTop: "0.5rem" }}><a href={`tel:${loc.phone}`} style={{ color: ACCENT, textDecoration: "none" }}>{loc.phone_display || loc.phone}</a></p>}
                    {loc.maps_query && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.maps_query)}`} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: "1rem", color: ACCENT, textDecoration: "none", fontSize: "0.85rem", fontWeight: 600 }}>Auf Google Maps öffnen</a>}
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null;
      case "faq":
        return faqVisible ? (
          <section key="faq" style={{ background: C.footerBg, padding: "4rem 2rem" }}>
            <div style={{ maxWidth: 1280, margin: "0 auto" }}>
              <h2 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "2rem", fontFamily: "var(--font-serif)", color: C.footerText }}>Häufig gestellte Fragen</h2>
              <div style={{ display: "grid", gap: "1rem" }}>
                {(() => {
                  try {
                    const faq = JSON.parse(s.faqJson || "[]");
                    return Array.isArray(faq) ? faq.map((item: { question: string; answer: string }, idx: number) => (
                      <div key={idx} style={{ border: `1px solid ${C.border}`, borderRadius: "8px", padding: "1.5rem", background: C.bg }}>
                        <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.75rem", fontFamily: "var(--font-serif)", color: C.text }}>{item.question}</h3>
                        <p style={{ fontSize: "0.9rem", color: C.textMuted, lineHeight: 1.6 }}>{item.answer}</p>
                      </div>
                    )) : null;
                  } catch {
                    return null;
                  }
                })()}
              </div>
            </div>
          </section>
        ) : null;
      default:
        return null;
    }
  };

  return (
    <DemoModeContext.Provider value={demo}>
    <div className="min-h-screen" style={{ background: C.bg }}>
      <CafeNav />
      <main id="main">
        <CafeHero />
        {sectionOrder.map((key) => renderSection(key))}
      </main>
      <CafeLocations />
      <CafeFooter />

      {s.whatsappUrl && (
        <a
          href={s.whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"
          className="fixed right-6 z-50 w-14 h-14 rounded-full shadow-lg hover:scale-105 transition-transform flex items-center justify-center"
          style={{ bottom: "5.5rem", backgroundColor: "#25D366" }}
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
