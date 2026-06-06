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
import TestimonialsSection, { type TestimonialVariant } from "@/components/TestimonialsSection";

// ── Demo image ─────────────────────────────────────────────────────────────────
const DEMO_HERO = "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=1600&q=80&auto=format&fit=crop";

// ── SVG Ornamente ──────────────────────────────────────────────────────────────

// Japanischer Trennstrich mit Kirschblüten-Akzent
const SakuraDivider = ({ color = "currentColor" }: { color?: string }) => (
  <div style={{ display: "flex", alignItems: "center", gap: "1rem", margin: "1.25rem 0" }}>
    <div style={{ flex: 1, height: 1, background: `linear-gradient(to right, transparent, ${color}55)` }} />
    {/* Kirschblüte – 5 Blütenblätter */}
    <svg width="28" height="28" viewBox="0 0 28 28" style={{ flexShrink: 0 }}>
      {[0, 72, 144, 216, 288].map((deg, i) => (
        <ellipse
          key={i}
          cx="14" cy="14"
          rx="3.5" ry="6.5"
          fill={color}
          opacity="0.7"
          transform={`rotate(${deg} 14 14) translate(0,-5)`}
        />
      ))}
      <circle cx="14" cy="14" r="2.5" fill={color} opacity="0.9" />
    </svg>
    <div style={{ flex: 1, height: 1, background: `linear-gradient(to left, transparent, ${color}55)` }} />
  </div>
);

// Wellen-Trennlinie — typisch japanisch/chinesisch
const WaveBorder = ({ color = "currentColor", opacity = 0.2 }: { color?: string; opacity?: number }) => (
  <svg width="100%" height="14" viewBox="0 0 400 14" preserveAspectRatio="xMidYMid slice" aria-hidden>
    <path
      d="M0,7 C25,1 50,13 75,7 C100,1 125,13 150,7 C175,1 200,13 225,7 C250,1 275,13 300,7 C325,1 350,13 375,7 C400,1 425,13 450,7"
      fill="none"
      stroke={color}
      strokeWidth="1.5"
      opacity={opacity}
    />
  </svg>
);

// Kleines Kanji-artiges Dekor-Quadrat
const AsiaEyebrow = ({ label, color }: { label: string; color: string }) => (
  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.25rem" }}>
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" style={{ flexShrink: 0 }}>
      <rect x="3" y="3" width="14" height="14" stroke={color} strokeWidth="1" opacity="0.5" />
      <rect x="6" y="6" width="8" height="8" fill={color} opacity="0.6" />
    </svg>
    <span style={{ fontSize: "0.58rem", letterSpacing: "0.36em", textTransform: "uppercase", color }}>{label}</span>
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" style={{ flexShrink: 0 }}>
      <rect x="3" y="3" width="14" height="14" stroke={color} strokeWidth="1" opacity="0.5" />
      <rect x="6" y="6" width="8" height="8" fill={color} opacity="0.6" />
    </svg>
  </div>
);

// ── Scrollende 3D-Essstäbchen ──────────────────────────────────────────────────
const FloatingChopsticks = ({ accent }: { accent: string }) => {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    let frame: number;
    const onScroll = () => {
      if (!ref.current) return;
      const scrollY = window.scrollY;
      const rotate1 = -22 + scrollY * 0.025;
      const rotate2 = 22 - scrollY * 0.025;
      const translateY = -Math.min(scrollY * 0.12, 60);
      const opacity = Math.max(0, 1 - scrollY / 600);
      ref.current.style.transform = `translateY(${translateY}px)`;
      ref.current.style.opacity = String(opacity);
      const stick1 = ref.current.querySelector<SVGGElement>("#stick1");
      const stick2 = ref.current.querySelector<SVGGElement>("#stick2");
      if (stick1) stick1.style.transform = `rotate(${rotate1}deg)`;
      if (stick2) stick2.style.transform = `rotate(${rotate2}deg)`;
    };
    const tick = () => { onScroll(); frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <svg
      ref={ref}
      width="160"
      height="220"
      viewBox="0 0 160 220"
      style={{
        position: "fixed",
        top: "18%",
        right: "5%",
        zIndex: 5,
        pointerEvents: "none",
        transformOrigin: "80px 220px",
        transition: "opacity .15s",
        filter: `drop-shadow(0 8px 24px ${accent}55)`,
      }}
      aria-hidden
    >
      <defs>
        <linearGradient id="stickGrad1" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%"   stopColor="#f5e6c8" stopOpacity="0.95" />
          <stop offset="40%"  stopColor="#c8a96e" stopOpacity="1" />
          <stop offset="100%" stopColor={accent}  stopOpacity="1" />
        </linearGradient>
        <linearGradient id="stickGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%"   stopColor="#f5e6c8" stopOpacity="0.95" />
          <stop offset="40%"  stopColor="#c8a96e" stopOpacity="1" />
          <stop offset="100%" stopColor={accent}  stopOpacity="0.85" />
        </linearGradient>
        <filter id="stickShadow">
          <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor={accent} floodOpacity="0.35" />
        </filter>
      </defs>

      {/* Stäbchen 1 — links, leicht nach links geneigt */}
      <g
        id="stick1"
        style={{ transformOrigin: "68px 210px", transform: "rotate(-22deg)" }}
      >
        {/* Schatten-Strich */}
        <rect x="64.5" y="4" width="7" height="208" rx="3.5" fill="rgba(0,0,0,0.25)" transform="translate(3,4)" />
        {/* Hauptstab */}
        <rect x="64.5" y="4" width="7" height="208" rx="3.5" fill="url(#stickGrad1)" filter="url(#stickShadow)" />
        {/* Glanz-Highlight */}
        <rect x="65.5" y="10" width="2" height="80" rx="1" fill="rgba(255,255,255,0.45)" />
        {/* Gespitzte Spitze */}
        <ellipse cx="68" cy="4" rx="3.5" ry="2" fill="#f5e6c8" opacity="0.9" />
        {/* Dekor-Ringe oben */}
        {[18, 26, 34].map((y, i) => (
          <rect key={i} x="63" y={y} width="10" height="1.5" rx="0.75" fill={accent} opacity={0.55 - i * 0.1} />
        ))}
        {/* Rotes Dekor-Band */}
        <rect x="62" y="45" width="12" height="6" rx="1" fill={accent} opacity="0.7" />
        <rect x="63" y="46.5" width="10" height="1" rx="0.5" fill="rgba(255,255,255,0.4)" />
      </g>

      {/* Stäbchen 2 — rechts, leicht nach rechts geneigt */}
      <g
        id="stick2"
        style={{ transformOrigin: "92px 210px", transform: "rotate(22deg)" }}
      >
        <rect x="88.5" y="4" width="7" height="208" rx="3.5" fill="rgba(0,0,0,0.25)" transform="translate(3,4)" />
        <rect x="88.5" y="4" width="7" height="208" rx="3.5" fill="url(#stickGrad2)" filter="url(#stickShadow)" />
        <rect x="89.5" y="10" width="2" height="80" rx="1" fill="rgba(255,255,255,0.45)" />
        <ellipse cx="92" cy="4" rx="3.5" ry="2" fill="#f5e6c8" opacity="0.9" />
        {[18, 26, 34].map((y, i) => (
          <rect key={i} x="87" y={y} width="10" height="1.5" rx="0.75" fill={accent} opacity={0.55 - i * 0.1} />
        ))}
        <rect x="86" y="45" width="12" height="6" rx="1" fill={accent} opacity="0.7" />
        <rect x="87" y="46.5" width="10" height="1" rx="0.5" fill="rgba(255,255,255,0.4)" />
      </g>

      {/* Kleines Kirschblüten-Ornament zwischen den Stäbchen oben */}
      {[0, 72, 144, 216, 288].map((deg, i) => (
        <ellipse
          key={i}
          cx="80" cy="2"
          rx="2" ry="4"
          fill={accent}
          opacity="0.65"
          transform={`rotate(${deg} 80 2) translate(0,-4)`}
        />
      ))}
      <circle cx="80" cy="2" r="1.5" fill={accent} opacity="0.9" />
    </svg>
  );
};

// ── Farbpalette ────────────────────────────────────────────────────────────────
function useAsiaColors(bgHex: string, accentHex: string) {
  const bg = bgHex || "#0d0d0d";
  const accent = accentHex || "#c0392b";
  const dark = parseInt((bg || "#0d0d0d").replace("#", "").slice(0, 2), 16) < 100;
  return {
    bg,
    accent,
    text:       dark ? "#f0ece4"              : "#1a0a00",
    textMuted:  dark ? "rgba(240,236,228,.6)" : "rgba(26,10,0,.55)",
    textFaint:  dark ? "rgba(240,236,228,.3)" : "rgba(26,10,0,.3)",
    border:     dark ? `rgba(192,57,43,.18)`  : `rgba(192,57,43,.2)`,
    cardBg:     dark ? "rgba(255,255,255,.04)": "#fff8f5",
    sectionAlt: dark ? "#1a0808"              : "#fff0ee",
    footerBg:   "#0d0000",
    red:        accent,
    gold:       "#c9a84c",
  };
}

// ── Stat card shape helper ────────────────────────────────────────────────────
function StatCard({ value, label, shape, color, accent }: { value: string; label: string; shape: string; color: string; accent: string }) {
  const bg = color || accent;
  const content = (
    <>
      <p style={{ fontFamily: "var(--font-serif)", fontSize: "1.6rem", fontWeight: 700, color: shape === "none" ? accent : "#fff", margin: 0, lineHeight: 1 }}>{value}</p>
      <p style={{ fontSize: "0.6rem", color: shape === "none" ? "rgba(240,236,228,.35)" : "rgba(255,255,255,.75)", textTransform: "uppercase", letterSpacing: "0.15em", margin: "0.3rem 0 0" }}>{label}</p>
    </>
  );
  if (shape === "none") return <div>{content}</div>;
  if (shape === "circle") return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 96, height: 96, borderRadius: "50%", background: bg, padding: "0.5rem", textAlign: "center" }}>{content}</div>
  );
  if (shape === "diamond") return (
    <div style={{ position: "relative", width: 100, height: 100, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", inset: 0, background: bg, transform: "rotate(45deg)", borderRadius: 4 }} />
      <div style={{ position: "relative", zIndex: 1, textAlign: "center" }}>{content}</div>
    </div>
  );
  if (shape === "hexagon") return (
    <div style={{ position: "relative", width: 100, height: 90, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width="100" height="90" viewBox="0 0 100 90" style={{ position: "absolute", inset: 0 }}>
        <polygon points="50,2 96,26 96,74 50,98 4,74 4,26" fill={bg} />
      </svg>
      <div style={{ position: "relative", zIndex: 1, textAlign: "center" }}>{content}</div>
    </div>
  );
  // square (default)
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 96, height: 96, borderRadius: 4, background: bg, padding: "0.5rem", textAlign: "center" }}>{content}</div>
  );
}

// ── Menu data ──────────────────────────────────────────────────────────────────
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

const DEMO_MENU: MenuCategory[] = [
  {
    id: "sushi",
    label: "Sushi & Sashimi",
    items: [
      { name: "Salmon Nigiri (2 Stk.)",  description: "Frischer Lachs auf handgeformtem Sushireis mit Wasabi",            price: "7,90",  tags: ["popular"], image_url: "https://images.unsplash.com/photo-1553621042-f6e147245754?w=400&q=70&auto=format&fit=crop" },
      { name: "Thunfisch Sashimi",        description: "6 Scheiben feinstes Blauflossen-Thunfisch, Ingwer & Sojasoße",    price: "14,90",                    image_url: "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=400&q=70&auto=format&fit=crop" },
      { name: "California Roll (8 Stk.)", description: "Krabbenfleisch, Avocado, Gurke, Sesam",                           price: "10,50", tags: ["popular"], image_url: "https://images.unsplash.com/photo-1559410545-0bdcd187e0a6?w=400&q=70&auto=format&fit=crop" },
      { name: "Spicy Tuna Roll (8 Stk.)", description: "Scharfer Thunfisch, Sriracha-Mayo, Frühlingszwiebeln",            price: "12,90", tags: ["spicy"],   image_url: "https://images.unsplash.com/photo-1611143669185-af224c5e3252?w=400&q=70&auto=format&fit=crop" },
      { name: "Avocado Roll (6 Stk.)",    description: "Reife Avocado, Sesam, Sojasoße — leicht & frisch",                price: "8,50",  tags: ["v", "vg"], image_url: "https://images.unsplash.com/photo-1562802378-063ec186a863?w=400&q=70&auto=format&fit=crop" },
      { name: "Lachs-Avocado Maki (6)",   description: "Klassische Maki-Rolle mit Lachs und cremiger Avocado",            price: "9,90",                     image_url: "https://images.unsplash.com/photo-1540648639573-8c848de23f0a?w=400&q=70&auto=format&fit=crop" },
    ],
  },
  {
    id: "ramen",
    label: "Ramen & Nudelgerichte",
    items: [
      { name: "Tonkotsu Ramen",           description: "18h-Schweinebrühe, Chashu-Schweinebauch, Ajitsuke-Ei, Nori",     price: "15,90", tags: ["popular", "hot"], image_url: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=400&q=70&auto=format&fit=crop" },
      { name: "Miso Ramen (vegan)",        description: "Reiche Misobrühe, Tofu, Maiskörner, Wakame, Bambussprossen",     price: "13,90", tags: ["v", "vg", "hot"], image_url: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=400&q=70&auto=format&fit=crop" },
      { name: "Pad Thai",                  description: "Reisnudeln, Garnelen, Erdnüsse, Sojasprossen, Tamarindensauce",  price: "14,50", tags: ["popular"],        image_url: "https://images.unsplash.com/photo-1562802378-063ec186a863?w=400&q=70&auto=format&fit=crop" },
      { name: "Udon mit Teriyaki-Huhn",   description: "Dicke Udon-Nudeln, gegrilltes Hühnchen, Teriyaki-Glasur",        price: "13,90",                           image_url: "https://images.unsplash.com/photo-1540648639573-8c848de23f0a?w=400&q=70&auto=format&fit=crop" },
      { name: "Spicy Tan Tan Men",         description: "Sesam-Chili-Brühe, Hackfleisch, Spinat, Chili-Öl",              price: "14,90", tags: ["spicy", "hot"],   image_url: "https://images.unsplash.com/photo-1574484284002-952d92456975?w=400&q=70&auto=format&fit=crop" },
      { name: "Yakisoba",                  description: "Gebratene Weizennudeln, Gemüse, Soße, Aonori",                   price: "12,50", tags: ["v"],              image_url: "https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=400&q=70&auto=format&fit=crop" },
    ],
  },
  {
    id: "dimsum",
    label: "Dim Sum & Vorspeisen",
    items: [
      { name: "Gyoza (6 Stk.)",           description: "Handgefaltete Teigtaschen, Schwein & Kohl, Ponzu-Dip",           price: "8,90",  tags: ["popular"],        image_url: "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=400&q=70&auto=format&fit=crop" },
      { name: "Har Gow (4 Stk.)",         description: "Gedämpfte Garnelen-Teigtaschen, hauchdünner Reisteig",           price: "9,50",                            image_url: "https://images.unsplash.com/photo-1574484284002-952d92456975?w=400&q=70&auto=format&fit=crop" },
      { name: "Edamame",                   description: "Gedämpfte Sojabohnen mit Meersalz",                              price: "5,50",  tags: ["v", "vg"],        image_url: "https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=400&q=70&auto=format&fit=crop" },
      { name: "Takoyaki (6 Stk.)",        description: "Krustenbällchen mit Oktopus, Okonomiyaki-Soße, Mayonnaise",      price: "9,90",                            image_url: "https://images.unsplash.com/photo-1617196034183-421b4040ed20?w=400&q=70&auto=format&fit=crop" },
      { name: "Miso-Suppe",               description: "Klassische japanische Misosuppe, Tofu, Wakame, Frühlingszwiebeln", price: "4,50", tags: ["v", "vg", "hot"], image_url: "https://images.unsplash.com/photo-1553621042-f6e147245754?w=400&q=70&auto=format&fit=crop" },
      { name: "Agedashi Tofu",            description: "Knuspriger frittierter Tofu in Dashi-Brühe, Daikon, Ingwer",     price: "8,50",  tags: ["v"],              image_url: "https://images.unsplash.com/photo-1559410545-0bdcd187e0a6?w=400&q=70&auto=format&fit=crop" },
    ],
  },
];

// ── Nav ────────────────────────────────────────────────────────────────────────
const AsiaNav = ({ overlayMode = false }: { overlayMode?: boolean }) => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const C = useAsiaColors(s.bgColor, s.accentColor);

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
        borderBottom: isOverlay ? "none" : `1px solid ${C.border}`,
        transition: "background .35s, border-color .35s",
      }}>
        {!isOverlay && <WaveBorder color={C.accent} opacity={0.3} />}
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 2rem", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between" }}>

          {/* Vertikale Rote Linie + Logo */}
          <button onClick={() => go("#home")} style={{ background: "none", border: "none", cursor: "pointer", padding: 0, display: "flex", alignItems: "center", gap: "0.65rem" }}>
            <div style={{ width: 3, height: 22, background: C.accent, borderRadius: 2 }} />
            <span style={{
              fontFamily: "var(--font-serif)", fontSize: "1.1rem", fontWeight: 700,
              letterSpacing: "0.06em", textTransform: "uppercase",
              color: isOverlay ? "#f0ece4" : C.text,
              transition: "color .3s",
            }}>{s.name || "Restaurant"}</span>
          </button>

          <nav className="hidden md:flex items-center gap-7">
            {links.map(({ id, label }) => (
              <button key={id} onClick={() => go(id)} style={{
                background: "none", border: "none", cursor: "pointer",
                fontSize: "0.68rem", letterSpacing: "0.12em", textTransform: "uppercase",
                color: isOverlay ? "rgba(240,236,228,.75)" : C.textMuted,
                padding: 0, transition: "color .2s",
              }}
                onMouseEnter={e => (e.currentTarget.style.color = C.accent)}
                onMouseLeave={e => (e.currentTarget.style.color = isOverlay ? "rgba(240,236,228,.75)" : C.textMuted)}
              >{label}</button>
            ))}
          </nav>

          <button onClick={() => go("#reservation")} className="hidden md:flex items-center gap-2" style={{
            background: C.accent, color: "#fff",
            border: "none", cursor: "pointer",
            fontSize: "0.65rem", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 700,
            padding: "0.5rem 1.5rem",
          }}>
            {t("hero.reserve") || "Reservieren"} <ArrowRight size={11} />
          </button>

          <button onClick={() => setOpen(!open)} className="md:hidden" style={{ background: "none", border: "none", cursor: "pointer", color: isOverlay ? "#f0ece4" : C.text, padding: 4 }}>
            {open ? <X size={22} /> : <AlignJustify size={22} />}
          </button>
        </div>
      </header>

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
              fontSize: "0.75rem", letterSpacing: "0.12em", textTransform: "uppercase", color: C.text,
            }}>{label}</button>
          ))}
          <button onClick={() => go("#reservation")} style={{
            marginTop: "1.5rem", display: "block", width: "100%", textAlign: "center",
            background: C.accent, color: "#fff", border: "none", cursor: "pointer",
            padding: "0.9rem", fontSize: "0.7rem", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 700,
          }}>{t("hero.reserve") || "Reservieren"}</button>
        </div>
      )}
    </>
  );
};

// ── Hero — Split-Layout: Text links · Bild rechts ──────────────────────────────
const AsiaHero = () => {
  const s = useRestaurantSettings();
  const { images: heroImages } = useHeroImages();
  const { t, i18n } = useTranslation();
  const { translations } = useTranslations();
  const lang = i18n.language.split("-")[0] as SupportedLang;
  const demo = useContext(DemoModeContext);
  const C = useAsiaColors(s.bgColor, s.accentColor);

  const tr = (key: string) => getTranslation(translations, "about", "about", key, lang);
  const heroImg = heroImages[0]?.url || s.heroImageUrl || (demo ? DEMO_HERO : "");
  const go = (id: string) => document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <section id="home" style={{
      minHeight: "100svh", position: "relative", overflow: "hidden",
      paddingTop: 64, display: "flex", flexDirection: "column",
      background: C.bg,
    }}>

      {/* Subtiles Raster-Muster im Hintergrund */}
      <div style={{ position: "absolute", inset: 0, zIndex: 0, opacity: 0.04, pointerEvents: "none" }}>
        <svg width="100%" height="100%">
          <defs>
            <pattern id="heroGrid" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
              <path d="M 60 0 L 0 0 0 60" fill="none" stroke={C.accent} strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#heroGrid)" />
        </svg>
      </div>

      {/* Großer roter Halbkreis-Akzent rechts */}
      <div className="hidden lg:block" style={{
        position: "absolute", right: -80, top: "50%",
        transform: "translateY(-50%)",
        width: 560, height: 560,
        borderRadius: "50%",
        background: `radial-gradient(circle at center, ${C.accent}18 0%, ${C.accent}06 60%, transparent 100%)`,
        zIndex: 1,
        pointerEvents: "none",
      }} />

      {/* 3D Essstäbchen — nur auf Desktop sichtbar */}
      <div className="hidden lg:block">
        <FloatingChopsticks accent={C.accent} />
      </div>

      {/* Desktop: Split-Layout */}
      <div className="hidden lg:flex" style={{ flex: 1, maxWidth: 1280, margin: "0 auto", width: "100%", padding: "0 3rem", alignItems: "center", gap: "4rem", position: "relative", zIndex: 3 }}>

        {/* Links: Text */}
        <div style={{ flex: "0 0 52%", paddingRight: "2rem" }}>
          {/* Eyebrow mit animierter Linie */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "2rem" }}>
            <div style={{ width: 40, height: 2, background: `linear-gradient(to right, ${C.accent}, transparent)` }} />
            <span style={{ fontSize: "0.58rem", letterSpacing: "0.42em", textTransform: "uppercase", color: C.accent, fontWeight: 600 }}>
              {s.tagline || "Authentisch · Frisch · Leidenschaftlich"}
            </span>
          </div>

          <h1 style={{
            fontFamily: "var(--font-serif)",
            fontSize: "clamp(3.5rem, 5.5vw, 6.5rem)",
            fontWeight: 800, lineHeight: 0.9,
            letterSpacing: "-0.04em", color: "#f0ece4",
            margin: "0 0 0.3rem",
          }}>{s.name?.split(" ")[0] || "Sakura"}</h1>
          {s.name?.includes(" ") && (
            <h1 style={{
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(3.5rem, 5.5vw, 6.5rem)",
              fontWeight: 800, lineHeight: 0.9,
              letterSpacing: "-0.04em",
              color: "transparent",
              WebkitTextStroke: `2px ${C.accent}`,
              margin: "0 0 2rem",
            }}>{s.name.split(" ").slice(1).join(" ")}</h1>
          )}

          <SakuraDivider color={C.accent} />

          <p style={{ fontSize: "1rem", color: "rgba(240,236,228,.6)", lineHeight: 1.9, marginBottom: "3rem", marginTop: "1rem", maxWidth: 460 }}>
            {s.heroDescription || t("hero.description") || "Erleben Sie die Vielfalt asiatischer Küche — frische Zutaten, traditionelle Rezepte und ein unvergessliches Ambiente."}
          </p>

          <div style={{ display: "flex", gap: "1rem" }}>
            <button onClick={() => go("#reservation")} style={{
              background: C.accent, color: "#fff", border: "none", cursor: "pointer",
              fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 700,
              padding: "1rem 2.4rem", display: "flex", alignItems: "center", gap: 10,
              clipPath: "polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))",
            }}>{t("hero.reserve") || "Tisch reservieren"} <ArrowRight size={13} /></button>
            <button onClick={() => go("#menu")} style={{
              background: "transparent", color: "#f0ece4",
              border: `1px solid ${C.accent}50`, cursor: "pointer",
              fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase",
              padding: "1rem 2.4rem",
              transition: "border-color .2s, background .2s",
            }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = C.accent; (e.currentTarget as HTMLButtonElement).style.background = `${C.accent}15`; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = `${C.accent}50`; (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
            >{t("nav.menu") || "Speisekarte"}</button>
          </div>

          {/* Trust-Badges — editierbar via Admin → Über uns → Statistiken */}
          <div style={{ display: "flex", gap: "2rem", marginTop: "3rem", flexWrap: "wrap", alignItems: "center" }}>
            {[
              { value: s.stat1Value || "20+",   label: s.stat1Label || "Jahre Erfahrung" },
              { value: s.stat2Value || "50+",   label: s.stat2Label || "Gerichte" },
              { value: s.stat3Value || "★ 4.9", label: s.stat3Label || "Google Rating" },
            ].map(({ value, label }) => (
              <StatCard key={label} value={value} label={label} shape={s.statShape || "none"} color={s.statColor} accent={C.accent} />
            ))}
          </div>
        </div>

        {/* Rechts: Bild mit Rahmen-Dekor */}
        <div style={{ flex: 1, position: "relative" }}>
          {heroImg ? (
            <>
              {/* Dekor-Rahmen dahinter */}
              <div style={{
                position: "absolute", top: -16, right: -16, bottom: 16, left: 16,
                border: `1px solid ${C.accent}30`,
                pointerEvents: "none", zIndex: 0,
              }} />
              {/* Rote Ecke oben-links */}
              <div style={{ position: "absolute", top: -4, left: 4, width: 32, height: 32, borderTop: `3px solid ${C.accent}`, borderLeft: `3px solid ${C.accent}`, zIndex: 4, pointerEvents: "none" }} />
              {/* Rote Ecke unten-rechts */}
              <div style={{ position: "absolute", bottom: 28, right: -12, width: 32, height: 32, borderBottom: `3px solid ${C.accent}`, borderRight: `3px solid ${C.accent}`, zIndex: 4, pointerEvents: "none" }} />

              <img src={heroImg} alt={s.name} style={{
                width: "100%", aspectRatio: "3/4", objectFit: "cover",
                display: "block", position: "relative", zIndex: 2,
                clipPath: "polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 20px 100%, 0 calc(100% - 20px))",
              }} />

              {/* Schwebendes Zitat-Karte */}
              <div style={{
                position: "absolute", bottom: -20, left: -30, zIndex: 5,
                background: C.bg, border: `1px solid ${C.accent}40`,
                padding: "1rem 1.5rem", maxWidth: 220,
              }}>
                <p style={{ fontFamily: "var(--font-serif)", fontSize: "1rem", color: "#f0ece4", margin: 0, fontStyle: "italic" }}>
                  "Frische Zutaten, alte Seele."
                </p>
                <p style={{ fontSize: "0.58rem", letterSpacing: "0.2em", color: C.accent, textTransform: "uppercase", margin: "0.5rem 0 0" }}>
                  — Küchenchef
                </p>
              </div>
            </>
          ) : (
            <div style={{
              width: "100%", aspectRatio: "3/4",
              background: `linear-gradient(135deg, ${C.accent}25 0%, ${C.bg} 100%)`,
              display: "flex", alignItems: "center", justifyContent: "center",
              clipPath: "polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 20px 100%, 0 calc(100% - 20px))",
            }}>
              <svg width="80" height="80" viewBox="0 0 80 80" fill={C.accent} opacity="0.3">
                {[0, 72, 144, 216, 288].map((deg, i) => (
                  <ellipse key={i} cx="40" cy="40" rx="8" ry="20" transform={`rotate(${deg} 40 40) translate(0,-18)`} />
                ))}
                <circle cx="40" cy="40" r="7" />
              </svg>
            </div>
          )}
        </div>
      </div>

      {/* Mobile: Vollbild mit Overlay (unverändert) */}
      <div className="lg:hidden" style={{ flex: 1, display: "flex", flexDirection: "column", position: "relative" }}>
        {heroImg ? (
          <img src={heroImg} alt={s.name} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", zIndex: 0 }} />
        ) : (
          <div style={{ position: "absolute", inset: 0, zIndex: 0, background: "linear-gradient(160deg, #1a0000 0%, #0d0000 100%)" }} />
        )}
        <div style={{ position: "absolute", inset: 0, zIndex: 1, background: "linear-gradient(to bottom, rgba(0,0,0,.3) 0%, rgba(0,0,0,.85) 100%)" }} />

        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", position: "relative", zIndex: 2, padding: "0 1.5rem 3rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.25rem" }}>
            <div style={{ width: 24, height: 2, background: C.accent }} />
            <span style={{ fontSize: "0.58rem", letterSpacing: "0.32em", textTransform: "uppercase", color: C.accent }}>
              {s.tagline || "Authentisch · Frisch"}
            </span>
          </div>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(2.5rem, 10vw, 4rem)", fontWeight: 800, lineHeight: 0.95, letterSpacing: "-0.03em", color: "#f0ece4", margin: "0 0 1.5rem" }}>
            {s.name || "Restaurant"}
          </h1>
          <p style={{ fontSize: "0.9rem", color: "rgba(240,236,228,.6)", lineHeight: 1.8, marginBottom: "2rem" }}>
            {s.heroDescription || "Erleben Sie die Vielfalt asiatischer Küche."}
          </p>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <button onClick={() => go("#reservation")} style={{
              background: C.accent, color: "#fff", border: "none", cursor: "pointer",
              fontSize: "0.65rem", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 700,
              padding: "0.85rem 2rem", display: "flex", alignItems: "center", gap: 8,
            }}>{t("hero.reserve") || "Reservieren"} <ArrowRight size={12} /></button>
            <button onClick={() => go("#menu")} style={{
              background: "transparent", color: "#f0ece4", border: "1px solid rgba(240,236,228,.3)", cursor: "pointer",
              fontSize: "0.65rem", letterSpacing: "0.12em", textTransform: "uppercase", padding: "0.85rem 2rem",
            }}>{t("nav.menu") || "Speisekarte"}</button>
          </div>
        </div>
      </div>

      <WaveBorder color={C.accent} opacity={0.35} />
    </section>
  );
};

// ── About ──────────────────────────────────────────────────────────────────────
const AsiaAbout = () => {
  const s = useRestaurantSettings();
  const { t, i18n } = useTranslation();
  const { translations } = useTranslations();
  const lang = i18n.language.split("-")[0] as SupportedLang;
  const C = useAsiaColors(s.bgColor, s.accentColor);

  const tr = (key: string) => getTranslation(translations, "about", "about", key, lang);
  const title = tr("title") || s.aboutTitle || t("about.tradition") || "Unsere Geschichte";
  const text  = tr("description") || s.aboutDescription || t("about.description") || "";

  return (
    <section id="about" style={{ background: C.sectionAlt, padding: "7rem 2.5rem", position: "relative", overflow: "hidden" }}>
      {/* Bambus-Muster im Hintergrund */}
      <div style={{ position: "absolute", inset: 0, opacity: 0.035, pointerEvents: "none" }}>
        <svg width="100%" height="100%">
          <defs>
            <pattern id="bamboo" x="0" y="0" width="40" height="80" patternUnits="userSpaceOnUse">
              <line x1="20" y1="0" x2="20" y2="80" stroke={C.accent} strokeWidth="6" />
              <line x1="20" y1="20" x2="28" y2="22" stroke={C.accent} strokeWidth="1.5" />
              <line x1="20" y1="50" x2="12" y2="52" stroke={C.accent} strokeWidth="1.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#bamboo)" />
        </svg>
      </div>

      <WaveBorder color={C.accent} opacity={0.25} />

      <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          {/* Bild-Block */}
          <div style={{ position: "relative" }}>
            {/* Hintergrund-Akzent-Block */}
            <div style={{
              position: "absolute", top: 20, left: 20, right: -20, bottom: -20,
              background: `${C.accent}12`, zIndex: 0,
            }} />
            <img
              src={s.about1Url || s.about2Url || "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=800&q=80&auto=format&fit=crop"}
              alt=""
              style={{ width: "100%", aspectRatio: "4/5", objectFit: "cover", position: "relative", zIndex: 1 }}
              loading="lazy" decoding="async"
            />
            {/* Rote Ecken-Akzente */}
            <div style={{ position: "absolute", top: -6, left: -6, width: 28, height: 28, borderTop: `3px solid ${C.accent}`, borderLeft: `3px solid ${C.accent}`, zIndex: 2, pointerEvents: "none" }} />
            <div style={{ position: "absolute", bottom: -26, right: -26, width: 28, height: 28, borderBottom: `3px solid ${C.accent}`, borderRight: `3px solid ${C.accent}`, zIndex: 2, pointerEvents: "none" }} />

            {s.about2Url && (
              <img src={s.about2Url} alt="" style={{
                position: "absolute", bottom: "-2rem", right: "-2rem",
                width: "45%", aspectRatio: "1/1", objectFit: "cover",
                border: `3px solid ${C.bg}`, zIndex: 3,
              }} loading="lazy" decoding="async" />
            )}

            {/* Feature-Chips */}
            <div style={{
              position: "absolute", top: "1rem", right: "-1rem",
              zIndex: 4, display: "flex", flexDirection: "column", gap: "0.5rem",
            }}>
              {["Frisch", "Authentisch", "Täglich"].map((chip) => (
                <div key={chip} style={{
                  background: C.accent, color: "#fff",
                  padding: "0.25rem 0.75rem",
                  fontSize: "0.58rem", letterSpacing: "0.2em", textTransform: "uppercase",
                }}>{chip}</div>
              ))}
            </div>
          </div>

          {/* Text-Block */}
          <div>
            <AsiaEyebrow label={t("nav.about") || "Über uns"} color={C.accent} />
            <h2 style={{
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(2rem, 4vw, 3.2rem)",
              fontWeight: 700, lineHeight: 1.1, letterSpacing: "-0.02em",
              color: C.text, marginBottom: "1.5rem",
            }}>{title}</h2>
            <SakuraDivider color={C.accent} />
            {text && (
              <p style={{ fontSize: "1rem", lineHeight: 1.9, color: C.textMuted, marginTop: "1rem", marginBottom: "2.5rem" }}>{text}</p>
            )}

            {/* Stats-Reihe — editierbar via Admin → Über uns → Statistiken */}
            {(s.statShape || "none") === "none" ? (
              <div style={{ display: "flex", gap: "0", borderTop: `1px solid ${C.border}`, paddingTop: "2rem" }}>
                {[
                  { num: s.stat1Value || "100%", label: s.stat1Label || "Frische Zutaten" },
                  { num: s.stat2Value || "15+",  label: s.stat2Label || "Sushi-Variationen" },
                  { num: s.stat3Value || "5★",   label: s.stat3Label || "Bewertungen" },
                ].map(({ num, label }, i) => (
                  <div key={label} style={{ flex: 1, textAlign: "center", borderRight: i < 2 ? `1px solid ${C.border}` : "none", padding: "0 1rem" }}>
                    <p style={{ fontFamily: "var(--font-serif)", fontSize: "1.8rem", fontWeight: 700, color: C.accent, margin: 0 }}>{num}</p>
                    <p style={{ fontSize: "0.62rem", color: C.textFaint, textTransform: "uppercase", letterSpacing: "0.15em", margin: "0.4rem 0 0" }}>{label}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ display: "flex", gap: "1.5rem", paddingTop: "2rem", flexWrap: "wrap", alignItems: "center" }}>
                {[
                  { num: s.stat1Value || "100%", label: s.stat1Label || "Frische Zutaten" },
                  { num: s.stat2Value || "15+",  label: s.stat2Label || "Sushi-Variationen" },
                  { num: s.stat3Value || "5★",   label: s.stat3Label || "Bewertungen" },
                ].map(({ num, label }) => (
                  <StatCard key={label} value={num} label={label} shape={s.statShape} color={s.statColor} accent={C.accent} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ marginTop: "3rem" }}><WaveBorder color={C.accent} opacity={0.2} /></div>
    </section>
  );
};

// ── Menü ───────────────────────────────────────────────────────────────────────
const AsiaMenu = () => {
  const s = useRestaurantSettings();
  const { t, i18n } = useTranslation();
  const { translations } = useTranslations();
  const demo = useContext(DemoModeContext);
  const lang = i18n.language.split("-")[0] as SupportedLang;
  const C = useAsiaColors(s.bgColor, s.accentColor);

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
    v:            { icon: Leaf,      label: t("menu.tag_v",            { defaultValue: "Vegetarisch" }), color: "#4ade80" },
    vg:           { icon: Vegan,     label: t("menu.tag_vg",           { defaultValue: "Vegan" }),       color: "#22c55e" },
    halal:        { icon: Droplets,  label: t("menu.tag_halal",        { defaultValue: "Halal" }),       color: C.gold },
    gluten_free:  { icon: Wheat,     label: t("menu.tag_gluten_free",  { defaultValue: "Glutenfrei" }), color: C.gold },
    lactose_free: { icon: Droplets,  label: t("menu.tag_lactose_free", { defaultValue: "Laktosefrei" }), color: C.gold },
    sugar_free:   { icon: Sparkles,  label: t("menu.tag_sugar_free",   { defaultValue: "Zuckerfrei" }), color: C.gold },
    spicy:        { icon: Flame,     label: t("menu.tag_spicy",        { defaultValue: "Scharf" }),      color: C.accent },
    hot:          { icon: CoffeeHot, label: t("menu.tag_hot",          { defaultValue: "Heiß" }),        color: "#f97316" },
    cold:         { icon: Snowflake, label: t("menu.tag_cold",         { defaultValue: "Kalt" }),        color: "#60a5fa" },
    iced:         { icon: Snowflake, label: t("menu.tag_iced",         { defaultValue: "Eiskalt" }),     color: "#7ec8e3" },
    new:          { icon: Sparkles,  label: t("menu.tag_new",          { defaultValue: "Neu" }),         color: C.gold },
    popular:      { icon: Heart,     label: t("menu.tag_popular",      { defaultValue: "Beliebt" }),     color: C.accent },
  };
  const visibleTagKeys: Set<MenuTag> = (() => {
    try {
      const p = JSON.parse(s.visibleTags || "[]");
      return new Set(Array.isArray(p) && p.length > 0 ? p as MenuTag[] : ALL_MENU_TAGS.map(td => td.key));
    } catch { return new Set(ALL_MENU_TAGS.map(td => td.key)); }
  })();

  return (
    <section id="menu" style={{ background: C.bg, padding: "7rem 2.5rem" }}>
      <WaveBorder color={C.accent} opacity={0.25} />
      <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "3.5rem" }}>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <AsiaEyebrow label={t("nav.menu") || "Speisekarte"} color={C.accent} />
          </div>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(2.2rem, 4vw, 3.5rem)", fontWeight: 700, color: C.text, margin: 0, letterSpacing: "-0.02em" }}>
            {s.menuSectionTitle || t("menu.title") || "Unsere Küche"}
          </h2>
          <SakuraDivider color={C.accent} />
        </div>

        {/* Kategorie-Tabs */}
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "2.5rem", justifyContent: "center" }}>
          {menuData.map((cat) => {
            const label = getTranslation(translations, "menu_category", cat.id, "label", lang) || cat.label;
            return (
              <button key={cat.id} onClick={() => setActiveTab(cat.id)} style={{
                padding: "0.55rem 1.6rem",
                background: activeTab === cat.id ? C.accent : "transparent",
                color: activeTab === cat.id ? "#fff" : C.textMuted,
                border: `1px solid ${activeTab === cat.id ? C.accent : C.border}`,
                cursor: "pointer",
                fontSize: "0.65rem", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: activeTab === cat.id ? 700 : 400,
                transition: "all .2s",
              }}>{label}</button>
            );
          })}
        </div>

        {/* Karten-Grid */}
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
                  onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.transform = "translateY(-4px)"; (e.currentTarget as HTMLDivElement).style.boxShadow = `0 16px 40px rgba(192,57,43,.18)`; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)"; (e.currentTarget as HTMLDivElement).style.boxShadow = "none"; }}
                >
                  <div style={{ position: "relative", aspectRatio: "4/3", overflow: "hidden", background: `${C.accent}10` }}>
                    {img ? (
                      <img src={img} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform .4s" }}
                        onMouseEnter={e => ((e.target as HTMLImageElement).style.transform = "scale(1.05)")}
                        onMouseLeave={e => ((e.target as HTMLImageElement).style.transform = "scale(1)")}
                      />
                    ) : (
                      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.15 }}>
                        <svg width="56" height="56" viewBox="0 0 56 56" fill={C.accent}><circle cx="28" cy="28" r="26" fill="none" stroke={C.accent} strokeWidth="1.5"/><path d="M14 28 Q28 14 42 28 Q28 42 14 28Z" fill={C.accent} opacity={0.4}/></svg>
                      </div>
                    )}
                    {/* Tags */}
                    {item.tags && item.tags.filter(tag => visibleTagKeys.has(tag as MenuTag)).length > 0 && (
                      <div style={{ position: "absolute", top: "0.6rem", left: "0.6rem", display: "flex", gap: "0.3rem" }}>
                        {item.tags.filter(tag => visibleTagKeys.has(tag as MenuTag)).map(tag => {
                          const tg = tagIcons[tag as MenuTag];
                          if (!tg) return null;
                          return (
                            <span key={tag} title={tg.label} style={{
                              background: "rgba(0,0,0,.7)", backdropFilter: "blur(4px)",
                              padding: "0.2rem 0.4rem", display: "flex", alignItems: "center",
                            }}>
                              <tg.icon size={11} color={tg.color} />
                            </span>
                          );
                        })}
                      </div>
                    )}
                    {/* Roter Preis-Badge */}
                    <div style={{
                      position: "absolute", bottom: 0, right: 0,
                      background: C.accent, color: "#fff",
                      padding: "0.3rem 0.8rem",
                      fontFamily: "var(--font-serif)", fontSize: "0.9rem", fontWeight: 700,
                    }}>{item.price} {s.currency || "€"}</div>
                  </div>

                  <div style={{ padding: "1.2rem" }}>
                    {/* Roter Akzentbalken */}
                    <div style={{ width: 24, height: 2, background: C.accent, marginBottom: "0.6rem" }} />
                    <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "1.05rem", fontWeight: 700, color: C.text, margin: "0 0 0.4rem", lineHeight: 1.25 }}>{name}</h3>
                    <p style={{ fontSize: "0.8rem", color: C.textMuted, lineHeight: 1.65, margin: 0 }}>{desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Legende */}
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
      <div style={{ marginTop: "3rem" }}><WaveBorder color={C.accent} opacity={0.2} /></div>
    </section>
  );
};

// ── Öffnungszeiten ─────────────────────────────────────────────────────────────
const AsiaHours = () => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const C = useAsiaColors(s.bgColor, s.accentColor);
  const hours = parsedHours(s.hoursJson);
  if (!hours.length) return null;

  return (
    <section style={{ background: C.sectionAlt, padding: "4rem 2.5rem", position: "relative" }}>
      <WaveBorder color={C.accent} opacity={0.3} />
      <div style={{ maxWidth: 1280, margin: "1.5rem auto 0", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "2rem", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          {/* Kirschblüte-Icon */}
          <svg width="32" height="32" viewBox="0 0 32 32">
            {[0, 72, 144, 216, 288].map((deg, i) => (
              <ellipse key={i} cx="16" cy="16" rx="4" ry="8" fill={C.accent} opacity="0.7" transform={`rotate(${deg} 16 16) translate(0,-6)`} />
            ))}
            <circle cx="16" cy="16" r="3" fill={C.accent} />
          </svg>
          <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(1.4rem, 2.5vw, 2rem)", fontWeight: 700, color: C.text, margin: 0 }}>
            {t("contact.hours_title") || "Öffnungszeiten"}
          </h3>
        </div>
        <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
          {hours.map((h, i) => (
            <div key={i} style={{ textAlign: "center", padding: "0.6rem 1.2rem", borderLeft: `2px solid ${C.accent}`, background: `${C.accent}08` }}>
              <p style={{ fontSize: "0.52rem", letterSpacing: "0.2em", textTransform: "uppercase", color: C.accent, marginBottom: "0.3rem" }}>{h.day}</p>
              <p style={{ fontSize: "0.9rem", color: C.text, fontWeight: 600, margin: 0 }}>{h.time}</p>
            </div>
          ))}
        </div>
      </div>
      <div style={{ marginTop: "2rem" }}><WaveBorder color={C.accent} opacity={0.25} /></div>
    </section>
  );
};

// ── Footer ─────────────────────────────────────────────────────────────────────
// ── Locations (only shown when 2+ branches exist) ──────────────────────────────
const AsiaLocations = () => {
  const demo = useContext(DemoModeContext);
  const s = useRestaurantSettings();
  const C = useAsiaColors(s.bgColor, s.accentColor);
  const [locations, setLocations] = useState<RestaurantLocation[]>([]);

  useEffect(() => {
    if (demo) return;
    loadLocations(getTenantId()).then(setLocations);
  }, [demo]);

  if (locations.length < 2) return null;

  return (
    <section id="locations" style={{ background: s.locationsBgColor || C.sectionAlt, color: s.locationsTextColor || C.text, padding: "6rem 2.5rem" }}>
      <WaveBorder color={C.accent} opacity={0.3} />
      <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
        {/* Header */}
        <div style={{ marginBottom: "3rem" }}>
          <AsiaEyebrow label="Find Us" color={C.accent} />
          <h2 style={{
            fontFamily: "var(--font-serif)",
            fontSize: "clamp(2rem, 4vw, 3rem)",
            fontWeight: 700, color: C.text, lineHeight: 1.1, margin: 0,
          }}>
            Unsere Standorte
          </h2>
          <SakuraDivider color={C.accent} />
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
                position: "relative",
              }}
            >
              {/* Red left accent bar */}
              <div style={{
                position: "absolute", top: 0, left: 0, bottom: 0,
                width: 3, background: C.accent,
              }} />

              {/* Number label */}
              <p style={{
                fontSize: "0.58rem", letterSpacing: "0.28em",
                textTransform: "uppercase", color: C.accent,
                marginBottom: "0.75rem",
              }}>
                {String(i + 1).padStart(2, "0")}
              </p>

              {loc.name && (
                <h3 style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "1.05rem", fontWeight: 700,
                  color: C.text, marginBottom: "0.75rem", lineHeight: 1.2,
                  letterSpacing: "0.04em",
                }}>
                  {loc.name}
                </h3>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "1.25rem" }}>
                {(loc.street || loc.city) && (
                  <div style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}>
                    <MapPin size={12} style={{ color: C.accent, flexShrink: 0, marginTop: 2 }} />
                    <span style={{ fontSize: "0.82rem", color: C.textMuted, lineHeight: 1.5 }}>
                      {loc.street}{loc.city ? `, ${loc.city}` : ""}
                    </span>
                  </div>
                )}
                {loc.phone && (
                  <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
                    <Phone size={12} style={{ color: C.accent }} />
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
                    color: C.accent, textDecoration: "none",
                    borderBottom: `1px solid ${C.accent}`, paddingBottom: "1px",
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
      <div style={{ marginTop: "3rem" }}><WaveBorder color={C.accent} opacity={0.25} /></div>
    </section>
  );
};

const AsiaFooter = () => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const C = useAsiaColors(s.bgColor, s.accentColor);
  const hours = parsedHours(s.hoursJson);
  const go = (id: string) => document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <footer id="contact" style={{ background: C.footerBg, color: "#f0ece4" }}>
      <WaveBorder color={C.accent} opacity={0.4} />

      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "4rem 2.5rem 2rem" }}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10" style={{ paddingBottom: "3rem", borderBottom: `1px solid rgba(192,57,43,.12)` }}>
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.75rem" }}>
              <div style={{ width: 3, height: 20, background: C.accent }} />
              <p style={{ fontFamily: "var(--font-serif)", fontSize: "1.2rem", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "#f0ece4", margin: 0 }}>{s.name}</p>
            </div>
            {s.tagline && <p style={{ fontSize: "0.8rem", color: "rgba(240,236,228,.4)", lineHeight: 1.7, marginBottom: "1.25rem" }}>{s.tagline}</p>}
            <div style={{ display: "flex", gap: "1rem" }}>
              {s.instagramUrl && <a href={s.instagramUrl} target="_blank" rel="noopener noreferrer" style={{ color: "rgba(240,236,228,.35)", transition: "color .2s" }} onMouseEnter={e => (e.currentTarget.style.color = C.accent)} onMouseLeave={e => (e.currentTarget.style.color = "rgba(240,236,228,.35)")}><Instagram size={16} /></a>}
              {s.facebookUrl  && <a href={s.facebookUrl}  target="_blank" rel="noopener noreferrer" style={{ color: "rgba(240,236,228,.35)", transition: "color .2s" }} onMouseEnter={e => (e.currentTarget.style.color = C.accent)} onMouseLeave={e => (e.currentTarget.style.color = "rgba(240,236,228,.35)")}><Facebook  size={16} /></a>}
            </div>
          </div>

          {/* Kontakt */}
          <div>
            <p style={{ fontSize: "0.58rem", letterSpacing: "0.2em", textTransform: "uppercase", color: C.accent, marginBottom: "1.25rem" }}>{t("nav.contact") || "Kontakt"}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {s.street && <div style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}><MapPin size={12} color={C.accent} style={{ flexShrink: 0, marginTop: 3 }} /><span style={{ fontSize: "0.8rem", color: "rgba(240,236,228,.5)", lineHeight: 1.55 }}>{s.street}<br />{s.city}</span></div>}
              {s.phone  && <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}><Phone size={12} color={C.accent} /><a href={`tel:${s.phone}`} style={{ fontSize: "0.8rem", color: "rgba(240,236,228,.5)", textDecoration: "none" }}>{s.phoneDisplay || s.phone}</a></div>}
              {s.email  && <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}><Mail  size={12} color={C.accent} /><a href={`mailto:${s.email}`} style={{ fontSize: "0.8rem", color: "rgba(240,236,228,.5)", textDecoration: "none" }}>{s.email}</a></div>}
            </div>
          </div>

          {/* Öffnungszeiten */}
          <div>
            <p style={{ fontSize: "0.58rem", letterSpacing: "0.2em", textTransform: "uppercase", color: C.accent, marginBottom: "1.25rem" }}>{t("contact.hours_title") || "Öffnungszeiten"}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
              {hours.map((h, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: "1.5rem" }}>
                  <span style={{ fontSize: "0.75rem", color: "rgba(240,236,228,.3)" }}>{h.day}</span>
                  <span style={{ fontSize: "0.75rem", color: "rgba(240,236,228,.6)" }}>{h.time}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation */}
          <div>
            <p style={{ fontSize: "0.58rem", letterSpacing: "0.2em", textTransform: "uppercase", color: C.accent, marginBottom: "1.25rem" }}>{t("nav.title") || "Navigation"}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
              {[
                { id: "#about",       label: t("nav.about")    || "Über uns" },
                { id: "#menu",        label: t("nav.menu")     || "Speisekarte" },
                { id: "#gallery",     label: t("nav.gallery")  || "Galerie" },
                { id: "#reservation", label: t("hero.reserve") || "Reservierung" },
              ].map(({ id, label }) => (
                <button key={id} onClick={() => go(id)} style={{ background: "none", border: "none", cursor: "pointer", textAlign: "left", padding: 0, fontSize: "0.8rem", color: "rgba(240,236,228,.4)", transition: "color .2s" }}
                  onMouseEnter={e => (e.currentTarget.style.color = C.accent)}
                  onMouseLeave={e => (e.currentTarget.style.color = "rgba(240,236,228,.4)")}
                >{label}</button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ padding: "1.25rem 0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
          <p style={{ fontSize: "0.65rem", color: "rgba(240,236,228,.18)", margin: 0 }}>
            {s.footerCopyright || `© ${new Date().getFullYear()} ${s.name}. ${t("contact.rights") || "Alle Rechte vorbehalten."}`}
          </p>
          <div style={{ display: "flex", gap: "1.25rem" }}>
            {[
              { to: "/impressum",   label: t("contact.imprint") || "Impressum" },
              { to: "/datenschutz", label: t("contact.privacy") || "Datenschutz" },
            ].map(({ to, label }) => (
              <Link key={to} to={to} style={{ fontSize: "0.65rem", color: "rgba(240,236,228,.18)", textDecoration: "none" }}
                onMouseEnter={e => (e.currentTarget.style.color = C.accent)}
                onMouseLeave={e => (e.currentTarget.style.color = "rgba(240,236,228,.18)")}
              >{label}</Link>
            ))}
          </div>
        </div>
      </div>

      <WaveBorder color={C.accent} opacity={0.35} />
    </footer>
  );
};

// ── Section order helpers ─────────────────────────────────────────────────────
const ASIA_SECTION_DEFS = [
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

function getAsiaSectionOrder(json: string): string[] {
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as string[];
  } catch { /* fall through */ }
  return ASIA_SECTION_DEFS.map((d) => d.key);
}

// ── Main Layout ────────────────────────────────────────────────────────────────
export function AsiaLayout({ demo = false }: { demo?: boolean }) {
  const s = useRestaurantSettings();
  const C = useAsiaColors(s.bgColor, s.accentColor);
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

  const sectionOrder = getAsiaSectionOrder(s.sectionOrder);

  const renderSection = (key: string) => {
    switch (key) {
      case "about":
        return <AsiaAbout key="about" />;
      case "menu":
        return <AsiaMenu key="menu" />;
      case "gallery":
        return (
          <section key="gallery" id="gallery" style={{ background: C.bg, padding: "7rem 2.5rem" }}>
            <WaveBorder color={C.accent} opacity={0.2} />
            <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
              <GallerySection />
            </div>
            <div style={{ marginTop: "3rem" }}><WaveBorder color={C.accent} opacity={0.2} /></div>
          </section>
        );
      case "testimonials":
        return (
          <TestimonialsSection
            key="testimonials"
            variant={(s.testimonialStyle || "tape") as TestimonialVariant}
            bg={s.testimonialsBgColor || C.sectionAlt}
            text={s.testimonialsTextColor || C.text}
            accent={C.accent}
          />
        );
      case "blog":
        return s.showBlogSection ? (
          <section key="blog" id="blog" style={{ background: C.sectionAlt, padding: "7rem 2.5rem" }}>
            <WaveBorder color={C.accent} opacity={0.2} />
            <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
              <BlogSection />
            </div>
          </section>
        ) : null;
      case "career":
        return careerVisible ? (
          <section key="career" id="karriere" style={{ background: C.bg, padding: "7rem 2.5rem" }}>
            <WaveBorder color={C.accent} opacity={0.2} />
            <div style={{ maxWidth: 1280, margin: "3rem auto 0" }}>
              <CareerSection />
            </div>
          </section>
        ) : null;
      case "hours":
        return <AsiaHours key="hours" />;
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
            defaultBg="hsl(var(--accent))"
            defaultText="#fff"
            wrapperStyle={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}
            itemStyle={{ fontSize: "0.75rem", letterSpacing: "0.14em", fontWeight: 500 }}
            separator={<span style={{ opacity: 0.6, fontSize: "0.5rem" }}>✦</span>}
          />
        ) : null;
      case "stats":
        return statsVisible ? (
          <section key="stats" style={{ background: C.bg, padding: "4rem 2rem" }}>
            <div style={{ maxWidth: 1280, margin: "0 auto" }}>
              <StatCards s={s} accentColor={C.accent} gap="2rem" />
            </div>
          </section>
        ) : null;
      case "locations":
        return locationsVisible && locations.length > 0 ? (
          <section key="locations" style={{ background: C.sectionAlt, padding: "4rem 2rem" }}>
            <div style={{ maxWidth: 1280, margin: "0 auto" }}>
              <h2 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "2rem", fontFamily: "var(--font-serif)", color: C.text }}>Unsere Standorte</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "2rem" }}>
                {locations.map(loc => (
                  <div key={loc.id} style={{ border: `1px solid ${C.accent}33`, borderRadius: "8px", padding: "1.5rem", background: C.bg }}>
                    {loc.name && <h3 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: "0.5rem", fontFamily: "var(--font-serif)", color: C.text }}>{loc.name}</h3>}
                    {loc.street && <p style={{ fontSize: "0.9rem", color: "rgba(192,57,43,0.7)" }}>{loc.street}</p>}
                    {loc.city && <p style={{ fontSize: "0.9rem", color: "rgba(192,57,43,0.7)" }}>{loc.city}</p>}
                    {loc.phone && <p style={{ fontSize: "0.9rem", marginTop: "0.5rem" }}><a href={`tel:${loc.phone}`} style={{ color: C.accent, textDecoration: "none" }}>{loc.phone_display || loc.phone}</a></p>}
                    {loc.maps_query && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.maps_query)}`} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: "1rem", color: C.accent, textDecoration: "none", fontSize: "0.85rem", fontWeight: 600 }}>Auf Google Maps öffnen</a>}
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
                      <div key={idx} style={{ border: `1px solid ${C.accent}33`, borderRadius: "8px", padding: "1.5rem", background: C.sectionAlt }}>
                        <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.75rem", fontFamily: "var(--font-serif)", color: C.text }}>{item.question}</h3>
                        <p style={{ fontSize: "0.9rem", color: "rgba(192,57,43,0.7)", lineHeight: 1.6 }}>{item.answer}</p>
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
        <AsiaNav overlayMode={hasHeroImg} />
        <AsiaHero />
        {sectionOrder.map((key) => renderSection(key))}
        <AsiaLocations />
        <AsiaFooter />
        <RatingWidget />
      </div>
    </DemoModeContext.Provider>
  );
}
