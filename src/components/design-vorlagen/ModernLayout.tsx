import { useState, useEffect, useContext } from "react";
import { MarqueeBand } from "@/components/MarqueeBand";
import { StatCards } from "@/components/StatCards";
import { MapPin, Phone, Mail, Instagram, Facebook, AlignJustify, X, ArrowRight, ArrowUpRight } from "lucide-react";
import { getTenantId } from "@/hooks/useTenant";
import { loadLocations, type RestaurantLocation } from "@/hooks/useRestaurantLocations";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings, parsedHours, DemoModeContext } from "@/hooks/useRestaurantSettings";
import { useHeroImages } from "@/hooks/useHeroImages";
import { useTranslations, getTranslation, type SupportedLang } from "@/hooks/useTranslations";
import MenuSection from "../MenuSection";
import GallerySection from "../GallerySection";
import CareerSection from "../CareerSection";
import ReservationSection from "../ReservationSection";
import BlogSection from "../BlogSection";
import RatingWidget from "../RatingWidget";
import TestimonialsSection, { type TestimonialVariant } from "@/components/TestimonialsSection";

// ── Color helpers ─────────────────────────────────────────────────────────────
function hexBrightness(hex: string) {
  const h = (hex || "").replace("#", "");
  if (h.length < 6) return 200;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

function useModernColors(bgHex: string) {
  const bg = bgHex || "#ffffff";
  const light = hexBrightness(bg) > 128;
  return {
    bg,
    light,
    text:      light ? "#111111"             : "#f5f5f5",
    textMuted: light ? "rgba(17,17,17,.5)"   : "rgba(245,245,245,.5)",
    textFaint: light ? "rgba(17,17,17,.25)"  : "rgba(245,245,245,.25)",
    border:    light ? "rgba(17,17,17,.10)"  : "rgba(255,255,255,.10)",
    bgAlt:     light ? "#f5f5f3"             : "#1a1a1a",
    footerBg:  light ? "#0f0f0f"             : "#050505",
  };
}

// ── Nav ───────────────────────────────────────────────────────────────────────
const ModernNav = ({ overlayMode = false }: { overlayMode?: boolean }) => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const C = useModernColors(s.bgColor);
  const ACCENT = "hsl(var(--accent))";

  useEffect(() => {
    if (!overlayMode) return;
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overlayMode]);

  const go = (id: string) => {
    setOpen(false);
    document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const careerVisible = s.careerVisible !== "false";
  const reservationVisible = s.reservationVisible !== "false";
  const menuVisible = s.menuVisible !== "false";
  const marqueeVisible = s.marqueeVisible !== "false";
  const statsVisible = s.statsVisible !== "false";
  const locationsVisible = s.locationsVisible !== "false";
  const faqVisible = s.faqVisible !== "false";

  const links = [
    { id: "#about",       label: t("nav.about")   || "Über uns" },
    { id: "#menu",        label: t("nav.menu")    || "Speisekarte" },
    { id: "#gallery",     label: t("nav.gallery") || "Galerie" },
    ...(s.showBlogSection ? [{ id: "#blog", label: t("nav.news") || "News" }] : []),
    ...(careerVisible ? [{ id: "#karriere", label: t("nav.career") || "Karriere" }] : []),
    { id: "#contact",     label: t("nav.contact") || "Kontakt" },
  ];

  // transparent only at very top of the page; once scrolled → solid bg
  const isOverlay = overlayMode && !open && !scrolled;
  const navBg  = isOverlay ? "transparent" : C.bg;
  const navBdr = isOverlay ? "transparent" : C.border;
  const linkClr = isOverlay ? "rgba(255,255,255,.85)" : C.textMuted;
  const logoClr = isOverlay ? "#ffffff"    : C.text;
  const hamClr  = isOverlay ? "#ffffff"    : C.text;

  return (
    <>
      <header style={{
        background: navBg,
        backdropFilter: isOverlay ? "none" : "blur(12px)",
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 50,
        borderBottom: `1px solid ${navBdr}`,
        transition: "background .3s, border-color .3s, backdrop-filter .3s",
      }}>
        <div style={{
          maxWidth: 1280, margin: "0 auto",
          padding: "0 2.5rem", height: 64,
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          {/* Logo */}
          <button
            onClick={() => go("#home")}
            style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
          >
            <span style={{
              fontFamily: "var(--font-serif)",
              fontSize: "1.05rem", fontWeight: 700,
              letterSpacing: "0.06em", textTransform: "uppercase",
              color: logoClr, transition: "color .3s",
            }}>{s.name || "Restaurant"}</span>
          </button>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-8">
            {links.map(({ id, label }) => (
              <button key={id} onClick={() => go(id)} style={{
                background: "none", border: "none", cursor: "pointer",
                fontSize: "0.68rem", letterSpacing: "0.12em", textTransform: "uppercase",
                color: linkClr, padding: 0, transition: "color .2s",
              }}
              onMouseEnter={e => (e.currentTarget.style.color = isOverlay ? "#fff" : C.text)}
              onMouseLeave={e => (e.currentTarget.style.color = linkClr)}
              >{label}</button>
            ))}
          </nav>

          {/* Reserve CTA */}
          <button
            onClick={() => go("#reservation")}
            className="hidden md:flex items-center gap-2"
            style={{
              background: "transparent",
              color: isOverlay ? "#fff" : C.text,
              border: `1px solid ${isOverlay ? "rgba(255,255,255,.5)" : C.border}`,
              cursor: "pointer",
              fontSize: "0.65rem", letterSpacing: "0.14em", textTransform: "uppercase",
              padding: "0.5rem 1.4rem", transition: "all .2s",
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = ACCENT;
              e.currentTarget.style.borderColor = ACCENT;
              e.currentTarget.style.color = "#fff";
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = "transparent";
              e.currentTarget.style.borderColor = isOverlay ? "rgba(255,255,255,.5)" : C.border;
              e.currentTarget.style.color = isOverlay ? "#fff" : C.text;
            }}
          >
            {t("hero.reserve")} <ArrowRight size={11} />
          </button>

          {/* Mobile hamburger */}
          <button onClick={() => setOpen(!open)} className="md:hidden"
            style={{ background: "none", border: "none", cursor: "pointer", color: hamClr, padding: 4 }}
            aria-label="Menü">
            {open ? <X size={20} /> : <AlignJustify size={20} />}
          </button>
        </div>
      </header>

      {/* Mobile drawer — full-screen overlay so hero never bleeds through */}
      {open && (
        <div style={{
          position: "fixed", top: 64, left: 0, right: 0, bottom: 0, zIndex: 49,
          background: C.bg,
          overflowY: "auto",
          display: "flex", flexDirection: "column",
          padding: "0.5rem 2.5rem 2rem",
        }}>
          {links.map(({ id, label }) => (
            <button key={id} onClick={() => go(id)} style={{
              display: "block", width: "100%", textAlign: "left",
              background: "none", border: "none", cursor: "pointer",
              padding: "0.9rem 0", borderBottom: `1px solid ${C.border}`,
              fontSize: "0.75rem", letterSpacing: "0.12em", textTransform: "uppercase", color: C.text,
            }}>{label}</button>
          ))}
          <button onClick={() => go("#reservation")} style={{
            marginTop: "1.5rem",
            display: "block", width: "100%", textAlign: "center",
            background: C.text, color: C.bg, border: "none", cursor: "pointer",
            padding: "0.9rem", fontSize: "0.7rem", letterSpacing: "0.14em", textTransform: "uppercase",
          }}>{t("hero.reserve")}</button>
        </div>
      )}
    </>
  );
};

// ── Hero ──────────────────────────────────────────────────────────────────────
const MODERN_DEMO_IMG = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1600&q=80&auto=format&fit=crop";

const ModernHero = () => {
  const s = useRestaurantSettings();
  const { images: heroImages } = useHeroImages();
  const { t } = useTranslation();
  const demo = useContext(DemoModeContext);
  const C = useModernColors(s.bgColor);
  const ACCENT = "hsl(var(--accent))";

  const heroImg = heroImages.length > 0 ? heroImages[0].url : (s.heroImageUrl || (demo ? MODERN_DEMO_IMG : ""));
  const go = (id: string) => document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });

  // ── Fullscreen image hero ─────────────────────────────────────────────────
  if (heroImg) {
    return (
      <section id="home" style={{
        position: "relative",
        height: "100svh", minHeight: 600,
        overflow: "hidden",
        display: "flex", flexDirection: "column",
      }}>
        {/* Background image */}
        <img src={heroImg} alt={s.name} style={{
          position: "absolute", inset: 0,
          width: "100%", height: "100%",
          objectFit: "cover", objectPosition: "center",
        }} />

        {/* Gradient overlay — heavier at bottom for text legibility */}
        <div style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(to bottom, rgba(0,0,0,.35) 0%, rgba(0,0,0,.15) 40%, rgba(0,0,0,.7) 100%)",
        }} />

        {/* Tagline bar at top */}
        <div style={{
          position: "relative", zIndex: 2,
          paddingTop: 64,
          display: "flex", justifyContent: "center",
        }}>
          <div style={{
            marginTop: "1rem",
            padding: "0.35rem 1.2rem",
            border: "1px solid rgba(255,255,255,.3)",
            backdropFilter: "blur(4px)",
          }}>
            <span style={{ fontSize: "0.6rem", letterSpacing: "0.28em", textTransform: "uppercase", color: "rgba(255,255,255,.85)" }}>
              {s.tagline || "Fine Dining · Seasonal Cuisine"}
            </span>
          </div>
        </div>

        {/* Main content — pinned to bottom */}
        <div style={{
          position: "relative", zIndex: 2,
          marginTop: "auto",
          maxWidth: 1280, width: "100%", margin: "auto auto 0",
          padding: "0 2.5rem 3.5rem",
          display: "flex", alignItems: "flex-end", justifyContent: "space-between",
          flexWrap: "wrap", gap: "2rem",
        }}>
          {/* Title block */}
          <div>
            <h1 style={{
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(3.2rem, 8vw, 7rem)",
              fontWeight: 700, lineHeight: 0.92,
              letterSpacing: "-0.025em",
              color: "#ffffff",
              margin: 0,
              textShadow: "0 2px 30px rgba(0,0,0,.3)",
            }}>
              {s.name || "Restaurant"}
            </h1>
            <div style={{ display: "flex", gap: "1rem", marginTop: "1.8rem", flexWrap: "wrap" }}>
              <button onClick={() => go("#reservation")} style={{
                background: "#ffffff", color: "#111",
                border: "none", cursor: "pointer",
                fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 700,
                padding: "0.85rem 2.2rem",
                display: "flex", alignItems: "center", gap: 8,
                transition: "opacity .2s",
              }}
              onMouseEnter={e => (e.currentTarget.style.opacity = ".85")}
              onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
              >
                {t("hero.reserve")} <ArrowRight size={13} />
              </button>
              <button onClick={() => go("#menu")} style={{
                background: "transparent", color: "#fff",
                border: "1px solid rgba(255,255,255,.55)", cursor: "pointer",
                fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase",
                padding: "0.85rem 2.2rem",
                transition: "border-color .2s",
              }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = "#fff")}
              onMouseLeave={e => (e.currentTarget.style.borderColor = "rgba(255,255,255,.55)")}
              >
                {t("nav.menu") || "Speisekarte"}
              </button>
            </div>
          </div>

          {/* Address + scroll hint */}
          <div style={{ textAlign: "right" }}>
            {s.street && (
              <p style={{ fontSize: "0.7rem", color: "rgba(255,255,255,.65)", letterSpacing: "0.08em", marginBottom: "0.25rem" }}>
                {s.street}
              </p>
            )}
            {s.city && (
              <p style={{ fontSize: "0.7rem", color: "rgba(255,255,255,.65)", letterSpacing: "0.08em", marginBottom: "1rem" }}>
                {s.city}
              </p>
            )}
          </div>
        </div>
      </section>
    );
  }

  // ── No image fallback — typography-only hero ──────────────────────────────
  return (
    <section id="home" style={{
      background: C.bg, minHeight: "100svh",
      paddingTop: 64, display: "flex", flexDirection: "column",
    }}>
      {/* Tagline strip */}
      <div style={{
        borderBottom: `1px solid ${C.border}`,
        padding: "0.6rem 2.5rem",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <span style={{ fontSize: "0.62rem", letterSpacing: "0.24em", textTransform: "uppercase", color: C.textFaint }}>
          {s.tagline || "Fine Dining · Seasonal Cuisine"}
        </span>
      </div>

      <div style={{
        flex: 1, maxWidth: 1280, width: "100%", margin: "0 auto",
        padding: "5rem 2.5rem 5rem",
        display: "flex", flexDirection: "column", justifyContent: "center",
      }}>
        <p style={{ fontSize: "0.65rem", letterSpacing: "0.28em", textTransform: "uppercase", color: ACCENT, marginBottom: "2rem" }}>
          {s.city || ""}
        </p>
        <h1 style={{
          fontFamily: "var(--font-serif)",
          fontSize: "clamp(4rem, 10vw, 9rem)",
          fontWeight: 700, lineHeight: 0.9,
          letterSpacing: "-0.03em", color: C.text,
          marginBottom: "2.5rem", maxWidth: 900,
        }}>
          {s.name || "Restaurant"}
        </h1>
        <div style={{ width: 80, height: 1, background: C.border, marginBottom: "2.5rem" }} />
        <p style={{ fontSize: "1.05rem", color: C.textMuted, lineHeight: 1.75, maxWidth: 480, marginBottom: "3rem" }}>
          {s.heroDescription || t("hero.description") || "Erleben Sie außergewöhnliche Küche in einem unvergesslichen Ambiente."}
        </p>
        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <button onClick={() => go("#reservation")} style={{
            background: C.text, color: C.bg, border: "none", cursor: "pointer",
            fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 700,
            padding: "0.9rem 2.4rem", display: "flex", alignItems: "center", gap: 8,
          }}>
            {t("hero.reserve")} <ArrowRight size={13} />
          </button>
          <button onClick={() => go("#menu")} style={{
            background: "transparent", color: C.text,
            border: `1px solid ${C.border}`, cursor: "pointer",
            fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase",
            padding: "0.9rem 2.4rem",
          }}>
            {t("nav.menu") || "Speisekarte"}
          </button>
        </div>
      </div>
    </section>
  );
};

// ── About ─────────────────────────────────────────────────────────────────────
const ModernAbout = () => {
  const s = useRestaurantSettings();
  const { t, i18n } = useTranslation();
  const { translations } = useTranslations();
  const lang = i18n.language.split("-")[0] as SupportedLang;
  const C = useModernColors(s.bgColor);
  const ACCENT = "hsl(var(--accent))";

  const tr = (key: string) => getTranslation(translations, "about", "about", key, lang);

  const about1 = s.about1Url;
  const about2 = s.about2Url;
  const aboutTitle = tr("title")       || s.aboutTitle       || t("about.tradition") || "Unsere Geschichte";
  const aboutText  = tr("description") || s.aboutDescription || t("about.description") || "";

  return (
    <section id="about" style={{
      background: s.aboutBgColor || C.bgAlt,
      color: s.aboutTextColor || C.text,
      padding: "7rem 2.5rem",
    }}>
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "4rem" }}>
          <div style={{ width: 40, height: 1, background: ACCENT }} />
          <span style={{ fontSize: "0.62rem", letterSpacing: "0.28em", textTransform: "uppercase", color: ACCENT }}>
            {aboutTitle}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          <div>
            <h2 style={{
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(2.2rem, 4.5vw, 3.8rem)",
              fontWeight: 700, lineHeight: 1.05,
              letterSpacing: "-0.025em",
              color: s.aboutTextColor || C.text,
              marginBottom: "1.75rem",
            }}>{aboutTitle}</h2>
            {aboutText && (
              <p style={{
                fontSize: "1rem", lineHeight: 1.85,
                color: s.aboutTextColor ? `${s.aboutTextColor}99` : C.textMuted,
                maxWidth: 500,
                marginBottom: "2rem",
              }}>{aboutText}</p>
            )}
            <StatCards s={s} accentColor={ACCENT} gap="2rem" />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: (about1 && about2) ? "1fr 1fr" : "1fr", gap: "1rem" }}>
            <img
              src={about1 || "https://images.unsplash.com/photo-1424847651672-bf20a4b0982b?w=800&q=80&auto=format&fit=crop"}
              alt=""
              style={{ width: "100%", aspectRatio: "3/4", objectFit: "cover" }}
              loading="lazy" decoding="async"
            />
            {about2 && (
              <img src={about2} alt="" style={{ width: "100%", aspectRatio: "3/4", objectFit: "cover", marginTop: "2.5rem" }} loading="lazy" decoding="async" />
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

// ── Hours strip ───────────────────────────────────────────────────────────────
const ModernHours = () => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const C = useModernColors(s.bgColor);
  const hours = parsedHours(s.hoursJson);
  if (!hours.length) return null;

  return (
    <section style={{ background: C.text, padding: "3.5rem 2.5rem" }}>
      <div style={{
        maxWidth: 1280, margin: "0 auto",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexWrap: "wrap", gap: "2rem",
      }}>
        <h3 style={{
          fontFamily: "var(--font-serif)",
          fontSize: "clamp(1.6rem, 3vw, 2.4rem)",
          fontWeight: 700, color: C.bg, margin: 0, letterSpacing: "-0.02em",
        }}>
          {t("contact.hours_title") || "Öffnungszeiten"}
        </h3>
        <div style={{ display: "flex", gap: "2.5rem", flexWrap: "wrap" }}>
          {hours.map((h, i) => (
            <div key={i}>
              <p style={{ fontSize: "0.58rem", letterSpacing: "0.18em", textTransform: "uppercase", color: `${C.bg}55`, marginBottom: "0.3rem" }}>{h.day}</p>
              <p style={{ fontSize: "0.82rem", color: C.bg, whiteSpace: "nowrap", fontWeight: 500 }}>{h.time}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

// ── Section wrapper ───────────────────────────────────────────────────────────
const ModernSection = ({ id, label, children, bg, color }: {
  id: string; label: string; children: React.ReactNode; bg?: string; color?: string;
}) => {
  const s = useRestaurantSettings();
  const C = useModernColors(s.bgColor);
  const ACCENT = "hsl(var(--accent))";
  return (
    <section id={id} style={{ background: bg || C.bg, color: color || C.text, padding: "7rem 2.5rem" }}>
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "3.5rem" }}>
          <div style={{ width: 40, height: 1, background: ACCENT }} />
          <span style={{ fontSize: "0.62rem", letterSpacing: "0.28em", textTransform: "uppercase", color: ACCENT }}>{label}</span>
        </div>
        {children}
      </div>
    </section>
  );
};

// ── Footer ────────────────────────────────────────────────────────────────────
// ── Locations (only shown when 2+ branches exist) ─────────────────────────────
const ModernLocations = () => {
  const demo = useContext(DemoModeContext);
  const s = useRestaurantSettings();
  const C = useModernColors(s.bgColor);
  const ACCENT = "hsl(var(--accent))";
  const [locations, setLocations] = useState<RestaurantLocation[]>([]);

  useEffect(() => {
    if (demo) return;
    loadLocations(getTenantId()).then(setLocations);
  }, [demo]);

  if (locations.length < 2) return null;

  return (
    <section id="locations" style={{ background: s.locationsBgColor || C.bg, color: s.locationsTextColor || C.text, padding: "6rem 2.5rem" }}>
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>

        {/* Top rule + eyebrow */}
        <div style={{ display: "flex", alignItems: "center", gap: "1.5rem", marginBottom: "4rem" }}>
          <div style={{ flex: 1, height: 1, background: C.border }} />
          <span style={{
            fontSize: "0.58rem", letterSpacing: "0.32em",
            textTransform: "uppercase", color: ACCENT,
            whiteSpace: "nowrap",
          }}>
            Unsere Standorte
          </span>
          <div style={{ flex: 1, height: 1, background: C.border }} />
        </div>

        {/* Location rows — editorial list style */}
        <div>
          {locations.map((loc, i) => (
            <a
              key={loc.id}
              href={loc.maps_query
                ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.maps_query)}`
                : undefined}
              target={loc.maps_query ? "_blank" : undefined}
              rel="noopener noreferrer"
              style={{
                display: "grid",
                gridTemplateColumns: "3rem 1fr auto",
                gap: "2rem",
                alignItems: "center",
                padding: "2rem 0",
                borderBottom: `1px solid ${C.border}`,
                textDecoration: "none",
                cursor: loc.maps_query ? "pointer" : "default",
                transition: "opacity 0.2s",
              }}
              onMouseEnter={e => { if (loc.maps_query) e.currentTarget.style.opacity = "0.65"; }}
              onMouseLeave={e => { e.currentTarget.style.opacity = "1"; }}
            >
              {/* Index number */}
              <span style={{
                fontFamily: "var(--font-serif)",
                fontSize: "clamp(1.8rem, 3vw, 2.5rem)",
                fontWeight: 700, color: C.textFaint,
                lineHeight: 1, userSelect: "none",
              }}>
                {String(i + 1).padStart(2, "0")}
              </span>

              {/* Info block */}
              <div>
                {loc.name && (
                  <p style={{
                    fontFamily: "var(--font-serif)",
                    fontSize: "clamp(1rem, 2vw, 1.35rem)",
                    fontWeight: 700, color: s.locationsTextColor || C.text,
                    margin: "0 0 0.35rem",
                  }}>
                    {loc.name}
                  </p>
                )}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem 1.5rem" }}>
                  {(loc.street || loc.city) && (
                    <span style={{ fontSize: "0.82rem", color: C.textMuted }}>
                      {loc.street}{loc.city ? `, ${loc.city}` : ""}
                    </span>
                  )}
                  {loc.phone && (
                    <span style={{ fontSize: "0.82rem", color: C.textMuted }}>
                      {loc.phone_display || loc.phone}
                    </span>
                  )}
                </div>
              </div>

              {/* Arrow */}
              {loc.maps_query && (
                <ArrowRight size={18} style={{ color: ACCENT, flexShrink: 0 }} />
              )}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
};

const ModernFooter = () => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const C = useModernColors(s.bgColor);
  const ACCENT = "hsl(var(--accent))";
  const hours = parsedHours(s.hoursJson);
  const go = (id: string) => document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <footer id="contact" style={{ background: C.footerBg, color: "#f0f0f0" }}>

      {/* ── Info grid ── */}
      <div style={{ padding: "4rem 2.5rem 0" }}>
        <div style={{
          maxWidth: 1280, margin: "0 auto",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "3rem",
          paddingBottom: "3.5rem",
          borderBottom: "1px solid rgba(255,255,255,.07)",
        }}>

          {/* Brand col */}
          <div>
            <p style={{
              fontFamily: "var(--font-serif)",
              fontSize: "1.3rem", fontWeight: 700,
              letterSpacing: "0.04em", textTransform: "uppercase",
              color: "#ffffff", marginBottom: "0.75rem",
            }}>{s.name}</p>
            {s.tagline && (
              <p style={{ fontSize: "0.82rem", color: "rgba(255,255,255,.38)", lineHeight: 1.7, maxWidth: 220 }}>{s.tagline}</p>
            )}
            <div style={{ display: "flex", gap: "1rem", marginTop: "1.5rem" }}>
              {s.instagramUrl && (
                <a href={s.instagramUrl} target="_blank" rel="noopener noreferrer"
                  style={{ color: "rgba(255,255,255,.38)", transition: "color .2s" }}
                  onMouseEnter={e => (e.currentTarget.style.color = "#fff")}
                  onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,.38)")}
                ><Instagram size={17} /></a>
              )}
              {s.facebookUrl && (
                <a href={s.facebookUrl} target="_blank" rel="noopener noreferrer"
                  style={{ color: "rgba(255,255,255,.38)", transition: "color .2s" }}
                  onMouseEnter={e => (e.currentTarget.style.color = "#fff")}
                  onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,.38)")}
                ><Facebook size={17} /></a>
              )}
            </div>
          </div>

          {/* Contact col */}
          <div>
            <p style={{ fontSize: "0.6rem", letterSpacing: "0.22em", textTransform: "uppercase", color: "rgba(255,255,255,.35)", marginBottom: "1.25rem" }}>
              {t("nav.contact") || "Kontakt"}
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
              {s.street && (
                <div style={{ display: "flex", gap: "0.7rem", alignItems: "flex-start" }}>
                  <MapPin size={13} style={{ color: ACCENT, flexShrink: 0, marginTop: 3 }} />
                  <span style={{ fontSize: "0.83rem", color: "rgba(255,255,255,.55)", lineHeight: 1.55 }}>
                    {s.street}<br />{s.city}
                  </span>
                </div>
              )}
              {s.phone && (
                <div style={{ display: "flex", gap: "0.7rem", alignItems: "center" }}>
                  <Phone size={13} style={{ color: ACCENT }} />
                  <a href={`tel:${s.phone}`}
                    style={{ fontSize: "0.83rem", color: "rgba(255,255,255,.55)", textDecoration: "none" }}
                    onMouseEnter={e => (e.currentTarget.style.color = "#fff")}
                    onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,.55)")}
                  >{s.phoneDisplay || s.phone}</a>
                </div>
              )}
              {s.email && (
                <div style={{ display: "flex", gap: "0.7rem", alignItems: "center" }}>
                  <Mail size={13} style={{ color: ACCENT }} />
                  <a href={`mailto:${s.email}`}
                    style={{ fontSize: "0.83rem", color: "rgba(255,255,255,.55)", textDecoration: "none" }}
                    onMouseEnter={e => (e.currentTarget.style.color = "#fff")}
                    onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,.55)")}
                  >{s.email}</a>
                </div>
              )}
            </div>
          </div>

          {/* Hours col */}
          <div>
            <p style={{ fontSize: "0.6rem", letterSpacing: "0.22em", textTransform: "uppercase", color: "rgba(255,255,255,.35)", marginBottom: "1.25rem" }}>
              {t("contact.hours_title") || "Öffnungszeiten"}
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
              {hours.map((h, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: "2rem" }}>
                  <span style={{ fontSize: "0.78rem", color: "rgba(255,255,255,.3)" }}>{h.day}</span>
                  <span style={{ fontSize: "0.78rem", color: "rgba(255,255,255,.6)" }}>{h.time}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation col */}
          <div>
            <p style={{ fontSize: "0.6rem", letterSpacing: "0.22em", textTransform: "uppercase", color: "rgba(255,255,255,.35)", marginBottom: "1.25rem" }}>
              {t("nav.title") || "Navigation"}
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              {[
                { id: "#about",       label: t("nav.about")   || "Über uns" },
                { id: "#menu",        label: t("nav.menu")    || "Speisekarte" },
                { id: "#gallery",     label: t("nav.gallery") || "Galerie" },
                { id: "#reservation", label: t("hero.reserve") || "Reservierung" },
              ].map(({ id, label }) => (
                <button key={id} onClick={() => go(id)} style={{
                  background: "none", border: "none", cursor: "pointer",
                  textAlign: "left", padding: 0,
                  fontSize: "0.83rem", color: "rgba(255,255,255,.45)",
                  transition: "color .2s",
                }}
                onMouseEnter={e => (e.currentTarget.style.color = "#fff")}
                onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,.45)")}
                >{label}</button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Bottom bar ── */}
      <div style={{ padding: "1.25rem 2.5rem" }}>
        <div style={{
          maxWidth: 1280, margin: "0 auto",
          display: "flex", justifyContent: "space-between",
          alignItems: "center", flexWrap: "wrap", gap: "0.75rem",
        }}>
          <p style={{ fontSize: "0.68rem", color: "rgba(255,255,255,.2)", margin: 0 }}>
            {s.footerCopyright || `© ${new Date().getFullYear()} ${s.name}. ${t("contact.rights") || "Alle Rechte vorbehalten."}`}
          </p>
          <div style={{ display: "flex", gap: "1.25rem" }}>
            {[
              { to: "/impressum",  label: t("contact.imprint")  || "Impressum" },
              { to: "/datenschutz", label: t("contact.privacy") || "Datenschutz" },
            ].map(({ to, label }) => (
              <Link key={to} to={to} style={{ fontSize: "0.68rem", color: "rgba(255,255,255,.2)", textDecoration: "none", transition: "color .2s" }}
                onMouseEnter={e => (e.currentTarget.style.color = "rgba(255,255,255,.55)")}
                onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,.2)")}
              >{label}</Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

// ── Section order helpers ─────────────────────────────────────────────────────
const MODERN_SECTIONS = [
  { key: "about" },
  { key: "menu" },
  { key: "gallery" },
  { key: "testimonials" },
  { key: "blog" },
  { key: "hours" },
  { key: "career" },
  { key: "reservation" },
  { key: "marquee" },
  { key: "stats" },
  { key: "locations" },
  { key: "faq" },
];

function getModernSectionOrder(json: string): string[] {
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as string[];
  } catch { /* fall through */ }
  return MODERN_SECTIONS.map((d) => d.key);
}

// ── Main Layout ───────────────────────────────────────────────────────────────
export function ModernLayout({ demo = false }: { demo?: boolean }) {
  const s = useRestaurantSettings();
  const C = useModernColors(s.bgColor);
  const ACCENT = "hsl(var(--accent))";
  const { t } = useTranslation();
  const { images: heroImages } = useHeroImages();
  const [locations, setLocations] = useState<RestaurantLocation[]>([]);

  const careerVisible   = s.careerVisible   !== "false";
  const reservationVisible = s.reservationVisible !== "false";
  const menuVisible     = s.menuVisible     !== "false";
  const marqueeVisible  = s.marqueeVisible  !== "false";
  const statsVisible    = s.statsVisible    !== "false";
  const locationsVisible = s.locationsVisible !== "false";
  const faqVisible      = s.faqVisible      !== "false";
  const hasHeroImg      = demo || heroImages.length > 0 || !!s.heroImageUrl;

  useEffect(() => {
    if (demo) return;
    loadLocations(getTenantId()).then(setLocations);
  }, [demo]);

  const sectionOrder = getModernSectionOrder(s.sectionOrder);

  const renderSection = (key: string) => {
    switch (key) {
      case "about":
        return <ModernAbout key="about" />;
      case "hours":
        return <ModernHours key="hours" />;
      case "menu":
        return menuVisible ? (
          <ModernSection key="menu" id="menu" label={t("nav.menu") || "Speisekarte"}
            bg={s.menuBgColor || C.bg} color={s.menuTextColor || C.text}>
            <MenuSection />
          </ModernSection>
        ) : null;
      case "gallery":
        return (
          <ModernSection key="gallery" id="gallery" label={t("nav.gallery") || "Galerie"}
            bg={s.galleryBgColor || C.bgAlt} color={s.galleryTextColor || C.text}>
            <GallerySection />
          </ModernSection>
        );
      case "testimonials":
        return (
          <TestimonialsSection
            key="testimonials"
            variant={(s.testimonialStyle || "tape") as TestimonialVariant}
            bg={s.testimonialsBgColor || C.bgAlt}
            text={s.testimonialsTextColor || C.text}
            accent={ACCENT}
          />
        );
      case "blog":
        return s.showBlogSection ? (
          <ModernSection key="blog" id="blog" label={t("nav.news") || "News"}
            bg={s.blogBgColor || C.bg} color={s.blogTextColor || C.text}>
            <BlogSection />
          </ModernSection>
        ) : null;
      case "career":
        return careerVisible ? (
          <ModernSection key="career" id="karriere" label={t("nav.career") || "Karriere"}
            bg={s.careerBgColor || C.bg} color={s.careerTextColor || C.text}>
            <CareerSection />
          </ModernSection>
        ) : null;
      case "reservation":
        return reservationVisible ? (
          <ModernSection key="reservation" id="reservation" label={t("hero.reserve") || "Reservierung"}
            bg={s.reservationBgColor || C.bg} color={s.reservationTextColor || C.text}>
            <ReservationSection />
          </ModernSection>
        ) : null;
      case "marquee":
        return marqueeVisible ? (
          <MarqueeBand
            key="marquee"
            defaultBg={C.text}
            defaultText={C.bg}
            wrapperStyle={{ borderTop: `1px solid ${C.border}` }}
            itemStyle={{ fontSize: "0.72rem", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 600 }}
          />
        ) : null;
      case "stats":
        return statsVisible ? (
          <section key="stats" style={{ background: C.bg, padding: "4rem 2rem" }}>
            <div style={{ maxWidth: 1280, margin: "0 auto" }}>
              <StatCards s={s} accentColor={ACCENT} gap="2rem" />
            </div>
          </section>
        ) : null;
      case "locations":
        return locationsVisible && locations.length > 0 ? (
          <section key="locations" style={{ background: C.bgAlt, padding: "4rem 2rem" }}>
            <div style={{ maxWidth: 1280, margin: "0 auto" }}>
              <h2 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "2rem", fontFamily: "var(--font-serif)", color: C.text }}>Unsere Standorte</h2>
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
          <section key="faq" style={{ background: C.bg, padding: "4rem 2rem" }}>
            <div style={{ maxWidth: 1280, margin: "0 auto" }}>
              <h2 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "2rem", fontFamily: "var(--font-serif)", color: C.text }}>Häufig gestellte Fragen</h2>
              <div style={{ display: "grid", gap: "1rem" }}>
                {(() => {
                  try {
                    const faq = JSON.parse(s.faqJson || "[]");
                    return Array.isArray(faq) ? faq.map((item: { question: string; answer: string }, idx: number) => (
                      <div key={idx} style={{ border: `1px solid ${C.border}`, borderRadius: "8px", padding: "1.5rem", background: C.bgAlt }}>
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
      <div style={{ background: C.bg }}>
        <ModernNav overlayMode={hasHeroImg} />
        <ModernHero />
        {sectionOrder.map((key) => renderSection(key))}
        <ModernLocations />
        <ModernFooter />
        <RatingWidget />
      </div>
    </DemoModeContext.Provider>
  );
}
