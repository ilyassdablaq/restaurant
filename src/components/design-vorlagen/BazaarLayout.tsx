import { useState, useEffect, useContext, useRef } from "react";
import { MapPin, Phone, Mail, Instagram, Facebook, AlignJustify, X, Leaf, Vegan, Flame, ArrowRight, Snowflake, Coffee as CoffeeHot, Wheat, Droplets, Heart, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings, parsedHours, DemoModeContext } from "@/hooks/useRestaurantSettings";
import { useHeroImages } from "@/hooks/useHeroImages";
import { useTranslations, getTranslation, type SupportedLang } from "@/hooks/useTranslations";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { getTenantId } from "@/hooks/useTenant";
import { loadLocations, type RestaurantLocation } from "@/hooks/useRestaurantLocations";
import { defaultMenuData, ALL_MENU_TAGS, type MenuTag } from "@/config/restaurant";
import CareerSection from "../CareerSection";
import BlogSection from "../BlogSection";
import GallerySection from "../GallerySection";
import ReservationSection from "../ReservationSection";
import RatingWidget from "../RatingWidget";
import { MarqueeBand } from "@/components/MarqueeBand";
import { StatCards } from "@/components/StatCards";
import TestimonialsSection, { type TestimonialVariant } from "@/components/TestimonialsSection";

// ── Demo image ────────────────────────────────────────────────────────────────
const DEMO_HERO = "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1600&q=80&auto=format&fit=crop";

// ── Orientalische Ornamente ───────────────────────────────────────────────────

// Islamisches 8-Stern-Bordürenmuster — wiederholt sich horizontal
let _borderIdCounter = 0;
const GeometricBorder = ({ color = "currentColor", opacity = 0.22 }: { color?: string; opacity?: number }) => {
  const id = `sb-${++_borderIdCounter}`;
  return (
    <svg width="100%" height="20" viewBox="0 0 200 20" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <pattern id={id} x="0" y="0" width="40" height="20" patternUnits="userSpaceOnUse">
          <line x1="0" y1="10" x2="40" y2="10" stroke={color} strokeWidth="0.6" opacity={opacity * 0.5}/>
          <polygon
            points="20,3 21.8,8.5 27.6,8.5 23,12 24.8,17.5 20,14 15.2,17.5 17,12 12.4,8.5 18.2,8.5"
            fill={color} opacity={opacity}
          />
          <circle cx="5"  cy="10" r="1.2" fill={color} opacity={opacity * 0.6}/>
          <circle cx="35" cy="10" r="1.2" fill={color} opacity={opacity * 0.6}/>
        </pattern>
      </defs>
      <rect width="100%" height="20" fill={`url(#${id})`}/>
    </svg>
  );
};

// Aufwändiger Mitteltrenner mit Arabeske-Medaillon
const StarDivider = ({ color = "currentColor" }: { color?: string }) => (
  <div style={{ display: "flex", alignItems: "center", gap: "1rem", margin: "1.25rem 0" }}>
    {/* Left arabesque chain */}
    <svg height="14" style={{ flex: 1 }} viewBox="0 0 200 14" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id="chain-l" x="0" y="0" width="28" height="14" patternUnits="userSpaceOnUse">
          <line x1="0" y1="7" x2="28" y2="7" stroke={color} strokeWidth="0.5" opacity="0.25"/>
          <polygon points="14,3 17,7 14,11 11,7" fill="none" stroke={color} strokeWidth="0.7" opacity="0.45"/>
          <circle cx="14" cy="7" r="1" fill={color} opacity="0.35"/>
        </pattern>
      </defs>
      <rect width="100%" height="14" fill={`url(#chain-l)`}/>
    </svg>
    {/* Central 8-pointed star medallion */}
    <svg width="32" height="32" viewBox="0 0 32 32" style={{ flexShrink: 0 }}>
      <circle cx="16" cy="16" r="14" fill="none" stroke={color} strokeWidth="0.7" opacity="0.35"/>
      <circle cx="16" cy="16" r="10" fill="none" stroke={color} strokeWidth="0.5" opacity="0.25"/>
      <g transform="translate(16,16)" opacity="0.7" fill={color}>
        <polygon points="0,-9 2,-2 9,0 2,2 0,9 -2,2 -9,0 -2,-2"/>
        <polygon points="0,-9 2,-2 9,0 2,2 0,9 -2,2 -9,0 -2,-2" transform="rotate(22.5)" opacity="0.5"/>
        <circle cx="0" cy="0" r="2" fill={color}/>
      </g>
    </svg>
    {/* Right arabesque chain */}
    <svg height="14" style={{ flex: 1 }} viewBox="0 0 200 14" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id="chain-r" x="0" y="0" width="28" height="14" patternUnits="userSpaceOnUse">
          <line x1="0" y1="7" x2="28" y2="7" stroke={color} strokeWidth="0.5" opacity="0.25"/>
          <polygon points="14,3 17,7 14,11 11,7" fill="none" stroke={color} strokeWidth="0.7" opacity="0.45"/>
          <circle cx="14" cy="7" r="1" fill={color} opacity="0.35"/>
        </pattern>
      </defs>
      <rect width="100%" height="14" fill={`url(#chain-r)`}/>
    </svg>
  </div>
);

// Arabisches Halbmedaillon für Sektions-Eyebrows
const ArabesqueEyebrow = ({ label, color }: { label: string; color: string }) => (
  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.25rem" }}>
    <svg width="24" height="24" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <g transform="translate(12,12)" fill={color} opacity="0.7">
        <polygon points="0,-10 2.2,-2.2 10,0 2.2,2.2 0,10 -2.2,2.2 -10,0 -2.2,-2.2"/>
        <circle cx="0" cy="0" r="2.5"/>
      </g>
    </svg>
    <span style={{ fontSize: "0.58rem", letterSpacing: "0.36em", textTransform: "uppercase", color }}>{label}</span>
    <svg width="24" height="24" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <g transform="translate(12,12)" fill={color} opacity="0.7">
        <polygon points="0,-10 2.2,-2.2 10,0 2.2,2.2 0,10 -2.2,2.2 -10,0 -2.2,-2.2"/>
        <circle cx="0" cy="0" r="2.5"/>
      </g>
    </svg>
  </div>
);

// ── Colour palette ────────────────────────────────────────────────────────────
function useBazaarColors(bgHex: string, accentHex: string) {
  const bg = bgHex || "#1a0e00";
  const accent = accentHex || "#c9843a";
  const dark = bg === "#1a0e00" || parseInt(bg.replace("#","").slice(0,2),16) < 80;
  return {
    bg,
    accent,
    text:      dark ? "#f5e6c8"             : "#1a0e00",
    textMuted: dark ? "rgba(245,230,200,.6)" : "rgba(26,14,0,.55)",
    textFaint: dark ? "rgba(245,230,200,.3)" : "rgba(26,14,0,.3)",
    border:    dark ? "rgba(201,132,58,.18)" : "rgba(201,132,58,.25)",
    cardBg:    dark ? "rgba(255,255,255,.04)": "#fff8f0",
    sectionAlt:dark ? "#0f0800"             : "#fff0db",
    footerBg:  "#0f0800",
    gold:      "#c9843a",
  };
}

// ── Menu data ─────────────────────────────────────────────────────────────────
type MenuItem = { name: string; description: string; price: string; tags?: MenuTag[]; image_url?: string };
type MenuCategory = { id: string; label: string; items: MenuItem[] };

async function fetchMenuData(restaurantId?: string | null): Promise<MenuCategory[] | null> {
  if (!hasSupabaseConfig || !supabase || !restaurantId) return null;
  const { data: cats } = await supabase.from("menu_categories").select("id,label,sort_order").eq("restaurant_id", restaurantId).order("sort_order");
  if (!cats?.length) return null;
  const { data: items } = await supabase.from("menu_items").select("category_id,name,description,price,tags,image_url,sort_order").eq("restaurant_id", restaurantId).eq("active", true).order("sort_order");
  if (!items) return null;
  const VALID: Set<MenuTag> = new Set(ALL_MENU_TAGS.map(td => td.key));
  return cats.map((c) => ({
    id: c.id, label: c.label,
    items: items.filter((i) => i.category_id === c.id).map((i) => ({
      name: i.name, description: i.description, price: i.price,
      tags: i.tags?.filter((t): t is MenuTag => VALID.has(t as MenuTag)),
      image_url: i.image_url,
    })),
  }));
}

// ── Demo menu with placeholder food images ────────────────────────────────────
const DEMO_FOOD_IMAGES = [
  // Mezze & Arabische Vorspeisen
  "https://images.unsplash.com/photo-1542528180-1c2803fa048c?w=400&q=70&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&q=70&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&q=70&auto=format&fit=crop",
  // Tajine & Grill
  "https://images.unsplash.com/photo-1547592180-85f173990554?w=400&q=70&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1574484284002-952d92456975?w=400&q=70&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&q=70&auto=format&fit=crop",
  // Desserts & Getränke
  "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400&q=70&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=70&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&q=70&auto=format&fit=crop",
];

const DEMO_MENU: MenuCategory[] = defaultMenuData.slice(0,3).map((cat, ci) => ({
  id: cat.id, label: cat.label,
  items: cat.items.slice(0,6).map((item, ii) => ({
    ...item,
    image_url: DEMO_FOOD_IMAGES[(ci * 3 + ii) % DEMO_FOOD_IMAGES.length],
  })),
}));

// ── Nav ───────────────────────────────────────────────────────────────────────
const BazaarNav = ({ overlayMode = false }: { overlayMode?: boolean }) => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const C = useBazaarColors(s.bgColor, s.accentColor);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  const go = (id: string) => { setOpen(false); document.querySelector(id)?.scrollIntoView({ behavior: "smooth" }); };
  const isOverlay = overlayMode && !scrolled && !open;

  const links = [
    { id: "#about",       label: t("nav.about")   || "Über uns" },
    { id: "#menu",        label: t("nav.menu")    || "Speisekarte" },
    { id: "#gallery",     label: t("nav.gallery") || "Galerie" },
    ...(s.showBlogSection ? [{ id: "#blog", label: t("nav.news") || "News" }] : []),
    ...(s.careerVisible !== "false" ? [{ id: "#karriere", label: t("nav.career") || "Karriere" }] : []),
    { id: "#contact",     label: t("nav.contact") || "Kontakt" },
  ];

  return (
    <>
      <header style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 50,
        background: isOverlay ? "transparent" : C.bg,
        borderBottom: isOverlay ? "none" : `1px solid ${C.border}`,
        transition: "background .35s, border-color .35s",
      }}>
        {/* Top ornament line */}
        {!isOverlay && <GeometricBorder color={C.gold} opacity={0.35} />}

        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 2rem", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* Logo */}
          <button onClick={() => go("#home")} style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}>
            <span style={{
              fontFamily: "var(--font-serif)", fontSize: "1.1rem", fontWeight: 700,
              letterSpacing: "0.1em", textTransform: "uppercase",
              color: isOverlay ? "#f5e6c8" : C.text,
              textShadow: isOverlay ? "0 1px 6px rgba(0,0,0,.5)" : "none",
              transition: "color .3s",
            }}>{s.name || "Restaurant"}</span>
          </button>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-6">
            {links.map(({ id, label }) => (
              <button key={id} onClick={() => go(id)} style={{
                background: "none", border: "none", cursor: "pointer",
                fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase",
                color: isOverlay ? "rgba(245,230,200,.8)" : C.textMuted,
                padding: 0, transition: "color .2s",
              }}
              onMouseEnter={e => (e.currentTarget.style.color = C.gold)}
              onMouseLeave={e => (e.currentTarget.style.color = isOverlay ? "rgba(245,230,200,.8)" : C.textMuted)}
              >{label}</button>
            ))}
          </nav>

          <button onClick={() => go("#reservation")} className="hidden md:flex items-center gap-2" style={{
            background: C.gold, color: "#1a0e00",
            border: "none", cursor: "pointer",
            fontSize: "0.65rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 700,
            padding: "0.5rem 1.4rem",
          }}>
            {t("hero.reserve") || "Reservieren"} <ArrowRight size={11} />
          </button>

          <button onClick={() => setOpen(!open)} className="md:hidden" style={{ background: "none", border: "none", cursor: "pointer", color: isOverlay ? "#f5e6c8" : C.text, padding: 4 }}>
            {open ? <X size={22} /> : <AlignJustify size={22} />}
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {open && (
        <div style={{
          position: "fixed", top: 64, left: 0, right: 0, bottom: 0, zIndex: 49,
          background: C.bg, overflowY: "auto",
          display: "flex", flexDirection: "column",
          padding: "0.5rem 2rem 2rem",
          borderTop: `1px solid ${C.border}`,
        }}>
          {links.map(({ id, label }) => (
            <button key={id} onClick={() => go(id)} style={{
              display: "block", width: "100%", textAlign: "left",
              background: "none", border: "none", cursor: "pointer",
              padding: "0.9rem 0", borderBottom: `1px solid ${C.border}`,
              fontSize: "0.75rem", letterSpacing: "0.14em", textTransform: "uppercase", color: C.text,
            }}>{label}</button>
          ))}
          <button onClick={() => go("#reservation")} style={{
            marginTop: "1.5rem", display: "block", width: "100%", textAlign: "center",
            background: C.gold, color: "#1a0e00", border: "none", cursor: "pointer",
            padding: "0.9rem", fontSize: "0.7rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 700,
          }}>{t("hero.reserve") || "Reservieren"}</button>
        </div>
      )}
    </>
  );
};

// ── Hero — Splitscreen: left photo | right dark panel ────────────────────────
const BazaarHero = () => {
  const s = useRestaurantSettings();
  const { images: heroImages } = useHeroImages();
  const { t } = useTranslation();
  const demo = useContext(DemoModeContext);
  const C = useBazaarColors(s.bgColor, s.accentColor);

  const heroImg = heroImages[0]?.url || s.heroImageUrl || (demo ? DEMO_HERO : "");
  const go = (id: string) => document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <section id="home" style={{ display: "flex", minHeight: "100svh", paddingTop: 64 }}>

      {/* ── Left: photo ── */}
      <div className="hidden md:block" style={{ position: "relative", flex: "0 0 55%", overflow: "hidden" }}>
        {heroImg ? (
          <img src={heroImg} alt={s.name} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg, #2a1500 0%, #1a0e00 100%)",
            backgroundImage: "radial-gradient(circle at 1px 1px, rgba(201,132,58,.15) 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }} />
        )}
        {/* Right-side vignette so text panel blends */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to right, transparent 60%, #0f0800 100%)" }} />
        {/* Ornament corners */}
        <div style={{ position: "absolute", top: 24, left: 24, width: 40, height: 40, borderTop: `2px solid ${C.gold}`, borderLeft: `2px solid ${C.gold}`, opacity: 0.7 }} />
        <div style={{ position: "absolute", bottom: 24, left: 24, width: 40, height: 40, borderBottom: `2px solid ${C.gold}`, borderLeft: `2px solid ${C.gold}`, opacity: 0.7 }} />
      </div>

      {/* ── Right: dark content panel ── */}
      <div style={{
        flex: 1, background: "#0f0800",
        display: "flex", flexDirection: "column", justifyContent: "center",
        padding: "4rem 3rem 4rem 4rem",
        position: "relative", overflow: "hidden",
      }}>
        {/* Dot pattern background */}
        <div style={{ position: "absolute", inset: 0, opacity: 0.07,
          backgroundImage: "radial-gradient(circle at 1px 1px, #c9843a 1px, transparent 0)",
          backgroundSize: "20px 20px",
        }} />
        {/* 5-eckige Sterne in den Ecken — nur Mobile */}
        {[
          { top: 20,    left: 20,   bottom: "auto", right: "auto" },
          { top: 20,    right: 20,  bottom: "auto", left: "auto"  },
          { bottom: 20, left: 20,   top: "auto",    right: "auto" },
          { bottom: 20, right: 20,  top: "auto",    left: "auto"  },
        ].map((pos, i) => (
          <svg key={i} className="md:hidden" width="28" height="28" viewBox="0 0 20 20"
            style={{ position: "absolute", ...pos, opacity: 0.55 }}
            fill={C.gold}>
            <path d="M10 1l2.39 7.26H20l-6.18 4.49 2.36 7.26L10 15.52l-6.18 4.49 2.36-7.26L0 8.26h7.61z"/>
          </svg>
        ))}
        {/* Vertical gold line accent — Desktop */}
        <div className="hidden md:block" style={{ position: "absolute", left: 0, top: "15%", bottom: "15%", width: 2, background: `linear-gradient(to bottom, transparent, ${C.gold}, transparent)` }} />

        <div style={{ position: "relative", zIndex: 1, maxWidth: 480 }}>
          {/* Arabic-style ornament */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "2rem" }}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill={C.gold} opacity={0.8}>
              <path d="M10 1l2.39 7.26H20l-6.18 4.49 2.36 7.26L10 15.52l-6.18 4.49 2.36-7.26L0 8.26h7.61z"/>
            </svg>
            <span style={{ fontSize: "0.58rem", letterSpacing: "0.38em", textTransform: "uppercase", color: C.gold }}>
              {s.tagline || "Authentic · Traditional · Refined"}
            </span>
            <svg width="18" height="18" viewBox="0 0 20 20" fill={C.gold} opacity={0.8}>
              <path d="M10 1l2.39 7.26H20l-6.18 4.49 2.36 7.26L10 15.52l-6.18 4.49 2.36-7.26L0 8.26h7.61z"/>
            </svg>
          </div>

          {/* Restaurant name */}
          <h1 style={{
            fontFamily: "var(--font-serif)",
            fontSize: "clamp(2.8rem, 5vw, 5rem)",
            fontWeight: 700, lineHeight: 1.0,
            letterSpacing: "-0.02em", color: "#f5e6c8",
            margin: "0 0 1.5rem",
          }}>{s.name || "Restaurant"}</h1>

          {/* Gold divider with star */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.5rem" }}>
            <div style={{ flex: 1, height: 1, background: `linear-gradient(to right, ${C.gold}88, transparent)` }} />
            <svg width="12" height="12" viewBox="0 0 20 20" fill={C.gold} opacity={0.6}>
              <path d="M10 1l2.39 7.26H20l-6.18 4.49 2.36 7.26L10 15.52l-6.18 4.49 2.36-7.26L0 8.26h7.61z"/>
            </svg>
            <div style={{ flex: 1, height: 1, background: `linear-gradient(to left, ${C.gold}88, transparent)` }} />
          </div>

          {/* Description */}
          <p style={{ fontSize: "0.95rem", color: "rgba(245,230,200,.6)", lineHeight: 1.85, marginBottom: "2.5rem" }}>
            {s.heroDescription || t("hero.description") || "Erleben Sie authentische Aromen in einem unvergesslichen Ambiente voller Wärme und Tradition."}
          </p>

          {/* Address */}
          {(s.street || s.city) && (
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "2.5rem" }}>
              <div style={{ width: 1, height: 28, background: `${C.gold}55` }} />
              <div>
                {s.street && <p style={{ fontSize: "0.7rem", color: "rgba(245,230,200,.45)", letterSpacing: "0.06em", margin: 0 }}>{s.street}</p>}
                {s.city   && <p style={{ fontSize: "0.7rem", color: "rgba(245,230,200,.45)", letterSpacing: "0.06em", margin: 0 }}>{s.city}</p>}
              </div>
            </div>
          )}

          {/* CTAs */}
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
            <button onClick={() => go("#reservation")} style={{
              background: C.gold, color: "#1a0e00",
              border: "none", cursor: "pointer",
              fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 700,
              padding: "0.9rem 2.2rem", display: "flex", alignItems: "center", gap: 8,
            }}>{t("hero.reserve") || "Tisch reservieren"} <ArrowRight size={13} /></button>
            <button onClick={() => go("#menu")} style={{
              background: "transparent", color: "#f5e6c8",
              border: `1px solid rgba(201,132,58,.4)`, cursor: "pointer",
              fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase",
              padding: "0.9rem 2.2rem",
            }}>{t("nav.menu") || "Speisekarte"}</button>
          </div>
        </div>

        {/* Mobile: show image as bg if available */}
        {heroImg && (
          <div className="md:hidden" style={{ position: "absolute", inset: 0, zIndex: 0 }}>
            <img src={heroImg} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.15 }} />
          </div>
        )}
      </div>
    </section>
  );
};

// ── About ─────────────────────────────────────────────────────────────────────
const BazaarAbout = () => {
  const s = useRestaurantSettings();
  const { t, i18n } = useTranslation();
  const { translations } = useTranslations();
  const lang = i18n.language.split("-")[0] as SupportedLang;
  const C = useBazaarColors(s.bgColor, s.accentColor);

  const tr = (key: string) => getTranslation(translations, "about", "about", key, lang);
  const title = tr("title") || s.aboutTitle || t("about.tradition") || "Unsere Geschichte";
  const text  = tr("description") || s.aboutDescription || t("about.description") || "";

  return (
    <section id="about" style={{ background: C.bg, padding: "7rem 2.5rem", position: "relative", overflow: "hidden" }}>
      {/* Islamic star tiling background */}
      <div style={{ position: "absolute", inset: 0, opacity: 0.04, pointerEvents: "none" }}>
        <svg width="100%" height="100%">
          <defs>
            <pattern id="islamic-tile" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
              <g transform="translate(30,30)" fill="none" stroke="#c9843a" strokeWidth="0.8">
                <polygon points="0,-28 7.3,-7.3 28,0 7.3,7.3 0,28 -7.3,7.3 -28,0 -7.3,-7.3"/>
                <polygon points="0,-28 7.3,-7.3 28,0 7.3,7.3 0,28 -7.3,7.3 -28,0 -7.3,-7.3" transform="rotate(22.5)" opacity="0.5"/>
                <circle cx="0" cy="0" r="4"/>
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#islamic-tile)"/>
        </svg>
      </div>
      <GeometricBorder color={C.gold} opacity={0.35} />
      <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          {/* Image */}
          <div style={{ position: "relative" }}>
            <img
              src={s.about1Url || s.about2Url || "https://images.unsplash.com/photo-1547592180-85f173990554?w=800&q=80&auto=format&fit=crop"}
              alt=""
              style={{ width: "100%", aspectRatio: "4/5", objectFit: "cover" }}
              loading="lazy" decoding="async"
            />
            {/* Gold corner ornaments */}
            <div style={{ position: "absolute", top: -8, left: -8, width: 32, height: 32, borderTop: `2px solid ${C.gold}`, borderLeft: `2px solid ${C.gold}` }} />
            <div style={{ position: "absolute", bottom: -8, right: -8, width: 32, height: 32, borderBottom: `2px solid ${C.gold}`, borderRight: `2px solid ${C.gold}` }} />
            {s.about2Url && (
              <img src={s.about2Url} alt="" style={{ position: "absolute", bottom: "-2rem", right: "-2rem", width: "45%", aspectRatio: "1/1", objectFit: "cover", border: `3px solid ${C.sectionAlt}` }} loading="lazy" decoding="async" />
            )}
          </div>

          {/* Text */}
          <div>
            <ArabesqueEyebrow label={t("nav.about") || "Über uns"} color={C.gold} />
            <h2 style={{
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(2rem, 4vw, 3.2rem)",
              fontWeight: 700, lineHeight: 1.1, letterSpacing: "-0.02em",
              color: C.text, marginBottom: "1.5rem",
            }}>{title}</h2>
            <StarDivider color={C.gold} />
            {text && (
              <p style={{ fontSize: "1rem", lineHeight: 1.9, color: C.textMuted, marginTop: "1rem", marginBottom: "2rem" }}>{text}</p>
            )}
            <StatCards s={s} accentColor={C.gold} gap="1.5rem" />
          </div>
        </div>
      </div>
      <div style={{ marginTop: "3rem" }}><GeometricBorder color={C.gold} opacity={0.3} /></div>
    </section>
  );
};

// ── E-Commerce Menu ───────────────────────────────────────────────────────────
const BazaarMenu = () => {
  const s = useRestaurantSettings();
  const { t, i18n } = useTranslation();
  const { translations } = useTranslations();
  const demo = useContext(DemoModeContext);
  const lang = i18n.language.split("-")[0] as SupportedLang;
  const C = useBazaarColors(s.bgColor, s.accentColor);

  const [menuData, setMenuData] = useState<MenuCategory[]>([]);
  const [activeTab, setActiveTab] = useState("");

  useEffect(() => {
    if (demo) { setMenuData(DEMO_MENU); setActiveTab(DEMO_MENU[0]?.id ?? ""); return; }
    const rid = getTenantId();
    fetchMenuData(rid).then((data) => {
      const d = data ?? (defaultMenuData as MenuCategory[]);
      setMenuData(d);
      setActiveTab(d[0]?.id ?? "");
    });
  }, [demo]);

  const activeCategory = menuData.find(c => c.id === activeTab) ?? menuData[0];

  const tagIcons: Record<MenuTag, { icon: React.ElementType; label: string; color: string }> = {
    v:            { icon: Leaf,      label: t("menu.tag_v",            { defaultValue: "Vegetarisch" }), color: C.gold },
    vg:           { icon: Vegan,     label: t("menu.tag_vg",           { defaultValue: "Vegan" }),       color: C.gold },
    halal:        { icon: Droplets,  label: t("menu.tag_halal",        { defaultValue: "Halal" }),       color: C.gold },
    gluten_free:  { icon: Wheat,     label: t("menu.tag_gluten_free",  { defaultValue: "Glutenfrei" }), color: C.gold },
    lactose_free: { icon: Droplets,  label: t("menu.tag_lactose_free", { defaultValue: "Laktosefrei" }),color: C.gold },
    sugar_free:   { icon: Sparkles,  label: t("menu.tag_sugar_free",   { defaultValue: "Zuckerfrei" }), color: C.gold },
    spicy:        { icon: Flame,     label: t("menu.tag_spicy",        { defaultValue: "Scharf" }),      color: "#e05c2a" },
    hot:          { icon: CoffeeHot, label: t("menu.tag_hot",          { defaultValue: "Heiß" }),        color: "#e07a2b" },
    cold:         { icon: Snowflake, label: t("menu.tag_cold",         { defaultValue: "Kalt" }),        color: "#6ab4d8" },
    iced:         { icon: Snowflake, label: t("menu.tag_iced",         { defaultValue: "Eiskalt" }),     color: "#7ec8e3" },
    new:          { icon: Sparkles,  label: t("menu.tag_new",          { defaultValue: "Neu" }),          color: C.gold },
    popular:      { icon: Heart,     label: t("menu.tag_popular",      { defaultValue: "Beliebt" }),     color: "#e05a7a" },
  };
  const visibleTagKeys: Set<MenuTag> = (() => {
    try {
      const p = JSON.parse(s.visibleTags || "[]");
      return new Set(Array.isArray(p) && p.length > 0 ? p as MenuTag[] : ALL_MENU_TAGS.map(td => td.key));
    } catch { return new Set(ALL_MENU_TAGS.map(td => td.key)); }
  })();

  return (
    <section id="menu" style={{ background: C.bg, padding: "7rem 2.5rem" }}>
      <GeometricBorder color={C.gold} opacity={0.3} />
      <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "3.5rem" }}>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <ArabesqueEyebrow label={t("nav.menu") || "Speisekarte"} color={C.gold} />
          </div>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(2.2rem, 4vw, 3.5rem)", fontWeight: 700, color: C.text, margin: 0, letterSpacing: "-0.02em" }}>
            {s.menuSectionTitle || t("menu.title") || "Unsere Küche"}
          </h2>
          <StarDivider color={C.gold} />
        </div>

        {/* Category tabs + cart badge */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "2.5rem", flexWrap: "wrap", gap: "1rem" }}>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {menuData.map((cat) => {
              const label = getTranslation(translations, "menu_category", cat.id, "label", lang) || cat.label;
              return (
                <button key={cat.id} onClick={() => setActiveTab(cat.id)} style={{
                  padding: "0.55rem 1.4rem",
                  background: activeTab === cat.id ? C.gold : "transparent",
                  color: activeTab === cat.id ? "#1a0e00" : C.textMuted,
                  border: `1px solid ${activeTab === cat.id ? C.gold : C.border}`,
                  cursor: "pointer",
                  fontSize: "0.65rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: activeTab === cat.id ? 700 : 400,
                  transition: "all .2s",
                }}>{label}</button>
              );
            })}
          </div>
        </div>

        {/* Grid of dish cards */}
        {activeCategory && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeCategory.items.map((item, i) => {
              const itemId = `${activeTab}:${item.name}`;
              const name = getTranslation(translations, "menu_item", itemId, "name", lang) || item.name;
              const desc = getTranslation(translations, "menu_item", itemId, "description", lang) || item.description;
              const img  = item.image_url;

              return (
                <div key={i} style={{
                  background: C.cardBg,
                  border: `1px solid ${C.border}`,
                  overflow: "hidden",
                  transition: "transform .25s, box-shadow .25s",
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.transform = "translateY(-4px)"; (e.currentTarget as HTMLDivElement).style.boxShadow = `0 16px 48px rgba(201,132,58,.15)`; }}
                onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)"; (e.currentTarget as HTMLDivElement).style.boxShadow = "none"; }}
                >
                  {/* Image area */}
                  <div style={{ position: "relative", aspectRatio: "4/3", overflow: "hidden", background: `${C.gold}10` }}>
                    {img ? (
                      <img src={img} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform .4s" }}
                        onMouseEnter={e => ((e.target as HTMLImageElement).style.transform = "scale(1.05)")}
                        onMouseLeave={e => ((e.target as HTMLImageElement).style.transform = "scale(1)")}
                      />
                    ) : (
                      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.2 }}>
                        <svg width="48" height="48" viewBox="0 0 48 48" fill={C.gold}><circle cx="24" cy="24" r="22" fill="none" stroke={C.gold} strokeWidth="1.5"/><path d="M12 24 Q24 12 36 24 Q24 36 12 24Z" fill={C.gold} opacity={0.4}/></svg>
                      </div>
                    )}
                    {/* Tags overlay */}
                    {item.tags && item.tags.filter(tag => visibleTagKeys.has(tag as MenuTag)).length > 0 && (
                      <div style={{ position: "absolute", top: "0.6rem", left: "0.6rem", display: "flex", gap: "0.3rem" }}>
                        {item.tags.filter(tag => visibleTagKeys.has(tag as MenuTag)).map(tag => {
                          const tg = tagIcons[tag as MenuTag];
                          if (!tg) return null;
                          return (
                            <span key={tag} title={tg.label} style={{
                              background: "rgba(15,8,0,.75)", backdropFilter: "blur(4px)",
                              padding: "0.2rem 0.4rem", display: "flex", alignItems: "center",
                            }}>
                              <tg.icon size={11} color={tg.color} />
                            </span>
                          );
                        })}
                      </div>
                    )}
                    {/* Price badge */}
                    <div style={{
                      position: "absolute", bottom: "0.6rem", right: "0.6rem",
                      background: C.gold, color: "#1a0e00",
                      padding: "0.25rem 0.7rem",
                      fontFamily: "var(--font-serif)", fontSize: "0.9rem", fontWeight: 700,
                    }}>{item.price} {s.currency || "€"}</div>
                  </div>

                  {/* Card body */}
                  <div style={{ padding: "1.2rem 1.2rem 1rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.4rem" }}>
                      <div style={{ width: 16, height: 1, background: C.gold, flexShrink: 0 }} />
                      <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "1.05rem", fontWeight: 700, color: C.text, margin: 0, lineHeight: 1.25 }}>{name}</h3>
                    </div>
                    <p style={{ fontSize: "0.8rem", color: C.textMuted, lineHeight: 1.65, margin: 0 }}>{desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Legend — nur sichtbare Tags */}
        <div style={{ display: "flex", justifyContent: "center", gap: "1.5rem", marginTop: "3rem", flexWrap: "wrap" }}>
          {ALL_MENU_TAGS.filter(td => visibleTagKeys.has(td.key)).map((td) => {
            const tg = tagIcons[td.key];
            if (!tg) return null;
            const Icon = tg.icon;
            return (
            <span key={td.key} style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.72rem", color: C.textFaint }}>
              <Icon size={12} color={tg.color} /> {tg.label}
            </span>
            );
          })}
        </div>
      </div>
      <div style={{ marginTop: "3rem" }}><GeometricBorder color={C.gold} opacity={0.3} /></div>
    </section>
  );
};

// ── Opening Hours ─────────────────────────────────────────────────────────────
const BazaarHours = () => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const C = useBazaarColors(s.bgColor, s.accentColor);
  const hours = parsedHours(s.hoursJson);
  if (!hours.length) return null;

  return (
    <section style={{ background: C.footerBg, padding: "3.5rem 2.5rem", position: "relative", overflow: "hidden" }}>
      {/* Subtle star pattern */}
      <div style={{ position: "absolute", inset: 0, opacity: 0.05, pointerEvents: "none" }}>
        <svg width="100%" height="100%"><defs><pattern id="hrs-tile" x="0" y="0" width="48" height="48" patternUnits="userSpaceOnUse"><g transform="translate(24,24)" fill="none" stroke="#c9843a" strokeWidth="0.7"><polygon points="0,-22 5.7,-5.7 22,0 5.7,5.7 0,22 -5.7,5.7 -22,0 -5.7,-5.7"/><polygon points="0,-22 5.7,-5.7 22,0 5.7,5.7 0,22 -5.7,5.7 -22,0 -5.7,-5.7" transform="rotate(22.5)" opacity="0.4"/></g></pattern></defs><rect width="100%" height="100%" fill="url(#hrs-tile)"/></svg>
      </div>
      <GeometricBorder color={C.gold} opacity={0.45} />
      <div style={{ maxWidth: 1280, margin: "1.5rem auto 0", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "2rem", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          {/* Arabesque icon */}
          <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
            <g transform="translate(18,18)" fill={C.gold} opacity="0.7">
              <polygon points="0,-16 4.1,-4.1 16,0 4.1,4.1 0,16 -4.1,4.1 -16,0 -4.1,-4.1"/>
              <polygon points="0,-16 4.1,-4.1 16,0 4.1,4.1 0,16 -4.1,4.1 -16,0 -4.1,-4.1" transform="rotate(22.5)" opacity="0.4"/>
              <circle cx="0" cy="0" r="3" fill={C.gold}/>
            </g>
          </svg>
          <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(1.4rem, 2.5vw, 2rem)", fontWeight: 700, color: "#f5e6c8", margin: 0, letterSpacing: "-0.02em" }}>
            {t("contact.hours_title") || "Öffnungszeiten"}
          </h3>
        </div>
        <div style={{ display: "flex", gap: "2.5rem", flexWrap: "wrap" }}>
          {hours.map((h, i) => (
            <div key={i} style={{ textAlign: "center", padding: "0.5rem 1rem", border: `1px solid ${C.gold}22`, background: `${C.gold}08` }}>
              <p style={{ fontSize: "0.52rem", letterSpacing: "0.22em", textTransform: "uppercase", color: C.gold, marginBottom: "0.4rem" }}>{h.day}</p>
              <p style={{ fontSize: "0.85rem", color: "#f5e6c8", fontWeight: 500, margin: 0 }}>{h.time}</p>
            </div>
          ))}
        </div>
      </div>
      <div style={{ marginTop: "2rem" }}><GeometricBorder color={C.gold} opacity={0.45} /></div>
    </section>
  );
};

// ── Footer ────────────────────────────────────────────────────────────────────
// ── Locations (only shown when 2+ branches exist) ─────────────────────────────
const BazaarLocations = () => {
  const demo = useContext(DemoModeContext);
  const s = useRestaurantSettings();
  const C = useBazaarColors(s.bgColor, s.accentColor);
  const [locations, setLocations] = useState<RestaurantLocation[]>([]);

  useEffect(() => {
    if (demo) return;
    loadLocations(getTenantId()).then(setLocations);
  }, [demo]);

  if (locations.length < 2) return null;

  return (
    <section id="locations" style={{ background: s.locationsBgColor || C.sectionAlt, color: s.locationsTextColor || C.text, padding: "6rem 2.5rem" }}>
      <GeometricBorder color={C.gold} opacity={0.35} />
      <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
        {/* Header */}
        <div style={{ marginBottom: "3rem" }}>
          <ArabesqueEyebrow label="Find Us" color={C.gold} />
          <h2 style={{
            fontFamily: "var(--font-serif)",
            fontSize: "clamp(2rem, 4vw, 3rem)",
            fontWeight: 700, color: C.text, lineHeight: 1.1, margin: 0,
            letterSpacing: "0.04em",
          }}>
            Unsere Standorte
          </h2>
          <StarDivider color={C.gold} />
        </div>

        {/* Cards grid */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
          gap: "1.5rem",
        }}>
          {locations.map((loc, i) => (
            <div
              key={loc.id}
              style={{
                background: C.cardBg,
                border: `1px solid ${C.border}`,
                padding: "1.75rem",
              }}
            >
              {/* Ornament + number */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1rem" }}>
                <svg width="18" height="18" viewBox="0 0 18 18">
                  <g transform="translate(9,9)" fill={C.gold} opacity="0.75">
                    <polygon points="0,-7 1.5,-1.5 7,0 1.5,1.5 0,7 -1.5,1.5 -7,0 -1.5,-1.5" />
                    <circle cx="0" cy="0" r="1.8" />
                  </g>
                </svg>
                <span style={{
                  fontSize: "0.58rem", letterSpacing: "0.28em",
                  textTransform: "uppercase", color: C.gold,
                }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>

              {loc.name && (
                <h3 style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "1.1rem", fontWeight: 700,
                  color: C.text, marginBottom: "0.75rem", lineHeight: 1.2,
                  letterSpacing: "0.04em",
                }}>
                  {loc.name}
                </h3>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "1.25rem" }}>
                {(loc.street || loc.city) && (
                  <div style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}>
                    <MapPin size={12} style={{ color: C.gold, flexShrink: 0, marginTop: 2 }} />
                    <span style={{ fontSize: "0.82rem", color: C.textMuted, lineHeight: 1.5 }}>
                      {loc.street}{loc.city ? `, ${loc.city}` : ""}
                    </span>
                  </div>
                )}
                {loc.phone && (
                  <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
                    <Phone size={12} style={{ color: C.gold }} />
                    <a href={`tel:${loc.phone}`} style={{
                      fontSize: "0.82rem", color: C.textMuted,
                      textDecoration: "none", transition: "color 0.2s",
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
                    fontSize: "0.58rem", fontWeight: 600,
                    letterSpacing: "0.22em", textTransform: "uppercase",
                    color: C.gold, textDecoration: "none",
                    borderBottom: `1px solid ${C.gold}`, paddingBottom: "1px",
                    transition: "opacity 0.2s",
                  }}
                  onMouseEnter={e => (e.currentTarget.style.opacity = "0.7")}
                  onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
                >
                  Route planen <ArrowRight size={11} />
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
      <div style={{ marginTop: "3rem" }}><GeometricBorder color={C.gold} opacity={0.35} /></div>
    </section>
  );
};

const BazaarFooter = () => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const C = useBazaarColors(s.bgColor, s.accentColor);
  const hours = parsedHours(s.hoursJson);
  const go = (id: string) => document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <footer id="contact" style={{ background: C.footerBg, color: "#f5e6c8" }}>
      <GeometricBorder color={C.gold} opacity={0.45} />

      {/* Info grid */}
      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "4rem 2.5rem 2rem" }}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10" style={{ paddingBottom: "3rem", borderBottom: "1px solid rgba(201,132,58,.1)" }}>
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <p style={{ fontFamily: "var(--font-serif)", fontSize: "1.2rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#f5e6c8", marginBottom: "0.75rem" }}>{s.name}</p>
            {s.tagline && <p style={{ fontSize: "0.8rem", color: "rgba(245,230,200,.4)", lineHeight: 1.7 }}>{s.tagline}</p>}
            <div style={{ display: "flex", gap: "1rem", marginTop: "1.25rem" }}>
              {s.instagramUrl && <a href={s.instagramUrl} target="_blank" rel="noopener noreferrer" style={{ color: "rgba(245,230,200,.35)", transition: "color .2s" }} onMouseEnter={e => (e.currentTarget.style.color = C.gold)} onMouseLeave={e => (e.currentTarget.style.color = "rgba(245,230,200,.35)")}><Instagram size={16} /></a>}
              {s.facebookUrl  && <a href={s.facebookUrl}  target="_blank" rel="noopener noreferrer" style={{ color: "rgba(245,230,200,.35)", transition: "color .2s" }} onMouseEnter={e => (e.currentTarget.style.color = C.gold)} onMouseLeave={e => (e.currentTarget.style.color = "rgba(245,230,200,.35)")}><Facebook  size={16} /></a>}
            </div>
          </div>

          {/* Contact */}
          <div>
            <p style={{ fontSize: "0.58rem", letterSpacing: "0.22em", textTransform: "uppercase", color: C.gold, marginBottom: "1.25rem" }}>{t("nav.contact") || "Kontakt"}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {s.street && <div style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}><MapPin size={12} color={C.gold} style={{ flexShrink: 0, marginTop: 3 }} /><span style={{ fontSize: "0.8rem", color: "rgba(245,230,200,.5)", lineHeight: 1.55 }}>{s.street}<br />{s.city}</span></div>}
              {s.phone  && <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}><Phone size={12} color={C.gold} /><a href={`tel:${s.phone}`} style={{ fontSize: "0.8rem", color: "rgba(245,230,200,.5)", textDecoration: "none" }}>{s.phoneDisplay || s.phone}</a></div>}
              {s.email  && <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}><Mail  size={12} color={C.gold} /><a href={`mailto:${s.email}`} style={{ fontSize: "0.8rem", color: "rgba(245,230,200,.5)", textDecoration: "none" }}>{s.email}</a></div>}
            </div>
          </div>

          {/* Hours */}
          <div>
            <p style={{ fontSize: "0.58rem", letterSpacing: "0.22em", textTransform: "uppercase", color: C.gold, marginBottom: "1.25rem" }}>{t("contact.hours_title") || "Öffnungszeiten"}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
              {hours.map((h, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: "1.5rem" }}>
                  <span style={{ fontSize: "0.75rem", color: "rgba(245,230,200,.3)" }}>{h.day}</span>
                  <span style={{ fontSize: "0.75rem", color: "rgba(245,230,200,.6)" }}>{h.time}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation */}
          <div>
            <p style={{ fontSize: "0.58rem", letterSpacing: "0.22em", textTransform: "uppercase", color: C.gold, marginBottom: "1.25rem" }}>{t("nav.title") || "Navigation"}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
              {[
                { id: "#about",       label: t("nav.about")   || "Über uns" },
                { id: "#menu",        label: t("nav.menu")    || "Speisekarte" },
                { id: "#gallery",     label: t("nav.gallery") || "Galerie" },
                { id: "#reservation", label: t("hero.reserve") || "Reservierung" },
              ].map(({ id, label }) => (
                <button key={id} onClick={() => go(id)} style={{ background: "none", border: "none", cursor: "pointer", textAlign: "left", padding: 0, fontSize: "0.8rem", color: "rgba(245,230,200,.4)", transition: "color .2s" }}
                  onMouseEnter={e => (e.currentTarget.style.color = C.gold)}
                  onMouseLeave={e => (e.currentTarget.style.color = "rgba(245,230,200,.4)")}
                >{label}</button>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div style={{ padding: "1.25rem 0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
          <p style={{ fontSize: "0.65rem", color: "rgba(245,230,200,.18)", margin: 0 }}>
            {s.footerCopyright || `© ${new Date().getFullYear()} ${s.name}. ${t("contact.rights") || "Alle Rechte vorbehalten."}`}
          </p>
          <div style={{ display: "flex", gap: "1.25rem" }}>
            {[
              { to: "/impressum",   label: t("contact.imprint")  || "Impressum" },
              { to: "/datenschutz", label: t("contact.privacy")  || "Datenschutz" },
            ].map(({ to, label }) => (
              <Link key={to} to={to} style={{ fontSize: "0.65rem", color: "rgba(245,230,200,.18)", textDecoration: "none" }}
                onMouseEnter={e => (e.currentTarget.style.color = C.gold)}
                onMouseLeave={e => (e.currentTarget.style.color = "rgba(245,230,200,.18)")}
              >{label}</Link>
            ))}
          </div>
        </div>
      </div>

      <GeometricBorder color={C.gold} opacity={0.45} />
    </footer>
  );
};

// ── Section order helpers ─────────────────────────────────────────────────────
const BAZAAR_SECTION_DEFS = [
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

function getBazaarSectionOrder(json: string): string[] {
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as string[];
  } catch { /* fall through */ }
  return BAZAAR_SECTION_DEFS.map((d) => d.key);
}

// ── Main Layout ───────────────────────────────────────────────────────────────
export function BazaarLayout({ demo = false }: { demo?: boolean }) {
  const s = useRestaurantSettings();
  const C = useBazaarColors(s.bgColor, s.accentColor);
  const { images: heroImages } = useHeroImages();
  const [locations, setLocations] = useState<RestaurantLocation[]>([]);

  const reservationVisible = s.reservationVisible !== "false";
  const careerVisible      = s.careerVisible      !== "false";
  const menuVisible        = s.menuVisible        !== "false";
  const marqueeVisible     = s.marqueeVisible     !== "false";
  const statsVisible       = s.statsVisible       !== "false";
  const locationsVisible   = s.locationsVisible   !== "false";
  const faqVisible         = s.faqVisible         !== "false";
  const hasHeroImg         = demo || heroImages.length > 0 || !!s.heroImageUrl;

  useEffect(() => {
    if (demo) return;
    loadLocations(getTenantId()).then(setLocations);
  }, [demo]);

  const sectionOrder = getBazaarSectionOrder(s.sectionOrder);

  const renderSection = (key: string) => {
    switch (key) {
      case "about":
        return <BazaarAbout key="about" />;
      case "menu":
        return <BazaarMenu key="menu" />;
      case "gallery":
        return (
          <section key="gallery" id="gallery" style={{ background: C.bg, padding: "7rem 2.5rem" }}>
            <GeometricBorder color={C.gold} opacity={0.3} />
            <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
              <GallerySection />
            </div>
            <div style={{ marginTop: "3rem" }}><GeometricBorder color={C.gold} opacity={0.3} /></div>
          </section>
        );
      case "testimonials":
        return (
          <TestimonialsSection
            key="testimonials"
            variant={(s.testimonialStyle || "tape") as TestimonialVariant}
            bg={s.testimonialsBgColor || C.sectionAlt}
            text={s.testimonialsTextColor || C.text}
            accent={C.gold}
          />
        );
      case "blog":
        return s.showBlogSection ? (
          <section key="blog" id="blog" style={{ background: C.bg, padding: "7rem 2.5rem" }}>
            <GeometricBorder color={C.gold} opacity={0.3} />
            <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
              <BlogSection />
            </div>
          </section>
        ) : null;
      case "career":
        return careerVisible ? (
          <section key="career" id="karriere" style={{ background: C.bg, padding: "7rem 2.5rem" }}>
            <GeometricBorder color={C.gold} opacity={0.3} />
            <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
              <CareerSection />
            </div>
          </section>
        ) : null;
      case "reservation":
        return reservationVisible ? (
          <section key="reservation" id="reservation" style={{ background: C.bg, padding: "0" }}>
            <ReservationSection demo={demo} />
          </section>
        ) : null;
      case "marquee":
        return marqueeVisible ? (
          <MarqueeBand
            key="marquee"
            defaultBg="#2a1800"
            defaultText="hsl(var(--accent))"
            wrapperStyle={{ borderTop: "1px solid rgba(201,132,58,0.2)", borderBottom: "1px solid rgba(201,132,58,0.2)" }}
            itemStyle={{ fontSize: "0.78rem", letterSpacing: "0.1em", fontWeight: 500 }}
            separator={<span style={{ opacity: 0.5 }}>❖</span>}
          />
        ) : null;
      case "stats":
        return statsVisible ? (
          <section key="stats" style={{ background: C.bg, padding: "4rem 2rem" }}>
            <div style={{ maxWidth: 1280, margin: "0 auto" }}>
              <StatCards s={s} accentColor={C.gold} gap="2rem" />
            </div>
          </section>
        ) : null;
      case "locations":
        return locationsVisible && locations.length > 0 ? (
          <section key="locations" style={{ background: C.bg, padding: "4rem 2rem" }}>
            <div style={{ maxWidth: 1280, margin: "0 auto" }}>
              <h2 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "2rem", fontFamily: "var(--font-serif)", color: C.text }}>Unsere Standorte</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "2rem" }}>
                {locations.map(loc => (
                  <div key={loc.id} style={{ border: `1px solid ${C.gold}33`, borderRadius: "8px", padding: "1.5rem", background: C.sectionAlt }}>
                    {loc.name && <h3 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: "0.5rem", fontFamily: "var(--font-serif)", color: C.text }}>{loc.name}</h3>}
                    {loc.street && <p style={{ fontSize: "0.9rem", color: "rgba(201,132,58,0.7)" }}>{loc.street}</p>}
                    {loc.city && <p style={{ fontSize: "0.9rem", color: "rgba(201,132,58,0.7)" }}>{loc.city}</p>}
                    {loc.phone && <p style={{ fontSize: "0.9rem", marginTop: "0.5rem" }}><a href={`tel:${loc.phone}`} style={{ color: C.gold, textDecoration: "none" }}>{loc.phone_display || loc.phone}</a></p>}
                    {loc.maps_query && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.maps_query)}`} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: "1rem", color: C.gold, textDecoration: "none", fontSize: "0.85rem", fontWeight: 600 }}>Auf Google Maps öffnen</a>}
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
                      <div key={idx} style={{ border: `1px solid ${C.gold}33`, borderRadius: "8px", padding: "1.5rem", background: C.sectionAlt }}>
                        <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.75rem", fontFamily: "var(--font-serif)", color: C.text }}>{item.question}</h3>
                        <p style={{ fontSize: "0.9rem", color: "rgba(201,132,58,0.7)", lineHeight: 1.6 }}>{item.answer}</p>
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
        <BazaarNav overlayMode={hasHeroImg} />
        <BazaarHero />
        {sectionOrder.map((key) => renderSection(key))}
        <BazaarLocations />
        <BazaarFooter />
        <RatingWidget />
      </div>
    </DemoModeContext.Provider>
  );
}
