import { motion, useInView } from "framer-motion";
import { useState, useRef, useEffect, useContext } from "react";
import { MapPin, Phone, Mail, Instagram, Facebook, AlignJustify, X, Leaf, Vegan, Flame, Send, Snowflake, Coffee as CoffeeHot, Wheat, Droplets, Heart, Sparkles, ArrowRight } from "lucide-react";
import { ALL_MENU_TAGS, type MenuTag } from "@/config/restaurant";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings, parsedHours, DemoModeContext } from "@/hooks/useRestaurantSettings";
import { useHeroImages } from "@/hooks/useHeroImages";
import { useTranslations, getTranslation, type SupportedLang } from "@/hooks/useTranslations";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { getTenantId } from "@/hooks/useTenant";
import { loadLocations, type RestaurantLocation } from "@/hooks/useRestaurantLocations";
import { reservationSchema } from "@/lib/schemas";
import type { ZodIssue } from "zod";
import GallerySection from "../GallerySection";
import CareerSection from "../CareerSection";
import BlogSection from "../BlogSection";
import RatingWidget from "../RatingWidget";
import { MarqueeBand } from "@/components/MarqueeBand";
import { StatCards } from "@/components/StatCards";
import TestimonialsSection, { type TestimonialVariant } from "@/components/TestimonialsSection";

// Zusammenpassendes Fine-Dining Set — alle Bilder: dunkle Atmosphäre, Kerzenlicht, weißes Porzellan
const ELEGANT_FALLBACK = [
  "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200&q=85&auto=format&fit=crop", // 0: Gastraum mit gedeckten Tischen & Kerzen → Hero
  "https://images.unsplash.com/photo-1424847651672-bf20a4b0982b?w=1200&q=85&auto=format&fit=crop", // 1: Stimmungsvolles Licht über Restauranttisch → About
  "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&q=85&auto=format&fit=crop", // 2: Elegant angerichtetes Gericht auf weißem Teller → Menu
  "https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200&q=85&auto=format&fit=crop", // 3: Kerzenlicht-Tisch für zwei → Reservation
  "https://images.unsplash.com/photo-1551218808-94e220e084d2?w=1200&q=85&auto=format&fit=crop", // 4: Weinservice / Sommelier → Story
];

// ── Image pool: sammelt alle verfügbaren Bilder und weist Slots zu ───────────
function useElegantImages() {
  const s = useRestaurantSettings();
  const { images: heroImages } = useHeroImages();

  // Alle Bilder in Prioritätsreihenfolge sammeln (ohne Duplikate)
  const pool: string[] = [];
  const seen = new Set<string>();
  const add = (url: string | undefined) => {
    if (url && url.trim() && !seen.has(url)) { seen.add(url); pool.push(url); }
  };

  // Hero-Images (Upload-Tabelle) haben höchste Priorität
  heroImages.forEach((img) => add(img.url));
  // Dann manuelle Felder
  add(s.heroImageUrl);
  add(s.about1Url);
  add(s.about2Url);
  // Dann Galerie-Bilder als Fallback-Reservoir
  [s.gallery1Url, s.gallery2Url, s.gallery3Url, s.gallery4Url,
   s.gallery5Url, s.gallery6Url, s.gallery7Url, s.gallery8Url,
   s.gallery9Url, s.gallery10Url].forEach(add);

  // Wenn kein Bild hochgeladen → kohärentes Fine-Dining Fallback-Set
  const get = (idx: number) =>
    pool[idx] ?? pool[pool.length - 1] ?? ELEGANT_FALLBACK[idx] ?? ELEGANT_FALLBACK[0];

  return {
    heroMain:    get(0),  // Hero linke Hauptfläche
    heroPanel1:  get(2),  // Hero rechtes Panel 1 (Menu)   → Bild 3
    heroPanel2:  get(3),  // Hero rechtes Panel 2 (Reservation) → Bild 4
    heroPanel3:  get(1),  // Hero rechtes Panel 3 (About)  → Bild 2
    aboutImg:    get(1),  // About linkes Foto              → Bild 2
    menuImg:     get(2),  // Menu linkes Foto               → Bild 3
    reservationImg: get(3), // Reservation linkes Foto      → Bild 4
    pool,
  };
}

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
  const imgs = useElegantImages();
  const { t } = useTranslation();
  const [navOpen, setNavOpen] = useState(false);
  const GOLD = "hsl(var(--accent))";

  const mainImg   = imgs.heroMain;
  const panel1Img = imgs.heroPanel1;
  const panel2Img = imgs.heroPanel2;
  const panel3Img = imgs.heroPanel3;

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
      <nav
        className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between gap-3 px-4 py-3 md:px-8 md:py-5"
        style={{
          background: "linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, transparent 100%)",
        }}
      >
        <div className="flex items-center gap-3 md:gap-5 min-w-0 flex-1">
          <button
            onClick={() => setNavOpen(!navOpen)} aria-label="Menu"
            style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.8)", display: "flex", padding: 0, flexShrink: 0 }}
          >
            {navOpen ? <X size={18} /> : <AlignJustify size={18} />}
          </button>

          <span
            className="truncate"
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "0.85rem", letterSpacing: "0.25em",
              color: "#fff", fontWeight: 600,
              textTransform: "uppercase",
              minWidth: 0,
            }}
          >{s.name}</span>

          {/* Inline secondary nav — desktop only; mobile uses the slide-down dropdown */}
          <span className="hidden md:block" style={{ width: 1, height: 14, background: "rgba(255,255,255,0.2)", flexShrink: 0 }} />

          {["#menu", "#about"].map((id) => (
            <button
              key={id}
              onClick={() => go(id)}
              className="hidden md:inline-block"
              style={{
                background: "none", border: "none", cursor: "pointer",
                color: "rgba(255,255,255,0.6)", fontSize: "0.6rem",
                letterSpacing: "0.2em", textTransform: "uppercase",
                flexShrink: 0,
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
            color: "#fff", padding: "0.375rem 0.9rem",
            fontSize: "0.55rem", letterSpacing: "0.2em",
            textTransform: "uppercase", borderRadius: 9999,
            background: "transparent", cursor: "pointer",
            flexShrink: 0, whiteSpace: "nowrap",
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
          {[
            "#about",
            "#menu",
            "#gallery",
            ...(s.showBlogSection ? ["#blog"] : []),
            ...(s.careerVisible !== "false" ? ["#karriere"] : []),
            "#reservation",
            "#contact",
          ].map((id) => (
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
  const imgs = useElegantImages();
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

  const DARK = "#111";

  return (
    <section id="about" ref={ref} style={{ display: "flex", minHeight: "100svh" }}>
      {/* Left: photo */}
      <div className="hidden md:block relative" style={{ flex: "0 0 50%", overflow: "hidden" }}>
        {imgs.aboutImg ? (
          <img src={imgs.aboutImg} alt={s.name}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
            loading="lazy" decoding="async" />
        ) : (
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg,#1c1710,#2a2015)" }} />
        )}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.2) 60%, transparent 100%)" }} />
        <div style={{ position: "absolute", bottom: "2.5rem", left: "2.5rem" }}>
          <p style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(3rem,8vw,6rem)", fontWeight: 700, color: "#fff", textTransform: "uppercase", lineHeight: 0.9 }}>
            ABOUT
          </p>
        </div>
      </div>

      {/* Right: content panels */}
      <div style={{ flex: 1, background: DARK, overflowY: "auto", padding: "3rem 2rem" }}>
        {/* Main title + description */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={inView ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.7 }}
          style={{ borderBottom: "1px solid rgba(255,255,255,0.07)", paddingBottom: "2rem", marginBottom: "1.5rem" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.25rem" }}>
            <div style={{ width: 24, height: 1, background: GOLD, opacity: 0.6 }} />
            <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(1.4rem,3vw,2rem)", color: "#fff", margin: 0, letterSpacing: "0.06em", textTransform: "uppercase", lineHeight: 1.2 }}>
              {title}
            </h2>
            <div style={{ flex: 1, height: 1, background: GOLD, opacity: 0.15 }} />
          </div>
          <p style={{ fontSize: "0.85rem", color: "rgba(255,255,255,0.5)", lineHeight: 1.7, marginBottom: "1rem" }}>
            {description}
          </p>
          {body && <p style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.3)", lineHeight: 1.7 }}>{body}</p>}
        </motion.div>

        {/* Feature cards grid */}
        {features.some((f) => f.title) && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
            {features.map((f, i) => f.title && (
              <motion.div key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: 0.2 + i * 0.1 }}
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", padding: "1.25rem", borderRadius: "0.5rem" }}
              >
                <div style={{ display: "flex", gap: "0.3rem", marginBottom: "0.5rem" }}>
                  {[1,2,3,4,5].map((s) => <span key={s} style={{ fontSize: "0.6rem", color: GOLD }}>★</span>)}
                </div>
                <p style={{ fontFamily: "var(--font-serif)", fontSize: "0.95rem", color: "#fff", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.25rem" }}>{f.title}</p>
                {f.desc && <p style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.3)", letterSpacing: "0.08em", textTransform: "uppercase" }}>{f.desc}</p>}
              </motion.div>
            ))}
          </div>
        )}

        {/* Our Story */}
        {(quote || imgs.pool[4]) && (
          <div style={{ display: "grid", gridTemplateColumns: imgs.pool[4] ? "1fr 1fr" : "1fr", gap: "1rem" }}>
            {imgs.pool[4] && (
              <div style={{ borderRadius: "0.5rem", overflow: "hidden", minHeight: 200, position: "relative" }}>
                <img src={imgs.pool[4]} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0 }} />
              </div>
            )}
            {quote && (
              <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", padding: "1.5rem", borderRadius: "0.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
                  <div style={{ width: 16, height: 1, background: GOLD, opacity: 0.6 }} />
                  <p style={{ fontSize: "0.6rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "rgba(255,255,255,0.3)", margin: 0 }}>Our Story</p>
                  <div style={{ width: 16, height: 1, background: GOLD, opacity: 0.6 }} />
                </div>
                <blockquote style={{ fontFamily: "var(--font-serif)", fontSize: "0.9rem", color: "rgba(255,255,255,0.6)", lineHeight: 1.7, margin: 0, fontStyle: "italic" }}>
                  {quote}
                </blockquote>
              </div>
            )}
          </div>
        )}
        <StatCards s={s} accentColor={GOLD} gap="1.5rem" className="mt-6" />
      </div>
    </section>
  );
};

// ── Menu (Split-Screen) ───────────────────────────────────────────────────────
type MenuItem = { name: string; description: string; price: string; tags?: string[] };
type MenuCategory = { id: string; label: string; items: MenuItem[] };

async function fetchMenuData(): Promise<MenuCategory[] | null> {
  if (!hasSupabaseConfig || !supabase) return null;
  const { data: cats, error: catErr } = await supabase
    .from("menu_categories").select("id, label, sort_order").order("sort_order", { ascending: true });
  if (catErr || !cats?.length) return null;
  const { data: items, error: itemErr } = await supabase
    .from("menu_items").select("category_id, name, description, price, tags, sort_order")
    .eq("active", true).order("sort_order", { ascending: true });
  if (itemErr || !items) return null;
  return cats.map((cat) => ({
    id: cat.id, label: cat.label,
    items: items.filter((i) => i.category_id === cat.id)
      .map((i) => ({ name: i.name, description: i.description, price: i.price, tags: i.tags ?? undefined })),
  }));
}

const ElegantMenu = ({ currency = "€" }: { currency?: string }) => {
  const { t, i18n } = useTranslation();
  const s = useRestaurantSettings();
  const { translations } = useTranslations();
  const lang = i18n.language.split("-")[0] as SupportedLang;
  const [menuData, setMenuData] = useState<MenuCategory[]>([]);
  const [active, setActive] = useState("");
  const DARK = "#111";
  const GOLD = "hsl(var(--accent))";

  useEffect(() => {
    fetchMenuData().then((d) => {
      if (d?.length) { setMenuData(d); setActive(d[0].id); }
    });
  }, []);

  const activeCategory = menuData.find((c) => c.id === active) ?? menuData[0];
  const tagIcons: Record<MenuTag, { icon: React.ElementType; color: string; label: string }> = {
    v:            { icon: Leaf,      color: GOLD,      label: t("menu.tag_v",            { defaultValue: "Vegetarisch" }) },
    vg:           { icon: Vegan,     color: GOLD,      label: t("menu.tag_vg",           { defaultValue: "Vegan" }) },
    halal:        { icon: Droplets,  color: GOLD,      label: t("menu.tag_halal",        { defaultValue: "Halal" }) },
    gluten_free:  { icon: Wheat,     color: GOLD,      label: t("menu.tag_gluten_free",  { defaultValue: "Glutenfrei" }) },
    lactose_free: { icon: Droplets,  color: GOLD,      label: t("menu.tag_lactose_free", { defaultValue: "Laktosefrei" }) },
    sugar_free:   { icon: Sparkles,  color: GOLD,      label: t("menu.tag_sugar_free",   { defaultValue: "Zuckerfrei" }) },
    spicy:        { icon: Flame,     color: "#e05a2b", label: t("menu.tag_spicy",        { defaultValue: "Scharf" }) },
    hot:          { icon: CoffeeHot, color: "#e07a2b", label: t("menu.tag_hot",          { defaultValue: "Heiß" }) },
    cold:         { icon: Snowflake, color: "#6ab4d8", label: t("menu.tag_cold",         { defaultValue: "Kalt" }) },
    iced:         { icon: Snowflake, color: "#7ec8e3", label: t("menu.tag_iced",         { defaultValue: "Eiskalt" }) },
    new:          { icon: Sparkles,  color: GOLD,      label: t("menu.tag_new",          { defaultValue: "Neu" }) },
    popular:      { icon: Heart,     color: "#e05a7a", label: t("menu.tag_popular",      { defaultValue: "Beliebt" }) },
  };
  const visibleTagKeys: Set<MenuTag> = (() => {
    try {
      const p = JSON.parse(s.visibleTags || "[]");
      return new Set(Array.isArray(p) && p.length > 0 ? p as MenuTag[] : ALL_MENU_TAGS.map(td => td.key));
    } catch { return new Set(ALL_MENU_TAGS.map(td => td.key)); }
  })();

  const { menuImg } = useElegantImages();

  return (
    <section id="menu" style={{ display: "flex", minHeight: "100svh" }}>
      {/* Left: menu content */}
      <div style={{ flex: 1, background: DARK, overflowY: "auto", padding: "3rem 2.5rem 3rem" }}>
        {/* Category tabs */}
        {menuData.length > 0 && (
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "2.5rem" }}>
            {menuData.map((cat) => {
              const catLabel = getTranslation(translations, "menu_category", cat.id, "label", lang) || cat.label;
              return (
                <button key={cat.id} onClick={() => setActive(cat.id)} style={{
                  padding: "0.35rem 1rem", fontSize: "0.6rem", letterSpacing: "0.18em",
                  textTransform: "uppercase", cursor: "pointer", transition: "all 0.2s",
                  background: active === cat.id ? "rgba(255,255,255,0.1)" : "transparent",
                  color: active === cat.id ? "#fff" : "rgba(255,255,255,0.4)",
                  border: "1px solid",
                  borderColor: active === cat.id ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.1)",
                }}>
                  {catLabel}
                </button>
              );
            })}
          </div>
        )}

        {/* Active category title */}
        {activeCategory && (
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2rem" }}>
            <div style={{ width: 24, height: 1, background: GOLD, opacity: 0.6 }} />
            <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "1.5rem", color: "#fff", letterSpacing: "0.12em", textTransform: "uppercase", margin: 0 }}>
              {getTranslation(translations, "menu_category", activeCategory.id, "label", lang) || activeCategory.label}
            </h2>
            <div style={{ flex: 1, height: 1, background: GOLD, opacity: 0.15 }} />
          </div>
        )}

        {/* Items */}
        {menuData.length === 0 ? (
          <p style={{ color: "rgba(255,255,255,0.3)", fontSize: "0.85rem" }}>Noch keine Speisekarte – im Admin-Dashboard hinzufügen.</p>
        ) : (
          <motion.div key={active} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }}>
            {activeCategory?.items.map((item) => {
              const itemId = `${active}:${item.name}`;
              const itemName = getTranslation(translations, "menu_item", itemId, "name", lang) || item.name;
              const itemDesc = getTranslation(translations, "menu_item", itemId, "description", lang) || item.description;
              return (
                <div key={item.name} style={{
                  display: "flex", alignItems: "flex-start", justifyContent: "space-between",
                  padding: "1.1rem 0", borderBottom: "1px solid rgba(255,255,255,0.06)",
                }}>
                  <div style={{ flex: 1, paddingRight: "1.5rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.3rem" }}>
                      <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "1rem", color: "#fff", margin: 0, letterSpacing: "0.06em", textTransform: "uppercase" }}>
                        {itemName}
                      </h3>
                      {item.tags?.filter(tag => visibleTagKeys.has(tag as MenuTag)).map((tag) => {
                        const tg = tagIcons[tag as MenuTag];
                        if (!tg) return null;
                        return (
                          <span key={tag} title={tg.label} style={{ display: "inline-flex" }}>
                            <tg.icon size={12} style={{ color: tg.color }} aria-label={tg.label} />
                          </span>
                        );
                      })}
                    </div>
                    {itemDesc && <p style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.38)", margin: 0, lineHeight: 1.5 }}>{itemDesc}</p>}
                  </div>
                  <span style={{ fontFamily: "var(--font-serif)", fontSize: "0.95rem", color: GOLD, whiteSpace: "nowrap", fontWeight: 600 }}>
                    {item.price} {currency}
                  </span>
                </div>
              );
            })}
          </motion.div>
        )}
      </div>

      {/* Right: photo */}
      <div className="hidden md:block relative" style={{ flex: "0 0 50%", overflow: "hidden" }}>
        {menuImg ? (
          <img src={menuImg} alt={s.name}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg,#1a1510,#2d2418)" }} />
        )}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.2) 60%, transparent 100%)" }} />
        <div style={{ position: "absolute", bottom: "2.5rem", left: "2.5rem" }}>
          <p style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(3rem,8vw,6rem)", fontWeight: 700, color: "#fff", textTransform: "uppercase", lineHeight: 0.9 }}>
            {s.menuSectionTitle || t("menu.title")}
          </p>
        </div>
      </div>
    </section>
  );
};

// ── Reservation (Split-Screen) ────────────────────────────────────────────────
type FieldErrors = Partial<Record<string, string>>;
const RESERVE_FUNCTION_URL = import.meta.env.VITE_SUPABASE_URL
  ? `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/reserve` : null;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY;

const ElegantReservation = ({ demo = false }: { demo?: boolean }) => {
  const { t } = useTranslation();
  const s = useRestaurantSettings();
  const [name, setName] = useState(""); const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState(""); const [time, setTime] = useState("");
  const [guests, setGuests] = useState("2"); const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const DARK = "#111";
  const GOLD = "hsl(var(--accent))";
  const { reservationImg } = useElegantImages();
  const today = new Date().toISOString().split("T")[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (demo) return;
    const parsed = reservationSchema.safeParse({ name, email, date, time, guests, notes: notes || undefined });
    if (!parsed.success) {
      const errs: FieldErrors = {};
      parsed.error.issues.forEach((i: ZodIssue) => { if (!errs[i.path[0] as string]) errs[i.path[0] as string] = i.message; });
      setFieldErrors(errs); return;
    }
    setFieldErrors({});
    if (!hasSupabaseConfig || !supabase) { setSubmitError(t("reservation.error_no_supabase")); return; }
    setSubmitError(null); setIsSubmitting(true);
    const restaurantId = getTenantId();
    if (!restaurantId) { setSubmitError(t("reservation.error_save")); setIsSubmitting(false); return; }
    const { name: vName, email: vEmail, date: vDate, time: vTime, guests: vGuests, notes: vNotes } = parsed.data;
    const payload = { name: vName, email: vEmail, date: vDate, time: vTime, guests: vGuests, notes: vNotes ?? null, restaurantId };
    let ok = false;
    if (RESERVE_FUNCTION_URL) {
      const { data: session } = await supabase.auth.getSession();
      const token = session.session?.access_token ?? SUPABASE_ANON_KEY;
      const res = await fetch(RESERVE_FUNCTION_URL, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}`, "apikey": SUPABASE_ANON_KEY ?? "" }, body: JSON.stringify(payload) });
      if (res.status === 429) { setIsSubmitting(false); setSubmitError("Zu viele Anfragen."); return; }
      ok = res.ok;
    } else {
      // guests is an enum on the client ("1"..."8"|"more"); the DB column is integer.
      const guestsNum = vGuests === "more" ? 9 : Number(vGuests);
      const dbRow = {
        name: vName,
        email: vEmail,
        date: vDate,
        time: vTime,
        guests: guestsNum,
        notes: vNotes ?? null,
        restaurant_id: restaurantId,
      };
      const result = await supabase.from("Reservierung").insert([dbRow]);
      let dbErr = result.error;
      if (dbErr?.message?.toLowerCase().includes("does not exist")) {
        // Legacy databases used a lowercase variant. Talk to it through a
        // schema-untyped view of the same client.
        const legacy = supabase as unknown as {
          from(table: string): {
            insert(rows: typeof dbRow[]): Promise<{ error: { message?: string } | null }>;
          };
        };
        const retry = await legacy.from("reservierung").insert([dbRow]);
        dbErr = retry.error as typeof dbErr;
      }
      ok = !dbErr;
    }
    setIsSubmitting(false);
    if (!ok) { setSubmitError(t("reservation.error_save")); return; }
    setSubmitted(true);
    setName(""); setEmail(""); setPhone(""); setDate(""); setTime(""); setGuests("2"); setNotes("");
    setTimeout(() => setSubmitted(false), 3000);
  };

  const fieldStyle = (field: string): React.CSSProperties => ({
    width: "100%", padding: "1rem 1.25rem",
    background: "rgba(255,255,255,0.06)",
    border: `1px solid ${fieldErrors[field] ? "#e05a2b" : "rgba(255,255,255,0.12)"}`,
    color: "#fff", fontSize: "0.9rem", outline: "none",
    fontFamily: "var(--font-sans)",
  });

  const labelStyle: React.CSSProperties = {
    display: "block", fontSize: "0.6rem", letterSpacing: "0.2em",
    textTransform: "uppercase", color: "rgba(255,255,255,0.4)", marginBottom: "0.5rem",
  };

  const TIME_SLOTS = Array.from({ length: 26 }, (_, i) => {
    const h = Math.floor(i / 2) + 11;
    const m = i % 2 === 0 ? "00" : "30";
    return `${String(h).padStart(2, "0")}:${m}`;
  });

  return (
    <section id="reservation" style={{ display: "flex", minHeight: "100svh" }}>
      {/* Left: photo */}
      <div className="hidden md:block relative" style={{ flex: "0 0 50%", overflow: "hidden" }}>
        {reservationImg ? (
          <img src={reservationImg} alt={s.name}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg,#1a1510,#2d2418)" }} />
        )}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.2) 60%, transparent 100%)" }} />
        <div style={{ position: "absolute", bottom: "2.5rem", left: "2.5rem" }}>
          <p style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(2.5rem,7vw,5.5rem)", fontWeight: 700, color: "#fff", textTransform: "uppercase", lineHeight: 0.9 }}>
            {t("reservation.title")}
          </p>
        </div>
      </div>

      {/* Right: form — flex column fills full height */}
      <div
        className="px-5 py-12 sm:px-10 sm:py-16 md:px-14 md:py-20"
        style={{ flex: 1, background: DARK, display: "flex", flexDirection: "column", justifyContent: "center" }}
      >
        <div style={{ width: "100%", maxWidth: 600 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.5rem" }}>
            <div style={{ width: 24, height: 1, background: GOLD, opacity: 0.6 }} />
            <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(1.5rem,2.5vw,2rem)", color: "#fff", letterSpacing: "0.12em", textTransform: "uppercase", margin: 0 }}>
              {t("reservation.title")}
            </h2>
          </div>
          <p style={{ fontSize: "0.82rem", color: "rgba(255,255,255,0.38)", marginBottom: "2.5rem", lineHeight: 1.6 }}>
            {t("reservation.call")}: <a href={`tel:${s.phone}`} style={{ color: GOLD }}>{s.phoneDisplay || s.phone}</a>
          </p>

          {submitted ? (
            <div style={{ padding: "2rem", border: `1px solid ${GOLD}`, color: "#fff", textAlign: "center", fontSize: "0.9rem" }}>
              {t("reservation.submitted")}
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div
                className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5"
              >
                <div>
                  <label style={labelStyle}>{t("reservation.name")}</label>
                  <input type="text" placeholder={t("reservation.name_placeholder")} value={name} autoComplete="name"
                    onChange={(e) => { setName(e.target.value); setFieldErrors((p) => ({ ...p, name: undefined })); }}
                    style={fieldStyle("name")} />
                  {fieldErrors.name && <p style={{ color: "#e05a2b", fontSize: "0.7rem", marginTop: "0.25rem" }}>{fieldErrors.name}</p>}
                </div>
                <div>
                  <label style={labelStyle}>{t("reservation.email")}</label>
                  <input type="email" placeholder={t("reservation.email_placeholder")} value={email} autoComplete="email"
                    onChange={(e) => { setEmail(e.target.value); setFieldErrors((p) => ({ ...p, email: undefined })); }}
                    style={fieldStyle("email")} />
                  {fieldErrors.email && <p style={{ color: "#e05a2b", fontSize: "0.7rem", marginTop: "0.25rem" }}>{fieldErrors.email}</p>}
                </div>
                <div>
                  <label style={labelStyle}>{t("reservation.phone")}</label>
                  <input type="tel" placeholder={t("reservation.phone_placeholder", { defaultValue: "+49..." })} value={phone} autoComplete="tel"
                    onChange={(e) => setPhone(e.target.value)} style={fieldStyle("phone")} />
                </div>
                <div>
                  <label style={labelStyle}>{t("reservation.guests")}</label>
                  <div style={{ position: "relative" }}>
                    <select value={guests} onChange={(e) => setGuests(e.target.value)}
                      style={{ ...fieldStyle("guests"), appearance: "none", cursor: "pointer" }}>
                      {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={String(n)} style={{ background: "#1a1a1a" }}>{n} {n === 1 ? t("reservation.guest_singular") : t("reservation.guest_plural")}</option>
                      ))}
                      <option value="more" style={{ background: "#1a1a1a" }}>{t("reservation.guest_more")}</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>{t("reservation.date")}</label>
                  <input type="date" value={date} min={today}
                    onChange={(e) => { setDate(e.target.value); setFieldErrors((p) => ({ ...p, date: undefined })); }}
                    style={{ ...fieldStyle("date"), colorScheme: "dark" }} />
                  {fieldErrors.date && <p style={{ color: "#e05a2b", fontSize: "0.7rem", marginTop: "0.25rem" }}>{fieldErrors.date}</p>}
                </div>
                <div>
                  <label style={labelStyle}>{t("reservation.time")}</label>
                  <select value={time} onChange={(e) => { setTime(e.target.value); setFieldErrors((p) => ({ ...p, time: undefined })); }}
                    style={{ ...fieldStyle("time"), appearance: "none", cursor: "pointer" }}>
                    <option value="" style={{ background: "#1a1a1a" }}>{t("reservation.time_placeholder")}</option>
                    {TIME_SLOTS.map((slot) => <option key={slot} value={slot} style={{ background: "#1a1a1a" }}>{slot}</option>)}
                  </select>
                  {fieldErrors.time && <p style={{ color: "#e05a2b", fontSize: "0.7rem", marginTop: "0.25rem" }}>{fieldErrors.time}</p>}
                </div>
              </div>

              {submitError && <p style={{ color: "#e05a2b", fontSize: "0.8rem", marginBottom: "1rem" }}>{submitError}</p>}
              {demo && (
                <p style={{ color: GOLD, fontSize: "0.8rem", marginBottom: "1rem", textAlign: "center" }}>
                  {t("reservation.demo_disabled")}
                </p>
              )}

              <button type="submit" disabled={demo || submitted || isSubmitting} style={{
                width: "100%", padding: "1.1rem", background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.2)", color: "#fff",
                fontSize: "0.65rem", letterSpacing: "0.3em", textTransform: "uppercase",
                cursor: demo || submitted || isSubmitting ? "not-allowed" : "pointer", display: "flex",
                alignItems: "center", justifyContent: "center", gap: "0.65rem",
                opacity: demo || submitted || isSubmitting ? 0.5 : 1, transition: "all 0.2s",
                fontFamily: "var(--font-sans)", marginTop: "0.5rem",
              }}>
                <Send size={14} />
                {isSubmitting ? t("reservation.submitting") : submitted ? t("reservation.submitted") : t("reservation.submit")}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

// ── Locations (only shown when 2+ branches exist) ─────────────────────────────
const ElegantLocations = () => {
  const demo = useContext(DemoModeContext);
  const s = useRestaurantSettings();
  const [locations, setLocations] = useState<RestaurantLocation[]>([]);
  const DARK = "#111";
  const GOLD = "hsl(var(--accent))";

  useEffect(() => {
    if (demo) return;
    loadLocations(getTenantId()).then(setLocations);
  }, [demo]);

  if (locations.length < 2) return null;

  return (
    <section id="locations" style={{ background: s.locationsBgColor || DARK, color: s.locationsTextColor || "#f0ece4", padding: "6rem 2.5rem", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "3rem" }}>
          <div style={{ width: 24, height: 1, background: GOLD, opacity: 0.6 }} />
          <h2 style={{
            fontFamily: "var(--font-serif)",
            fontSize: "clamp(1.6rem, 3vw, 2.5rem)",
            color: "#fff", margin: 0,
            letterSpacing: "0.08em", textTransform: "uppercase", lineHeight: 1.1,
          }}>
            Unsere Standorte
          </h2>
          <div style={{ flex: 1, height: 1, background: GOLD, opacity: 0.15 }} />
        </div>

        {/* Cards grid */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
          gap: "1.25rem",
        }}>
          {locations.map((loc, i) => (
            <motion.div
              key={loc.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.07)",
                padding: "1.5rem",
                borderRadius: "0.5rem",
              }}
            >
              {/* Gold line + number */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
                <div style={{ width: 16, height: 1, background: GOLD, opacity: 0.6 }} />
                <span style={{
                  fontSize: "0.6rem", letterSpacing: "0.2em",
                  textTransform: "uppercase", color: "rgba(255,255,255,0.3)",
                }}>
                  Standort {i + 1}
                </span>
              </div>

              {loc.name && (
                <h3 style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "1.05rem", color: "#fff",
                  letterSpacing: "0.08em", textTransform: "uppercase",
                  marginBottom: "0.75rem", lineHeight: 1.2,
                }}>
                  {loc.name}
                </h3>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "1.25rem" }}>
                {(loc.street || loc.city) && (
                  <div style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}>
                    <MapPin size={12} style={{ color: GOLD, flexShrink: 0, marginTop: 2 }} />
                    <span style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.45)", lineHeight: 1.5 }}>
                      {loc.street}{loc.city ? `, ${loc.city}` : ""}
                    </span>
                  </div>
                )}
                {loc.phone && (
                  <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
                    <Phone size={12} style={{ color: GOLD }} />
                    <a href={`tel:${loc.phone}`} style={{
                      fontSize: "0.8rem", color: "rgba(255,255,255,0.45)",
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
                    fontSize: "0.6rem", fontWeight: 600,
                    letterSpacing: "0.22em", textTransform: "uppercase",
                    color: GOLD, textDecoration: "none",
                    borderBottom: `1px solid ${GOLD}`, paddingBottom: "1px",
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
const ElegantFooter = () => {
  const { t } = useTranslation();
  const s = useRestaurantSettings();
  const hours = parsedHours(s.hoursJson);
  const ref = useRef<HTMLElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const C = useElegantColors(s.bgColor);
  const GOLD = "hsl(var(--accent))";
  const footerBg   = s.footerBgColor   || C.footerBg;
  const footerText = s.footerTextColor || C.footerText;

  return (
    <footer
      ref={ref} id="contact"
      style={{ background: footerBg, color: footerText }}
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
            <p>{s.footerCopyright || `© ${new Date().getFullYear()} ${s.name}. ${t("contact.rights") || "Alle Rechte vorbehalten."}`}</p>
            <div className="flex gap-6">
              <Link to="/impressum" className="hover:opacity-60 transition-opacity">{t("contact.imprint") || "Impressum"}</Link>
              <Link to="/datenschutz" className="hover:opacity-60 transition-opacity">{t("contact.privacy") || "Datenschutz"}</Link>
            </div>
          </div>
        </motion.div>
      </div>
    </footer>
  );
};

// ── Section order helpers ─────────────────────────────────────────────────────
const ELEGANT_SECTION_DEFS = [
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

function getElegantSectionOrder(json: string): string[] {
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as string[];
  } catch { /* fall through */ }
  return ELEGANT_SECTION_DEFS.map((d) => d.key);
}

// ── Main Export ───────────────────────────────────────────────────────────────
export const ElegantLayout = ({ demo = false }: { demo?: boolean }) => {
  const s = useRestaurantSettings();
  const C = useElegantColors(s.bgColor);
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

  const sectionOrder = getElegantSectionOrder(s.sectionOrder);

  const renderSection = (key: string) => {
    switch (key) {
      case "about":
        return <ElegantAbout key="about" />;
      case "menu":
        return menuVisible ? <ElegantMenu key="menu" currency={s.currency} /> : null;
      case "gallery":
        return <GallerySection key="gallery" />;
      case "testimonials":
        return (
          <TestimonialsSection
            key="testimonials"
            variant={(s.testimonialStyle || "tape") as TestimonialVariant}
            bg={s.testimonialsBgColor || "#111"}
            text={s.testimonialsTextColor || "#f0ece4"}
            accent={ACCENT}
          />
        );
      case "blog":
        return s.showBlogSection ? <BlogSection key="blog" /> : null;
      case "career":
        return careerVisible ? <CareerSection key="career" /> : null;
      case "reservation":
        return reservationVisible ? <ElegantReservation key="reservation" demo={demo} /> : null;
      case "marquee":
        return marqueeVisible ? (
          <MarqueeBand
            key="marquee"
            defaultBg="hsl(var(--accent))"
            defaultText="#111"
            wrapperStyle={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}
            itemStyle={{ fontSize: "0.7rem", letterSpacing: "0.16em", textTransform: "uppercase", fontWeight: 600 }}
            separator={<span style={{ opacity: 0.6, fontSize: "0.55rem" }}>◆</span>}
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
          <section key="locations" style={{ background: C.footerBg, padding: "4rem 2rem" }}>
            <div style={{ maxWidth: 1280, margin: "0 auto" }}>
              <h2 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "2rem", fontFamily: "var(--font-serif)", color: C.footerText }}>Unsere Standorte</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "2rem" }}>
                {locations.map(loc => (
                  <div key={loc.id} style={{ border: `1px solid rgba(255,255,255,0.08)`, borderRadius: "8px", padding: "1.5rem", background: "rgba(0,0,0,0.2)" }}>
                    {loc.name && <h3 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: "0.5rem", fontFamily: "var(--font-serif)", color: C.footerText }}>{loc.name}</h3>}
                    {loc.street && <p style={{ fontSize: "0.9rem", color: "rgba(240,236,228,0.6)" }}>{loc.street}</p>}
                    {loc.city && <p style={{ fontSize: "0.9rem", color: "rgba(240,236,228,0.6)" }}>{loc.city}</p>}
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
              <h2 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "2rem", fontFamily: "var(--font-serif)", color: C.footerText }}>Häufig gestellte Fragen</h2>
              <div style={{ display: "grid", gap: "1rem" }}>
                {(() => {
                  try {
                    const faq = JSON.parse(s.faqJson || "[]");
                    return Array.isArray(faq) ? faq.map((item: { question: string; answer: string }, idx: number) => (
                      <div key={idx} style={{ border: "1px solid rgba(255,255,255,0.08)", borderRadius: "8px", padding: "1.5rem", background: "rgba(0,0,0,0.2)" }}>
                        <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.75rem", fontFamily: "var(--font-serif)", color: C.footerText }}>{item.question}</h3>
                        <p style={{ fontSize: "0.9rem", color: "rgba(240,236,228,0.6)", lineHeight: 1.6 }}>{item.answer}</p>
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
      {/* No separate Header — nav is embedded inside ElegantHero */}
      <main id="main">
        <ElegantHero />
        {sectionOrder.map((key) => renderSection(key))}
      </main>
      <ElegantLocations />
      <ElegantFooter />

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
