import { useState, useEffect, useRef, useContext, useCallback } from "react";
import { motion, useInView } from "framer-motion";
import { MapPin, Phone, Mail, Instagram, Facebook, AlignJustify, X, Star, ArrowRight, ChevronRight, ChevronLeft, Flame, Leaf, Vegan } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings, parsedHours, DemoModeContext } from "@/hooks/useRestaurantSettings";
import { useHeroImages } from "@/hooks/useHeroImages";
import { useTranslations, getTranslation, type SupportedLang } from "@/hooks/useTranslations";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { getTenantId } from "@/hooks/useTenant";
import { loadLocations, type RestaurantLocation } from "@/hooks/useRestaurantLocations";
import { defaultMenuData, defaultCafeMenuData } from "@/config/restaurant";
import GallerySection from "../GallerySection";
import CareerSection from "../CareerSection";
import ReservationSection from "../ReservationSection";
import BlogSection from "../BlogSection";
import RatingWidget from "../RatingWidget";

// ── Color palette ─────────────────────────────────────────────────────────────
const P = {
  red:        "#E8260A",
  redDark:    "#BF1F08",
  orange:     "#F55C20",
  cream:      "#FDF6EE",
  creamDark:  "#F5EAD9",
  charcoal:   "#1A1A1A",
  charcoalMd: "#2A2A2A",
  charcoalLt: "#3A3A3A",
  white:      "#FFFFFF",
  textLight:  "rgba(26,26,26,0.65)",
  textFaint:  "rgba(26,26,26,0.35)",
  border:     "rgba(26,26,26,0.10)",
} as const;

// ── Keyframe injection ────────────────────────────────────────────────────────
const PIZZA_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@300;400;500;600;700&display=swap');

  @keyframes pizzaMarquee {
    0%   { transform: translateX(0); }
    100% { transform: translateX(-50%); }
  }
  @keyframes pizzaFloat {
    0%, 100% { transform: translateY(0px) rotate(-2deg); }
    50%       { transform: translateY(-18px) rotate(2deg); }
  }
  @keyframes pizzaSpin {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }
  @keyframes pizzaDotPulse {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.4; }
  }

  /* ── All rules scoped to [data-pizza-root] — never bleeds into other templates ── */

  [data-pizza-root] .pizza-display-font { font-family: 'Bebas Neue', 'Arial Black', sans-serif !important; letter-spacing: 0.02em; }
  [data-pizza-root] .pizza-body-font    { font-family: 'Inter', system-ui, sans-serif !important; }

  [data-pizza-root] .pizza-tape::before {
    content: '';
    position: absolute;
    top: -18px; left: 50%;
    transform: translateX(-50%) rotate(-4deg);
    width: 72px; height: 28px;
    background: rgba(232,38,10,0.18);
    border: 1.5px solid rgba(232,38,10,0.28);
    border-radius: 3px; z-index: 2;
    backdrop-filter: blur(2px);
  }
  [data-pizza-root] .pizza-tape-right::after {
    content: '';
    position: absolute;
    top: -18px; right: 16px;
    transform: rotate(5deg);
    width: 56px; height: 28px;
    background: rgba(245,92,32,0.16);
    border: 1.5px solid rgba(245,92,32,0.26);
    border-radius: 3px; z-index: 2;
    backdrop-filter: blur(2px);
  }

  [data-pizza-root] .pizza-card-shadow     { box-shadow: 6px 6px 0px rgba(26,26,26,0.85); }
  [data-pizza-root] .pizza-card-shadow-red { box-shadow: 5px 5px 0px ${P.red}; }

  [data-pizza-root] .pizza-btn-shadow {
    box-shadow: 4px 4px 0px ${P.charcoal};
    transition: box-shadow 0.15s, transform 0.15s;
  }
  [data-pizza-root] .pizza-btn-shadow:hover {
    box-shadow: 2px 2px 0px ${P.charcoal};
    transform: translate(2px, 2px);
  }
  [data-pizza-root] .pizza-btn-shadow-cream {
    box-shadow: 4px 4px 0px ${P.cream};
    transition: box-shadow 0.15s, transform 0.15s;
  }
  [data-pizza-root] .pizza-btn-shadow-cream:hover {
    box-shadow: 2px 2px 0px ${P.cream};
    transform: translate(2px, 2px);
  }

  [data-pizza-root] .pizza-marquee-wrap {
    overflow: hidden; white-space: nowrap;
  }
  [data-pizza-root] .pizza-marquee-track {
    display: inline-flex; gap: 0;
    animation: pizzaMarquee 22s linear infinite;
  }
  [data-pizza-root] .pizza-float { animation: pizzaFloat 4s ease-in-out infinite; }
  [data-pizza-root] .pizza-spin  { animation: pizzaSpin 24s linear infinite; }

  @media (max-width: 768px) {
    [data-pizza-root] .pizza-picks-grid  { grid-template-columns: 1fr 1fr !important; }
    [data-pizza-root] .pizza-review-grid { grid-template-columns: 1fr 1fr !important; }
    [data-pizza-root] .pizza-footer-grid { grid-template-columns: 1fr 1fr !important; }
  }
  @media (max-width: 480px) {
    [data-pizza-root] .pizza-picks-grid  { grid-template-columns: 1fr !important; }
    [data-pizza-root] .pizza-footer-grid { grid-template-columns: 1fr !important; }
    [data-pizza-root] .pizza-review-grid { grid-template-columns: 1fr !important; }
  }

  /* Career + Reservation buttons — scoped via data-pizza-section inside data-pizza-root */
  [data-pizza-root] [data-pizza-section="1"] .career-card__button {
    background-color: ${P.red} !important;
    color: ${P.white} !important;
    border: 2px solid ${P.charcoal} !important;
    border-radius: 0 !important;
    box-shadow: 4px 4px 0 ${P.charcoal} !important;
    font-weight: 700 !important;
    letter-spacing: 0.08em !important;
    transition: box-shadow 0.15s, transform 0.15s !important;
  }
  [data-pizza-root] [data-pizza-section="1"] .career-card__button:hover,
  [data-pizza-root] [data-pizza-section="1"] .career-card__button:focus-visible {
    background-color: ${P.redDark} !important;
    box-shadow: 2px 2px 0 ${P.charcoal} !important;
    transform: translate(2px, 2px) !important;
  }
  [data-pizza-root] [data-pizza-section="1"] .btn-template {
    background-color: ${P.red} !important;
    color: ${P.white} !important;
    border: 2px solid ${P.charcoal} !important;
    border-radius: 0 !important;
    box-shadow: 4px 4px 0 ${P.charcoal} !important;
    font-weight: 700 !important;
    letter-spacing: 0.08em !important;
    transition: box-shadow 0.15s, transform 0.15s !important;
  }
  [data-pizza-root] [data-pizza-section="1"] .btn-template:hover:not(:disabled) {
    background-color: ${P.redDark} !important;
    box-shadow: 2px 2px 0 ${P.charcoal} !important;
    transform: translate(2px, 2px) !important;
  }
  [data-pizza-root] [data-pizza-section="1"] .btn-template:disabled {
    opacity: 0.45 !important;
    cursor: not-allowed !important;
  }

`;

const PIZZA_STYLE_ID = "pizza-layout-styles";

function PizzaStyleInjector() {
  useEffect(() => {
    // Remove any stale instance first (e.g. from StrictMode double-mount)
    document.getElementById(PIZZA_STYLE_ID)?.remove();
    const el = document.createElement("style");
    el.id = PIZZA_STYLE_ID;
    el.textContent = PIZZA_STYLES;
    document.head.appendChild(el);
    return () => {
      document.getElementById(PIZZA_STYLE_ID)?.remove();
    };
  }, []);
  return null;
}

// ── Nav ───────────────────────────────────────────────────────────────────────
const PizzaNav = () => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  const go = (id: string) => {
    setOpen(false);
    document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const careerVisible = s.careerVisible !== "false";
  const links = [
    { id: "#menu",        label: t("nav.menu")    || "Menu" },
    { id: "#about",       label: t("nav.about")   || "About" },
    { id: "#gallery",     label: t("nav.gallery") || "Gallery" },
    ...(s.showBlogSection ? [{ id: "#blog", label: "News" }] : []),
    ...(careerVisible ? [{ id: "#karriere", label: t("nav.career") || "Career" }] : []),
  ];

  return (
    <>
      <header className="pizza-body-font" style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
        background: scrolled ? P.charcoal : "transparent",
        borderBottom: scrolled ? `1px solid rgba(255,255,255,0.08)` : "none",
        transition: "background 0.35s, border-color 0.35s",
      }}>
        <div style={{
          maxWidth: 1320, margin: "0 auto",
          padding: "0 2rem", height: 68,
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          {/* Logo */}
          <button onClick={() => go("#home")} style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}>
            <span className="pizza-display-font" style={{
              fontSize: "2rem", color: P.red, lineHeight: 1,
              textShadow: `2px 2px 0 ${P.charcoal}`,
            }}>
              {s.name || "pizza"}
            </span>
          </button>

          {/* Desktop links */}
          <nav className="hidden md:flex items-center gap-8">
            {links.map(({ id, label }) => (
              <button key={id} onClick={() => go(id)} className="pizza-body-font" style={{
                background: "none", border: "none", cursor: "pointer",
                fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.08em",
                textTransform: "uppercase", color: "rgba(255,255,255,0.82)",
                padding: 0, transition: "color 0.2s",
              }}
              onMouseEnter={e => (e.currentTarget.style.color = P.red)}
              onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.82)")}
              >{label}</button>
            ))}
          </nav>

          {/* Book CTA */}
          <button onClick={() => go("#reservation")}
            className="hidden md:flex items-center gap-2 pizza-btn-shadow-cream pizza-body-font"
            style={{
              background: P.red, color: P.white,
              border: "2px solid " + P.charcoal,
              cursor: "pointer", padding: "0.5rem 1.4rem",
              fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.1em",
              textTransform: "uppercase",
            }}>
            {t("hero.reserve") || "Book a Table"} <ArrowRight size={12} />
          </button>

          {/* Hamburger */}
          <button onClick={() => setOpen(!open)} className="md:hidden"
            style={{ background: "none", border: "none", cursor: "pointer", color: P.white, padding: 4 }}>
            {open ? <X size={22} /> : <AlignJustify size={22} />}
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="pizza-body-font"
          style={{
            position: "fixed", top: 68, left: 0, right: 0, bottom: 0, zIndex: 99,
            background: P.charcoal, overflowY: "auto",
            display: "flex", flexDirection: "column",
            padding: "1.5rem 2rem 3rem",
          }}
        >
          {links.map(({ id, label }) => (
            <button key={id} onClick={() => go(id)} style={{
              display: "block", width: "100%", textAlign: "left",
              background: "none", border: "none", cursor: "pointer",
              padding: "1rem 0", borderBottom: "1px solid rgba(255,255,255,0.08)",
              fontSize: "1.8rem", fontWeight: 700, letterSpacing: "0.04em",
              textTransform: "uppercase", color: P.white,
            }}
            className="pizza-display-font"
            >{label}</button>
          ))}
          <button onClick={() => go("#reservation")} className="pizza-btn-shadow pizza-body-font" style={{
            marginTop: "2rem",
            background: P.red, color: P.white,
            border: "2px solid rgba(255,255,255,0.25)", cursor: "pointer",
            padding: "1rem", fontSize: "0.75rem", fontWeight: 700,
            letterSpacing: "0.12em", textTransform: "uppercase",
          }}>{t("hero.reserve") || "Book a Table"}</button>
        </motion.div>
      )}
    </>
  );
};

// ── Hero Section ──────────────────────────────────────────────────────────────
const PIZZA_DEMO_IMG = "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1200&q=85&auto=format&fit=crop";
const HAND_L_IMG     = "https://images.unsplash.com/photo-1571997478779-2adcbbe9ab2f?w=600&q=80&auto=format&fit=crop";
const PIZZA_SLICE    = "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&q=85&auto=format&fit=crop";

const PizzaHero = () => {
  const s = useRestaurantSettings();
  const { images: heroImages } = useHeroImages();
  const { t } = useTranslation();
  const demo = useContext(DemoModeContext);
  const go = (id: string) => document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });

  const pizzaImg = heroImages.length > 0 ? heroImages[0].url : (s.heroImageUrl || (demo ? PIZZA_DEMO_IMG : ""));

  return (
    <section id="home" style={{
      background: P.charcoal,
      minHeight: "100svh",
      paddingTop: 68,
      overflow: "hidden",
      position: "relative",
      display: "flex", flexDirection: "column",
    }}>
      {/* Big background text watermark */}
      <div aria-hidden style={{
        position: "absolute", top: "50%", left: "50%",
        transform: "translate(-50%, -54%)",
        pointerEvents: "none",
        userSelect: "none", overflow: "hidden",
        lineHeight: 0.82,
        zIndex: 0,
      }}>
        <div className="pizza-display-font" style={{
          fontSize: "clamp(14rem, 34vw, 28rem)",
          color: "rgba(255,255,255,0.03)",
          whiteSpace: "nowrap",
          letterSpacing: "-0.02em",
        }}>PIZZA</div>
      </div>

      {/* Decorative dot grid */}
      <div aria-hidden style={{
        position: "absolute", top: 80, right: 40,
        width: 110, height: 110,
        backgroundImage: `radial-gradient(circle, rgba(232,38,10,0.4) 1.5px, transparent 1.5px)`,
        backgroundSize: "16px 16px",
        opacity: 0.6, zIndex: 1,
      }} />
      <div aria-hidden style={{
        position: "absolute", bottom: 120, left: 30,
        width: 80, height: 80,
        backgroundImage: `radial-gradient(circle, rgba(255,255,255,0.15) 1.5px, transparent 1.5px)`,
        backgroundSize: "14px 14px",
        opacity: 0.7, zIndex: 1,
      }} />

      {/* Main grid */}
      <div style={{
        flex: 1, maxWidth: 1320, margin: "0 auto", width: "100%",
        padding: "3rem 2rem 2rem",
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "2rem",
        alignItems: "center",
        position: "relative", zIndex: 2,
      }}
      className="pizza-hero-grid"
      >
        {/* Left: Headlines + CTAs */}
        <div>
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            {/* Badge pill */}
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginBottom: "1.5rem" }}>
              <div style={{
                width: 8, height: 8, borderRadius: "50%", background: P.red,
                animation: "pizzaDotPulse 1.8s ease-in-out infinite",
              }} />
              <span className="pizza-body-font" style={{
                fontSize: "0.65rem", fontWeight: 600, letterSpacing: "0.22em",
                textTransform: "uppercase", color: P.red,
              }}>
                {s.tagline || "Fresh · Hot · Delivered"}
              </span>
            </div>

            {/* Headline block 1 */}
            <h1 className="pizza-display-font" style={{
              fontSize: "clamp(4rem, 9vw, 7.5rem)",
              color: P.white, lineHeight: 0.88,
              margin: 0, marginBottom: "0.6rem",
            }}>
              Bite it.
            </h1>
            <h1 className="pizza-display-font" style={{
              fontSize: "clamp(4rem, 9vw, 7.5rem)",
              color: P.red, lineHeight: 0.88,
              margin: 0, marginBottom: "0.6rem",
              WebkitTextStroke: `2px ${P.red}`,
            }}>
              Love it.
            </h1>
            <h1 className="pizza-display-font" style={{
              fontSize: "clamp(4rem, 9vw, 7.5rem)",
              color: "transparent",
              WebkitTextStroke: `2px ${P.white}`,
              lineHeight: 0.88, margin: 0,
            }}>
              Repeat.
            </h1>
          </motion.div>

          {/* Sub-headline */}
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.25 }}
            className="pizza-body-font"
            style={{
              fontSize: "0.9rem", color: "rgba(255,255,255,0.55)",
              lineHeight: 1.75, maxWidth: 420,
              marginTop: "1.75rem", marginBottom: "2.5rem",
              fontWeight: 300,
            }}
          >
            {s.heroDescription || t("hero.description") || "Hot Slices. Big Bites. No Regrets Forever More. Every pizza is handcrafted with love and the finest ingredients."}
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}
          >
            <button onClick={() => go("#menu")}
              className="pizza-btn-shadow pizza-body-font"
              style={{
                background: P.red, color: P.white,
                border: `2px solid ${P.charcoal}`,
                cursor: "pointer", padding: "0.85rem 2rem",
                fontSize: "0.75rem", fontWeight: 700,
                letterSpacing: "0.1em", textTransform: "uppercase",
                display: "flex", alignItems: "center", gap: 8,
              }}>
              {t("nav.menu") || "View Menu"} <ChevronRight size={14} />
            </button>
            <button onClick={() => go("#reservation")}
              className="pizza-body-font"
              style={{
                background: "transparent", color: P.white,
                border: `2px solid rgba(255,255,255,0.28)`,
                cursor: "pointer", padding: "0.85rem 2rem",
                fontSize: "0.75rem", fontWeight: 600,
                letterSpacing: "0.08em", textTransform: "uppercase",
                transition: "border-color 0.2s",
              }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.7)")}
              onMouseLeave={e => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.28)")}
            >
              {t("hero.reserve") || "Book a Table"}
            </button>
          </motion.div>
        </div>

        {/* Right: Pizza image + floating animation */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.1, ease: "easeOut" }}
          style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}
        >
          {/* Pizza circle glow */}
          <div style={{
            position: "absolute", width: "75%", paddingBottom: "75%",
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(232,38,10,0.18) 0%, transparent 70%)",
            zIndex: 0,
          }} />

          {/* Spinning ring decoration */}
          <div className="pizza-spin" style={{
            position: "absolute", width: "82%", paddingBottom: "82%",
            border: `1.5px dashed rgba(232,38,10,0.25)`,
            borderRadius: "50%", zIndex: 0,
          }} />

          {/* Pizza image — floating */}
          <div className="pizza-float" style={{ position: "relative", zIndex: 2, width: "80%", maxWidth: 480 }}>
            <img
              src={pizzaImg || PIZZA_DEMO_IMG}
              alt={s.name || "Pizza"}
              style={{
                width: "100%", borderRadius: "50%",
                aspectRatio: "1/1", objectFit: "cover",
                border: `4px solid ${P.red}`,
                boxShadow: `0 24px 64px rgba(232,38,10,0.35), 0 8px 24px rgba(0,0,0,0.5)`,
              }}
              loading="eager" fetchPriority="high"
            />

            {/* Bite hands overlay */}
            <div style={{
              position: "absolute", bottom: "8%", left: "-16%",
              width: "44%", transform: "rotate(30deg)",
              animation: "pizzaHandLeft 3s ease-in-out infinite",
              zIndex: 3,
            }}>
              <img src={HAND_L_IMG} alt="" style={{ width: "100%", filter: "drop-shadow(0 8px 16px rgba(0,0,0,0.5))" }} loading="lazy" />
            </div>

            {/* Price badge */}
            <div style={{
              position: "absolute", top: "10%", right: "-14%",
              width: 80, height: 80, borderRadius: "50%",
              background: P.red, border: `3px solid ${P.charcoal}`,
              display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center",
              boxShadow: `3px 3px 0 ${P.charcoal}`,
              zIndex: 4,
            }}>
              <span className="pizza-display-font" style={{ color: P.white, fontSize: "1.05rem", lineHeight: 1 }}>HOT</span>
              <span className="pizza-display-font" style={{ color: P.orange, fontSize: "0.75rem", lineHeight: 1 }}>FRESH</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Bottom story box */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.55 }}
        style={{
          maxWidth: 1320, margin: "0 auto 3rem", width: "100%",
          padding: "0 2rem",
          display: "flex", justifyContent: "flex-end",
          position: "relative", zIndex: 2,
        }}
      >
        <div style={{
          maxWidth: 380, padding: "1.5rem 2rem",
          background: P.cream, border: `2px solid ${P.charcoal}`,
          boxShadow: `5px 5px 0 ${P.red}`,
        }}>
          <p className="pizza-display-font" style={{ fontSize: "1.2rem", color: P.charcoal, marginBottom: "0.5rem" }}>
            Where Every Perfect Slice Tells a Story
          </p>
          <p className="pizza-body-font" style={{ fontSize: "0.8rem", color: P.textLight, lineHeight: 1.7, margin: 0 }}>
            {s.aboutDescription || "Since the first pie left our oven, we've believed that great pizza is more than dough and cheese — it's a moment of pure joy, shared with the people you love."}
          </p>
        </div>
      </motion.div>


      {/* CSS for mobile hero grid */}
      <style>{`
        @media (max-width: 768px) {
          .pizza-hero-grid { grid-template-columns: 1fr !important; }
          .pizza-hero-grid > div:last-child { display: none !important; }
        }
      `}</style>
    </section>
  );
};

// ── Marquee / Promo Ticker ────────────────────────────────────────────────────
const PROMO_FALLBACK = [
  "Free Garlic Bread with Large Pizza!",
  "Buy 1 Get 1 Free Every Wednesday!",
  "Flat 20% Off on First Online Order!",
  "Family Meal Deal — 3 Pizzas + Drinks!",
  "Late Night Special: 30% Off After 9PM!",
];

const PizzaMarquee = () => {
  const s = useRestaurantSettings();
  // Pizza always shows something — fallback to demo items when field is empty
  const items = s.marqueeText
    ? s.marqueeText.split("|").map(t => t.trim()).filter(Boolean)
    : PROMO_FALLBACK;
  const doubled = [...items, ...items];
  const bg   = s.marqueeBgColor   || P.red;
  const text = s.marqueeTextColor || P.white;
  return (
    <div style={{ background: bg, borderTop: `2px solid ${P.charcoal}`, borderBottom: `2px solid ${P.charcoal}`, overflow: "hidden", padding: "0.85rem 0" }}>
      <div className="pizza-marquee-wrap">
        <div className="pizza-marquee-track">
          {doubled.map((item, i) => (
            <span key={i} className="pizza-display-font" style={{
              fontSize: "1.05rem", color: text,
              paddingRight: "3rem",
              display: "inline-flex", alignItems: "center", gap: "2.5rem",
            }}>
              <span style={{ color: P.orange, fontSize: "1.2rem", lineHeight: 1 }}>★</span>
              {item}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

// ── Menu types (mirrored from MenuSection) ───────────────────────────────────
type PizzaMenuItem = {
  name: string;
  description: string;
  price: string;
  tags?: string[];
  img?: string;
};
type PizzaMenuCategory = { id: string; label: string; items: PizzaMenuItem[] };

// Fallback food images per index (cycles through)
const FOOD_IMGS = [
  "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=600&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=600&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1528137871618-79d2761e3fd5?w=600&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1594007654729-407eedc4be65?w=600&q=80&auto=format&fit=crop",
];

async function fetchPizzaMenu(): Promise<PizzaMenuCategory[] | null> {
  if (!hasSupabaseConfig || !supabase) return null;
  const { data: cats, error: catErr } = await supabase
    .from("menu_categories")
    .select("id, label, sort_order")
    .order("sort_order", { ascending: true });
  if (catErr || !cats?.length) return null;
  const { data: items, error: itemErr } = await supabase
    .from("menu_items")
    .select("category_id, name, description, price, tags, sort_order")
    .eq("active", true)
    .order("sort_order", { ascending: true });
  if (itemErr || !items) return null;
  return cats.map((cat) => ({
    id: cat.id,
    label: cat.label,
    items: items
      .filter((it) => it.category_id === cat.id)
      .map((it) => ({ name: it.name, description: it.description, price: it.price, tags: it.tags ?? [] })),
  }));
}

// ── Menu Carousel ─────────────────────────────────────────────────────────────
const CARD_WIDTH_PX = 300;
const CARD_GAP_PX   = 24;

const PizzaMenuCarousel = () => {
  const s = useRestaurantSettings();
  const demo = useContext(DemoModeContext);
  const { i18n } = useTranslation();
  const { translations } = useTranslations();
  const lang = i18n.language.split("-")[0] as SupportedLang;

  const [categories, setCategories] = useState<PizzaMenuCategory[]>([]);
  const [activeTab, setActiveTab]   = useState(0);
  const [offset, setOffset]         = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart]   = useState(0);
  const [dragDelta, setDragDelta]   = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const inViewRef = useRef<HTMLElement>(null);
  const inView = useInView(inViewRef, { once: true, margin: "-80px" });

  // Load menu data
  useEffect(() => {
    if (demo) {
      const data = (defaultMenuData as PizzaMenuCategory[]);
      setCategories(data);
      setActiveTab(0);
      setOffset(0);
      return;
    }
    fetchPizzaMenu().then((data) => {
      if (data && data.length > 0) {
        setCategories(data);
        setActiveTab(0);
        setOffset(0);
      }
    });
  }, [demo]);

  // Reset slider when tab changes
  useEffect(() => { setOffset(0); }, [activeTab]);

  const activeCategory = categories[activeTab];
  const items = activeCategory?.items ?? [];
  const totalCards = items.length;
  // How many cards fit in viewport (approx)
  const visibleCount = Math.max(1, Math.floor((window.innerWidth - 64) / (CARD_WIDTH_PX + CARD_GAP_PX)));
  const maxOffset = Math.max(0, totalCards - visibleCount);

  const prev = useCallback(() => setOffset(o => Math.max(0, o - 1)), []);
  const next = useCallback(() => setOffset(o => Math.min(maxOffset, o + 1)), [maxOffset]);

  // Pointer drag
  const onPointerDown = (e: React.PointerEvent) => {
    setIsDragging(true);
    setDragStart(e.clientX);
    setDragDelta(0);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setDragDelta(e.clientX - dragStart);
  };
  const onPointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    if (dragDelta < -(CARD_WIDTH_PX / 3)) next();
    else if (dragDelta > (CARD_WIDTH_PX / 3)) prev();
    setDragDelta(0);
  };

  const translateX = -(offset * (CARD_WIDTH_PX + CARD_GAP_PX)) + (isDragging ? dragDelta : 0);

  // Arrow button style helper
  const arrowBtn = (disabled: boolean, isNext: boolean) => ({
    position: "absolute" as const,
    top: "50%",
    transform: "translateY(-50%)",
    ...(isNext ? { right: 0 } : { left: 0 }),
    zIndex: 10,
    width: 56,
    height: 56,
    background: disabled ? P.creamDark : (isNext ? P.red : P.charcoal),
    border: `2px solid ${P.charcoal}`,
    boxShadow: disabled ? "none" : (isNext ? `4px 4px 0 ${P.charcoal}` : `4px 4px 0 ${P.red}`),
    cursor: disabled ? "not-allowed" : "pointer",
    display: "flex", alignItems: "center", justifyContent: "center",
    transition: "all 0.2s",
    opacity: disabled ? 0.38 : 1,
    flexShrink: 0,
  });

  return (
    <section ref={inViewRef} id="menu" style={{ background: P.cream, padding: "6rem 0 6rem" }}>
      {/* Header */}
      <div ref={headerRef} style={{ maxWidth: 1320, margin: "0 auto", padding: "0 2rem", marginBottom: "3rem" }}>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
        >
          <p className="pizza-body-font" style={{ fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.28em", textTransform: "uppercase", color: P.red, marginBottom: "0.75rem" }}>
            From Our Oven
          </p>
          <h2 className="pizza-display-font" style={{ fontSize: "clamp(2.8rem, 6vw, 5rem)", color: P.charcoal, lineHeight: 0.9, margin: 0 }}>
            Delicious Top Picks
          </h2>
          <h2 className="pizza-display-font" style={{
            fontSize: "clamp(2.8rem, 6vw, 5rem)", lineHeight: 0.9, margin: 0,
            color: "transparent", WebkitTextStroke: `2px ${P.charcoal}`,
          }}>
            From Our Oven
          </h2>
        </motion.div>

        {/* Category tabs */}
        {categories.length > 1 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.15 }}
            style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", marginTop: "2rem" }}
          >
            {categories.map((cat, i) => {
              const label = getTranslation(translations, "menu_category", cat.id, "label", lang) || cat.label;
              const active = i === activeTab;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveTab(i)}
                  className="pizza-body-font"
                  style={{
                    padding: "0.5rem 1.2rem",
                    background: active ? P.charcoal : "transparent",
                    color: active ? P.white : P.charcoal,
                    border: `2px solid ${P.charcoal}`,
                    boxShadow: active ? `3px 3px 0 ${P.red}` : "none",
                    cursor: "pointer",
                    fontSize: "0.7rem", fontWeight: 700,
                    letterSpacing: "0.1em", textTransform: "uppercase",
                    transition: "all 0.2s",
                  }}
                >
                  {label}
                </button>
              );
            })}
          </motion.div>
        )}
      </div>

      {/* Slider wrapper — arrows are absolute left/right of the overflow window */}
      <div style={{ position: "relative" }}>

        {/* Left arrow */}
        <button onClick={prev} disabled={offset === 0} aria-label="Previous" style={arrowBtn(offset === 0, false)}>
          <ChevronLeft size={24} color={offset === 0 ? P.textFaint : P.white} />
        </button>

        {/* Right arrow */}
        <button onClick={next} disabled={offset >= maxOffset} aria-label="Next" style={arrowBtn(offset >= maxOffset, true)}>
          <ChevronRight size={24} color={offset >= maxOffset ? P.textFaint : P.white} />
        </button>

        {/* Overflow window */}
        <div
          style={{ overflow: "hidden", cursor: isDragging ? "grabbing" : "grab", userSelect: "none", touchAction: "pan-y" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div
            ref={trackRef}
            style={{
              display: "flex",
              gap: CARD_GAP_PX,
              paddingLeft: "3.5rem",
              paddingRight: "3.5rem",
              transform: `translateX(${translateX}px)`,
              transition: isDragging ? "none" : "transform 0.45s cubic-bezier(0.25, 1, 0.35, 1)",
              willChange: "transform",
            }}
          >
            {items.length === 0 ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} style={{
                  flexShrink: 0, width: CARD_WIDTH_PX,
                  background: P.white, border: `2px solid ${P.border}`,
                  aspectRatio: "3/4",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <span className="pizza-body-font" style={{ fontSize: "0.7rem", color: P.textFaint }}>Loading…</span>
                </div>
              ))
            ) : (
              items.map((item, i) => {
                const itemId = `${activeCategory.id}:${item.name}`;
                const itemName = getTranslation(translations, "menu_item", itemId, "name", lang) || item.name;
                const itemDesc = getTranslation(translations, "menu_item", itemId, "description", lang) || item.description;
                const img = FOOD_IMGS[i % FOOD_IMGS.length];
                const isHot   = item.tags?.includes("spicy") || item.tags?.includes("hot");
                const isVeg   = item.tags?.includes("v");
                const isVegan = item.tags?.includes("vg");

                return (
                  <motion.div
                    key={item.name}
                    initial={{ opacity: 0, y: 28 }}
                    animate={inView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.55, delay: Math.min(i, 5) * 0.07 }}
                    style={{
                      flexShrink: 0,
                      width: CARD_WIDTH_PX,
                      background: P.white,
                      border: `2px solid ${P.charcoal}`,
                      position: "relative",
                      overflow: "visible",
                    }}
                    className="pizza-card-shadow"
                  >
                    {/* Tag badge */}
                    <div style={{
                      position: "absolute", top: 14, left: -2, zIndex: 5,
                      background: P.charcoal, color: P.white,
                      padding: "0.22rem 0.7rem",
                      fontSize: "0.55rem", fontWeight: 700,
                      letterSpacing: "0.12em", textTransform: "uppercase",
                    }}
                    className="pizza-body-font"
                    >
                      {i === 0 ? "#1 Pick" : i === 1 ? "Fan Fav" : i === 2 ? "Chef's Pick" : "Must Try"}
                    </div>

                    {/* Hot / Veg badge */}
                    {(isHot || isVeg || isVegan) && (
                      <div style={{
                        position: "absolute", top: 14, right: 14, zIndex: 5,
                        width: 34, height: 34, borderRadius: "50%",
                        background: isVegan ? "#2d7a2d" : isVeg ? "#4a9e2f" : P.red,
                        border: `2px solid ${P.charcoal}`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}>
                        {isVegan ? <Vegan size={14} color={P.white} /> :
                         isVeg   ? <Leaf   size={14} color={P.white} /> :
                                   <Flame  size={14} color={P.white} />}
                      </div>
                    )}

                    {/* Image */}
                    <div style={{ aspectRatio: "4/3", overflow: "hidden", borderBottom: `2px solid ${P.charcoal}` }}>
                      <img
                        src={img} alt={itemName}
                        style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform 0.5s", pointerEvents: "none" }}
                        loading="lazy"
                        draggable={false}
                      />
                    </div>

                    {/* Content */}
                    <div style={{ padding: "1.1rem 1.1rem 1.25rem" }}>
                      <h3 className="pizza-display-font" style={{ fontSize: "1.35rem", color: P.charcoal, marginBottom: "0.4rem", lineHeight: 1.1 }}>{itemName}</h3>
                      <p className="pizza-body-font" style={{ fontSize: "0.73rem", color: P.textLight, lineHeight: 1.6, marginBottom: "1rem", minHeight: "3rem" }}>
                        {itemDesc || "Freshly prepared with the finest ingredients."}
                      </p>

                      {/* Price bar */}
                      <div style={{
                        borderTop: `2px solid ${P.charcoal}`, paddingTop: "0.85rem",
                        display: "flex", alignItems: "center", justifyContent: "space-between",
                      }}>
                        <div className="pizza-display-font" style={{ fontSize: "1.6rem", color: P.red, lineHeight: 1 }}>
                          {item.price ? (item.price.startsWith("€") || item.price.startsWith("$") ? item.price : `€${item.price}`) : "—"}
                        </div>
                        <div style={{
                          padding: "0.4rem 0.9rem",
                          background: P.charcoal,
                          border: `1.5px solid ${P.charcoal}`,
                          cursor: "default",
                        }}>
                          <span className="pizza-body-font" style={{ fontSize: "0.58rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: P.white }}>
                            Order
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Dot indicators + swipe hint */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "1.5rem", marginTop: "2rem", padding: "0 2rem" }}>
        <div style={{ display: "flex", gap: 6 }}>
          {Array.from({ length: Math.max(1, totalCards - visibleCount + 1) }).map((_, i) => (
            <button
              key={i}
              onClick={() => setOffset(i)}
              aria-label={`Slide ${i + 1}`}
              style={{
                width: i === offset ? 24 : 8,
                height: 8,
                borderRadius: 4,
                background: i === offset ? P.red : "rgba(26,26,26,0.18)",
                border: "none",
                cursor: "pointer",
                padding: 0,
                transition: "width 0.25s, background 0.25s",
              }}
            />
          ))}
        </div>
        <span className="pizza-body-font" style={{ fontSize: "0.6rem", color: P.textFaint, letterSpacing: "0.16em", textTransform: "uppercase" }}>
          Swipe or use arrows
        </span>
      </div>
    </section>
  );
};

// ── Testimonials ──────────────────────────────────────────────────────────────
type PizzaRating = {
  id: number;
  stars_overall: number;
  comment: string | null;
  created_at: string;
};

const DEMO_REVIEWS: PizzaRating[] = [
  { id: 1, stars_overall: 5, comment: "Honestly the best pizza in town. The Diavola had the perfect kick and the dough was incredibly light. Will definitely be back!", created_at: "" },
  { id: 2, stars_overall: 5, comment: "Every slice is pure perfection. The truffle bianco is absolutely divine — silky, aromatic, and just the right amount of indulgent.", created_at: "" },
  { id: 3, stars_overall: 5, comment: "The family deal is unbeatable. Huge pizzas, amazing flavours, and the garlic bread they threw in for free was absolutely phenomenal.", created_at: "" },
  { id: 4, stars_overall: 5, comment: "I've been searching for a proper Neapolitan pizza for years. Found it here. Thin crust, wood fire char — absolutely spot on.", created_at: "" },
  { id: 5, stars_overall: 4, comment: "Ordered online and got the 20% off. The BBQ Americano is seriously addictive — smoky, cheesy, and loaded. Fast delivery too!", created_at: "" },
  { id: 6, stars_overall: 5, comment: "The staff are so friendly and the atmosphere is incredible. The Wednesday BOGO deal brought us in and the food kept us coming back.", created_at: "" },
];

function initials(index: number): string {
  return ["LM", "JK", "ST", "MR", "AB", "FN", "GS", "TW", "PK", "NL"][index % 10];
}

const PizzaTestimonials = () => {
  const demo = useContext(DemoModeContext);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const [reviews, setReviews] = useState<PizzaRating[]>([]);

  useEffect(() => {
    if (demo) { setReviews(DEMO_REVIEWS); return; }
    if (!hasSupabaseConfig || !supabase) { setReviews([]); return; }

    const restaurantId = getTenantId();

    // Load published IDs for this restaurant, then fetch only those ratings
    supabase
      .from("restaurant_settings")
      .select("value")
      .eq("key", "publishedRatingIds")
      .eq("restaurant_id", restaurantId)
      .maybeSingle()
      .then(async ({ data }) => {
        let ids: number[] = [];
        try { ids = data?.value ? JSON.parse(data.value) : []; } catch { ids = []; }
        if (!ids.length) { setReviews([]); return; }

        const { data: rows } = await supabase!
          .from("ratings")
          .select("id, stars_overall, comment, created_at")
          .in("id", ids)
          .not("comment", "is", null)
          .order("created_at", { ascending: false })
          .limit(4);
        setReviews((rows ?? []).filter(r => r.comment));
      });
  }, [demo]);

  if (!reviews.length) return null;

  return (
    <section style={{ background: P.charcoal, padding: "6rem 2rem", overflow: "hidden" }}>
      <div ref={ref} style={{ maxWidth: 1320, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "4rem" }}>
          <p className="pizza-body-font" style={{ fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.28em", textTransform: "uppercase", color: P.red, marginBottom: "0.75rem" }}>
            Our Guests
          </p>
          <h2 className="pizza-display-font" style={{ fontSize: "clamp(2.8rem, 6vw, 5rem)", color: P.white, lineHeight: 0.9, margin: 0 }}>
            Truly Loved by
          </h2>
          <h2 className="pizza-display-font" style={{
            fontSize: "clamp(2.8rem, 6vw, 5rem)", lineHeight: 0.9, margin: 0,
            color: "transparent", WebkitTextStroke: `2px ${P.white}`,
          }}>
            People Like You
          </h2>
        </div>

        {/* Reviews grid */}
        <div className="pizza-review-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "2.5rem 2rem" }}>
          {reviews.map((r, i) => (
            <motion.div
              key={r.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0, rotate: i % 2 === 0 ? -1 : 1 }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              style={{
                background: P.cream,
                border: `2px solid ${P.charcoal}`,
                padding: "2rem 1.75rem 1.75rem",
                position: "relative",
                marginTop: i % 3 === 1 ? "1.5rem" : 0,
              }}
              className={`pizza-tape ${i % 2 === 0 ? "pizza-tape-right" : ""}`}
            >
              {/* Stars */}
              <div style={{ display: "flex", gap: 3, marginBottom: "1rem" }}>
                {Array.from({ length: r.stars_overall }).map((_, si) => (
                  <Star key={si} size={14} fill={P.red} color={P.red} />
                ))}
              </div>

              {/* Quote */}
              <p className="pizza-body-font" style={{ fontSize: "0.83rem", color: P.charcoal, lineHeight: 1.75, marginBottom: "1.25rem", fontWeight: 300, fontStyle: "italic" }}>
                "{r.comment}"
              </p>

              {/* Reviewer */}
              <div style={{ display: "flex", alignItems: "center", gap: 10, borderTop: `1.5px solid ${P.border}`, paddingTop: "1rem" }}>
                <div style={{
                  width: 36, height: 36, borderRadius: "50%",
                  background: P.red, display: "flex", alignItems: "center", justifyContent: "center",
                  border: `2px solid ${P.charcoal}`, flexShrink: 0,
                }}>
                  <span className="pizza-body-font" style={{ fontSize: "0.65rem", fontWeight: 800, color: P.white }}>{initials(i)}</span>
                </div>
                <div>
                  <p className="pizza-body-font" style={{ fontSize: "0.78rem", fontWeight: 700, color: P.charcoal, margin: 0 }}>
                    {r.created_at ? new Date(r.created_at).toLocaleDateString("de-DE", { month: "short", year: "numeric" }) : "Gast"}
                  </p>
                  <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
                    <MapPin size={10} style={{ color: P.red }} />
                    <span className="pizza-body-font" style={{ fontSize: "0.62rem", color: P.textFaint }}>Verified Guest</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

// ── Section wrapper ───────────────────────────────────────────────────────────
const PizzaSection = ({ id, eyebrow, title, titleOutline, children, bg, color }: {
  id: string; eyebrow: string; title: string; titleOutline?: string;
  children: React.ReactNode; bg?: string; color?: string;
}) => (
  <section
    id={id}
    data-pizza-section="1"
    style={{ background: bg || P.cream, color: color || P.charcoal, padding: "6rem 2rem" }}
  >
    {/* suppress the internal header rendered by shared child components */}
    <style>{`
      [data-pizza-section="1"] .text-center.max-w-2xl { display: none !important; }
      [data-pizza-section="1"] .career__header        { display: none !important; }
      [data-pizza-section="1"] #gallery               { padding-top: 0 !important; }
      [data-pizza-section="1"] #blog                  { padding-top: 0 !important; }
      [data-pizza-section="1"] #karriere              { padding-top: 0 !important; }
      [data-pizza-section="1"] .section-padding       { padding-top: 0 !important; padding-bottom: 0 !important; }
    `}</style>
    <div style={{ maxWidth: 1320, margin: "0 auto" }}>
      <div style={{ marginBottom: "3rem" }}>
        <p className="pizza-body-font" style={{ fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.28em", textTransform: "uppercase", color: P.red, marginBottom: "0.75rem" }}>
          {eyebrow}
        </p>
        <h2 className="pizza-display-font" style={{ fontSize: "clamp(2.4rem, 5vw, 4rem)", color: color || P.charcoal, lineHeight: 0.92, margin: 0 }}>
          {title}
        </h2>
        {titleOutline && (
          <h2 className="pizza-display-font" style={{
            fontSize: "clamp(2.4rem, 5vw, 4rem)", lineHeight: 0.92, margin: 0,
            color: "transparent",
            WebkitTextStroke: `2px ${color || P.charcoal}`,
          }}>
            {titleOutline}
          </h2>
        )}
      </div>
      {children}
    </div>
  </section>
);

// ── Hours strip ───────────────────────────────────────────────────────────────
const PizzaHours = () => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const hours = parsedHours(s.hoursJson);
  if (!hours.length) return null;
  return (
    <div style={{ background: P.red, borderTop: `2px solid ${P.charcoal}`, borderBottom: `2px solid ${P.charcoal}`, padding: "2.5rem 2rem" }}>
      <div style={{
        maxWidth: 1320, margin: "0 auto",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexWrap: "wrap", gap: "2rem",
      }}>
        <h3 className="pizza-display-font" style={{ fontSize: "clamp(1.8rem, 3.5vw, 2.5rem)", color: P.white, margin: 0, lineHeight: 1 }}>
          {t("contact.hours_title") || "Opening Hours"}
        </h3>
        <div style={{ display: "flex", gap: "2rem", flexWrap: "wrap" }}>
          {hours.map((h, i) => (
            <div key={i}>
              <p className="pizza-body-font" style={{ fontSize: "0.58rem", letterSpacing: "0.18em", textTransform: "uppercase", color: "rgba(255,255,255,0.6)", marginBottom: "0.25rem" }}>{h.day}</p>
              <p className="pizza-body-font" style={{ fontSize: "0.85rem", color: P.white, whiteSpace: "nowrap", fontWeight: 600 }}>{h.time}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ── About strip ───────────────────────────────────────────────────────────────
const PizzaAbout = () => {
  const s = useRestaurantSettings();
  const { t, i18n } = useTranslation();
  const { translations } = useTranslations();
  const lang = i18n.language.split("-")[0] as SupportedLang;
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  const tr = (key: string) => getTranslation(translations, "about", "about", key, lang);
  const title = tr("title") || s.aboutTitle || t("about.tradition") || "Our Story";
  const desc  = tr("description") || s.aboutDescription || t("about.description") || "";
  const img1  = s.about1Url || "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80&auto=format&fit=crop";
  const img2  = s.about2Url || "https://images.unsplash.com/photo-1571997478779-2adcbbe9ab2f?w=800&q=80&auto=format&fit=crop";

  return (
    <section ref={ref} id="about" style={{ background: P.creamDark, padding: "6rem 2rem", overflow: "hidden" }}>
      <div style={{ maxWidth: 1320, margin: "0 auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4rem", alignItems: "center" }}
          className="pizza-about-grid">
          {/* Images */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.85 }}
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}
          >
            <img src={img1} alt="" style={{
              width: "100%", aspectRatio: "3/4", objectFit: "cover",
              border: `2px solid ${P.charcoal}`, boxShadow: `5px 5px 0 ${P.red}`,
            }} loading="lazy" />
            <img src={img2} alt="" style={{
              width: "100%", aspectRatio: "3/4", objectFit: "cover",
              border: `2px solid ${P.charcoal}`, boxShadow: `5px 5px 0 ${P.charcoal}`,
              marginTop: "2rem",
            }} loading="lazy" />
          </motion.div>

          {/* Text */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.85, delay: 0.1 }}
          >
            <p className="pizza-body-font" style={{ fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.28em", textTransform: "uppercase", color: P.red, marginBottom: "0.75rem" }}>Our Story</p>
            <h2 className="pizza-display-font" style={{ fontSize: "clamp(2.4rem, 5vw, 4rem)", color: P.charcoal, lineHeight: 0.92, marginBottom: "0.4rem" }}>{title}</h2>
            <h2 className="pizza-display-font" style={{
              fontSize: "clamp(2.4rem, 5vw, 4rem)", lineHeight: 0.92, marginBottom: "2rem",
              color: "transparent", WebkitTextStroke: `2px ${P.charcoal}`,
            }}>Since Day One</h2>
            <p className="pizza-body-font" style={{ fontSize: "0.9rem", color: P.textLight, lineHeight: 1.85, marginBottom: "2rem" }}>
              {desc || "Every pizza starts with a story — our family recipe, passed down through generations. We source the finest Italian flour, the ripest tomatoes, and fresh local toppings every single day."}
            </p>

            {/* Stats */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem", marginBottom: "2rem" }}>
              {[
                { val: s.stat1Value || "15+", label: s.stat1Label || "Years of passion" },
                { val: s.stat2Value || "40+", label: s.stat2Label || "Recipes crafted" },
                { val: s.stat3Value || "10k+", label: s.stat3Label || "Happy guests" },
              ].map(({ val, label }) => (
                <div key={label} style={{ padding: "1rem", background: P.charcoal, border: `2px solid ${P.charcoal}`, boxShadow: `3px 3px 0 ${P.red}`, textAlign: "center" }}>
                  <div className="pizza-display-font" style={{ fontSize: "1.8rem", color: P.red, lineHeight: 1 }}>{val}</div>
                  <div className="pizza-body-font" style={{ fontSize: "0.62rem", color: "rgba(255,255,255,0.55)", letterSpacing: "0.06em", marginTop: "0.25rem" }}>{label}</div>
                </div>
              ))}
            </div>

            <button onClick={() => document.querySelector("#menu")?.scrollIntoView({ behavior: "smooth" })}
              className="pizza-btn-shadow pizza-body-font"
              style={{
                background: P.red, color: P.white,
                border: `2px solid ${P.charcoal}`,
                cursor: "pointer", padding: "0.85rem 2rem",
                fontSize: "0.75rem", fontWeight: 700,
                letterSpacing: "0.1em", textTransform: "uppercase",
                display: "inline-flex", alignItems: "center", gap: 8,
              }}>
              View Full Menu <ArrowRight size={14} />
            </button>
          </motion.div>
        </div>
      </div>
      <style>{`
        @media (max-width: 768px) {
          .pizza-about-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
};

// ── Locations section (only shown when 2+ branches exist) ────────────────────
const PizzaLocations = () => {
  const demo = useContext(DemoModeContext);
  const s = useRestaurantSettings();
  const [locations, setLocations] = useState<RestaurantLocation[]>([]);

  useEffect(() => {
    if (demo) return; // no locations in demo mode
    loadLocations(getTenantId()).then(setLocations);
  }, [demo]);

  if (locations.length < 2) return null;

  return (
    <section id="locations" style={{ background: s.locationsBgColor || P.cream, color: s.locationsTextColor || P.charcoal, padding: "6rem 2rem", borderTop: `2px solid ${P.charcoal}` }}>
      <div style={{ maxWidth: 1320, margin: "0 auto" }}>
        <div style={{ marginBottom: "3rem" }}>
          <p className="pizza-body-font" style={{ fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.28em", textTransform: "uppercase", color: P.red, marginBottom: "0.75rem" }}>
            Find Us
          </p>
          <h2 className="pizza-display-font" style={{ fontSize: "clamp(2.4rem, 5vw, 4rem)", color: P.charcoal, lineHeight: 0.92, margin: 0 }}>
            Unsere Standorte
          </h2>
          <h2 className="pizza-display-font" style={{
            fontSize: "clamp(2.4rem, 5vw, 4rem)", lineHeight: 0.92, margin: 0,
            color: "transparent", WebkitTextStroke: `2px ${P.charcoal}`,
          }}>
            Immer in der Nähe
          </h2>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
          gap: "1.5rem",
        }}>
          {locations.map((loc, i) => (
            <motion.div
              key={loc.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: i * 0.07 }}
              style={{
                background: P.white,
                border: `2px solid ${P.charcoal}`,
                padding: "1.75rem",
              }}
              className="pizza-card-shadow"
            >
              {/* Number badge */}
              <div style={{
                width: 40, height: 40, background: P.red,
                border: `2px solid ${P.charcoal}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                marginBottom: "1rem",
                boxShadow: `3px 3px 0 ${P.charcoal}`,
              }}>
                <span className="pizza-display-font" style={{ fontSize: "1.2rem", color: P.white, lineHeight: 1 }}>{i + 1}</span>
              </div>

              {loc.name && (
                <h3 className="pizza-display-font" style={{ fontSize: "1.3rem", color: P.charcoal, marginBottom: "0.5rem", lineHeight: 1.1 }}>
                  {loc.name}
                </h3>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "1.25rem" }}>
                {(loc.street || loc.city) && (
                  <div style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}>
                    <MapPin size={13} style={{ color: P.red, flexShrink: 0, marginTop: 2 }} />
                    <span className="pizza-body-font" style={{ fontSize: "0.82rem", color: P.textLight, lineHeight: 1.5 }}>
                      {loc.street}{loc.city ? `, ${loc.city}` : ""}
                    </span>
                  </div>
                )}
                {loc.phone && (
                  <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
                    <Phone size={13} style={{ color: P.red }} />
                    <a href={`tel:${loc.phone}`} className="pizza-body-font" style={{ fontSize: "0.82rem", color: P.textLight, textDecoration: "none" }}>
                      {loc.phone_display || loc.phone}
                    </a>
                  </div>
                )}
              </div>

              {loc.maps_query && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.maps_query)}`}
                  target="_blank" rel="noopener noreferrer"
                  className="pizza-body-font"
                  style={{
                    display: "inline-flex", alignItems: "center", gap: "0.4rem",
                    fontSize: "0.7rem", fontWeight: 700,
                    letterSpacing: "0.1em", textTransform: "uppercase",
                    color: P.red, textDecoration: "none",
                    borderBottom: `2px solid ${P.red}`,
                    paddingBottom: "1px",
                    transition: "opacity 0.2s",
                  }}
                  onMouseEnter={e => (e.currentTarget.style.opacity = "0.7")}
                  onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
                >
                  Route planen <ArrowRight size={12} />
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
const PizzaFooter = () => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const hours = parsedHours(s.hoursJson);
  const go = (id: string) => document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <footer id="contact" style={{ background: P.charcoal, color: P.white }}>

      {/* Info grid */}
      <div style={{ padding: "4rem 2rem" }}>
        <div style={{ maxWidth: 1320, margin: "0 auto" }}>
          <div className="pizza-footer-grid" style={{
            display: "grid",
            gridTemplateColumns: "2fr 1fr 1fr 1fr",
            gap: "3rem",
            paddingBottom: "3rem",
            borderBottom: "1px solid rgba(255,255,255,0.07)",
          }}>
            {/* Brand */}
            <div>
              <span className="pizza-display-font" style={{ fontSize: "3rem", color: P.red, lineHeight: 1, textShadow: `2px 2px 0 rgba(255,255,255,0.1)`, display: "block", marginBottom: "1rem" }}>
                {s.name || "pizza"}
              </span>
              {s.tagline && (
                <p className="pizza-body-font" style={{ fontSize: "0.82rem", color: "rgba(255,255,255,0.4)", lineHeight: 1.75, maxWidth: 260 }}>{s.tagline}</p>
              )}
              <div style={{ display: "flex", gap: "1rem", marginTop: "1.5rem" }}>
                {s.instagramUrl && (
                  <a href={s.instagramUrl} target="_blank" rel="noopener noreferrer"
                    style={{ color: "rgba(255,255,255,0.4)", transition: "color 0.2s" }}
                    onMouseEnter={e => (e.currentTarget.style.color = P.red)}
                    onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.4)")}
                  ><Instagram size={18} /></a>
                )}
                {s.facebookUrl && (
                  <a href={s.facebookUrl} target="_blank" rel="noopener noreferrer"
                    style={{ color: "rgba(255,255,255,0.4)", transition: "color 0.2s" }}
                    onMouseEnter={e => (e.currentTarget.style.color = P.red)}
                    onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.4)")}
                  ><Facebook size={18} /></a>
                )}
              </div>
            </div>

            {/* Contact */}
            <div>
              <p className="pizza-body-font" style={{ fontSize: "0.6rem", letterSpacing: "0.22em", textTransform: "uppercase", color: "rgba(255,255,255,0.25)", marginBottom: "1.25rem", fontWeight: 700 }}>
                {t("nav.contact") || "Contact"}
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                {(s.street || s.city) && (
                  <div style={{ display: "flex", gap: "0.7rem", alignItems: "flex-start" }}>
                    <MapPin size={13} style={{ color: P.red, flexShrink: 0, marginTop: 2 }} />
                    <span className="pizza-body-font" style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.5)", lineHeight: 1.6 }}>
                      {s.street && <>{s.street}<br /></>}{s.city}
                    </span>
                  </div>
                )}
                {s.phone && (
                  <div style={{ display: "flex", gap: "0.7rem", alignItems: "center" }}>
                    <Phone size={13} style={{ color: P.red }} />
                    <a href={`tel:${s.phone}`} className="pizza-body-font" style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.5)", textDecoration: "none", transition: "color 0.2s" }}
                      onMouseEnter={e => (e.currentTarget.style.color = P.white)}
                      onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.5)")}
                    >{s.phoneDisplay || s.phone}</a>
                  </div>
                )}
                {s.email && (
                  <div style={{ display: "flex", gap: "0.7rem", alignItems: "center" }}>
                    <Mail size={13} style={{ color: P.red }} />
                    <a href={`mailto:${s.email}`} className="pizza-body-font" style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.5)", textDecoration: "none", transition: "color 0.2s" }}
                      onMouseEnter={e => (e.currentTarget.style.color = P.white)}
                      onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.5)")}
                    >{s.email}</a>
                  </div>
                )}
              </div>
            </div>

            {/* Hours */}
            {hours.length > 0 && (
              <div>
                <p className="pizza-body-font" style={{ fontSize: "0.6rem", letterSpacing: "0.22em", textTransform: "uppercase", color: "rgba(255,255,255,0.25)", marginBottom: "1.25rem", fontWeight: 700 }}>
                  {t("contact.hours_title") || "Hours"}
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                  {hours.map((h, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: "1.5rem" }}>
                      <span className="pizza-body-font" style={{ fontSize: "0.76rem", color: "rgba(255,255,255,0.3)" }}>{h.day}</span>
                      <span className="pizza-body-font" style={{ fontSize: "0.76rem", color: "rgba(255,255,255,0.55)" }}>{h.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Nav */}
            <div>
              <p className="pizza-body-font" style={{ fontSize: "0.6rem", letterSpacing: "0.22em", textTransform: "uppercase", color: "rgba(255,255,255,0.25)", marginBottom: "1.25rem", fontWeight: 700 }}>
                {t("nav.title") || "Navigation"}
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                {[
                  { id: "#home",        label: "Home" },

                  { id: "#about",       label: t("nav.about") || "About" },
                  { id: "#menu",        label: t("nav.menu") || "Menu" },
                  { id: "#gallery",     label: t("nav.gallery") || "Gallery" },
                  { id: "#reservation", label: t("hero.reserve") || "Reservation" },
                ].map(({ id, label }) => (
                  <button key={id} onClick={() => go(id)} className="pizza-body-font" style={{
                    background: "none", border: "none", cursor: "pointer",
                    textAlign: "left", padding: 0,
                    fontSize: "0.8rem", color: "rgba(255,255,255,0.4)", transition: "color 0.2s",
                  }}
                  onMouseEnter={e => (e.currentTarget.style.color = P.red)}
                  onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.4)")}
                  >{label}</button>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom bar */}
          <div style={{
            paddingTop: "1.5rem",
            display: "flex", justifyContent: "space-between",
            alignItems: "center", flexWrap: "wrap", gap: "0.75rem",
          }}>
            <p className="pizza-body-font" style={{ fontSize: "0.68rem", color: "rgba(255,255,255,0.2)", margin: 0 }}>
              {s.footerCopyright || `© ${new Date().getFullYear()} ${s.name || "Pizza"}. ${t("contact.rights") || "All rights reserved."}`}
            </p>
            <div style={{ display: "flex", gap: "1.5rem" }}>
              {[
                { to: "/impressum",   label: t("contact.imprint")  || "Impressum" },
                { to: "/datenschutz", label: t("contact.privacy")  || "Datenschutz" },
              ].map(({ to, label }) => (
                <Link key={to} to={to} className="pizza-body-font" style={{ fontSize: "0.68rem", color: "rgba(255,255,255,0.2)", textDecoration: "none", transition: "color 0.2s" }}
                  onMouseEnter={e => (e.currentTarget.style.color = "rgba(255,255,255,0.55)")}
                  onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.2)")}
                >{label}</Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

// ── Rating widget with Pizza styling ─────────────────────────────────────────
const PizzaRatingWidget = () => {
  useEffect(() => {
    // Apply inline styles directly to the FAB element — no global CSS
    const timer = setTimeout(() => {
      const fab = document.querySelector<HTMLButtonElement>("button.fixed.bottom-6.right-6");
      if (!fab) return;
      fab.dataset.pizzaFab = "1";
      fab.style.setProperty("background-color", P.red);
      fab.style.setProperty("color", P.white);
      fab.style.setProperty("border", `2px solid ${P.charcoal}`);
      fab.style.setProperty("border-radius", "0");
      fab.style.setProperty("box-shadow", `4px 4px 0 ${P.charcoal}`);
      fab.style.setProperty("font-weight", "700");
      fab.style.setProperty("letter-spacing", "0.06em");
      fab.style.setProperty("text-transform", "uppercase");
      fab.style.setProperty("font-size", "0.7rem");
    }, 50);

    return () => {
      clearTimeout(timer);
      // Remove inline styles on unmount so other templates get their own styling
      const fab = document.querySelector<HTMLButtonElement>("button[data-pizza-fab='1']");
      if (!fab) return;
      delete fab.dataset.pizzaFab;
      ["background-color","color","border","border-radius",
       "box-shadow","font-weight","letter-spacing","text-transform","font-size"]
        .forEach(p => fab.style.removeProperty(p));
    };
  }, []);
  return <RatingWidget />;
};

// ── Section order helpers ─────────────────────────────────────────────────────
const PIZZA_SECTION_DEFS = [
  { key: "about" },
  { key: "menu" },
  { key: "testimonials" },
  { key: "gallery" },
  { key: "blog" },
  { key: "career" },
  { key: "reservation" },
  { key: "marquee" },
  { key: "stats" },
  { key: "locations" },
  { key: "faq" },
];

function getPizzaSectionOrder(json: string): string[] {
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as string[];
  } catch { /* fall through */ }
  return PIZZA_SECTION_DEFS.map((d) => d.key);
}

// ── Main Layout ───────────────────────────────────────────────────────────────
export function PizzaLayout({ demo = false }: { demo?: boolean }) {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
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

  const sectionOrder = getPizzaSectionOrder(s.sectionOrder);

  const renderSection = (key: string) => {
    switch (key) {
      case "about":
        return <PizzaAbout key="about" />;
      case "menu":
        return <PizzaMenuCarousel key="menu" />;
      case "testimonials":
        return <PizzaTestimonials key="testimonials" />;
      case "gallery":
        return (
          <PizzaSection key="gallery" id="gallery" eyebrow="Gallery" title="Behind the" titleOutline="Oven Door" bg={P.creamDark} color={P.charcoal}>
            <GallerySection />
          </PizzaSection>
        );
      case "blog":
        return s.showBlogSection ? (
          <PizzaSection key="blog" id="blog" eyebrow="News" title="What's" titleOutline="Cooking" bg={P.cream} color={P.charcoal}>
            <BlogSection />
          </PizzaSection>
        ) : null;
      case "career":
        return careerVisible ? (
          <PizzaSection key="career" id="karriere" eyebrow="Join the Team" title="We're" titleOutline="Hiring" bg={P.charcoal} color={P.white}>
            <CareerSection />
          </PizzaSection>
        ) : null;
      case "reservation":
        return reservationVisible ? (
          <PizzaSection key="reservation" id="reservation" eyebrow="Reservierung" title="Book Your" titleOutline="Table" bg={P.cream} color={P.charcoal}>
            <ReservationSection demo={demo} />
          </PizzaSection>
        ) : null;
      case "marquee":
        return marqueeVisible ? <PizzaMarquee key="marquee" /> : null;
      case "stats":
        return statsVisible ? (
          <section key="stats" style={{ background: P.charcoal, padding: "4rem 2rem", color: P.white }}>
            <div style={{ maxWidth: 1280, margin: "0 auto" }}>
              {(() => {
                try {
                  const stats = [
                    { value: s.stat1Value, label: s.stat1Label },
                    { value: s.stat2Value, label: s.stat2Label },
                    { value: s.stat3Value, label: s.stat3Label },
                  ].filter(st => st.value.trim());
                  return stats.length > 0 ? (
                    <div style={{ display: "flex", gap: "2rem", flexWrap: "wrap", alignItems: "center", justifyContent: "center" }}>
                      {stats.map((stat, i) => (
                        <div key={i} style={{ textAlign: "center" }}>
                          <div style={{ fontSize: "2rem", fontWeight: 700, color: P.red, marginBottom: "0.5rem" }}>{stat.value}</div>
                          <div style={{ fontSize: "0.85rem", color: "rgba(255,255,255,0.7)", textTransform: "uppercase", letterSpacing: "0.1em" }}>{stat.label}</div>
                        </div>
                      ))}
                    </div>
                  ) : null;
                } catch {
                  return null;
                }
              })()}
            </div>
          </section>
        ) : null;
      case "locations":
        return locationsVisible && locations.length > 0 ? (
          <section key="locations" style={{ background: P.creamDark, padding: "4rem 2rem", color: P.charcoal }}>
            <div style={{ maxWidth: 1280, margin: "0 auto" }}>
              <h2 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "2rem", fontFamily: "'Bebas Neue', sans-serif", color: P.charcoal, letterSpacing: "0.02em" }}>OUR LOCATIONS</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "2rem" }}>
                {locations.map(loc => (
                  <div key={loc.id} style={{ border: `2px solid ${P.charcoal}`, borderRadius: "0", padding: "1.5rem", background: P.cream, boxShadow: `4px 4px 0px ${P.charcoal}` }}>
                    {loc.name && <h3 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: "0.5rem", fontFamily: "'Bebas Neue', sans-serif", color: P.charcoal }}>{loc.name}</h3>}
                    {loc.street && <p style={{ fontSize: "0.9rem", color: P.textLight }}>{loc.street}</p>}
                    {loc.city && <p style={{ fontSize: "0.9rem", color: P.textLight }}>{loc.city}</p>}
                    {loc.phone && <p style={{ fontSize: "0.9rem", marginTop: "0.5rem" }}><a href={`tel:${loc.phone}`} style={{ color: P.red, textDecoration: "none", fontWeight: 600 }}>{loc.phone_display || loc.phone}</a></p>}
                    {loc.maps_query && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.maps_query)}`} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: "1rem", color: P.red, textDecoration: "none", fontSize: "0.85rem", fontWeight: 600 }}>VIEW ON GOOGLE MAPS</a>}
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null;
      case "faq":
        return faqVisible ? (
          <section key="faq" style={{ background: P.charcoal, padding: "4rem 2rem", color: P.white }}>
            <div style={{ maxWidth: 1280, margin: "0 auto" }}>
              <h2 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "2rem", fontFamily: "'Bebas Neue', sans-serif", color: P.white, letterSpacing: "0.02em" }}>FAQ</h2>
              <div style={{ display: "grid", gap: "1rem" }}>
                {(() => {
                  try {
                    const faq = JSON.parse(s.faqJson || "[]");
                    return Array.isArray(faq) ? faq.map((item: { question: string; answer: string }, idx: number) => (
                      <div key={idx} style={{ border: `2px solid ${P.red}`, borderRadius: "0", padding: "1.5rem", background: P.charcoalMd, boxShadow: `4px 4px 0px ${P.red}` }}>
                        <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.75rem", fontFamily: "'Bebas Neue', sans-serif", color: P.red, letterSpacing: "0.02em" }}>{item.question}</h3>
                        <p style={{ fontSize: "0.9rem", color: "rgba(255,255,255,0.7)", lineHeight: 1.6 }}>{item.answer}</p>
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
      <div data-pizza-root="1" style={{ background: P.charcoal }}>
        <PizzaStyleInjector />
        <PizzaNav />

        <PizzaHero />
        <PizzaMarquee />
        {sectionOrder.map((key) => renderSection(key))}
        <PizzaHours />

        <PizzaLocations />
        <PizzaFooter />
        <PizzaRatingWidget />

        {/* WhatsApp FAB */}
        {s.whatsappUrl && (
          <a
            href={s.whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"
            style={{
              position: "fixed", right: "1.5rem", bottom: "6rem", zIndex: 60,
              width: 52, height: 52, borderRadius: "50%",
              background: "#25D366", border: `2px solid ${P.charcoal}`,
              boxShadow: `3px 3px 0 ${P.charcoal}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "transform 0.2s",
            }}
            onMouseEnter={e => (e.currentTarget.style.transform = "scale(1.08)")}
            onMouseLeave={e => (e.currentTarget.style.transform = "scale(1)")}
          >
            <svg viewBox="0 0 32 32" width="26" height="26" fill="white" xmlns="http://www.w3.org/2000/svg">
              <path d="M16 3C8.82 3 3 8.82 3 16c0 2.33.63 4.53 1.73 6.43L3 29l6.72-1.7A13 13 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3zm0 23.6a10.6 10.6 0 0 1-5.4-1.48l-.38-.23-3.99 1.01 1.04-3.88-.25-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.92c-.32-.16-1.88-.93-2.17-1.03-.29-.11-.5-.16-.71.16-.21.32-.81 1.03-1 1.24-.18.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.77-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.55.16-.18.21-.32.32-.53.11-.21.05-.4-.03-.55-.08-.16-.71-1.71-.97-2.34-.26-.61-.52-.53-.71-.54h-.6c-.21 0-.55.08-.84.4-.29.32-1.1 1.07-1.1 2.62 0 1.54 1.12 3.03 1.28 3.24.16.21 2.2 3.36 5.33 4.72.75.32 1.33.51 1.78.65.75.24 1.43.21 1.97.13.6-.09 1.88-.77 2.14-1.51.27-.74.27-1.38.19-1.51-.08-.13-.29-.21-.61-.37z" />
            </svg>
          </a>
        )}
      </div>
    </DemoModeContext.Provider>
  );
}
