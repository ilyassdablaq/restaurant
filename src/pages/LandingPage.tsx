import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { openCookieSettings } from "@/components/CookieBanner.logic";
import { Link, useNavigate } from "react-router-dom";
import {
  ChefHat, ArrowRight, Download, Menu, X,
  UserPlus, Globe, UtensilsCrossed, CalendarDays,
  Languages, Briefcase, Images, Star, ShieldCheck, Zap,
  Plus, LogIn, ArrowUpRight, Clock,
  Newspaper, ChevronLeft, ChevronRight,
  Truck, BarChart3, Sprout,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { toSlug, LANGS, CARD_W, CARD_GAP } from "./LandingPage.logic";

// No framer-motion on LandingPage — all animations are pure CSS for fast mobile loading

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/* ── Reusable scroll-triggered fade-up wrapper — pure CSS, no JS lib ── */
function FadeUp({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  y?: number; // kept for API compat, unused
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  // useLayoutEffect runs BEFORE the browser paints → no single-frame flash of opacity:0
  // This is critical for elements already in viewport (e.g. after navigating back)
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.getBoundingClientRect().top < window.innerHeight + 50) {
      setVisible(true);
    }
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    // Pre-fire 300px before entering viewport so content is never invisible when user scrolls to it
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0, rootMargin: "0px 0px 300px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(20px)",
        transition: visible ? `opacity 0.55s ease ${delay}s, transform 0.55s ease ${delay}s` : "none",
      }}
    >
      {children}
    </div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="inline-flex items-center gap-2 text-[11px] sm:text-xs uppercase tracking-[0.22em] font-semibold text-accent">
      <span className="h-px w-6 bg-accent/60" />
      {children}
    </p>
  );
}

function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-border/60 last:border-b-0">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-4 py-5 text-left group"
      >
        <span className="font-medium text-foreground text-base leading-snug group-hover:text-accent transition-colors">
          {question}
        </span>
        <Plus
          size={18}
          className="text-muted-foreground group-hover:text-accent shrink-0"
          style={{ transform: open ? "rotate(45deg)" : "rotate(0deg)", transition: "transform 0.25s ease" }}
        />
      </button>
      {/* CSS grid trick: animates height 0 → auto cleanly */}
      <div style={{ display: "grid", gridTemplateRows: open ? "1fr" : "0fr", transition: "grid-template-rows 0.3s cubic-bezier(0.22,1,0.36,1)" }}>
        <div className="overflow-hidden">
          <p className="pb-5 pr-10 text-sm text-muted-foreground leading-relaxed">
            {answer}
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Template Carousel ────────────────────────────────────────────────────────

function TemplateCarousel({ children }: { children: React.ReactNode }) {
  const items = Array.isArray(children) ? children : [children];
  const total = items.length;
  const [offset, setOffset] = useState(0);
  const [visible, setVisible] = useState(3);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const calc = () => {
      const w = containerRef.current?.clientWidth ?? window.innerWidth;
      setVisible(Math.max(1, Math.floor(w / (CARD_W + CARD_GAP))));
    };
    calc();
    window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
  }, []);

  const maxOffset = Math.max(0, total - visible);
  const prev = () => setOffset(o => Math.max(0, o - 1));
  const next = () => setOffset(o => Math.min(maxOffset, o + 1));
  const translateX = -(offset * (CARD_W + CARD_GAP));

  const arrowStyle = (disabled: boolean): React.CSSProperties => ({
    width: 40, height: 40, borderRadius: "50%", border: "none",
    background: disabled ? "hsl(var(--muted))" : "hsl(var(--foreground))",
    display: "flex", alignItems: "center", justifyContent: "center",
    cursor: disabled ? "default" : "pointer",
    opacity: disabled ? 0.3 : 1,
    boxShadow: disabled ? "none" : "0 2px 8px rgba(0,0,0,0.18)",
    transition: "all 0.15s",
    flexShrink: 0,
  });

  return (
    <div ref={containerRef} style={{ width: "100%" }}>
      {/* Track + arrows in a row.
          direction: "ltr" is deliberate on all three flex rows below: CSS
          `direction` mirrors flex item order automatically, but translateX()
          and `offset` here are a fixed left-to-right pixel calculation. On an
          Arabic (dir="rtl") page the two would desync — the browser reorders
          the cards/arrows while the slide math keeps assuming the old order —
          so cards stop lining up with clicks/swipes. Pinning ltr keeps this
          carousel's internal geometry consistent regardless of page language. */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "4px 12px 16px", direction: "ltr" }}>
        {/* Left arrow */}
        <button onClick={prev} disabled={offset === 0} aria-label="Previous" style={arrowStyle(offset === 0)}>
          <ChevronLeft size={20} color="hsl(var(--background))" />
        </button>

        {/* Overflow window */}
        <div style={{ flex: 1, overflow: "hidden" }}>
          <div style={{
            display: "flex", gap: CARD_GAP,
            direction: "ltr",
            transform: `translateX(${translateX}px)`,
            transition: "transform 0.42s cubic-bezier(0.25,1,0.35,1)",
            alignItems: "stretch",
          }}>
            {items.map((child, i) => (
              <div key={i} style={{ flexShrink: 0, width: CARD_W, display: "flex", flexDirection: "column" }}>
                {child}
              </div>
            ))}
          </div>
        </div>

        {/* Right arrow */}
        <button onClick={next} disabled={offset >= maxOffset} aria-label="Next" style={arrowStyle(offset >= maxOffset)}>
          <ChevronRight size={20} color="hsl(var(--background))" />
        </button>
      </div>

      {/* Dots */}
      {maxOffset > 0 && (
        <div style={{ display: "flex", justifyContent: "center", gap: 6, direction: "ltr" }}>
          {Array.from({ length: maxOffset + 1 }).map((_, i) => (
            <button
              key={i} onClick={() => setOffset(i)} aria-label={`Slide ${i + 1}`}
              style={{
                width: i === offset ? 24 : 8, height: 8, borderRadius: 4, border: "none",
                background: i === offset ? "hsl(var(--accent))" : "hsl(var(--border))",
                cursor: "pointer", padding: 0,
                transition: "width 0.25s, background 0.25s",
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function LandingPage() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === "ar";
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [slugQuery, setSlugQuery] = useState("");
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const currentLang = LANGS.find((l) => l.code === i18n.language?.slice(0, 2)) ?? LANGS[0];

  useEffect(() => {
    document.title = "Rest-OS – Restaurant-Plattform";
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [installClicked, setInstallClicked] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => { e.preventDefault(); setDeferredPrompt(e as BeforeInstallPromptEvent); };
    window.addEventListener("beforeinstallprompt", handler);
    if (window.matchMedia("(display-mode: standalone)").matches) setIsInstalled(true);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    setInstallClicked(true);
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") setIsInstalled(true);
    setDeferredPrompt(null);
    setInstallClicked(false);
  };

  const stats = [
    { num: "0 €", label: t("landing.stat_free"),  icon: Zap },
    { num: "6",   label: t("landing.stat_langs"), icon: Globe },
    { num: "<10", label: t("landing.stat_setup"), icon: Clock },
    { num: "100%", label: t("landing.stat_dsgvo"), icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen bg-white font-sans text-foreground antialiased" dir={isRtl ? "rtl" : "ltr"}>

      {/* ── Header ──────────────────────────────────────────────── */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? "bg-white/80 backdrop-blur-xl border-b border-border/60 shadow-sm shadow-foreground/[0.02]"
            : "bg-transparent border-b border-transparent"
        }`}
      >
        <div className="container mx-auto flex items-center justify-between px-4 sm:px-6 py-3.5">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground text-background group-hover:bg-accent transition-colors">
              <ChefHat size={16} />
            </div>
            <span className="font-serif text-lg font-semibold tracking-tight">Rest-OS</span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-1">
            <Link to="/platform/about"   className="px-3.5 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">{t("landing.footer_about")}</Link>
            <Link to="/platform/pricing" className="px-3.5 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">{t("landing.footer_price")}</Link>
            <Link to="/platform/faq"     className="px-3.5 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">{t("landing.footer_faq")}</Link>
            <Link to="/platform/jobs"    className="px-3.5 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">{t("landing.footer_jobs")}</Link>
          </div>

          <div className="hidden md:flex items-center gap-2">
            <div className="relative" ref={langRef}>
              <button
                onClick={() => setLangOpen(!langOpen)}
                className="flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
                aria-label="Language"
              >
                <Globe size={14} />
                {currentLang.label}
              </button>
              {langOpen && (
                <div
                  className="absolute top-full mt-2 right-0 z-50 bg-card border border-border/70 rounded-lg shadow-2xl shadow-foreground/10 py-1.5 min-w-[160px] overflow-hidden"
                  style={{ animation: "fadeUp 0.15s ease both" }}
                >
                  {LANGS.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => { i18n.changeLanguage(lang.code); setLangOpen(false); }}
                      className={`w-full text-left px-3.5 py-2 text-sm transition-colors hover:bg-secondary/70 ${
                        currentLang.code === lang.code ? "text-accent font-semibold" : "text-foreground"
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Link to="/admin" className="px-3.5 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              {t("landing.admin_login")}
            </Link>
            <Link
              to="/register"
              className="group inline-flex items-center gap-1.5 rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-background hover:bg-foreground/90 transition-all shadow-sm hover:shadow-md hover:-translate-y-px"
            >
              {t("landing.register_btn")}
              <ArrowRight size={13} className={`transition-transform group-hover:translate-x-0.5 ${isRtl ? "rotate-180" : ""}`} />
            </Link>
          </div>

          {/* Mobile hamburger */}
          <button className="md:hidden p-2 text-foreground" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {/* Mobile menu */}
        {/* CSS grid trick: animates height 0 → auto without JS */}
        <div
          className="md:hidden border-t border-border/40 bg-white/95 backdrop-blur-xl overflow-hidden"
          style={{
            display: "grid",
            gridTemplateRows: menuOpen ? "1fr" : "0fr",
            transition: "grid-template-rows 0.25s cubic-bezier(0.22,1,0.36,1)"
          }}
        >
          <div className="overflow-hidden">
            <div className="px-4 py-5 flex flex-col gap-1.5">
              {[
                { to: "/platform/about",   label: t("landing.footer_about") },
                { to: "/platform/pricing", label: t("landing.footer_price") },
                { to: "/platform/faq",     label: t("landing.footer_faq") },
                { to: "/platform/jobs",    label: t("landing.footer_jobs") },
              ].map((l) => (
                <Link key={l.to} to={l.to} onClick={() => setMenuOpen(false)} className="px-3 py-3 text-base font-medium text-foreground rounded-md hover:bg-secondary/60 transition-colors">
                  {l.label}
                </Link>
              ))}
              <div className="grid grid-cols-3 gap-1.5 mt-3 pt-3 border-t border-border/40">
                {LANGS.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => { i18n.changeLanguage(lang.code); }}
                    className={`rounded-md border px-2 py-2 text-xs font-medium transition-colors ${
                      currentLang.code === lang.code ? "border-accent bg-accent/10 text-accent" : "border-border/60 text-foreground hover:bg-secondary/60"
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
              <Link to="/admin" onClick={() => setMenuOpen(false)} className="mt-3 flex items-center justify-center gap-2 rounded-md border border-border/70 px-4 py-3 text-sm font-medium text-foreground">
                {t("landing.admin_login")}
              </Link>
              <Link to="/register" onClick={() => setMenuOpen(false)} className="flex items-center justify-center gap-2 rounded-md bg-foreground px-4 py-3 text-sm font-semibold text-background">
                <UserPlus size={15} />
                {t("landing.register_btn")}
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* ── Hero ────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden min-h-[100svh] flex items-center px-4 sm:px-6 pt-20 sm:pt-24 pb-16 sm:pb-20">
        {/* Background composition — clean white, decorated */}
        <div className="absolute inset-0 -z-10 pointer-events-none">
          {/* Soft ambient glows: sage behind the headline, warm gold right */}
          <div className="hidden sm:block absolute -top-40 left-1/2 -translate-x-1/2 w-[1100px] h-[640px] rounded-full bg-accent/[0.07] blur-[140px]" />
          <div
            className="hidden sm:block absolute top-32 right-[8%] w-[420px] h-[420px] rounded-full blur-[110px]"
            style={{ background: "hsl(38 70% 62% / 0.08)" }}
          />
          {/* Decorative concentric rings behind the headline */}
          <div className="absolute left-1/2 top-[40%] -translate-x-1/2 -translate-y-1/2">
            {[440, 680, 940].map((size) => (
              <div
                key={size}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-foreground/[0.05]"
                style={{ width: size, height: size }}
              />
            ))}
          </div>
          {/* Subtle grid lines */}
          <div
            className="absolute inset-0 opacity-[0.025]"
            style={{
              backgroundImage:
                "linear-gradient(to right, hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(to bottom, hsl(var(--foreground)) 1px, transparent 1px)",
              backgroundSize: "56px 56px",
              maskImage: "radial-gradient(ellipse at center top, black 30%, transparent 75%)",
              WebkitMaskImage: "radial-gradient(ellipse at center top, black 30%, transparent 75%)",
            }}
          />
        </div>

        {/* Floating UI cards — decorative, desktop only */}
        <div
          className="hidden xl:block absolute left-[5%] top-[26%] pointer-events-none"
          style={{ animation: "fadeUp 0.8s cubic-bezier(0.22,1,0.36,1) 0.7s both" }}
        >
          <div
            className="animate-hero-float flex items-center gap-3 rounded-xl border border-border/70 bg-card/90 backdrop-blur-sm px-4 py-3 shadow-lg shadow-foreground/[0.06]"
            style={{ "--float-rotate": "-5deg" } as React.CSSProperties}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/10 text-accent">
              <CalendarDays size={16} />
            </span>
            <div>
              <p className="text-xs font-semibold text-foreground">{t("landing.hero_card_res_title")}</p>
              <p className="text-[11px] text-muted-foreground">{t("landing.hero_card_res_sub")}</p>
            </div>
          </div>
        </div>
        <div
          className="hidden xl:block absolute right-[5%] top-[30%] pointer-events-none"
          style={{ animation: "fadeUp 0.8s cubic-bezier(0.22,1,0.36,1) 0.9s both" }}
        >
          <div
            className="animate-hero-float flex items-center gap-3 rounded-xl border border-border/70 bg-card/90 backdrop-blur-sm px-4 py-3 shadow-lg shadow-foreground/[0.06]"
            style={{ "--float-rotate": "4deg", animationDelay: "1.6s" } as React.CSSProperties}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/10 text-accent">
              <Truck size={16} />
            </span>
            <div>
              <p className="text-xs font-semibold text-foreground">{t("landing.hero_card_order_title")}</p>
              <p className="text-[11px] text-muted-foreground">{t("landing.hero_card_order_sub")}</p>
            </div>
          </div>
        </div>
        <div
          className="hidden xl:block absolute left-[7%] top-[62%] pointer-events-none"
          style={{ animation: "fadeUp 0.8s cubic-bezier(0.22,1,0.36,1) 1.1s both" }}
        >
          <div
            className="animate-hero-float flex items-center gap-3 rounded-xl border border-border/70 bg-card/90 backdrop-blur-sm px-4 py-3 shadow-lg shadow-foreground/[0.06]"
            style={{ "--float-rotate": "5deg", animationDelay: "0.8s" } as React.CSSProperties}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/10 text-accent">
              <Star size={16} />
            </span>
            <div>
              <p className="text-xs font-semibold text-foreground">{t("landing.hero_card_review_title")}</p>
              <p className="text-[11px] text-muted-foreground">{t("landing.hero_card_review_sub")}</p>
            </div>
          </div>
        </div>
        <div
          className="hidden xl:block absolute right-[6%] top-[64%] pointer-events-none"
          style={{ animation: "fadeUp 0.8s cubic-bezier(0.22,1,0.36,1) 1.3s both" }}
        >
          <div
            className="animate-hero-float flex items-center gap-3 rounded-xl border border-border/70 bg-card/90 backdrop-blur-sm px-4 py-3 shadow-lg shadow-foreground/[0.06]"
            style={{ "--float-rotate": "-4deg", animationDelay: "2.2s" } as React.CSSProperties}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/10 text-accent">
              <Sprout size={16} />
            </span>
            <div>
              <p className="text-xs font-semibold text-foreground">{t("landing.hero_card_tgtw_title")}</p>
              <p className="text-[11px] text-muted-foreground">{t("landing.hero_card_tgtw_sub")}</p>
            </div>
          </div>
        </div>

        <div className="container mx-auto max-w-6xl w-full">
          <div className="text-center max-w-3xl mx-auto">
            <h1
              className="font-serif text-[2.5rem] sm:text-6xl lg:text-7xl font-bold leading-[1.02] tracking-[-0.02em] text-foreground"
              style={{ animation: "fadeUp 0.7s cubic-bezier(0.22,1,0.36,1) 0.2s both" }}
            >
              {t("landing.hero_headline_1")}
              <br />
              <span className="italic text-accent">{t("landing.hero_headline_2")}</span>
            </h1>

            <p
              className="mt-6 sm:mt-8 text-base sm:text-lg text-muted-foreground font-light leading-relaxed max-w-2xl mx-auto"
              style={{ animation: "fadeUp 0.6s ease 0.35s both" }}
            >
              {t("landing.hero_subtitle")}
            </p>

            <div
              className="mt-9 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3"
              style={{ animation: "fadeUp 0.55s ease 0.46s both" }}
            >
              <Link
                to="/register"
                className="group inline-flex items-center justify-center gap-2 rounded-md bg-foreground px-6 py-3.5 text-sm font-semibold text-background hover:bg-foreground/90 transition-all duration-200 shadow-lg shadow-foreground/15 hover:shadow-xl hover:shadow-foreground/20 hover:-translate-y-0.5 w-full sm:w-auto"
              >
                {t("landing.hero_cta_primary")}
                <ArrowRight size={15} className={`transition-transform group-hover:translate-x-0.5 ${isRtl ? "rotate-180" : ""}`} />
              </Link>
              <a
                href="/?demo=true&template=restaurant"
                className="group inline-flex items-center justify-center gap-2 rounded-md border border-border/70 bg-card/50 backdrop-blur-sm px-6 py-3.5 text-sm font-medium text-foreground hover:bg-card hover:border-foreground/30 transition-all duration-200 w-full sm:w-auto"
              >
                {t("landing.hero_cta_secondary")}
                <ArrowUpRight size={15} className="text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            </div>

            <p
              className="mt-6 text-xs text-muted-foreground"
              style={{ animation: "fadeUp 0.5s ease 0.6s both" }}
            >
              {t("landing.hero_microcopy")}
            </p>

            {!isInstalled && deferredPrompt && (
              <button
                onClick={() => void handleInstall()}
                disabled={installClicked}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline disabled:opacity-50"
              >
                <Download size={12} />
                {t("landing.cta_install")}
              </button>
            )}
          </div>

        </div>
      </section>

      {/* ── Bento Features ────────────────────────────────────── */}
      <section className="py-24 sm:py-32 px-4 sm:px-6">
        <div className="container mx-auto max-w-6xl">
          <FadeUp className="text-center mb-14 sm:mb-16">
            <Eyebrow>{t("landing.bento_eyebrow")}</Eyebrow>
            <h2 className="mt-4 font-serif text-3xl sm:text-5xl font-bold text-foreground leading-[1.05] tracking-[-0.015em] max-w-2xl mx-auto">
              {t("landing.bento_title")}
            </h2>
            <p className="mt-5 text-base text-muted-foreground font-light leading-relaxed max-w-xl mx-auto">
              {t("landing.bento_desc")}
            </p>
          </FadeUp>

          {/* Bento grid: featured card on right, then 5 smaller */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">

            {/* Featured: Reservations (large) */}
            <FadeUp delay={0.1} className="md:row-span-2">
              <div className="group relative h-full flex flex-col rounded-xl border border-border/70 bg-card overflow-hidden hover:border-foreground/25 transition-all duration-300">
                {/* Visual top */}
                <div className="relative h-64 bg-gradient-to-br from-foreground via-foreground to-accent/30 p-6 overflow-hidden">
                  <div className="absolute inset-0 opacity-[0.06]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "12px 12px" }} />
                  <div className="relative h-full flex flex-col justify-end">
                    {[
                      { time: "18:30", name: "M. Becker · 2", accent: false },
                      { time: "19:00", name: "Familie Klein · 4", accent: true },
                      { time: "20:15", name: "T. Schmidt · 2", accent: false },
                    ].map((r, i) => (
                      <div
                        key={i}
                        className={`mt-2 flex items-center gap-3 rounded-lg border px-3 py-2.5 backdrop-blur-sm ${
                          r.accent
                            ? "border-accent/40 bg-accent/15 text-background"
                            : "border-white/10 bg-white/[0.04] text-background/85"
                        }`}
                      >
                        <p className="font-serif text-sm font-bold tabular-nums">{r.time}</p>
                        <p className="text-xs flex-1 truncate">{r.name}</p>
                        <CalendarDays size={13} className="opacity-60" />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-accent/10 mb-4">
                    <CalendarDays size={17} className="text-accent" />
                  </div>
                  <h3 className="font-serif text-xl font-semibold mb-2 leading-snug">{t("landing.bento_reservation_title")}</h3>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed flex-1">{t("landing.bento_reservation_desc")}</p>
                </div>
              </div>
            </FadeUp>

            {/* Menu (wide) */}
            <FadeUp delay={0.05} className="md:col-span-2">
              <div className="group relative h-full rounded-xl border border-border/70 bg-card overflow-hidden hover:border-foreground/25 transition-all duration-300 p-6 sm:p-7">
                <div className="flex items-start gap-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent/10">
                    <UtensilsCrossed size={18} className="text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-serif text-xl font-semibold mb-2 leading-snug">{t("landing.bento_menu_title")}</h3>
                    <p className="text-sm text-muted-foreground font-light leading-relaxed">{t("landing.bento_menu_desc")}</p>
                  </div>
                </div>
                {/* mini chip preview */}
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {["Vorspeisen", "Pasta", "Vegan", "Tagesempfehlung", "Dessert"].map((c, i) => (
                    <span key={c} className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      i === 1 ? "border-accent/40 bg-accent/10 text-accent" : "border-border/70 bg-secondary/40 text-muted-foreground"
                    }`}>{c}</span>
                  ))}
                </div>
              </div>
            </FadeUp>

            {/* Languages */}
            <FadeUp delay={0.15}>
              <div className="group relative h-full rounded-xl border border-border/70 bg-card overflow-hidden hover:border-foreground/25 transition-all duration-300 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent/10 mb-4">
                  <Languages size={18} className="text-accent" />
                </div>
                <h3 className="font-serif text-lg font-semibold mb-2 leading-snug">{t("landing.bento_lang_title")}</h3>
                <p className="text-sm text-muted-foreground font-light leading-relaxed">{t("landing.bento_lang_desc")}</p>
                <div className="mt-4 flex flex-wrap gap-1">
                  {["DE", "EN", "FR", "ES", "IT", "AR"].map((l) => (
                    <span key={l} className="font-mono text-[10px] font-semibold tracking-wider rounded border border-border/70 bg-secondary/40 px-1.5 py-0.5 text-muted-foreground">{l}</span>
                  ))}
                </div>
              </div>
            </FadeUp>

            {/* Career */}
            <FadeUp delay={0.2}>
              <div className="group relative h-full rounded-xl border border-border/70 bg-card overflow-hidden hover:border-foreground/25 transition-all duration-300 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent/10 mb-4">
                  <Briefcase size={18} className="text-accent" />
                </div>
                <h3 className="font-serif text-lg font-semibold mb-2 leading-snug">{t("landing.bento_career_title")}</h3>
                <p className="text-sm text-muted-foreground font-light leading-relaxed">{t("landing.bento_career_desc")}</p>
              </div>
            </FadeUp>

            {/* Gallery */}
            <FadeUp delay={0.25}>
              <div className="group relative h-full rounded-xl border border-border/70 bg-card overflow-hidden hover:border-foreground/25 transition-all duration-300 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent/10 mb-4">
                  <Images size={18} className="text-accent" />
                </div>
                <h3 className="font-serif text-lg font-semibold mb-2 leading-snug">{t("landing.bento_gallery_title")}</h3>
                <p className="text-sm text-muted-foreground font-light leading-relaxed">{t("landing.bento_gallery_desc")}</p>
              </div>
            </FadeUp>

            {/* Reviews */}
            <FadeUp delay={0.3}>
              <div className="group relative h-full rounded-xl border border-border/70 bg-card overflow-hidden hover:border-foreground/25 transition-all duration-300 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent/10">
                    <Star size={18} className="text-accent" />
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[0,1,2,3,4].map((i) => (
                      <Star key={i} size={11} className="text-accent fill-accent" />
                    ))}
                  </div>
                </div>
                <h3 className="font-serif text-lg font-semibold mb-2 leading-snug">{t("landing.bento_reviews_title")}</h3>
                <p className="text-sm text-muted-foreground font-light leading-relaxed">{t("landing.bento_reviews_desc")}</p>
              </div>
            </FadeUp>

            {/* News & Aktionen */}
            <FadeUp delay={0.35}>
              <div className="group relative h-full rounded-xl border border-border/70 bg-card overflow-hidden hover:border-foreground/25 transition-all duration-300 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent/10">
                    <Newspaper size={18} className="text-accent" />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-medium text-accent">
                    <span className="h-1 w-1 rounded-full bg-accent" />
                    Live
                  </span>
                </div>
                <h3 className="font-serif text-lg font-semibold mb-2 leading-snug">{t("landing.bento_news_title")}</h3>
                <p className="text-sm text-muted-foreground font-light leading-relaxed">{t("landing.bento_news_desc")}</p>
              </div>
            </FadeUp>

            {/* Too Good To Waste */}
            <FadeUp delay={0.38}>
              <div className="group relative h-full rounded-xl border border-border/70 bg-card overflow-hidden hover:border-foreground/25 transition-all duration-300 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent/10">
                    <Sprout size={18} className="text-accent" />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-medium text-accent">
                    <span className="h-1 w-1 rounded-full bg-accent" />
                    {t("landing.badge_new", { defaultValue: "Neu" })}
                  </span>
                </div>
                <h3 className="font-serif text-lg font-semibold mb-2 leading-snug">{t("landing.bento_tgtw_title", { defaultValue: "Too Good To Waste" })}</h3>
                <p className="text-sm text-muted-foreground font-light leading-relaxed">{t("landing.bento_tgtw_desc", { defaultValue: "Überschüssige Lebensmittel vergünstigt anbieten – über einen Drittanbieter wie Too Good To Go oder direkt über die Seite mit Überraschungstüten, Reservierung und Zahlung bei Abholung." })}</p>
              </div>
            </FadeUp>

            {/* Lieferung / Delivery (wide) */}
            <FadeUp delay={0.4} className="md:col-span-2">
              <div className="group relative h-full rounded-xl border border-border/70 bg-card overflow-hidden hover:border-foreground/25 transition-all duration-300 p-6 sm:p-7">
                <div className="flex items-start gap-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent/10">
                    <Truck size={18} className="text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-serif text-xl font-semibold mb-2 leading-snug">{t("landing.bento_delivery_title", { defaultValue: "Liefermanagement" })}</h3>
                    <p className="text-sm text-muted-foreground font-light leading-relaxed">{t("landing.bento_delivery_desc", { defaultValue: "Eigene Lieferung oder Drittanbieter wie Lieferando & Uber Eats. Bestellungen direkt über die Seite – Barzahlung bei Lieferung, Liefergebühren und individuelle Lieferzeiten inklusive." })}</p>
                  </div>
                </div>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {["Eigene Lieferung", "Lieferando", "Uber Eats", "Cash on Delivery", "Liefergebühren"].map((c, i) => (
                    <span key={c} className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      i === 0 ? "border-accent/40 bg-accent/10 text-accent" : "border-border/70 bg-secondary/40 text-muted-foreground"
                    }`}>{c}</span>
                  ))}
                </div>
              </div>
            </FadeUp>

            {/* Statistiken / Statistics */}
            <FadeUp delay={0.45}>
              <div className="group relative h-full rounded-xl border border-border/70 bg-card overflow-hidden hover:border-foreground/25 transition-all duration-300 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent/10 mb-4">
                  <BarChart3 size={18} className="text-accent" />
                </div>
                <h3 className="font-serif text-lg font-semibold mb-2 leading-snug">{t("landing.bento_stats_title", { defaultValue: "Statistiken & Analysen" })}</h3>
                <p className="text-sm text-muted-foreground font-light leading-relaxed">{t("landing.bento_stats_desc", { defaultValue: "Übersichtliche Diagramme zu Reservierungen, Lieferungen und Too Good To Waste – pro Stunde, Tag, Woche und Monat, inklusive durchschnittlichem Bestellwert." })}</p>
              </div>
            </FadeUp>

          </div>
        </div>
      </section>

      {/* ── Stats strip (inline, dezent) ──────────────────────── */}
      <FadeUp>
        <section className="border-y border-border/60 bg-secondary/15 py-10 sm:py-12 px-4 sm:px-6">
          <div className="container mx-auto max-w-5xl">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-8">
              {stats.map(({ num, label, icon: Icon }) => (
                <div key={num + label} className="flex items-center gap-3.5">
                  <Icon size={22} className="text-accent shrink-0" strokeWidth={1.5} />
                  <div>
                    <p className="font-serif text-2xl sm:text-3xl font-bold text-foreground leading-none tracking-tight">{num}</p>
                    <p className="mt-1.5 text-xs text-muted-foreground font-medium">{label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </FadeUp>

      {/* ── Templates Showcase ────────────────────────────────── */}
      <section className="py-24 sm:py-32">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <FadeUp className="text-center mb-14 sm:mb-16">
            <Eyebrow>{t("landing.templates_eyebrow")}</Eyebrow>
            <h2 className="mt-4 font-serif text-3xl sm:text-5xl font-bold text-foreground leading-[1.05] tracking-[-0.015em] max-w-2xl mx-auto">
              {t("landing.templates_title")}
            </h2>
            <p className="mt-5 text-base text-muted-foreground font-light leading-relaxed max-w-md mx-auto">
              {t("landing.templates_desc")}
            </p>
          </FadeUp>
        </div>

        <TemplateCarousel>

            {/* ── Restaurant ── */}
            <FadeUp delay={0} className="h-full">
              <a
                href="/?demo=true&template=restaurant"
                className="group flex flex-col h-full rounded-xl overflow-hidden border border-border/70 hover:border-foreground/30 hover:shadow-2xl hover:shadow-foreground/[0.06] transition-all duration-300 bg-card hover:-translate-y-1"
              >
                <div className="relative overflow-hidden" style={{ background: "#1c1a17", height: 240 }}>
                  {/* Real photo: warm candlelit restaurant table */}
                  <img
                    src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&q=80&auto=format&fit=crop"
                    alt="Restaurant Vorlage"
                    className="absolute inset-0 w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                  {/* Simulated browser chrome */}
                  <div className="absolute top-0 left-0 right-0 h-9 flex items-center justify-between px-3 z-10" style={{ background: "rgba(28,26,23,0.85)", borderBottom: "1px solid rgba(255,255,255,0.06)", backdropFilter: "blur(4px)" }}>
                    <div className="flex gap-1.5">
                      <div className="w-2 h-2 rounded-full" style={{ background: "rgba(255,255,255,0.2)" }} />
                      <div className="w-2 h-2 rounded-full" style={{ background: "rgba(255,255,255,0.12)" }} />
                      <div className="w-2 h-2 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }} />
                    </div>
                    <div className="flex gap-3">
                      {["Menu","Über","Kontakt"].map(l => (
                        <span key={l} className="text-[7px] uppercase tracking-wider" style={{ color: "rgba(255,255,255,0.55)" }}>{l}</span>
                      ))}
                    </div>
                    <div className="w-12 h-3.5 rounded-full" style={{ background: "rgba(120,160,120,0.6)" }} />
                  </div>
                  <div className="absolute inset-0 top-9 z-[1]" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.1) 55%, transparent 100%)" }}>
                    <div className="absolute bottom-4 left-4">
                      <div className="w-8 h-px mb-2" style={{ background: "rgba(130,180,130,0.6)" }} />
                      <div className="font-serif font-bold text-white mb-1" style={{ fontSize: 15, letterSpacing: "-0.01em" }}>Restaurant</div>
                      <div className="text-[7px] uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.5)" }}>Klassisch · Elegant</div>
                    </div>
                    <div className="absolute bottom-4 right-4 flex flex-col gap-1">
                      <div className="h-4 w-14 rounded-sm" style={{ background: "rgba(120,160,120,0.7)" }} />
                      <div className="h-4 w-14 rounded-sm border" style={{ borderColor: "rgba(255,255,255,0.2)" }} />
                    </div>
                  </div>
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-serif text-lg font-semibold text-foreground">Restaurant</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full border border-accent/30 bg-accent/5 text-accent uppercase tracking-wider font-medium">{t("landing.tpl_restaurant_label")}</span>
                  </div>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed flex-1" style={{ minHeight: "3.5rem" }}>
                    {t("landing.tpl_restaurant_desc")}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-foreground group-hover:text-accent transition-colors">
                    {t("landing.templates_demo")}
                    <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </a>
            </FadeUp>

            {/* ── Café ── */}
            <FadeUp delay={0.1} className="h-full">
              <a
                href="/?demo=true&template=cafe"
                className="group flex flex-col h-full rounded-xl overflow-hidden border border-border/70 hover:border-foreground/30 hover:shadow-2xl hover:shadow-foreground/[0.06] transition-all duration-300 bg-card hover:-translate-y-1"
              >
                <div className="relative overflow-hidden" style={{ background: "#162b1e", height: 240 }}>
                  {/* Real photo: latte art in a cozy café */}
                  <img
                    src="https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&q=80&auto=format&fit=crop"
                    alt="Café Vorlage"
                    className="absolute inset-0 w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="absolute top-0 left-0 right-0 h-9 flex items-center justify-between px-3 z-10" style={{ background: "rgba(22,43,30,0.82)", borderBottom: "1px solid rgba(201,162,39,0.2)", backdropFilter: "blur(4px)" }}>
                    <div className="rounded-full border px-2 py-0.5 text-[6px] uppercase tracking-widest" style={{ borderColor: "rgba(201,162,39,0.5)", color: "rgba(201,162,39,0.8)" }}>Reservierung</div>
                    <div className="text-center">
                      <div className="text-[8px] font-serif uppercase tracking-widest" style={{ color: "rgba(201,162,39,0.9)" }}>Café Name</div>
                      <div className="text-[5px] uppercase tracking-widest" style={{ color: "rgba(201,162,39,0.45)" }}>Coffee House</div>
                    </div>
                    <div style={{ color: "rgba(201,162,39,0.7)" }}>
                      <svg width="12" height="9" viewBox="0 0 12 9"><line x1="0" y1="1.5" x2="12" y2="1.5" stroke="currentColor" strokeWidth="1.5"/><line x1="0" y1="4.5" x2="12" y2="4.5" stroke="currentColor" strokeWidth="1.5"/><line x1="0" y1="7.5" x2="12" y2="7.5" stroke="currentColor" strokeWidth="1.5"/></svg>
                    </div>
                  </div>
                  <div className="absolute inset-0 top-9 z-[1]" style={{ background: "linear-gradient(to top, rgba(22,43,30,0.88) 0%, rgba(0,0,0,0.05) 55%, transparent 100%)" }} />
                  <div className="absolute bottom-3 left-3 right-3 z-[2] flex justify-between">
                    <span className="text-[6px] italic" style={{ color: "rgba(201,162,39,0.7)" }}>Freshly roasted specialty coffee</span>
                    <span className="text-[6px] uppercase tracking-widest" style={{ color: "rgba(201,162,39,0.55)" }}>Since 1995</span>
                  </div>
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-serif text-lg font-semibold text-foreground">Café</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full border border-accent/30 bg-accent/5 text-accent uppercase tracking-wider font-medium">{t("landing.tpl_cafe_label")}</span>
                  </div>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed flex-1" style={{ minHeight: "3.5rem" }}>
                    {t("landing.tpl_cafe_desc")}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-foreground group-hover:text-accent transition-colors">
                    {t("landing.templates_demo")}
                    <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </a>
            </FadeUp>

            {/* ── Elegant ── */}
            <FadeUp delay={0.2} className="h-full">
              <a
                href="/?demo=true&template=elegant"
                className="group flex flex-col h-full rounded-xl overflow-hidden border border-border/70 hover:border-foreground/30 hover:shadow-2xl hover:shadow-foreground/[0.06] transition-all duration-300 bg-card hover:-translate-y-1"
              >
                <div className="relative overflow-hidden" style={{ height: 240 }}>
                  {/* Left panel: real photo — fine dining table with candles */}
                  <div className="absolute top-0 left-0 bottom-0" style={{ right: "27%" }}>
                    <img
                      src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80&auto=format&fit=crop"
                      alt="Elegant Vorlage"
                      className="absolute inset-0 w-full h-full object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.15) 60%, transparent 100%)" }} />
                    <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-3 py-2" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, transparent 100%)" }}>
                      <div className="flex items-center gap-2">
                        <svg width="10" height="8" viewBox="0 0 10 8" fill="none"><line x1="0" y1="1" x2="10" y2="1" stroke="rgba(255,255,255,0.6)" strokeWidth="1.2"/><line x1="0" y1="4" x2="10" y2="4" stroke="rgba(255,255,255,0.6)" strokeWidth="1.2"/><line x1="0" y1="7" x2="10" y2="7" stroke="rgba(255,255,255,0.6)" strokeWidth="1.2"/></svg>
                        <span className="text-[6px] uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.8)" }}>Name</span>
                      </div>
                      <div className="rounded-full border px-1.5 py-0.5 text-[5px] uppercase tracking-widest" style={{ borderColor: "rgba(255,255,255,0.4)", color: "rgba(255,255,255,0.75)" }}>Book a Table</div>
                    </div>
                    <div className="absolute bottom-3 left-3">
                      <div className="font-serif font-bold text-white" style={{ fontSize: 17, letterSpacing: "-0.01em", lineHeight: 0.9, textTransform: "uppercase" }}>RESTAURANT</div>
                      <div className="font-serif font-bold text-white" style={{ fontSize: 17, letterSpacing: "-0.01em", lineHeight: 0.9, textTransform: "uppercase" }}>NAME</div>
                      <div className="w-5 h-px mt-2" style={{ background: "rgba(200,160,80,0.9)" }} />
                    </div>
                  </div>
                  {/* Right panels: 3 stacked mini-photos matching the same dark fine-dining mood */}
                  <div className="absolute top-0 right-0 bottom-0 flex flex-col" style={{ left: "73%", borderLeft: "1px solid rgba(255,255,255,0.1)" }}>
                    {[
                      { label: "Menu",    src: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=200&q=70&auto=format&fit=crop" },
                      { label: "Reserv.", src: "https://images.unsplash.com/photo-1559339352-11d035aa65de?w=200&q=70&auto=format&fit=crop" },
                      { label: "About",  src: "https://images.unsplash.com/photo-1551218808-94e220e084d2?w=200&q=70&auto=format&fit=crop" },
                    ].map((p, i) => (
                      <div key={i} className="flex-1 relative overflow-hidden" style={{ borderTop: i > 0 ? "1px solid rgba(255,255,255,0.07)" : "none" }}>
                        <img src={p.src} alt={p.label} className="absolute inset-0 w-full h-full object-cover" loading="lazy" decoding="async" />
                        <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.52)" }} />
                        <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1">
                          <span className="text-[6px] uppercase tracking-wider" style={{ color: "rgba(255,255,255,0.7)" }}>{p.label}</span>
                          <span style={{ fontSize: 7, color: "rgba(255,255,255,0.4)" }}>→</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-serif text-lg font-semibold text-foreground">Elegant</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full border border-accent/30 bg-accent/5 text-accent uppercase tracking-wider font-medium">{t("landing.tpl_elegant_label")}</span>
                  </div>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed flex-1" style={{ minHeight: "3.5rem" }}>{t("landing.tpl_elegant_desc")}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-foreground group-hover:text-accent transition-colors">
                    {t("landing.templates_demo")}
                    <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </a>
            </FadeUp>

            {/* ── Modern ── */}
            <FadeUp delay={0.3} className="h-full">
              <a
                href="/?demo=true&template=modern"
                className="group flex flex-col h-full rounded-xl overflow-hidden border border-border/70 hover:border-foreground/30 hover:shadow-2xl hover:shadow-foreground/[0.06] transition-all duration-300 bg-card hover:-translate-y-1"
              >
                <div className="relative overflow-hidden" style={{ height: 240, background: "#1a1a1a" }}>
                  {/* Real photo: minimalist plated dish on dark background */}
                  <img
                    src="https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=600&q=80&auto=format&fit=crop"
                    alt="Modern Vorlage"
                    className="absolute inset-0 w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                  {/* Dark gradient overlay — heavier at bottom */}
                  <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,.25) 0%, rgba(0,0,0,.08) 40%, rgba(0,0,0,.78) 100%)" }} />

                  {/* Transparent nav */}
                  <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-3 py-2">
                    <span className="font-serif font-bold text-[7px] uppercase tracking-widest" style={{ color: "#fff" }}>NAME</span>
                    <div className="flex gap-2.5">
                      {["Menu","About","Kontakt"].map(l => (
                        <span key={l} className="text-[4.5px] uppercase tracking-widest" style={{ color: "rgba(255,255,255,.65)" }}>{l}</span>
                      ))}
                    </div>
                    <div className="text-[4.5px] uppercase tracking-widest px-2 py-0.5" style={{ border: "1px solid rgba(255,255,255,.45)", color: "#fff" }}>Reservieren</div>
                  </div>

                  {/* Tagline pill */}
                  <div className="absolute flex justify-center left-0 right-0" style={{ top: 32 }}>
                    <div className="px-2 py-0.5" style={{ border: "1px solid rgba(255,255,255,.25)" }}>
                      <span className="text-[4px] uppercase tracking-widest" style={{ color: "rgba(255,255,255,.7)" }}>Fine Dining · Seasonal</span>
                    </div>
                  </div>

                  {/* Bottom content — name + buttons */}
                  <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between px-3 pb-3">
                    <div>
                      <div className="font-serif font-bold leading-none" style={{ fontSize: 20, color: "#fff", letterSpacing: "-0.025em", textShadow: "0 1px 8px rgba(0,0,0,.4)" }}>
                        RESTAURANT
                      </div>
                      <div className="font-serif font-bold leading-none" style={{ fontSize: 20, color: "#fff", letterSpacing: "-0.025em", textShadow: "0 1px 8px rgba(0,0,0,.4)" }}>
                        NAME
                      </div>
                      <div className="flex gap-1.5 mt-2">
                        <div className="text-[4.5px] uppercase tracking-widest px-2 py-1 font-bold" style={{ background: "#fff", color: "#111" }}>Reservieren →</div>
                        <div className="text-[4.5px] uppercase tracking-widest px-2 py-1" style={{ border: "1px solid rgba(255,255,255,.5)", color: "#fff" }}>Speisekarte</div>
                      </div>
                    </div>
                    {/* Address + scroll indicator */}
                    <div className="text-right">
                      <p className="text-[4px] mb-1" style={{ color: "rgba(255,255,255,.5)" }}>Musterstraße 1</p>
                      <p className="text-[4px]" style={{ color: "rgba(255,255,255,.5)" }}>12345 Stadt</p>
                      <div className="flex items-center justify-end gap-1 mt-1.5">
                        <span className="text-[4px] uppercase tracking-widest" style={{ color: "rgba(255,255,255,.35)" }}>Scroll</span>
                        <div style={{ width: 1, height: 10, background: "rgba(255,255,255,.25)" }} />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-serif text-lg font-semibold text-foreground">Modern</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full border border-accent/30 bg-accent/5 text-accent uppercase tracking-wider font-medium">{t("landing.tpl_modern_label")}</span>
                  </div>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed flex-1" style={{ minHeight: "3.5rem" }}>{t("landing.tpl_modern_desc")}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-foreground group-hover:text-accent transition-colors">
                    {t("landing.templates_demo")}
                    <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </a>
            </FadeUp>

            {/* ── Bazaar ── */}
            <FadeUp delay={0.4} className="h-full">
              <a
                href="/?demo=true&template=bazaar"
                className="group flex flex-col h-full rounded-xl overflow-hidden border border-border/70 hover:border-foreground/30 hover:shadow-2xl hover:shadow-foreground/[0.06] transition-all duration-300 bg-card hover:-translate-y-1"
              >
                <div className="relative overflow-hidden" style={{ height: 240, background: "#1a0e00" }}>
                  {/* Real photo: Moroccan/oriental dish with spices */}
                  <img
                    src="https://images.unsplash.com/photo-1547592180-85f173990554?w=600&q=80&auto=format&fit=crop"
                    alt="Bazaar Vorlage"
                    className="absolute inset-0 w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                  {/* Warm golden overlay to keep the oriental mood */}
                  <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, rgba(26,14,0,0.55) 0%, rgba(26,14,0,0.2) 60%, rgba(26,14,0,0.6) 100%)" }} />

                  {/* Geometric border top */}
                  <div className="absolute top-0 left-0 right-0 h-3 overflow-hidden">
                    <svg width="100%" height="12" viewBox="0 0 400 12" preserveAspectRatio="xMidYMid slice"><defs><pattern id="gd" x="0" y="0" width="40" height="12" patternUnits="userSpaceOnUse"><polygon points="20,0 40,6 20,12 0,6" fill="none" stroke="rgba(201,132,58,.55)" strokeWidth="0.8"/><circle cx="20" cy="6" r="1.5" fill="rgba(201,132,58,.7)"/></pattern></defs><rect width="100%" height="12" fill="url(#gd)"/></svg>
                  </div>

                  {/* Nav */}
                  <div className="absolute top-4 left-0 right-0 flex items-center justify-between px-3">
                    <span className="font-serif font-bold text-[7px] uppercase tracking-widest" style={{ color: "#f5e6c8" }}>النسيم</span>
                    <div className="flex gap-2">
                      {["Menu","About","Kontakt"].map(l => <span key={l} className="text-[4.5px] uppercase tracking-widest" style={{ color: "rgba(245,230,200,.55)" }}>{l}</span>)}
                    </div>
                    <div className="text-[4.5px] uppercase tracking-widest px-1.5 py-0.5 font-bold" style={{ background: "rgba(201,132,58,1)", color: "#1a0e00" }}>Reservieren</div>
                  </div>

                  {/* Hero text */}
                  <div className="absolute left-0 right-0 flex flex-col items-center" style={{ top: 50 }}>
                    <div className="flex items-center gap-2 mb-1.5">
                      <div style={{ width: 20, height: "0.5px", background: "rgba(201,132,58,.7)" }} />
                      <span className="text-[4.5px] uppercase tracking-widest" style={{ color: "rgba(201,132,58,.9)", letterSpacing: "0.3em" }}>Fine Cuisine · Authentic</span>
                      <div style={{ width: 20, height: "0.5px", background: "rgba(201,132,58,.7)" }} />
                    </div>
                    <div className="font-serif font-bold text-center" style={{ fontSize: 18, color: "#f5e6c8", letterSpacing: "-0.02em", lineHeight: 1 }}>Restaurant</div>
                    <div className="font-serif font-bold text-center" style={{ fontSize: 18, color: "#f5e6c8", letterSpacing: "-0.02em", lineHeight: 1 }}>Name</div>
                    {/* Star divider */}
                    <div className="flex items-center gap-2 mt-2">
                      <div style={{ width: 16, height: "0.5px", background: "rgba(201,132,58,.4)" }} />
                      <svg width="8" height="8" viewBox="0 0 20 20" fill="rgba(201,132,58,.6)"><path d="M10 1l2.39 7.26H20l-6.18 4.49 2.36 7.26L10 15.52l-6.18 4.49 2.36-7.26L0 8.26h7.61z"/></svg>
                      <div style={{ width: 16, height: "0.5px", background: "rgba(201,132,58,.4)" }} />
                    </div>
                  </div>

                  {/* E-commerce menu cards */}
                  <div className="absolute left-3 right-3 grid grid-cols-3 gap-1.5" style={{ top: 128 }}>
                    {[
                      { name: "Tajine", price: "18,50" },
                      { name: "Couscous", price: "14,90" },
                      { name: "Pastilla", price: "22,00" },
                    ].map((dish) => (
                      <div key={dish.name} style={{ background: "rgba(255,255,255,.05)", border: "1px solid rgba(201,132,58,.2)", padding: "0.35rem 0.4rem" }}>
                        <div style={{ width: "100%", height: 28, background: "rgba(201,132,58,.12)", marginBottom: "0.3rem" }} />
                        <p className="font-serif text-center" style={{ fontSize: 5.5, color: "#f5e6c8", marginBottom: "0.2rem" }}>{dish.name}</p>
                        <p className="text-center font-bold" style={{ fontSize: 5.5, color: "rgba(201,132,58,.9)" }}>{dish.price} €</p>
                      </div>
                    ))}
                  </div>

                  {/* Bottom geometric border */}
                  <div className="absolute bottom-0 left-0 right-0 h-3 overflow-hidden">
                    <svg width="100%" height="12" viewBox="0 0 400 12" preserveAspectRatio="xMidYMid slice"><use href="#gd"/><rect width="100%" height="12" fill="url(#gd)"/></svg>
                  </div>
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-serif text-lg font-semibold text-foreground">Bazaar</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full border border-accent/30 bg-accent/5 text-accent uppercase tracking-wider font-medium">{t("landing.tpl_bazaar_label")}</span>
                  </div>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed flex-1" style={{ minHeight: "3.5rem" }}>{t("landing.tpl_bazaar_desc")}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-foreground group-hover:text-accent transition-colors">
                    {t("landing.templates_demo")}
                    <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </a>
            </FadeUp>

            {/* ── Asia / Sushi ── */}
            <FadeUp delay={0.5} className="h-full">
              <a
                href="/?demo=true&template=asia"
                className="group flex flex-col h-full rounded-xl overflow-hidden border border-border/70 hover:border-foreground/30 hover:shadow-2xl hover:shadow-foreground/[0.06] transition-all duration-300 bg-card hover:-translate-y-1"
              >
                <div className="relative overflow-hidden" style={{ height: 240, background: "#0d0d0d" }}>
                  {/* Real photo: sushi / asian food */}
                  <img
                    src="https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=600&q=80&auto=format&fit=crop"
                    alt="Asia / Sushi Vorlage"
                    className="absolute inset-0 w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                  {/* Dark overlay */}
                  <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,.4) 0%, rgba(0,0,0,.15) 40%, rgba(0,0,0,.82) 100%)" }} />

                  {/* Wellenline oben */}
                  <div className="absolute top-0 left-0 right-0">
                    <svg width="100%" height="10" viewBox="0 0 400 10" preserveAspectRatio="xMidYMid slice">
                      <path d="M0,5 C25,1 50,9 75,5 C100,1 125,9 150,5 C175,1 200,9 225,5 C250,1 275,9 300,5 C325,1 350,9 375,5 C400,1 425,9 450,5" fill="none" stroke="rgba(192,57,43,.6)" strokeWidth="1.2"/>
                    </svg>
                  </div>

                  {/* Nav */}
                  <div className="absolute top-3 left-0 right-0 flex items-center justify-between px-3">
                    <div className="flex items-center gap-1.5">
                      <div style={{ width: 2, height: 10, background: "#c0392b", borderRadius: 1 }} />
                      <span className="font-serif font-bold text-[7px] uppercase tracking-wider" style={{ color: "#f0ece4" }}>SUSHI BAR</span>
                    </div>
                    <div className="flex gap-2">
                      {["Menu","Über","Kontakt"].map(l => <span key={l} className="text-[4.5px] uppercase tracking-widest" style={{ color: "rgba(240,236,228,.55)" }}>{l}</span>)}
                    </div>
                    <div className="text-[4.5px] uppercase tracking-widest px-1.5 py-0.5 font-bold" style={{ background: "#c0392b", color: "#fff" }}>Reservieren</div>
                  </div>

                  {/* Hero text unten links */}
                  <div className="absolute left-3 right-3" style={{ bottom: 52 }}>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <div style={{ width: 18, height: 1.5, background: "#c0392b" }} />
                      <span className="text-[4.5px] uppercase tracking-widest" style={{ color: "rgba(192,57,43,.9)", letterSpacing: "0.28em" }}>Authentisch · Frisch</span>
                    </div>
                    <div className="font-serif font-bold" style={{ fontSize: 17, color: "#f0ece4", letterSpacing: "-0.02em", lineHeight: 1 }}>Restaurant</div>
                    <div className="font-serif font-bold" style={{ fontSize: 17, color: "#f0ece4", letterSpacing: "-0.02em", lineHeight: 1 }}>Name</div>
                  </div>

                  {/* Menü-Karten unten */}
                  <div className="absolute left-3 right-3 grid grid-cols-3 gap-1.5" style={{ bottom: 6 }}>
                    {[
                      { name: "Sashimi", price: "16,50" },
                      { name: "Ramen", price: "13,90" },
                      { name: "Gyoza", price: "9,80" },
                    ].map((dish) => (
                      <div key={dish.name} style={{ background: "rgba(255,255,255,.05)", border: "1px solid rgba(192,57,43,.25)", padding: "0.3rem 0.35rem" }}>
                        <div style={{ width: "100%", height: 22, background: "rgba(192,57,43,.15)", marginBottom: "0.25rem" }} />
                        <p className="font-serif text-center" style={{ fontSize: 5, color: "#f0ece4", marginBottom: "0.15rem" }}>{dish.name}</p>
                        <p className="text-center font-bold" style={{ fontSize: 5, color: "#c0392b" }}>{dish.price} €</p>
                      </div>
                    ))}
                  </div>

                  {/* Kirschblüte Deko */}
                  <svg style={{ position: "absolute", top: 38, right: 12, opacity: 0.18 }} width="40" height="40" viewBox="0 0 40 40">
                    {[0, 72, 144, 216, 288].map((deg, i) => (
                      <ellipse key={i} cx="20" cy="20" rx="5" ry="11" fill="#c0392b" transform={`rotate(${deg} 20 20) translate(0,-8)`} />
                    ))}
                    <circle cx="20" cy="20" r="3.5" fill="#c0392b" />
                  </svg>
                </div>

                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-serif text-lg font-semibold text-foreground">Asia / Sushi</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full border border-accent/30 bg-accent/5 text-accent uppercase tracking-wider font-medium">{t("landing.tpl_asia_label")}</span>
                  </div>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed flex-1" style={{ minHeight: "3.5rem" }}>{t("landing.tpl_asia_desc")}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-foreground group-hover:text-accent transition-colors">
                    {t("landing.templates_demo")}
                    <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </a>
            </FadeUp>

            {/* ── Pizza ── */}
            <FadeUp delay={0.6} className="h-full">
              <a
                href="/?demo=true&template=pizza"
                className="group flex flex-col h-full rounded-xl overflow-hidden border border-border/70 hover:border-foreground/30 hover:shadow-2xl hover:shadow-foreground/[0.06] transition-all duration-300 bg-card hover:-translate-y-1"
              >
                <div className="relative overflow-hidden" style={{ height: 240, background: "#1A1A1A" }}>
                  <img
                    src="https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80&auto=format&fit=crop"
                    alt="Pizza Vorlage"
                    className="absolute inset-0 w-full h-full object-cover"
                    style={{ opacity: 0.55 }}
                    loading="lazy"
                    decoding="async"
                  />

                  {/* Red accent top stripe */}
                  <div className="absolute top-0 left-0 right-0" style={{ height: 3, background: "#E8260A" }} />

                  {/* Nav mock */}
                  <div className="absolute top-3 left-0 right-0 flex items-center justify-between px-3">
                    <span className="font-bold uppercase tracking-wider" style={{ fontSize: 10, color: "#E8260A", textShadow: "1px 1px 0 #000", fontFamily: "sans-serif" }}>pizza</span>
                    <div className="flex gap-2">
                      {["Menu","Book a Table"].map(l => (
                        <span key={l} style={{ fontSize: "4.5px", textTransform: "uppercase", letterSpacing: "0.12em", color: "rgba(255,255,255,.75)", fontFamily: "sans-serif" }}>{l}</span>
                      ))}
                    </div>
                  </div>

                  {/* Big display headline */}
                  <div className="absolute left-3 right-3" style={{ bottom: 56 }}>
                    <div style={{ fontSize: 22, fontWeight: 900, color: "#fff", lineHeight: 0.88, fontFamily: "sans-serif", textTransform: "uppercase", letterSpacing: "0.01em" }}>Bite it.</div>
                    <div style={{ fontSize: 22, fontWeight: 900, color: "#E8260A", lineHeight: 0.88, fontFamily: "sans-serif", textTransform: "uppercase" }}>Love it.</div>
                    <div style={{ fontSize: 22, fontWeight: 900, color: "transparent", WebkitTextStroke: "1.5px #fff", lineHeight: 0.88, fontFamily: "sans-serif", textTransform: "uppercase" }}>Repeat.</div>
                  </div>

                  {/* Promo ticker band */}
                  <div className="absolute left-0 right-0" style={{ bottom: 6, background: "#E8260A", padding: "3px 0", overflow: "hidden", whiteSpace: "nowrap", borderTop: "1px solid #1A1A1A", borderBottom: "1px solid #1A1A1A" }}>
                    <span style={{ fontSize: "4.5px", fontFamily: "sans-serif", fontWeight: 700, color: "#fff", letterSpacing: "0.12em", textTransform: "uppercase" }}>
                      ★ FREE GARLIC BREAD WITH LARGE PIZZA &nbsp;·&nbsp; BUY 1 GET 1 FREE WEDNESDAY &nbsp;·&nbsp; 20% OFF FIRST ORDER &nbsp;·&nbsp; ★ FREE GARLIC BREAD WITH LARGE PIZZA &nbsp;·&nbsp; BUY 1 GET 1 FREE
                    </span>
                  </div>

                  {/* Badge */}
                  <div className="absolute" style={{ top: 30, right: 12, width: 30, height: 30, borderRadius: "50%", background: "#E8260A", border: "1.5px solid #1A1A1A", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", boxShadow: "2px 2px 0 #1A1A1A" }}>
                    <span style={{ fontSize: "4px", fontWeight: 800, color: "#fff", fontFamily: "sans-serif", textTransform: "uppercase", lineHeight: 1 }}>HOT</span>
                    <span style={{ fontSize: "3.5px", fontWeight: 800, color: "#F55C20", fontFamily: "sans-serif", lineHeight: 1 }}>FRESH</span>
                  </div>
                </div>

                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-serif text-lg font-semibold text-foreground">Pizza</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full border border-accent/30 bg-accent/5 text-accent uppercase tracking-wider font-medium">Street Style</span>
                  </div>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed flex-1" style={{ minHeight: "3.5rem" }}>
                    Bold streetwear-inspired design with retro pop-art shadows, tape-effect reviews, animated promo ticker, and a punchy red/charcoal palette.
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-foreground group-hover:text-accent transition-colors">
                    Demo ansehen
                    <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </a>
            </FadeUp>

            {/* ── Döner / Shawarma ── */}
            <FadeUp delay={0.7} className="h-full">
              <a
                href="/?demo=true&template=doener"
                className="group flex flex-col h-full rounded-xl overflow-hidden border border-border/70 hover:border-foreground/30 hover:shadow-2xl hover:shadow-foreground/[0.06] transition-all duration-300 bg-card hover:-translate-y-1"
              >
                <div className="relative overflow-hidden" style={{ height: 240, background: "#14100c" }}>
                  {/* Real photo: döner wraps with fries */}
                  <img
                    src="https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=600&q=80&auto=format&fit=crop"
                    alt="Döner / Shawarma Vorlage"
                    className="absolute inset-0 w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                  {/* Dark warm overlay */}
                  <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(20,16,12,.55) 0%, rgba(20,16,12,.15) 40%, rgba(20,16,12,.88) 100%)" }} />

                  {/* Flame accent top stripe */}
                  <div className="absolute top-0 left-0 right-0" style={{ height: 3, background: "#e8590c" }} />

                  {/* Nav mock */}
                  <div className="absolute top-3 left-0 right-0 flex items-center justify-between px-3">
                    <div className="flex items-center gap-1">
                      <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#e8590c" strokeWidth="2.5"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>
                      <span className="font-bold uppercase tracking-wider" style={{ fontSize: 8, color: "#f8ead8", fontFamily: "sans-serif" }}>Döner Grill</span>
                    </div>
                    <div className="flex gap-2">
                      {["Menu","Über","Kontakt"].map(l => <span key={l} className="text-[4.5px] uppercase tracking-widest" style={{ color: "rgba(248,234,216,.6)" }}>{l}</span>)}
                    </div>
                    <div className="text-[4.5px] uppercase tracking-widest px-1.5 py-0.5 font-bold rounded-full" style={{ background: "#e8590c", color: "#14100c" }}>Bestellen</div>
                  </div>

                  {/* Hero text unten links */}
                  <div className="absolute left-3 right-3" style={{ bottom: 52 }}>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span className="text-[4.5px] uppercase tracking-widest font-bold" style={{ color: "#e8590c", letterSpacing: "0.28em" }}>Döner · Shawarma · Falafel</span>
                    </div>
                    <div className="font-bold uppercase" style={{ fontSize: 17, color: "#f8ead8", letterSpacing: "-0.01em", lineHeight: 0.95, fontFamily: "sans-serif" }}>Sultan</div>
                    <div className="font-bold uppercase" style={{ fontSize: 17, color: "#f8ead8", letterSpacing: "-0.01em", lineHeight: 0.95, fontFamily: "sans-serif" }}>Grill</div>
                    <div style={{ width: 30, height: 3, background: "#e8590c", marginTop: 4 }} />
                  </div>

                  {/* Menü-Karten unten */}
                  <div className="absolute left-3 right-3 grid grid-cols-3 gap-1.5" style={{ bottom: 6 }}>
                    {[
                      { name: "Döner", price: "8,00" },
                      { name: "Dürüm", price: "9,00" },
                      { name: "Falafel", price: "7,50" },
                    ].map((dish) => (
                      <div key={dish.name} style={{ background: "rgba(255,255,255,.06)", border: "1px solid rgba(232,89,12,.3)", borderRadius: 4, padding: "0.3rem 0.35rem" }}>
                        <div style={{ width: "100%", height: 22, background: "rgba(232,89,12,.15)", borderRadius: 2, marginBottom: "0.25rem" }} />
                        <p className="text-center font-bold uppercase" style={{ fontSize: 5, color: "#f8ead8", marginBottom: "0.15rem", fontFamily: "sans-serif" }}>{dish.name}</p>
                        <p className="text-center font-bold" style={{ fontSize: 5, color: "#e8590c" }}>{dish.price} €</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-serif text-lg font-semibold text-foreground">Döner / Shawarma</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full border border-accent/30 bg-accent/5 text-accent uppercase tracking-wider font-medium">Street Grill</span>
                  </div>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed flex-1" style={{ minHeight: "3.5rem" }}>
                    Kräftiges Street-Grill-Design für Döner-, Shawarma- und Falafel-Läden — mit Flammen-Akzenten, Bestell-Fokus und Speisekarte mit Größen (Klein/Normal/XXL).
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-foreground group-hover:text-accent transition-colors">
                    {t("landing.templates_demo")}
                    <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </a>
            </FadeUp>

        </TemplateCarousel>
      </section>

      {/* ── How It Works (3 Steps) ────────────────────────────── */}
      <section className="py-24 sm:py-32 px-4 sm:px-6 bg-secondary/20 border-y border-border/60">
        <div className="container mx-auto max-w-6xl">
          <FadeUp className="text-center mb-14 sm:mb-16">
            <Eyebrow>{t("landing.steps_eyebrow")}</Eyebrow>
            <h2 className="mt-4 font-serif text-3xl sm:text-5xl font-bold text-foreground leading-[1.05] tracking-[-0.015em] max-w-2xl mx-auto">
              {t("landing.steps_title")}
            </h2>
            <p className="mt-5 text-base text-muted-foreground font-light leading-relaxed max-w-xl mx-auto">
              {t("landing.steps_desc")}
            </p>
          </FadeUp>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 max-w-5xl mx-auto">
            {[
              { n: "01", title: t("landing.step1_title"), desc: t("landing.step1_desc") },
              { n: "02", title: t("landing.step2_title"), desc: t("landing.step2_desc") },
              { n: "03", title: t("landing.step3_title"), desc: t("landing.step3_desc") },
            ].map((s, i) => (
              <FadeUp key={s.n} delay={i * 0.1}>
                <div className="relative h-full">
                  <div className="flex items-baseline gap-3 mb-5">
                    <span className="font-serif text-5xl font-bold text-accent leading-none tabular-nums">{s.n}</span>
                    <span className="h-px flex-1 bg-border/70 translate-y-[-12px]" />
                  </div>
                  <h3 className="font-serif text-xl font-semibold mb-3 leading-snug">{s.title}</h3>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed">{s.desc}</p>
                </div>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* ── Domain / Slug Finder ──────────────────────────────── */}
      <FadeUp>
        <section className="mx-4 sm:mx-6 mb-24 sm:mb-32 rounded-2xl overflow-hidden">
          <div className="relative bg-foreground px-6 sm:px-12 lg:px-16 py-16 sm:py-24 overflow-hidden">
            {/* Background grid */}
            <div
              aria-hidden
              className="absolute inset-0 opacity-[0.04]"
              style={{
                backgroundImage:
                  "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
                backgroundSize: "48px 48px",
                maskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)",
                WebkitMaskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)",
              }}
            />
            <div aria-hidden className="hidden sm:block absolute -top-32 -right-24 w-80 h-80 rounded-full bg-accent/25 blur-[80px]" />
            <div aria-hidden className="hidden sm:block absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-accent/15 blur-[60px]" />

            <div className="relative z-10 max-w-3xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-background/80 mb-6">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                {t("landing.domain_eyebrow")}
              </div>
              <h2 className="font-serif text-3xl sm:text-5xl font-bold text-background leading-[1.05] tracking-[-0.015em] mb-5">
                {t("landing.domain_title")}
              </h2>
              <p className="text-background/60 font-light text-base leading-relaxed mb-10 max-w-xl mx-auto">
                {t("landing.domain_desc")}
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  navigate(`/register${slugQuery ? `?slug=${encodeURIComponent(slugQuery)}` : ""}`);
                }}
                className="flex items-stretch rounded-lg overflow-hidden shadow-2xl shadow-black/40 mb-5 text-left max-w-2xl mx-auto bg-card"
              >
                <span className="hidden sm:flex items-center px-4 text-sm text-muted-foreground border-r border-border/70 bg-secondary/60 select-none shrink-0 font-mono">
                  restaurantos.app/
                </span>
                <input
                  type="text"
                  value={slugQuery}
                  onChange={(e) => setSlugQuery(toSlug(e.target.value))}
                  placeholder={t("landing.domain_placeholder")}
                  className="flex-1 px-4 py-4 text-sm text-foreground bg-card focus:outline-none placeholder:text-muted-foreground min-w-0 font-mono"
                />
                <button
                  type="submit"
                  className="px-5 sm:px-6 py-4 bg-accent text-accent-foreground text-sm font-semibold hover:bg-accent/90 transition-colors shrink-0 inline-flex items-center gap-2 whitespace-nowrap"
                >
                  {t("landing.domain_cta")}
                  <ArrowRight size={15} className={isRtl ? "rotate-180" : ""} />
                </button>
              </form>

              <p className="text-background/50 text-xs leading-relaxed max-w-xl mx-auto">
                {t("landing.domain_hint")}
              </p>
            </div>
          </div>
        </section>
      </FadeUp>

      {/* ── FAQ ────────────────────────────────────────────────── */}
      <section className="py-24 sm:py-32 px-4 sm:px-6 border-t border-border/60">
        <div className="container mx-auto max-w-3xl">
          <FadeUp className="text-center mb-12">
            <Eyebrow>{t("platform_pages.faq_eyebrow")}</Eyebrow>
            <h2 className="mt-4 font-serif text-3xl sm:text-5xl font-bold text-foreground leading-[1.05] tracking-[-0.015em]">
              {t("platform_pages.faq_title")}
            </h2>
          </FadeUp>

          <FadeUp delay={0.05}>
            <div className="rounded-xl border border-border/70 bg-card px-5 sm:px-7">
              {([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const).map((n) => (
                <FaqItem
                  key={n}
                  question={t(`platform_pages.faq_q${n}` as never)}
                  answer={t(`platform_pages.faq_a${n}` as never)}
                />
              ))}
            </div>
          </FadeUp>

          <FadeUp delay={0.1} className="text-center mt-10">
            <p className="text-sm text-muted-foreground">
              {t("platform_pages.faq_more_text")}{" "}
              <a
                href={`mailto:support@example.com?subject=${encodeURIComponent(t("landing.support_subject"))}`}
                className="text-accent font-medium hover:underline"
              >
                support@example.com
              </a>
            </p>
          </FadeUp>
        </div>
      </section>

      {/* ── Final CTA ─────────────────────────────────────────── */}
      <section className="px-4 sm:px-6 pb-24 sm:pb-32">
        <FadeUp>
          <div className="container mx-auto max-w-5xl">
            <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-white px-6 sm:px-12 lg:px-20 py-20 sm:py-28 text-center">
              {/* subtle glow */}
              <div aria-hidden className="hidden sm:block absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] h-[400px] rounded-full bg-accent/10 blur-[100px]" />
              <div aria-hidden className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, hsl(var(--foreground)) 1px, transparent 0)", backgroundSize: "16px 16px" }} />

              <div className="relative">
                <Eyebrow>{t("landing.cta_final_eyebrow")}</Eyebrow>
                <h2 className="mt-5 font-serif text-4xl sm:text-6xl font-bold text-foreground leading-[1.02] tracking-[-0.02em] max-w-2xl mx-auto">
                  {t("landing.cta_final_title")}
                </h2>
                <p className="mt-6 text-base sm:text-lg text-muted-foreground font-light leading-relaxed max-w-xl mx-auto">
                  {t("landing.cta_final_desc")}
                </p>
                <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <Link
                    to="/register"
                    className="group inline-flex items-center justify-center gap-2 rounded-md bg-foreground px-7 py-4 text-sm font-semibold text-background hover:bg-foreground/90 transition-all shadow-lg shadow-foreground/15 hover:shadow-xl hover:-translate-y-0.5 w-full sm:w-auto"
                  >
                    {t("landing.hero_cta_primary")}
                    <ArrowRight size={15} className={`transition-transform group-hover:translate-x-0.5 ${isRtl ? "rotate-180" : ""}`} />
                  </Link>
                  <Link
                    to="/admin"
                    className="inline-flex items-center justify-center gap-2 rounded-md border border-border/70 bg-card/60 px-7 py-4 text-sm font-medium text-foreground hover:bg-card hover:border-foreground/30 transition-colors w-full sm:w-auto"
                  >
                    <LogIn size={15} />
                    {t("landing.admin_login")}
                  </Link>
                </div>
                <p className="mt-6 text-xs text-muted-foreground">{t("landing.hero_microcopy")}</p>
              </div>
            </div>
          </div>
        </FadeUp>
      </section>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <footer className="border-t border-border/60 bg-secondary/15 pt-16 pb-10 px-4 sm:px-6">
        <div className="container mx-auto max-w-6xl">
          <div className="grid grid-cols-2 sm:grid-cols-12 gap-8 mb-12">
            <div className="col-span-2 sm:col-span-5">
              <Link to="/" className="flex items-center gap-2 mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground text-background">
                  <ChefHat size={16} />
                </div>
                <span className="font-serif font-semibold text-foreground text-lg">Rest-OS</span>
              </Link>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-sm font-light">
                {t("landing.footer_tagline")}
              </p>
              <div className="mt-5 flex items-center gap-3">
                {LANGS.slice(0, 6).map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => i18n.changeLanguage(lang.code)}
                    className={`text-[10px] font-mono font-semibold tracking-wider transition-colors ${
                      currentLang.code === lang.code ? "text-accent" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {lang.code.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-3 sm:col-start-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground mb-4">{t("landing.footer_col_company")}</p>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li><Link to="/platform/about"   className="hover:text-foreground transition-colors">{t("landing.footer_about")}</Link></li>
                <li><Link to="/platform/pricing" className="hover:text-foreground transition-colors">{t("landing.footer_price")}</Link></li>
                <li><Link to="/platform/faq"     className="hover:text-foreground transition-colors">{t("landing.footer_faq")}</Link></li>
                <li><Link to="/platform/jobs"    className="hover:text-foreground transition-colors">{t("landing.footer_jobs")}</Link></li>
                <li>
                  <a href={`mailto:support@example.com?subject=${encodeURIComponent(t("landing.support_subject"))}&body=${encodeURIComponent(t("landing.support_body"))}`} className="hover:text-foreground transition-colors">
                    {t("landing.support_btn")}
                  </a>
                </li>
              </ul>
            </div>

            <div className="sm:col-span-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground mb-4">{t("landing.footer_col_legal")}</p>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li><Link to="/platform/impressum"   className="hover:text-foreground transition-colors">{t("landing.footer_impressum")}</Link></li>
                <li><Link to="/platform/datenschutz" className="hover:text-foreground transition-colors">{t("landing.footer_datenschutz")}</Link></li>
                <li><Link to="/platform/agb"         className="hover:text-foreground transition-colors">{t("landing.footer_agb")}</Link></li>
                <li>
                  <button
                    type="button"
                    onClick={openCookieSettings}
                    className="hover:text-foreground transition-colors text-left"
                  >
                    {t("landing.footer_cookies")}
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-border/60 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
            <p>© {new Date().getFullYear()} Rest-OS. {t("landing.footer_rights")}</p>
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
              </span>
              All systems operational
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
