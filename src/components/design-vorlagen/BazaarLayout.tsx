import { useState, useEffect, useContext, useRef } from "react";
import { MapPin, Phone, Mail, Instagram, Facebook, AlignJustify, X, Leaf, Vegan, Flame, ArrowRight, Star, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings, parsedHours, DemoModeContext } from "@/hooks/useRestaurantSettings";
import { useHeroImages } from "@/hooks/useHeroImages";
import { useGalleryImages } from "@/hooks/useGalleryImages";
import { useTranslations, getTranslation, type SupportedLang } from "@/hooks/useTranslations";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { getTenantId } from "@/hooks/useTenant";
import { defaultMenuData, type MenuTag } from "@/config/restaurant";
import CareerSection from "../CareerSection";
import BlogSection from "../BlogSection";
import ReservationSection from "../ReservationSection";
import RatingWidget from "../RatingWidget";

// ── Demo image ────────────────────────────────────────────────────────────────
const DEMO_HERO = "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1600&q=80&auto=format&fit=crop";

// ── Ornament SVG patterns ─────────────────────────────────────────────────────
const GeometricBorder = ({ color = "currentColor", opacity = 0.18 }: { color?: string; opacity?: number }) => (
  <svg width="100%" height="12" viewBox="0 0 400 12" preserveAspectRatio="xMidYMid slice" aria-hidden>
    <defs>
      <pattern id="geo" x="0" y="0" width="40" height="12" patternUnits="userSpaceOnUse">
        <polygon points="20,0 40,6 20,12 0,6" fill="none" stroke={color} strokeWidth="0.8" opacity={opacity} />
        <circle cx="20" cy="6" r="1.5" fill={color} opacity={opacity * 1.5} />
      </pattern>
    </defs>
    <rect width="100%" height="12" fill="url(#geo)" />
  </svg>
);

const StarDivider = ({ color = "currentColor" }: { color?: string }) => (
  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", margin: "1rem 0" }}>
    <div style={{ flex: 1, height: 1, background: `${color}22` }} />
    <svg width="20" height="20" viewBox="0 0 20 20" fill={color} opacity={0.5}>
      <path d="M10 1l2.39 7.26H20l-6.18 4.49 2.36 7.26L10 15.52l-6.18 4.49 2.36-7.26L0 8.26h7.61z" />
    </svg>
    <div style={{ flex: 1, height: 1, background: `${color}22` }} />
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
  const VALID: Set<MenuTag> = new Set(["v","vg","spicy"]);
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
  "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&q=70&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&q=70&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1574484284002-952d92456975?w=400&q=70&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&q=70&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400&q=70&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=70&auto=format&fit=crop",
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

// ── Hero ──────────────────────────────────────────────────────────────────────
const BazaarHero = () => {
  const s = useRestaurantSettings();
  const { images: heroImages } = useHeroImages();
  const { t } = useTranslation();
  const demo = useContext(DemoModeContext);
  const C = useBazaarColors(s.bgColor, s.accentColor);

  const heroImg = heroImages[0]?.url || s.heroImageUrl || (demo ? DEMO_HERO : "");
  const go = (id: string) => document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });

  if (heroImg) {
    return (
      <section id="home" style={{ position: "relative", height: "100svh", minHeight: 600, overflow: "hidden" }}>
        <img src={heroImg} alt={s.name} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        {/* Dark warm overlay */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(15,8,0,.55) 0%, rgba(15,8,0,.2) 40%, rgba(15,8,0,.75) 100%)" }} />
        {/* Geometric overlay pattern */}
        <div style={{ position: "absolute", inset: 0, opacity: 0.06,
          backgroundImage: "radial-gradient(circle at 1px 1px, #c9843a 1px, transparent 0)",
          backgroundSize: "32px 32px",
        }} />

        {/* Top ornament bar */}
        <div style={{ position: "absolute", top: 64, left: 0, right: 0, zIndex: 2 }}>
          <GeometricBorder color="#c9843a" opacity={0.5} />
        </div>

        {/* Content */}
        <div style={{
          position: "absolute", inset: 0, zIndex: 3,
          display: "flex", flexDirection: "column", justifyContent: "flex-end",
          maxWidth: 1280, margin: "0 auto", padding: "0 2.5rem 5rem",
          left: 0, right: 0,
        }}>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: "2rem" }}>
            <div>
              {/* Eyebrow */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
                <div style={{ width: 32, height: 1, background: C.gold }} />
                <span style={{ fontSize: "0.6rem", letterSpacing: "0.32em", textTransform: "uppercase", color: C.gold }}>{s.tagline || "Fine Cuisine · Authentic Flavors"}</span>
                <div style={{ width: 32, height: 1, background: C.gold }} />
              </div>
              <h1 style={{
                fontFamily: "var(--font-serif)",
                fontSize: "clamp(3rem, 8vw, 6.5rem)",
                fontWeight: 700, lineHeight: 0.95,
                letterSpacing: "-0.02em", color: "#f5e6c8",
                margin: 0, textShadow: "0 2px 30px rgba(0,0,0,.4)",
              }}>{s.name || "Restaurant"}</h1>
              <div style={{ display: "flex", gap: "1rem", marginTop: "2rem", flexWrap: "wrap" }}>
                <button onClick={() => go("#reservation")} style={{
                  background: C.gold, color: "#1a0e00",
                  border: "none", cursor: "pointer",
                  fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 700,
                  padding: "0.9rem 2.2rem", display: "flex", alignItems: "center", gap: 8,
                }}>{t("hero.reserve") || "Tisch reservieren"} <ArrowRight size={13} /></button>
                <button onClick={() => go("#menu")} style={{
                  background: "transparent", color: "#f5e6c8",
                  border: "1px solid rgba(201,132,58,.5)", cursor: "pointer",
                  fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase",
                  padding: "0.9rem 2.2rem",
                }}>{t("nav.menu") || "Speisekarte"}</button>
              </div>
            </div>
            {/* Address */}
            <div style={{ textAlign: "right" }}>
              {s.street && <p style={{ fontSize: "0.7rem", color: "rgba(245,230,200,.6)", letterSpacing: "0.08em", marginBottom: "0.2rem" }}>{s.street}</p>}
              {s.city && <p style={{ fontSize: "0.7rem", color: "rgba(245,230,200,.6)", letterSpacing: "0.08em" }}>{s.city}</p>}
            </div>
          </div>
        </div>

        {/* Bottom ornament */}
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, zIndex: 4 }}>
          <GeometricBorder color="#c9843a" opacity={0.4} />
        </div>
      </section>
    );
  }

  // Typography fallback
  return (
    <section id="home" style={{ background: C.bg, minHeight: "100svh", paddingTop: 76, display: "flex", flexDirection: "column" }}>
      <GeometricBorder color={C.gold} opacity={0.4} />
      <div style={{ flex: 1, maxWidth: 1280, width: "100%", margin: "0 auto", padding: "5rem 2.5rem", display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.5rem" }}>
          <div style={{ width: 40, height: 1, background: C.gold }} />
          <span style={{ fontSize: "0.6rem", letterSpacing: "0.32em", textTransform: "uppercase", color: C.gold }}>{s.tagline || "Fine Cuisine"}</span>
          <div style={{ width: 40, height: 1, background: C.gold }} />
        </div>
        <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(3.5rem, 9vw, 8rem)", fontWeight: 700, lineHeight: 0.9, letterSpacing: "-0.025em", color: C.text, marginBottom: "2rem" }}>
          {s.name || "Restaurant"}
        </h1>
        <StarDivider color={C.gold} />
        <p style={{ fontSize: "1.05rem", color: C.textMuted, lineHeight: 1.8, maxWidth: 460, marginBottom: "2.5rem", marginTop: "0.5rem" }}>
          {s.heroDescription || t("hero.description") || "Authentische Küche voller Aromen und Traditionen."}
        </p>
        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <button onClick={() => document.querySelector("#reservation")?.scrollIntoView({ behavior: "smooth" })} style={{
            background: C.gold, color: "#1a0e00", border: "none", cursor: "pointer",
            fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 700,
            padding: "0.9rem 2.4rem", display: "flex", alignItems: "center", gap: 8,
          }}>{t("hero.reserve") || "Reservieren"} <ArrowRight size={13} /></button>
          <button onClick={() => document.querySelector("#menu")?.scrollIntoView({ behavior: "smooth" })} style={{
            background: "transparent", color: C.text, border: `1px solid ${C.border}`, cursor: "pointer",
            fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase",
            padding: "0.9rem 2.4rem",
          }}>{t("nav.menu") || "Speisekarte"}</button>
        </div>
      </div>
      <GeometricBorder color={C.gold} opacity={0.4} />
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
    <section id="about" style={{ background: C.sectionAlt, padding: "7rem 2.5rem" }}>
      <GeometricBorder color={C.gold} opacity={0.3} />
      <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          {/* Image */}
          {(s.about1Url || s.about2Url) ? (
            <div style={{ position: "relative" }}>
              <img src={s.about1Url || s.about2Url} alt="" style={{ width: "100%", aspectRatio: "4/5", objectFit: "cover" }} />
              {/* Gold corner ornaments */}
              <div style={{ position: "absolute", top: -8, left: -8, width: 32, height: 32, borderTop: `2px solid ${C.gold}`, borderLeft: `2px solid ${C.gold}` }} />
              <div style={{ position: "absolute", bottom: -8, right: -8, width: 32, height: 32, borderBottom: `2px solid ${C.gold}`, borderRight: `2px solid ${C.gold}` }} />
              {s.about2Url && (
                <img src={s.about2Url} alt="" style={{ position: "absolute", bottom: "-2rem", right: "-2rem", width: "45%", aspectRatio: "1/1", objectFit: "cover", border: `3px solid ${C.sectionAlt}` }} />
              )}
            </div>
          ) : (
            <div style={{ width: "100%", aspectRatio: "4/5", background: `${C.gold}14`, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
              <div style={{ position: "absolute", top: -8, left: -8, width: 32, height: 32, borderTop: `2px solid ${C.gold}`, borderLeft: `2px solid ${C.gold}` }} />
              <div style={{ position: "absolute", bottom: -8, right: -8, width: 32, height: 32, borderBottom: `2px solid ${C.gold}`, borderRight: `2px solid ${C.gold}` }} />
              <svg width="60" height="60" viewBox="0 0 60 60" fill="none" opacity={0.2}>
                <circle cx="30" cy="30" r="28" stroke={C.gold} strokeWidth="1.5" />
                <circle cx="30" cy="30" r="20" stroke={C.gold} strokeWidth="1" />
                <path d="M30 2 L32 28 L30 30 L28 28 Z" fill={C.gold} />
                <path d="M58 30 L32 32 L30 30 L32 28 Z" fill={C.gold} />
                <path d="M30 58 L28 32 L30 30 L32 32 Z" fill={C.gold} />
                <path d="M2 30 L28 28 L30 30 L28 32 Z" fill={C.gold} />
              </svg>
            </div>
          )}

          {/* Text */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.5rem" }}>
              <div style={{ width: 32, height: 1, background: C.gold }} />
              <span style={{ fontSize: "0.6rem", letterSpacing: "0.32em", textTransform: "uppercase", color: C.gold }}>
                {t("nav.about") || "Über uns"}
              </span>
            </div>
            <h2 style={{
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(2rem, 4vw, 3.2rem)",
              fontWeight: 700, lineHeight: 1.1, letterSpacing: "-0.02em",
              color: C.text, marginBottom: "1.5rem",
            }}>{title}</h2>
            <StarDivider color={C.gold} />
            {text && (
              <p style={{ fontSize: "1rem", lineHeight: 1.9, color: C.textMuted, marginTop: "1rem" }}>{text}</p>
            )}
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
  const [cartCount, setCartCount] = useState(0);
  const [addedItem, setAddedItem] = useState<string | null>(null);

  useEffect(() => {
    if (demo) { setMenuData(DEMO_MENU); setActiveTab(DEMO_MENU[0]?.id ?? ""); return; }
    const rid = getTenantId();
    fetchMenuData(rid).then((data) => {
      const d = data ?? (defaultMenuData as MenuCategory[]);
      setMenuData(d);
      setActiveTab(d[0]?.id ?? "");
    });
  }, [demo]);

  const addToCart = (name: string) => {
    setCartCount(c => c + 1);
    setAddedItem(name);
    setTimeout(() => setAddedItem(null), 1500);
  };

  const activeCategory = menuData.find(c => c.id === activeTab) ?? menuData[0];

  const tagIcons = {
    v:     { icon: Leaf,  label: t("menu.vegetarian"), color: C.gold },
    vg:    { icon: Vegan, label: t("menu.vegan"),       color: C.gold },
    spicy: { icon: Flame, label: t("menu.spicy"),       color: "#e05c2a" },
  };

  return (
    <section id="menu" style={{ background: C.bg, padding: "7rem 2.5rem" }}>
      <GeometricBorder color={C.gold} opacity={0.3} />
      <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "3.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", justifyContent: "center", marginBottom: "1rem" }}>
            <div style={{ width: 40, height: 1, background: C.gold }} />
            <span style={{ fontSize: "0.6rem", letterSpacing: "0.32em", textTransform: "uppercase", color: C.gold }}>
              {t("nav.menu") || "Speisekarte"}
            </span>
            <div style={{ width: 40, height: 1, background: C.gold }} />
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
          {cartCount > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: C.gold }}>
              <ShoppingBag size={16} />
              <span style={{ fontSize: "0.75rem", fontWeight: 700 }}>{cartCount} gewählt</span>
            </div>
          )}
        </div>

        {/* Toast notification */}
        {addedItem && (
          <div style={{
            position: "fixed", bottom: "2rem", right: "2rem", zIndex: 100,
            background: C.gold, color: "#1a0e00",
            padding: "0.75rem 1.5rem", fontSize: "0.8rem", fontWeight: 700,
            boxShadow: "0 8px 32px rgba(0,0,0,.3)",
          }}>
            ✓ {addedItem} hinzugefügt
          </div>
        )}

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
                    {item.tags && item.tags.length > 0 && (
                      <div style={{ position: "absolute", top: "0.6rem", left: "0.6rem", display: "flex", gap: "0.3rem" }}>
                        {item.tags.map(tag => {
                          const tg = tagIcons[tag as keyof typeof tagIcons];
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
                    <p style={{ fontSize: "0.8rem", color: C.textMuted, lineHeight: 1.65, margin: "0 0 1rem" }}>{desc}</p>
                    <button onClick={() => addToCart(name)} style={{
                      width: "100%", padding: "0.65rem",
                      background: "transparent",
                      border: `1px solid ${C.border}`,
                      color: C.gold, cursor: "pointer",
                      fontSize: "0.62rem", letterSpacing: "0.16em", textTransform: "uppercase", fontWeight: 700,
                      display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem",
                      transition: "all .2s",
                    }}
                    onMouseEnter={e => { const el = e.currentTarget; el.style.background = C.gold; el.style.color = "#1a0e00"; el.style.borderColor = C.gold; }}
                    onMouseLeave={e => { const el = e.currentTarget; el.style.background = "transparent"; el.style.color = C.gold; el.style.borderColor = C.border; }}
                    >
                      <ShoppingBag size={12} /> Auswählen
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Legend */}
        <div style={{ display: "flex", justifyContent: "center", gap: "1.5rem", marginTop: "3rem", flexWrap: "wrap" }}>
          {[
            { icon: Leaf,  label: t("menu.vegetarian"), color: C.gold },
            { icon: Vegan, label: t("menu.vegan"),       color: C.gold },
            { icon: Flame, label: t("menu.spicy"),       color: "#e05c2a" },
          ].map(({ icon: Icon, label, color }) => (
            <span key={label} style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.72rem", color: C.textFaint }}>
              <Icon size={12} color={color} /> {label}
            </span>
          ))}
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
    <section style={{ background: C.sectionAlt, padding: "4rem 2.5rem" }}>
      <GeometricBorder color={C.gold} opacity={0.3} />
      <div style={{ maxWidth: 1280, margin: "2rem auto 0", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "2rem" }}>
        <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(1.6rem, 3vw, 2.4rem)", fontWeight: 700, color: C.text, margin: 0, letterSpacing: "-0.02em" }}>
          {t("contact.hours_title") || "Öffnungszeiten"}
        </h3>
        <div style={{ display: "flex", gap: "2.5rem", flexWrap: "wrap" }}>
          {hours.map((h, i) => (
            <div key={i} style={{ textAlign: "center" }}>
              <p style={{ fontSize: "0.55rem", letterSpacing: "0.2em", textTransform: "uppercase", color: C.gold, marginBottom: "0.4rem" }}>{h.day}</p>
              <p style={{ fontSize: "0.85rem", color: C.text, fontWeight: 500 }}>{h.time}</p>
            </div>
          ))}
        </div>
      </div>
      <div style={{ marginTop: "2rem" }}><GeometricBorder color={C.gold} opacity={0.3} /></div>
    </section>
  );
};

// ── Gallery ───────────────────────────────────────────────────────────────────
const BazaarGallery = () => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const { images: galleryImages } = useGalleryImages();
  const C = useBazaarColors(s.bgColor, s.accentColor);

  const imgs = galleryImages.length > 0
    ? galleryImages.map(g => g.url)
    : [s.gallery1Url, s.gallery2Url, s.gallery3Url, s.gallery4Url, s.gallery5Url, s.gallery6Url].filter(Boolean) as string[];

  if (!imgs.length) return null;

  return (
    <section id="gallery" style={{ background: C.bg, padding: "7rem 2.5rem" }}>
      <GeometricBorder color={C.gold} opacity={0.3} />
      <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
        <div style={{ textAlign: "center", marginBottom: "3rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", justifyContent: "center", marginBottom: "1rem" }}>
            <div style={{ width: 40, height: 1, background: C.gold }} />
            <span style={{ fontSize: "0.6rem", letterSpacing: "0.32em", textTransform: "uppercase", color: C.gold }}>{t("nav.gallery") || "Galerie"}</span>
            <div style={{ width: 40, height: 1, background: C.gold }} />
          </div>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(2rem, 4vw, 3rem)", fontWeight: 700, color: C.text, margin: 0 }}>
            {t("gallery.title") || "Einblicke"}
          </h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {imgs.slice(0, 6).map((url, i) => (
            <div key={i} style={{ position: "relative", overflow: "hidden", aspectRatio: i === 0 ? "16/9" : "4/3" }} className={i === 0 ? "col-span-2 md:col-span-1 md:row-span-2" : ""}>
              <img src={url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform .5s" }}
                onMouseEnter={e => ((e.target as HTMLImageElement).style.transform = "scale(1.06)")}
                onMouseLeave={e => ((e.target as HTMLImageElement).style.transform = "scale(1)")}
              />
              {/* Gold corner on first image */}
              {i === 0 && <>
                <div style={{ position: "absolute", top: 8, left: 8, width: 24, height: 24, borderTop: `2px solid ${C.gold}`, borderLeft: `2px solid ${C.gold}` }} />
                <div style={{ position: "absolute", bottom: 8, right: 8, width: 24, height: 24, borderBottom: `2px solid ${C.gold}`, borderRight: `2px solid ${C.gold}` }} />
              </>}
            </div>
          ))}
        </div>
      </div>
      <div style={{ marginTop: "3rem" }}><GeometricBorder color={C.gold} opacity={0.3} /></div>
    </section>
  );
};

// ── Footer ────────────────────────────────────────────────────────────────────
const BazaarFooter = () => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const C = useBazaarColors(s.bgColor, s.accentColor);
  const hours = parsedHours(s.hoursJson);
  const go = (id: string) => document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <footer id="contact" style={{ background: C.footerBg, color: "#f5e6c8" }}>
      <GeometricBorder color={C.gold} opacity={0.45} />

      {/* CTA Banner */}
      <div style={{ borderBottom: "1px solid rgba(201,132,58,.12)", padding: "5rem 2.5rem" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "2rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
              <div style={{ width: 32, height: 1, background: C.gold }} />
              <span style={{ fontSize: "0.6rem", letterSpacing: "0.32em", textTransform: "uppercase", color: C.gold }}>{t("nav.reservation") || "Reservierung"}</span>
            </div>
            <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(1.8rem, 4vw, 3rem)", fontWeight: 700, color: "#f5e6c8", letterSpacing: "-0.02em", lineHeight: 1.1, margin: 0 }}>
              {t("reservation.title") || "Reservieren Sie Ihren Tisch"}
            </h2>
          </div>
          <button onClick={() => go("#reservation")} style={{
            background: C.gold, color: "#1a0e00", border: "none", cursor: "pointer",
            fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 700,
            padding: "1rem 2.6rem", display: "flex", alignItems: "center", gap: 10, flexShrink: 0,
          }}>{t("hero.reserve") || "Jetzt reservieren"} <ArrowRight size={14} /></button>
        </div>
      </div>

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
            © {new Date().getFullYear()} {s.name}. {t("contact.rights") || "Alle Rechte vorbehalten."}
          </p>
          <Link to="/impressum" style={{ fontSize: "0.65rem", color: "rgba(245,230,200,.18)", textDecoration: "none" }}
            onMouseEnter={e => (e.currentTarget.style.color = C.gold)}
            onMouseLeave={e => (e.currentTarget.style.color = "rgba(245,230,200,.18)")}
          >{t("contact.imprint") || "Impressum"}</Link>
        </div>
      </div>

      <GeometricBorder color={C.gold} opacity={0.45} />
    </footer>
  );
};

// ── Main Layout ───────────────────────────────────────────────────────────────
export function BazaarLayout({ demo = false }: { demo?: boolean }) {
  const s = useRestaurantSettings();
  const C = useBazaarColors(s.bgColor, s.accentColor);
  const { images: heroImages } = useHeroImages();

  const reservationVisible = s.reservationVisible !== "false";
  const careerVisible      = s.careerVisible      !== "false";
  const hasHeroImg         = demo || heroImages.length > 0 || !!s.heroImageUrl;

  return (
    <DemoModeContext.Provider value={demo}>
      <div style={{ background: C.bg }}>
        <BazaarNav overlayMode={hasHeroImg} />
        <BazaarHero />
        <BazaarAbout />
        <BazaarHours />
        <BazaarMenu />
        <BazaarGallery />

        {s.showBlogSection && (
          <section id="blog" style={{ background: C.sectionAlt, padding: "7rem 2.5rem" }}>
            <GeometricBorder color={C.gold} opacity={0.3} />
            <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
              <BlogSection />
            </div>
          </section>
        )}

        {careerVisible && (
          <section id="karriere" style={{ background: C.bg, padding: "7rem 2.5rem" }}>
            <GeometricBorder color={C.gold} opacity={0.3} />
            <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
              <CareerSection />
            </div>
          </section>
        )}

        {reservationVisible && (
          <section id="reservation" style={{ background: C.sectionAlt, padding: "0" }}>
            <ReservationSection demo={demo} />
          </section>
        )}

        <BazaarFooter />
        <RatingWidget />
      </div>
    </DemoModeContext.Provider>
  );
}
