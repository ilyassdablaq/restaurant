import { useState, useEffect, useContext } from "react";
import { MapPin, Phone, Mail, Instagram, Facebook, AlignJustify, X, Leaf, Vegan, Flame, ArrowRight, Snowflake, Coffee as CoffeeHot, Wheat, Droplets, Heart, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { useTenantSearch } from "@/lib/tenantLinks";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings, parsedHours, DemoModeContext } from "@/hooks/useRestaurantSettings";
import { useHeroImages } from "@/hooks/useHeroImages";
import { useTranslations, getTranslation, type SupportedLang } from "@/hooks/useTranslations";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { getTenantId } from "@/hooks/useTenant";
import { loadLocations, type RestaurantLocation } from "@/hooks/useRestaurantLocations";
import { defaultMenuData, ALL_MENU_TAGS, type MenuTag } from "@/config/restaurant";
import { parseVariants } from "@/lib/menuVariants";
import { useDoenerColors, DEMO_MENU, type MenuItem, type MenuCategory } from "./DoenerLayout.logic";
import CareerSection from "../CareerSection";
import BlogSection from "../BlogSection";
import GallerySection from "../GallerySection";
import ReservationSection from "../ReservationSection";
import DeliverySection from "../DeliverySection";
import TgtwSection from "../TgtwSection";
import RatingWidget from "../RatingWidget";
import { MarqueeBand } from "@/components/MarqueeBand";
import { StatCards } from "@/components/StatCards";
import { FaqAccordion } from "@/components/FaqAccordion";
import { RestaurantSeo } from "@/components/RestaurantSeo";
import TestimonialsSection, { type TestimonialVariant } from "@/components/TestimonialsSection";

// ── Demo images ───────────────────────────────────────────────────────────────
const DEMO_HERO  = "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=1600&q=80&auto=format&fit=crop";
const DEMO_ABOUT = "https://images.unsplash.com/photo-1561651823-34feb02250e4?w=800&q=80&auto=format&fit=crop";

// ── Street-Grill-Ornamente ────────────────────────────────────────────────────

// Grill-Zickzack-Bordüre — wiederholt sich horizontal wie ein Grillrost
let _grillIdCounter = 0;
const GrillBorder = ({ color = "currentColor", opacity = 0.3 }: { color?: string; opacity?: number }) => {
  const id = `dg-${++_grillIdCounter}`;
  return (
    <svg width="100%" height="12" viewBox="0 0 200 12" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <pattern id={id} x="0" y="0" width="24" height="12" patternUnits="userSpaceOnUse">
          <polyline points="0,9 6,3 12,9 18,3 24,9" fill="none" stroke={color} strokeWidth="1.2" opacity={opacity} />
          <circle cx="6" cy="3" r="0.9" fill={color} opacity={opacity * 0.8} />
          <circle cx="18" cy="3" r="0.9" fill={color} opacity={opacity * 0.8} />
        </pattern>
      </defs>
      <rect width="100%" height="12" fill={`url(#${id})`} />
    </svg>
  );
};

// Mitteltrenner mit Spieß-Motiv — Linie mit Rauten wie aufgespießte Stücke
const SkewerDivider = ({ color = "currentColor" }: { color?: string }) => (
  <div style={{ display: "flex", alignItems: "center", gap: "1rem", margin: "1.25rem 0" }}>
    <div style={{ flex: 1, height: 1, background: `linear-gradient(to right, transparent, ${color}88)` }} />
    <svg width="72" height="16" viewBox="0 0 72 16" style={{ flexShrink: 0 }}>
      <line x1="0" y1="8" x2="66" y2="8" stroke={color} strokeWidth="1.2" opacity="0.75" />
      {[14, 30, 46].map((x) => (
        <polygon key={x} points={`${x},2 ${x + 6},8 ${x},14 ${x - 6},8`} fill={color} opacity="0.8" />
      ))}
      <circle cx="68" cy="8" r="3" fill="none" stroke={color} strokeWidth="1.4" opacity="0.8" />
    </svg>
    <div style={{ flex: 1, height: 1, background: `linear-gradient(to left, transparent, ${color}88)` }} />
  </div>
);

// Flammen-Eyebrow für Sektions-Überschriften
const FlameEyebrow = ({ label, color }: { label: string; color: string }) => (
  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.25rem" }}>
    <Flame size={14} color={color} style={{ flexShrink: 0 }} />
    <span style={{ fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.32em", textTransform: "uppercase", color }}>{label}</span>
    <Flame size={14} color={color} style={{ flexShrink: 0 }} />
  </div>
);

// ── Menu data ─────────────────────────────────────────────────────────────────
async function fetchMenuData(restaurantId?: string | null): Promise<MenuCategory[] | null> {
  if (!hasSupabaseConfig || !supabase || !restaurantId) return null;
  const { data: cats } = await supabase.from("menu_categories").select("id,label,sort_order").eq("restaurant_id", restaurantId).order("sort_order");
  if (!cats?.length) return null;
  const { data: items } = await supabase.from("menu_items").select("category_id,name,description,price,tags,image_url,variants,sort_order").eq("restaurant_id", restaurantId).eq("active", true).order("sort_order");
  if (!items) return null;
  const VALID: Set<MenuTag> = new Set(ALL_MENU_TAGS.map(td => td.key));
  return cats.map((c) => ({
    id: c.id, label: c.label,
    items: items.filter((i) => i.category_id === c.id).map((i) => ({
      name: i.name, description: i.description, price: i.price,
      tags: i.tags?.filter((t): t is MenuTag => VALID.has(t as MenuTag)),
      image_url: i.image_url,
      variants: parseVariants(i.variants),
    })),
  }));
}

// Bestell-CTA: Lieferung > Reservierung > Speisekarte — je nachdem, was sichtbar ist
function useOrderCta() {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  if (s.deliveryVisible === "true") {
    return { target: "#delivery", label: t("hero.order_now") || "Jetzt bestellen" };
  }
  if (s.reservationVisible !== "false") {
    return { target: "#reservation", label: t("hero.reserve") || "Tisch reservieren" };
  }
  return { target: "#menu", label: t("nav.menu") || "Speisekarte" };
}

// ── Nav ───────────────────────────────────────────────────────────────────────
const DoenerNav = ({ overlayMode = false }: { overlayMode?: boolean }) => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const C = useDoenerColors(s.bgColor, s.accentColor);
  const cta = useOrderCta();

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  const go = (id: string) => { setOpen(false); document.querySelector(id)?.scrollIntoView({ behavior: "smooth" }); };
  const isOverlay = overlayMode && !scrolled && !open;

  const links = [
    { id: "#about",   label: t("nav.about")   || "Über uns" },
    { id: "#menu",    label: t("nav.menu")    || "Speisekarte" },
    { id: "#gallery", label: t("nav.gallery") || "Galerie" },
    ...(s.showBlogSection ? [{ id: "#blog", label: t("nav.news") || "News" }] : []),
    ...(s.careerVisible !== "false" ? [{ id: "#karriere", label: t("nav.career") || "Karriere" }] : []),
    { id: "#contact", label: t("nav.contact") || "Kontakt" },
  ];

  return (
    <>
      <header style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 50,
        background: isOverlay ? "transparent" : C.bg,
        borderBottom: isOverlay ? "none" : `2px solid ${C.flame}`,
        transition: "background .35s, border-color .35s",
      }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 2rem", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* Logo */}
          <button onClick={() => go("#home")} style={{ background: "none", border: "none", cursor: "pointer", padding: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Flame size={18} color={C.flame} />
            <span style={{
              fontFamily: "var(--font-sans)", fontSize: "1.05rem", fontWeight: 900,
              letterSpacing: "0.06em", textTransform: "uppercase",
              color: isOverlay ? "#f8ead8" : C.text,
              textShadow: isOverlay ? "0 1px 6px rgba(0,0,0,.5)" : "none",
              transition: "color .3s",
            }}>{s.name || "Döner Grill"}</span>
          </button>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-6">
            {links.map(({ id, label }) => (
              <button key={id} onClick={() => go(id)} style={{
                background: "none", border: "none", cursor: "pointer",
                fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase",
                color: isOverlay ? "rgba(248,234,216,.8)" : C.textMuted,
                padding: 0, transition: "color .2s",
              }}
              onMouseEnter={e => (e.currentTarget.style.color = C.flame)}
              onMouseLeave={e => (e.currentTarget.style.color = isOverlay ? "rgba(248,234,216,.8)" : C.textMuted)}
              >{label}</button>
            ))}
          </nav>

          <button onClick={() => go(cta.target)} className="hidden md:flex items-center gap-2" style={{
            background: C.flame, color: "#14100c",
            border: "none", cursor: "pointer", borderRadius: 999,
            fontSize: "0.65rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 800,
            padding: "0.55rem 1.5rem",
          }}>
            {cta.label} <ArrowRight size={11} />
          </button>

          <button onClick={() => setOpen(!open)} className="md:hidden" style={{ background: "none", border: "none", cursor: "pointer", color: isOverlay ? "#f8ead8" : C.text, padding: 4 }}>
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
              fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", color: C.text,
            }}>{label}</button>
          ))}
          <button onClick={() => go(cta.target)} style={{
            marginTop: "1.5rem", display: "block", width: "100%", textAlign: "center",
            background: C.flame, color: "#14100c", border: "none", cursor: "pointer", borderRadius: 999,
            padding: "0.9rem", fontSize: "0.7rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 800,
          }}>{cta.label}</button>
        </div>
      )}
    </>
  );
};

// ── Hero — Splitscreen: left dark panel | right photo ────────────────────────
const DoenerHero = () => {
  const s = useRestaurantSettings();
  const { images: heroImages } = useHeroImages();
  const { t } = useTranslation();
  const demo = useContext(DemoModeContext);
  const C = useDoenerColors(s.bgColor, s.accentColor);
  const cta = useOrderCta();

  const heroImg = heroImages[0]?.url || s.heroImageUrl || (demo ? DEMO_HERO : "");
  const go = (id: string) => document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });

  const featureChips = [s.feature1Title, s.feature2Title, s.feature3Title].filter(Boolean);

  return (
    <section id="home" style={{ display: "flex", minHeight: "100svh", paddingTop: 64 }}>

      {/* ── Left: dark content panel ── */}
      <div style={{
        flex: 1, background: "#0e0a07",
        display: "flex", flexDirection: "column", justifyContent: "center",
        padding: "4rem 4rem 4rem 3rem",
        position: "relative", overflow: "hidden",
      }}>
        {/* Ember dot pattern background */}
        <div style={{ position: "absolute", inset: 0, opacity: 0.07,
          backgroundImage: `radial-gradient(circle at 1px 1px, ${C.flame} 1px, transparent 0)`,
          backgroundSize: "22px 22px",
        }} />
        {/* Vertical flame line accent — Desktop */}
        <div className="hidden md:block" style={{ position: "absolute", right: 0, top: "15%", bottom: "15%", width: 2, background: `linear-gradient(to bottom, transparent, ${C.flame}, transparent)` }} />

        <div style={{ position: "relative", zIndex: 1, maxWidth: 500 }}>
          {/* Eyebrow */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "2rem" }}>
            <Flame size={16} color={C.flame} />
            <span style={{ fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.34em", textTransform: "uppercase", color: C.flame }}>
              {s.tagline || "Döner · Shawarma · Falafel"}
            </span>
            <Flame size={16} color={C.flame} />
          </div>

          {/* Restaurant name */}
          <h1 style={{
            fontFamily: "var(--font-sans)",
            fontSize: "clamp(2.6rem, 5vw, 4.6rem)",
            fontWeight: 900, lineHeight: 0.95,
            letterSpacing: "-0.01em", textTransform: "uppercase", color: "#f8ead8",
            margin: "0 0 1.25rem",
          }}>{s.name || "Döner Grill"}</h1>

          {/* Flame underline */}
          <div style={{ width: 88, height: 5, background: C.flame, marginBottom: "1.5rem" }} />

          {/* Description */}
          <p style={{ fontSize: "0.95rem", color: "rgba(248,234,216,.6)", lineHeight: 1.85, marginBottom: "2rem" }}>
            {s.heroDescription || t("hero.description") || "Saftiges Fleisch vom Drehspieß, frisch gebackenes Brot und hausgemachte Soßen — täglich frisch für euch gegrillt."}
          </p>

          {/* Feature chips */}
          {featureChips.length > 0 && (
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "2.5rem" }}>
              {featureChips.map((chip) => (
                <span key={chip} style={{
                  border: `1px solid ${C.flame}55`, borderRadius: 999,
                  padding: "0.35rem 0.9rem",
                  fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase",
                  color: "rgba(248,234,216,.75)",
                }}>{chip}</span>
              ))}
            </div>
          )}

          {/* Address */}
          {(s.street || s.city) && (
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "2.5rem" }}>
              <MapPin size={14} color={C.flame} style={{ flexShrink: 0 }} />
              <p style={{ fontSize: "0.72rem", color: "rgba(248,234,216,.45)", letterSpacing: "0.06em", margin: 0 }}>
                {s.street}{s.street && s.city ? ", " : ""}{s.city}
              </p>
            </div>
          )}

          {/* CTAs */}
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
            <button onClick={() => go(cta.target)} style={{
              background: C.flame, color: "#14100c",
              border: "none", cursor: "pointer", borderRadius: 999,
              fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 800,
              padding: "0.95rem 2.2rem", display: "flex", alignItems: "center", gap: 8,
            }}>{cta.label} <ArrowRight size={13} /></button>
            <button onClick={() => go("#menu")} style={{
              background: "transparent", color: "#f8ead8",
              border: `1px solid ${C.flame}66`, cursor: "pointer", borderRadius: 999,
              fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 600,
              padding: "0.95rem 2.2rem",
            }}>{t("hero.view_menu") || "Speisekarte ansehen"}</button>
          </div>
        </div>

        {/* Mobile: show image as dimmed bg */}
        {heroImg && (
          <div className="md:hidden" style={{ position: "absolute", inset: 0, zIndex: 0 }}>
            <img src={heroImg} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.15 }} />
          </div>
        )}
      </div>

      {/* ── Right: photo ── */}
      <div className="hidden md:block" style={{ position: "relative", flex: "0 0 50%", overflow: "hidden" }}>
        {heroImg ? (
          <img src={heroImg} alt={s.name} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg, #241812 0%, #0e0a07 100%)",
            backgroundImage: `radial-gradient(circle at 1px 1px, ${C.flame}26 1px, transparent 0)`,
            backgroundSize: "28px 28px",
          }} />
        )}
        {/* Left-side vignette so the dark panel blends */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to left, transparent 60%, #0e0a07 100%)" }} />
        {/* Flame corner accents */}
        <div style={{ position: "absolute", top: 24, right: 24, width: 40, height: 40, borderTop: `3px solid ${C.flame}`, borderRight: `3px solid ${C.flame}`, opacity: 0.8 }} />
        <div style={{ position: "absolute", bottom: 24, right: 24, width: 40, height: 40, borderBottom: `3px solid ${C.flame}`, borderRight: `3px solid ${C.flame}`, opacity: 0.8 }} />
      </div>
    </section>
  );
};

// ── About ─────────────────────────────────────────────────────────────────────
const DoenerAbout = () => {
  const s = useRestaurantSettings();
  const { t, i18n } = useTranslation();
  const { translations } = useTranslations();
  const lang = i18n.language.split("-")[0] as SupportedLang;
  const C = useDoenerColors(s.bgColor, s.accentColor);
  const statsVisible = s.statsVisible !== "false";

  const tr = (key: string) => getTranslation(translations, "about", "about", key, lang);
  const title = tr("title") || s.aboutTitle || t("about.tradition") || "Vom Spieß direkt ins Brot";
  const text  = tr("description") || s.aboutDescription || t("about.description") || "";

  return (
    <section id="about" style={{ background: C.bg, padding: "7rem 2.5rem", position: "relative", overflow: "hidden" }}>
      <GrillBorder color={C.flame} opacity={0.4} />
      <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          {/* Image */}
          <div style={{ position: "relative" }}>
            <img
              src={s.about1Url || s.about2Url || DEMO_ABOUT}
              alt=""
              style={{ width: "100%", aspectRatio: "4/5", objectFit: "cover", borderRadius: 10 }}
              loading="lazy" decoding="async"
            />
            {/* Flame corner accents */}
            <div style={{ position: "absolute", top: -8, left: -8, width: 32, height: 32, borderTop: `3px solid ${C.flame}`, borderLeft: `3px solid ${C.flame}` }} />
            <div style={{ position: "absolute", bottom: -8, right: -8, width: 32, height: 32, borderBottom: `3px solid ${C.flame}`, borderRight: `3px solid ${C.flame}` }} />
            {s.about2Url && s.about1Url && (
              <img src={s.about2Url} alt="" style={{ position: "absolute", bottom: "-2rem", right: "-2rem", width: "45%", aspectRatio: "1/1", objectFit: "cover", borderRadius: 10, border: `3px solid ${C.sectionAlt}` }} loading="lazy" decoding="async" />
            )}
          </div>

          {/* Text */}
          <div>
            <FlameEyebrow label={t("nav.about") || "Über uns"} color={C.flame} />
            <h2 style={{
              fontFamily: "var(--font-sans)",
              fontSize: "clamp(2rem, 4vw, 3rem)",
              fontWeight: 900, lineHeight: 1.05, letterSpacing: "-0.01em", textTransform: "uppercase",
              color: C.text, marginBottom: "1.5rem",
            }}>{title}</h2>
            <SkewerDivider color={C.flame} />
            {text && (
              <p style={{ fontSize: "1rem", lineHeight: 1.9, color: C.textMuted, marginTop: "1rem", marginBottom: "2rem" }}>{text}</p>
            )}
            {statsVisible && <StatCards s={s} accentColor={C.flame} gap="1.5rem" />}
          </div>
        </div>
      </div>
      <div style={{ marginTop: "3rem" }}><GrillBorder color={C.flame} opacity={0.35} /></div>
    </section>
  );
};

// ── Street-Food Menu ──────────────────────────────────────────────────────────
const DoenerMenu = () => {
  const s = useRestaurantSettings();
  const { t, i18n } = useTranslation();
  const { translations } = useTranslations();
  const demo = useContext(DemoModeContext);
  const lang = i18n.language.split("-")[0] as SupportedLang;
  const C = useDoenerColors(s.bgColor, s.accentColor);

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
    v:            { icon: Leaf,      label: t("menu.tag_v",            { defaultValue: "Vegetarisch" }), color: "#7bb661" },
    vg:           { icon: Vegan,     label: t("menu.tag_vg",           { defaultValue: "Vegan" }),       color: "#7bb661" },
    halal:        { icon: Droplets,  label: t("menu.tag_halal",        { defaultValue: "Halal" }),       color: C.flame },
    gluten_free:  { icon: Wheat,     label: t("menu.tag_gluten_free",  { defaultValue: "Glutenfrei" }),  color: C.flame },
    lactose_free: { icon: Droplets,  label: t("menu.tag_lactose_free", { defaultValue: "Laktosefrei" }), color: C.flame },
    sugar_free:   { icon: Sparkles,  label: t("menu.tag_sugar_free",   { defaultValue: "Zuckerfrei" }),  color: C.flame },
    spicy:        { icon: Flame,     label: t("menu.tag_spicy",        { defaultValue: "Scharf" }),      color: "#e0362a" },
    hot:          { icon: CoffeeHot, label: t("menu.tag_hot",          { defaultValue: "Heiß" }),        color: "#e07a2b" },
    cold:         { icon: Snowflake, label: t("menu.tag_cold",         { defaultValue: "Kalt" }),        color: "#6ab4d8" },
    iced:         { icon: Snowflake, label: t("menu.tag_iced",         { defaultValue: "Eiskalt" }),     color: "#7ec8e3" },
    new:          { icon: Sparkles,  label: t("menu.tag_new",          { defaultValue: "Neu" }),         color: C.flame },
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
      <GrillBorder color={C.flame} opacity={0.35} />
      <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "3.5rem" }}>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <FlameEyebrow label={t("menu.eyebrow") || "Frisch vom Grill"} color={C.flame} />
          </div>
          <h2 style={{ fontFamily: "var(--font-sans)", fontSize: "clamp(2.2rem, 4vw, 3.4rem)", fontWeight: 900, textTransform: "uppercase", color: C.text, margin: 0, letterSpacing: "-0.01em" }}>
            {s.menuSectionTitle || t("menu.title") || "Speisekarte"}
          </h2>
          <SkewerDivider color={C.flame} />
        </div>

        {/* Category tabs */}
        <div style={{ display: "flex", justifyContent: "center", gap: "0.5rem", flexWrap: "wrap", marginBottom: "2.5rem" }}>
          {menuData.map((cat) => {
            const label = getTranslation(translations, "menu_category", cat.id, "label", lang) || cat.label;
            return (
              <button key={cat.id} onClick={() => setActiveTab(cat.id)} style={{
                padding: "0.55rem 1.5rem", borderRadius: 999,
                background: activeTab === cat.id ? C.flame : "transparent",
                color: activeTab === cat.id ? "#14100c" : C.textMuted,
                border: `1px solid ${activeTab === cat.id ? C.flame : C.border}`,
                cursor: "pointer",
                fontSize: "0.65rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: activeTab === cat.id ? 800 : 500,
                transition: "all .2s",
              }}>{label}</button>
            );
          })}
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
                  borderRadius: 12,
                  overflow: "hidden",
                  transition: "transform .25s, box-shadow .25s",
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.transform = "translateY(-4px)"; (e.currentTarget as HTMLDivElement).style.boxShadow = `0 16px 48px ${C.flame}26`; }}
                onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)"; (e.currentTarget as HTMLDivElement).style.boxShadow = "none"; }}
                >
                  {/* Image area */}
                  <div style={{ position: "relative", aspectRatio: "4/3", overflow: "hidden", background: `${C.flame}12` }}>
                    {img ? (
                      <img src={img} alt={name} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform .4s" }}
                        onMouseEnter={e => ((e.target as HTMLImageElement).style.transform = "scale(1.05)")}
                        onMouseLeave={e => ((e.target as HTMLImageElement).style.transform = "scale(1)")}
                      />
                    ) : (
                      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.25 }}>
                        <Flame size={44} color={C.flame} />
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
                              background: "rgba(14,10,7,.78)", backdropFilter: "blur(4px)",
                              padding: "0.2rem 0.4rem", borderRadius: 6, display: "flex", alignItems: "center",
                            }}>
                              <tg.icon size={11} color={tg.color} />
                            </span>
                          );
                        })}
                      </div>
                    )}
                    {/* Price badge — listet bei Größen (Klein/Normal/XXL) alle Varianten */}
                    <div style={{
                      position: "absolute", bottom: "0.6rem", right: "0.6rem",
                      background: C.flame, color: "#14100c",
                      padding: "0.3rem 0.75rem", borderRadius: 8,
                      fontFamily: "var(--font-sans)", fontSize: "0.9rem", fontWeight: 800,
                      display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.1rem", lineHeight: 1.25,
                    }}>
                      {item.variants && item.variants.length > 0
                        ? item.variants.map((v) => (
                            <span key={v.label} style={{ whiteSpace: "nowrap" }}>
                              <span style={{ fontSize: "0.6rem", fontWeight: 700, opacity: 0.75, textTransform: "uppercase", marginRight: "0.3rem" }}>{v.label}</span>
                              {v.price} {s.currency || "€"}
                            </span>
                          ))
                        : `${item.price} ${s.currency || "€"}`}
                    </div>
                  </div>

                  {/* Card body */}
                  <div style={{ padding: "1.2rem 1.2rem 1rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.4rem" }}>
                      <div style={{ width: 16, height: 3, background: C.flame, borderRadius: 2, flexShrink: 0 }} />
                      <h3 style={{ fontFamily: "var(--font-sans)", fontSize: "1rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.02em", color: C.text, margin: 0, lineHeight: 1.25 }}>{name}</h3>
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
      <div style={{ marginTop: "3rem" }}><GrillBorder color={C.flame} opacity={0.35} /></div>
    </section>
  );
};

// ── Opening Hours ─────────────────────────────────────────────────────────────
const DoenerHours = () => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const C = useDoenerColors(s.bgColor, s.accentColor);
  const hours = parsedHours(s.hoursJson);
  if (!hours.length) return null;

  return (
    <section style={{ background: C.footerBg, padding: "3.5rem 2.5rem", position: "relative", overflow: "hidden" }}>
      <GrillBorder color={C.flame} opacity={0.5} />
      <div style={{ maxWidth: 1280, margin: "1.5rem auto 0", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "2rem", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <Flame size={30} color={C.flame} />
          <h3 style={{ fontFamily: "var(--font-sans)", fontSize: "clamp(1.4rem, 2.5vw, 1.9rem)", fontWeight: 900, textTransform: "uppercase", color: "#f8ead8", margin: 0, letterSpacing: "-0.01em" }}>
            {t("contact.hours_title") || "Öffnungszeiten"}
          </h3>
        </div>
        <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
          {hours.map((h, i) => (
            <div key={i} style={{ textAlign: "center", padding: "0.5rem 1.1rem", borderRadius: 10, border: `1px solid ${C.flame}33`, background: `${C.flame}0d` }}>
              <p style={{ fontSize: "0.52rem", fontWeight: 700, letterSpacing: "0.22em", textTransform: "uppercase", color: C.flame, marginBottom: "0.4rem" }}>{h.day}</p>
              <p style={{ fontSize: "0.85rem", color: "#f8ead8", fontWeight: 600, margin: 0 }}>{h.time}</p>
            </div>
          ))}
        </div>
      </div>
      <div style={{ marginTop: "2rem" }}><GrillBorder color={C.flame} opacity={0.5} /></div>
    </section>
  );
};

// ── Locations (only shown when 2+ branches exist) ─────────────────────────────
const DoenerLocations = () => {
  const demo = useContext(DemoModeContext);
  const s = useRestaurantSettings();
  const C = useDoenerColors(s.bgColor, s.accentColor);
  const [locations, setLocations] = useState<RestaurantLocation[]>([]);

  useEffect(() => {
    if (demo) return;
    loadLocations(getTenantId()).then(setLocations);
  }, [demo]);

  if (locations.length < 2 || s.locationsVisible === "false") return null;

  return (
    <section id="locations" style={{ background: s.locationsBgColor || C.sectionAlt, color: s.locationsTextColor || C.text, padding: "6rem 2.5rem" }}>
      <GrillBorder color={C.flame} opacity={0.4} />
      <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
        {/* Header */}
        <div style={{ marginBottom: "3rem" }}>
          <FlameEyebrow label="Find Us" color={C.flame} />
          <h2 style={{
            fontFamily: "var(--font-sans)",
            fontSize: "clamp(2rem, 4vw, 2.8rem)",
            fontWeight: 900, textTransform: "uppercase", color: C.text, lineHeight: 1.05, margin: 0,
            letterSpacing: "-0.01em",
          }}>
            Unsere Standorte
          </h2>
          <SkewerDivider color={C.flame} />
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
                borderRadius: 12,
                padding: "1.75rem",
              }}
            >
              {/* Flame + number */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1rem" }}>
                <Flame size={15} color={C.flame} />
                <span style={{
                  fontSize: "0.58rem", fontWeight: 700, letterSpacing: "0.28em",
                  textTransform: "uppercase", color: C.flame,
                }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>

              {loc.name && (
                <h3 style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: "1.05rem", fontWeight: 800, textTransform: "uppercase",
                  color: C.text, marginBottom: "0.75rem", lineHeight: 1.2,
                  letterSpacing: "0.02em",
                }}>
                  {loc.name}
                </h3>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "1.25rem" }}>
                {(loc.street || loc.city) && (
                  <div style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}>
                    <MapPin size={12} style={{ color: C.flame, flexShrink: 0, marginTop: 2 }} />
                    <span style={{ fontSize: "0.82rem", color: C.textMuted, lineHeight: 1.5 }}>
                      {loc.street}{loc.city ? `, ${loc.city}` : ""}
                    </span>
                  </div>
                )}
                {loc.phone && (
                  <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
                    <Phone size={12} style={{ color: C.flame }} />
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
                    fontSize: "0.58rem", fontWeight: 700,
                    letterSpacing: "0.22em", textTransform: "uppercase",
                    color: C.flame, textDecoration: "none",
                    borderBottom: `1px solid ${C.flame}`, paddingBottom: "1px",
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
      <div style={{ marginTop: "3rem" }}><GrillBorder color={C.flame} opacity={0.4} /></div>
    </section>
  );
};

// ── Footer ────────────────────────────────────────────────────────────────────
const DoenerFooter = () => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const q = useTenantSearch();
  const C = useDoenerColors(s.bgColor, s.accentColor);
  const hours = parsedHours(s.hoursJson);
  const go = (id: string) => document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <footer id="contact" style={{ background: C.footerBg, color: "#f8ead8" }}>
      <GrillBorder color={C.flame} opacity={0.5} />

      {/* Info grid */}
      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "4rem 2.5rem 2rem" }}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10" style={{ paddingBottom: "3rem", borderBottom: `1px solid ${C.flame}1a` }}>
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <p style={{ fontFamily: "var(--font-sans)", fontSize: "1.15rem", fontWeight: 900, letterSpacing: "0.06em", textTransform: "uppercase", color: "#f8ead8", marginBottom: "0.75rem" }}>{s.name}</p>
            {s.tagline && <p style={{ fontSize: "0.8rem", color: "rgba(248,234,216,.4)", lineHeight: 1.7 }}>{s.tagline}</p>}
            <div style={{ display: "flex", gap: "1rem", marginTop: "1.25rem" }}>
              {s.instagramUrl && <a href={s.instagramUrl} target="_blank" rel="noopener noreferrer" style={{ color: "rgba(248,234,216,.35)", transition: "color .2s" }} onMouseEnter={e => (e.currentTarget.style.color = C.flame)} onMouseLeave={e => (e.currentTarget.style.color = "rgba(248,234,216,.35)")}><Instagram size={16} /></a>}
              {s.facebookUrl  && <a href={s.facebookUrl}  target="_blank" rel="noopener noreferrer" style={{ color: "rgba(248,234,216,.35)", transition: "color .2s" }} onMouseEnter={e => (e.currentTarget.style.color = C.flame)} onMouseLeave={e => (e.currentTarget.style.color = "rgba(248,234,216,.35)")}><Facebook  size={16} /></a>}
            </div>
          </div>

          {/* Contact */}
          <div>
            <p style={{ fontSize: "0.58rem", fontWeight: 700, letterSpacing: "0.22em", textTransform: "uppercase", color: C.flame, marginBottom: "1.25rem" }}>{t("nav.contact") || "Kontakt"}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {s.street && <div style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}><MapPin size={12} color={C.flame} style={{ flexShrink: 0, marginTop: 3 }} /><span style={{ fontSize: "0.8rem", color: "rgba(248,234,216,.5)", lineHeight: 1.55 }}>{s.street}<br />{s.city}</span></div>}
              {s.phone  && <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}><Phone size={12} color={C.flame} /><a href={`tel:${s.phone}`} style={{ fontSize: "0.8rem", color: "rgba(248,234,216,.5)", textDecoration: "none" }}>{s.phoneDisplay || s.phone}</a></div>}
              {s.email  && <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}><Mail  size={12} color={C.flame} /><a href={`mailto:${s.email}`} style={{ fontSize: "0.8rem", color: "rgba(248,234,216,.5)", textDecoration: "none" }}>{s.email}</a></div>}
            </div>
          </div>

          {/* Hours */}
          <div>
            <p style={{ fontSize: "0.58rem", fontWeight: 700, letterSpacing: "0.22em", textTransform: "uppercase", color: C.flame, marginBottom: "1.25rem" }}>{t("contact.hours_title") || "Öffnungszeiten"}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
              {hours.map((h, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: "1.5rem" }}>
                  <span style={{ fontSize: "0.75rem", color: "rgba(248,234,216,.3)" }}>{h.day}</span>
                  <span style={{ fontSize: "0.75rem", color: "rgba(248,234,216,.6)" }}>{h.time}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation */}
          <div>
            <p style={{ fontSize: "0.58rem", fontWeight: 700, letterSpacing: "0.22em", textTransform: "uppercase", color: C.flame, marginBottom: "1.25rem" }}>{t("nav.title") || "Navigation"}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
              {[
                { id: "#about",       label: t("nav.about")    || "Über uns" },
                { id: "#menu",        label: t("nav.menu")     || "Speisekarte" },
                { id: "#gallery",     label: t("nav.gallery")  || "Galerie" },
                { id: "#reservation", label: t("hero.reserve") || "Reservierung" },
              ].map(({ id, label }) => (
                <button key={id} onClick={() => go(id)} style={{ background: "none", border: "none", cursor: "pointer", textAlign: "left", padding: 0, fontSize: "0.8rem", color: "rgba(248,234,216,.4)", transition: "color .2s" }}
                  onMouseEnter={e => (e.currentTarget.style.color = C.flame)}
                  onMouseLeave={e => (e.currentTarget.style.color = "rgba(248,234,216,.4)")}
                >{label}</button>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div style={{ padding: "1.25rem 0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
          <p style={{ fontSize: "0.65rem", color: "rgba(248,234,216,.18)", margin: 0 }}>
            {s.footerCopyright || `© ${new Date().getFullYear()} ${s.name}. ${t("contact.rights") || "Alle Rechte vorbehalten."}`}
          </p>
          <div style={{ display: "flex", gap: "1.25rem" }}>
            {[
              { to: `/impressum${q}`,   label: t("contact.imprint")  || "Impressum" },
              { to: `/datenschutz${q}`, label: t("contact.privacy")  || "Datenschutz" },
            ].map(({ to, label }) => (
              <Link key={to} to={to} style={{ fontSize: "0.65rem", color: "rgba(248,234,216,.18)", textDecoration: "none" }}
                onMouseEnter={e => (e.currentTarget.style.color = C.flame)}
                onMouseLeave={e => (e.currentTarget.style.color = "rgba(248,234,216,.18)")}
              >{label}</Link>
            ))}
          </div>
        </div>
      </div>

      <GrillBorder color={C.flame} opacity={0.5} />
    </footer>
  );
};

// ── Section order helpers ─────────────────────────────────────────────────────
const DOENER_SECTION_DEFS = [
  { key: "about" },
  { key: "menu" },
  { key: "gallery" },
  { key: "testimonials" },
  { key: "blog" },
  { key: "career" },
  { key: "reservation" },
  { key: "delivery" },
  { key: "tgtw" },
  { key: "marquee" },
  { key: "faq" },
];

const VALID_DOENER_KEYS = new Set(DOENER_SECTION_DEFS.map((s) => s.key));
function getDoenerSectionOrder(json: string): string[] {
  const defaultKeys = DOENER_SECTION_DEFS.map((d) => d.key);
  const appendMissing = (keys: string[]): string[] => {
    let next = keys.includes("delivery") ? keys : [...keys, "delivery"];
    if (!next.includes("tgtw")) next = [...next, "tgtw"];
    return next;
  };
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const filtered = (parsed as string[]).filter((k) => VALID_DOENER_KEYS.has(k));
      if (filtered.length > 0) return appendMissing(filtered);
    }
  } catch { /* fall through */ }
  return defaultKeys;
}

// ── Main Layout ───────────────────────────────────────────────────────────────
export function DoenerLayout({ demo = false }: { demo?: boolean }) {
  const s = useRestaurantSettings();
  const C = useDoenerColors(s.bgColor, s.accentColor);
  const { images: heroImages } = useHeroImages();

  const reservationVisible = s.reservationVisible !== "false";
  const careerVisible      = s.careerVisible      !== "false";
  const faqVisible         = s.faqVisible         !== "false";
  const hasHeroImg         = demo || heroImages.length > 0 || !!s.heroImageUrl;

  const sectionOrder = getDoenerSectionOrder(s.sectionOrder);

  const renderSection = (key: string) => {
    switch (key) {
      case "about":
        return <DoenerAbout key="about" />;
      case "menu":
        return <DoenerMenu key="menu" />;
      case "gallery":
        return (
          <section key="gallery" id="gallery" style={{ background: C.bg, padding: "7rem 2.5rem" }}>
            <GrillBorder color={C.flame} opacity={0.35} />
            <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
              <GallerySection />
            </div>
            <div style={{ marginTop: "3rem" }}><GrillBorder color={C.flame} opacity={0.35} /></div>
          </section>
        );
      case "testimonials":
        return (
          <TestimonialsSection
            key="testimonials"
            variant={(s.testimonialStyle || "tape") as TestimonialVariant}
            bg={s.testimonialsBgColor || C.sectionAlt}
            text={s.testimonialsTextColor || C.text}
            accent={C.flame}
          />
        );
      case "blog":
        return s.showBlogSection ? (
          <section key="blog" id="blog" style={{ background: C.bg, padding: "7rem 2.5rem" }}>
            <GrillBorder color={C.flame} opacity={0.35} />
            <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
              <BlogSection />
            </div>
          </section>
        ) : null;
      case "career":
        return careerVisible ? (
          <section key="career" id="karriere" style={{ background: C.bg, padding: "7rem 2.5rem" }}>
            <GrillBorder color={C.flame} opacity={0.35} />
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
      case "delivery":
        return (
          <section key="delivery" id="delivery" style={{ background: C.bg, padding: "0" }}>
            <DeliverySection demo={demo} />
          </section>
        );
      case "tgtw":
        return (
          <section key="tgtw" id="tgtw" style={{ background: C.bg, padding: "0" }}>
            <TgtwSection demo={demo} />
          </section>
        );
      case "marquee":
        return (
          <MarqueeBand
            key="marquee"
            defaultBg="#2a1608"
            defaultText="hsl(var(--accent))"
            wrapperStyle={{ borderTop: `1px solid ${C.flame}33`, borderBottom: `1px solid ${C.flame}33` }}
            itemStyle={{ fontSize: "0.78rem", letterSpacing: "0.1em", fontWeight: 700, textTransform: "uppercase" }}
            separator={<Flame size={12} style={{ opacity: 0.6 }} />}
          />
        );
      case "faq":
        return faqVisible ? (
          <FaqAccordion
            key="faq"
            theme={{
              sectionBg: C.bg,
              itemBg: C.sectionAlt,
              itemBorder: `1px solid ${C.flame}40`,
              radius: "10px",
              headingColor: C.text,
              answerColor: C.textMuted,
              accent: C.flame,
              headingFont: "var(--font-sans)",
            }}
          />
        ) : null;
      default:
        return null;
    }
  };

  return (
    <DemoModeContext.Provider value={demo}>
      <div style={{ background: C.bg }}>
        <RestaurantSeo path="/" />
        <DoenerNav overlayMode={hasHeroImg} />
        <DoenerHero />
        {sectionOrder.map((key) => renderSection(key))}
        <DoenerLocations />
        <DoenerFooter />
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
}
