import { useEffect, useRef, useState, lazy, Suspense } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChefHat, Smartphone, ArrowRight, Download, Menu, X,
  UserPlus, Globe, UtensilsCrossed, CalendarDays,
  Languages, Briefcase, Images, Star, ShieldCheck, Zap,
  Plus, LogIn, Sparkles, Check, ArrowUpRight, Clock, Users,
  Newspaper,
} from "lucide-react";
import { useTranslation } from "react-i18next";

// framer-motion lazy — keeps it out of the critical-path bundle
const MotionDiv = lazy(() => import("framer-motion").then(m => ({ default: m.motion.div })));
const MotionH1  = lazy(() => import("framer-motion").then(m => ({ default: m.motion.h1 })));
const MotionP   = lazy(() => import("framer-motion").then(m => ({ default: m.motion.p })));
const LazyAnimatePresence = lazy(() => import("framer-motion").then(m => ({ default: m.AnimatePresence })));

// AnimatePresence wrapped in Suspense — required because it's lazy
function AnimatePresence(props: React.ComponentProps<typeof LazyAnimatePresence>) {
  return (
    <Suspense fallback={<>{props.children}</>}>
      <LazyAnimatePresence {...props} />
    </Suspense>
  );
}

// Thin wrappers — each element type needs its own lazy + Suspense
const motion = {
  div: (props: React.ComponentProps<typeof MotionDiv>) => (
    <Suspense fallback={<div className={props.className as string}>{props.children}</div>}>
      <MotionDiv {...props} />
    </Suspense>
  ),
  h1: (props: React.ComponentProps<typeof MotionH1>) => (
    <Suspense fallback={<h1 className={props.className as string}>{props.children}</h1>}>
      <MotionH1 {...props} />
    </Suspense>
  ),
  p: (props: React.ComponentProps<typeof MotionP>) => (
    <Suspense fallback={<p className={props.className as string}>{props.children}</p>}>
      <MotionP {...props} />
    </Suspense>
  ),
};

const LANGS = [
  { code: "de", label: "Deutsch" },
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "ar", label: "العربية" },
  { code: "es", label: "Español" },
  { code: "it", label: "Italiano" },
];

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
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(20px)",
        transition: `opacity 0.55s ease ${delay}s, transform 0.55s ease ${delay}s`,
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
        className="w-full flex items-center justify-between gap-4 py-5 text-left group"
      >
        <span className="font-medium text-foreground text-base leading-snug group-hover:text-accent transition-colors">
          {question}
        </span>
        <motion.div animate={{ rotate: open ? 45 : 0 }} transition={{ duration: 0.25 }} className="shrink-0">
          <Plus size={18} className="text-muted-foreground group-hover:text-accent transition-colors" />
        </motion.div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <p className="pb-5 pr-10 text-sm text-muted-foreground leading-relaxed">
              {answer}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function toSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/* ── Browser-frame "live preview" mockup ────────────────────────── */
function HeroPreview() {
  const { t } = useTranslation();
  return (
    <motion.div
      initial={{ opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto w-full max-w-5xl"
    >
      {/* Glow */}
      <div
        aria-hidden
        className="absolute -inset-x-12 -top-12 -bottom-8 -z-10 rounded-[2rem] bg-gradient-to-b from-accent/8 via-accent/4 to-transparent blur-2xl"
      />

      {/* Browser chrome */}
      <div className="relative rounded-xl border border-border/70 bg-card shadow-2xl shadow-foreground/8 overflow-hidden">
        {/* Top bar */}
        <div className="flex items-center gap-3 border-b border-border/60 bg-secondary/40 px-4 py-3">
          <div className="flex gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
            <div className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
            <div className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
          </div>
          <div className="flex-1 flex justify-center">
            <div className="flex items-center gap-1.5 rounded-md bg-background/80 border border-border/60 px-3 py-1 text-[11px] text-muted-foreground font-mono">
              <ShieldCheck size={10} className="text-accent" />
              {t("landing.preview_browser_url")}
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-medium text-accent">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
            </span>
            {t("landing.preview_status_live")}
          </span>
        </div>

        {/* Content: 2-column dashboard-like preview */}
        <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] divide-x divide-border/60">
          {/* Left: Menu */}
          <div className="p-6 sm:p-8 bg-white">
            <div className="flex items-center justify-between mb-5">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] font-semibold text-accent mb-1">
                  {t("landing.preview_menu_section")}
                </p>
                <h3 className="font-serif text-2xl font-bold text-foreground">
                  {t("landing.preview_menu_title")}
                </h3>
              </div>
              <UtensilsCrossed size={18} className="text-muted-foreground" />
            </div>

            <div className="space-y-4">
              {[
                { name: t("landing.preview_dish_1"), desc: t("landing.preview_dish_1_desc"), price: "14,50 €" },
                { name: t("landing.preview_dish_2"), desc: t("landing.preview_dish_2_desc"), price: "18,00 €" },
              ].map((d, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 1.1 + i * 0.15, duration: 0.5 }}
                  className="flex items-baseline gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <p className="font-serif text-[15px] font-semibold text-foreground truncate">{d.name}</p>
                      <span className="flex-1 border-b border-dotted border-border/80 translate-y-[-3px]" />
                      <p className="font-serif text-[15px] font-semibold text-foreground tabular-nums">{d.price}</p>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-snug">{d.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Right: Reservation card */}
          <div className="p-6 sm:p-8 bg-secondary/30">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-serif text-base font-semibold text-foreground">
                {t("landing.preview_reservation_title")}
              </h3>
              <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-medium text-accent">
                {t("landing.preview_reservation_pill")}
              </span>
            </div>

            <div className="space-y-2.5">
              {[
                { time: "18:30", name: "M. Becker", seats: 2 },
                { time: "19:00", name: "Familie Klein", seats: 4 },
                { time: "20:15", name: "T. Schmidt", seats: 2 },
                { time: "21:00", name: "L. Fischer", seats: 4 },
              ].map((r, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.2 + i * 0.08, duration: 0.4 }}
                  className="flex items-center justify-between rounded-md border border-border/50 bg-card/70 px-3 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex flex-col items-center justify-center w-10 shrink-0 leading-none">
                      <p className="font-serif text-[13px] font-bold text-foreground tabular-nums">{r.time}</p>
                    </div>
                    <p className="text-xs font-medium text-foreground truncate">{r.name}</p>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
                    <Users size={11} />
                    {r.seats}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Floating badge bottom-left */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.4, duration: 0.6 }}
        className="hidden sm:flex absolute -bottom-5 -left-5 items-center gap-2.5 rounded-lg border border-border/70 bg-card px-3.5 py-2.5 shadow-xl shadow-foreground/8"
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-accent/15">
          <Globe size={14} className="text-accent" />
        </div>
        <div>
          <p className="text-[11px] font-semibold text-foreground leading-none">6 Sprachen</p>
          <p className="text-[10px] text-muted-foreground leading-none mt-0.5">Automatisch erkannt</p>
        </div>
      </motion.div>

      {/* Floating badge top-right */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.55, duration: 0.6 }}
        className="hidden md:flex absolute -top-4 -right-4 items-center gap-2.5 rounded-lg border border-border/70 bg-card px-3.5 py-2.5 shadow-xl shadow-foreground/8"
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-accent/15">
          <Zap size={14} className="text-accent" />
        </div>
        <div>
          <p className="text-[11px] font-semibold text-foreground leading-none">Live in 10 min</p>
          <p className="text-[10px] text-muted-foreground leading-none mt-0.5">Ohne Code</p>
        </div>
      </motion.div>
    </motion.div>
  );
}

const BENTO = [
  { key: "menu",        icon: UtensilsCrossed, span: "md:col-span-2" },
  { key: "reservation", icon: CalendarDays,    span: "md:col-span-2 md:row-span-2" },
  { key: "lang",        icon: Languages,       span: "md:col-span-2" },
  { key: "career",      icon: Briefcase,       span: "md:col-span-2" },
  { key: "gallery",     icon: Images,          span: "md:col-span-2" },
  { key: "reviews",     icon: Star,            span: "md:col-span-2" },
] as const;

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
              <AnimatePresence>
                {langOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute top-full mt-2 right-0 z-50 bg-card border border-border/70 rounded-lg shadow-2xl shadow-foreground/10 py-1.5 min-w-[160px] overflow-hidden"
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
                  </motion.div>
                )}
              </AnimatePresence>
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
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="md:hidden overflow-hidden border-t border-border/40 bg-white/95 backdrop-blur-xl"
            >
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
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ── Hero ────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-32 sm:pt-36 pb-20 sm:pb-28 px-4 sm:px-6">
        {/* Background composition */}
        <div className="absolute inset-0 -z-10 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[700px] rounded-full bg-accent/[0.05] blur-[140px]" />
          <div className="absolute top-40 right-[15%] w-[420px] h-[420px] rounded-full bg-accent/[0.04] blur-[100px]" />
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

        <div className="container mx-auto max-w-6xl">
          <div className="text-center max-w-3xl mx-auto">
            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="font-serif text-[2.5rem] sm:text-6xl lg:text-7xl font-bold leading-[1.02] tracking-[-0.02em] text-foreground"
            >
              {t("landing.hero_headline_1")}
              <br />
              <span className="italic text-accent">{t("landing.hero_headline_2")}</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.35 }}
              className="mt-6 sm:mt-8 text-base sm:text-lg text-muted-foreground font-light leading-relaxed max-w-2xl mx-auto"
            >
              {t("landing.hero_subtitle")}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.46 }}
              className="mt-9 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3"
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
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.6 }}
              className="mt-6 text-xs text-muted-foreground"
            >
              {t("landing.hero_microcopy")}
            </motion.p>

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

          {/* Browser preview */}
          <div className="mt-16 sm:mt-20">
            <HeroPreview />
          </div>
        </div>
      </section>

      {/* ── Trust Bar ──────────────────────────────────────────── */}
      <FadeUp>
        <section className="border-y border-border/50 bg-secondary/15 py-10 px-4 sm:px-6">
          <div className="container mx-auto max-w-5xl">
            <div className="flex flex-col items-center gap-5 text-center">
              <p className="text-[11px] uppercase tracking-[0.22em] font-semibold text-muted-foreground">
                {t("landing.trust_eyebrow")}
              </p>
              <p className="text-sm sm:text-base text-foreground font-light max-w-2xl leading-relaxed">
                {t("landing.trust_text")}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 pt-2">
                {[
                  { icon: ShieldCheck, label: "DSGVO" },
                  { icon: Globe, label: "EU-Hosting" },
                  { icon: Smartphone, label: "PWA" },
                  { icon: Zap, label: "99,9 % Uptime" },
                  { icon: Check, label: "Open Source Stack" },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Icon size={13} className="text-accent" />
                    {label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </FadeUp>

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
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -8 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.1, duration: 0.4 }}
                        className={`mt-2 flex items-center gap-3 rounded-lg border px-3 py-2.5 backdrop-blur-sm ${
                          r.accent
                            ? "border-accent/40 bg-accent/15 text-background"
                            : "border-white/10 bg-white/[0.04] text-background/85"
                        }`}
                      >
                        <p className="font-serif text-sm font-bold tabular-nums">{r.time}</p>
                        <p className="text-xs flex-1 truncate">{r.name}</p>
                        <CalendarDays size={13} className="opacity-60" />
                      </motion.div>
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

          </div>
        </div>
      </section>

      {/* ── Stats strip (inline, dezent) ──────────────────────── */}
      <FadeUp>
        <section className="border-y border-border/60 bg-secondary/15 py-10 sm:py-12 px-4 sm:px-6">
          <div className="container mx-auto max-w-5xl">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-8">
              {stats.map(({ num, label, icon: Icon }, i) => (
                <motion.div
                  key={num + label}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06, duration: 0.5 }}
                  className="flex items-center gap-3.5"
                >
                  <Icon size={22} className="text-accent shrink-0" strokeWidth={1.5} />
                  <div>
                    <p className="font-serif text-2xl sm:text-3xl font-bold text-foreground leading-none tracking-tight">{num}</p>
                    <p className="mt-1.5 text-xs text-muted-foreground font-medium">{label}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </FadeUp>

      {/* ── Templates Showcase ────────────────────────────────── */}
      <section className="py-24 sm:py-32 px-4 sm:px-6">
        <div className="container mx-auto max-w-6xl">
          <FadeUp className="text-center mb-14 sm:mb-16">
            <Eyebrow>{t("landing.templates_eyebrow")}</Eyebrow>
            <h2 className="mt-4 font-serif text-3xl sm:text-5xl font-bold text-foreground leading-[1.05] tracking-[-0.015em] max-w-2xl mx-auto">
              {t("landing.templates_title")}
            </h2>
            <p className="mt-5 text-base text-muted-foreground font-light leading-relaxed max-w-md mx-auto">
              {t("landing.templates_desc")}
            </p>
          </FadeUp>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

            {/* ── Restaurant ── */}
            <FadeUp delay={0}>
              <a
                href="/?demo=true&template=restaurant"
                className="group flex flex-col rounded-xl overflow-hidden border border-border/70 hover:border-foreground/30 hover:shadow-2xl hover:shadow-foreground/[0.06] transition-all duration-300 bg-card hover:-translate-y-1"
              >
                <div className="relative overflow-hidden" style={{ background: "#f5f5f0", height: 240 }}>
                  <div className="absolute top-0 left-0 right-0 h-9 flex items-center justify-between px-3" style={{ background: "#1c1a17", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                    <div className="flex gap-1.5">
                      <div className="w-2 h-2 rounded-full" style={{ background: "rgba(255,255,255,0.2)" }} />
                      <div className="w-2 h-2 rounded-full" style={{ background: "rgba(255,255,255,0.12)" }} />
                      <div className="w-2 h-2 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }} />
                    </div>
                    <div className="flex gap-3">
                      {["Menu","Über","Kontakt"].map(l => (
                        <span key={l} className="text-[7px] uppercase tracking-wider" style={{ color: "rgba(255,255,255,0.4)" }}>{l}</span>
                      ))}
                    </div>
                    <div className="w-12 h-3.5 rounded-full" style={{ background: "rgba(120,160,120,0.6)" }} />
                  </div>
                  <div className="absolute inset-0 top-9" style={{ background: "linear-gradient(160deg, #2c2520 0%, #4a3828 40%, #3d2e20 100%)" }}>
                    <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, transparent 60%)" }} />
                    <div className="absolute bottom-4 left-4">
                      <div className="w-8 h-px mb-2" style={{ background: "rgba(130,180,130,0.6)" }} />
                      <div className="font-serif font-bold text-white mb-1" style={{ fontSize: 15, letterSpacing: "-0.01em" }}>Restaurant</div>
                      <div className="text-[7px] uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.4)" }}>Klassisch · Elegant</div>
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
                  <p className="text-sm text-muted-foreground font-light leading-relaxed flex-1">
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
            <FadeUp delay={0.1}>
              <a
                href="/?demo=true&template=cafe"
                className="group flex flex-col rounded-xl overflow-hidden border border-border/70 hover:border-foreground/30 hover:shadow-2xl hover:shadow-foreground/[0.06] transition-all duration-300 bg-card hover:-translate-y-1"
              >
                <div className="relative overflow-hidden" style={{ background: "#162b1e", height: 240 }}>
                  <div className="absolute top-0 left-0 right-0 h-9 flex items-center justify-between px-3 z-10" style={{ background: "#162b1e", borderBottom: "1px solid rgba(201,162,39,0.15)" }}>
                    <div className="rounded-full border px-2 py-0.5 text-[6px] uppercase tracking-widest" style={{ borderColor: "rgba(201,162,39,0.5)", color: "rgba(201,162,39,0.8)" }}>Reservierung</div>
                    <div className="text-center">
                      <div className="text-[8px] font-serif uppercase tracking-widest" style={{ color: "rgba(201,162,39,0.85)" }}>Café Name</div>
                      <div className="text-[5px] uppercase tracking-widest" style={{ color: "rgba(201,162,39,0.35)" }}>Coffee House</div>
                    </div>
                    <div style={{ color: "rgba(201,162,39,0.7)" }}>
                      <svg width="12" height="9" viewBox="0 0 12 9"><line x1="0" y1="1.5" x2="12" y2="1.5" stroke="currentColor" strokeWidth="1.5"/><line x1="0" y1="4.5" x2="12" y2="4.5" stroke="currentColor" strokeWidth="1.5"/><line x1="0" y1="7.5" x2="12" y2="7.5" stroke="currentColor" strokeWidth="1.5"/></svg>
                    </div>
                  </div>
                  <div className="absolute inset-0 top-9 flex flex-col items-center justify-center overflow-hidden">
                    {["COFFEE","COFFEE","COFFEE","COFFEE"].map((w, i) => (
                      <div key={i} className="font-serif font-bold select-none whitespace-nowrap" style={{ fontSize: 30, letterSpacing: "0.06em", color: "rgba(201,162,39,0.1)", lineHeight: 0.88 }}>{w}</div>
                    ))}
                  </div>
                  <div className="absolute inset-0 top-9 flex items-center justify-center">
                    <div style={{ width: 56, height: 74, background: "rgba(201,162,39,0.12)", border: "1px solid rgba(201,162,39,0.2)", borderRadius: 1 }} />
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 flex justify-between">
                    <span className="text-[6px] italic" style={{ color: "rgba(201,162,39,0.5)" }}>Freshly roasted specialty coffee</span>
                    <span className="text-[6px] uppercase tracking-widest" style={{ color: "rgba(201,162,39,0.4)" }}>Since 1995</span>
                  </div>
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-serif text-lg font-semibold text-foreground">Café</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full border border-accent/30 bg-accent/5 text-accent uppercase tracking-wider font-medium">{t("landing.tpl_cafe_label")}</span>
                  </div>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed flex-1">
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
            <FadeUp delay={0.2}>
              <a
                href="/?demo=true&template=elegant"
                className="group flex flex-col rounded-xl overflow-hidden border border-border/70 hover:border-foreground/30 hover:shadow-2xl hover:shadow-foreground/[0.06] transition-all duration-300 bg-card hover:-translate-y-1"
              >
                <div className="relative overflow-hidden" style={{ height: 240 }}>
                  <div className="absolute top-0 left-0 bottom-0" style={{ right: "27%", background: "linear-gradient(135deg,#1a1510 0%,#2d2418 100%)" }}>
                    <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.88) 0%, transparent 60%)" }} />
                    <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-3 py-2">
                      <div className="flex items-center gap-2">
                        <svg width="10" height="8" viewBox="0 0 10 8" fill="none"><line x1="0" y1="1" x2="10" y2="1" stroke="rgba(255,255,255,0.5)" strokeWidth="1.2"/><line x1="0" y1="4" x2="10" y2="4" stroke="rgba(255,255,255,0.5)" strokeWidth="1.2"/><line x1="0" y1="7" x2="10" y2="7" stroke="rgba(255,255,255,0.5)" strokeWidth="1.2"/></svg>
                        <span className="text-[6px] uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.7)" }}>Name</span>
                      </div>
                      <div className="rounded-full border px-1.5 py-0.5 text-[5px] uppercase tracking-widest" style={{ borderColor: "rgba(255,255,255,0.3)", color: "rgba(255,255,255,0.6)" }}>Book a Table</div>
                    </div>
                    <div className="absolute bottom-3 left-3">
                      <div className="font-serif font-bold text-white" style={{ fontSize: 17, letterSpacing: "-0.01em", lineHeight: 0.9, textTransform: "uppercase" }}>RESTAURANT</div>
                      <div className="font-serif font-bold text-white" style={{ fontSize: 17, letterSpacing: "-0.01em", lineHeight: 0.9, textTransform: "uppercase" }}>NAME</div>
                      <div className="w-5 h-px mt-2" style={{ background: "rgba(140,100,60,0.8)" }} />
                    </div>
                  </div>
                  <div className="absolute top-0 right-0 bottom-0 flex flex-col" style={{ left: "73%", borderLeft: "1px solid rgba(255,255,255,0.07)" }}>
                    {[
                      { label: "Menu", bg: "#1a1510" },
                      { label: "Reserv.", bg: "#201a14" },
                      { label: "About", bg: "#1a1814" },
                    ].map((p, i) => (
                      <div key={i} className="flex-1 flex items-end p-1.5 relative overflow-hidden" style={{ background: p.bg, borderTop: i > 0 ? "1px solid rgba(255,255,255,0.06)" : "none" }}>
                        <div className="flex items-center gap-1">
                          <span className="text-[6px] uppercase tracking-wider" style={{ color: "rgba(255,255,255,0.55)" }}>{p.label}</span>
                          <span style={{ fontSize: 7, color: "rgba(255,255,255,0.3)" }}>→</span>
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
                  <p className="text-sm text-muted-foreground font-light leading-relaxed flex-1">
                    {t("landing.tpl_elegant_desc")}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-foreground group-hover:text-accent transition-colors">
                    {t("landing.templates_demo")}
                    <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </a>
            </FadeUp>

          </div>
        </div>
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

      {/* ── Use Cases ─────────────────────────────────────────── */}
      <section className="py-24 sm:py-32 px-4 sm:px-6">
        <div className="container mx-auto max-w-6xl">
          <FadeUp className="text-center mb-14 sm:mb-16">
            <Eyebrow>{t("landing.usecase_eyebrow")}</Eyebrow>
            <h2 className="mt-4 font-serif text-3xl sm:text-5xl font-bold text-foreground leading-[1.05] tracking-[-0.015em] max-w-2xl mx-auto">
              {t("landing.usecase_title")}
            </h2>
            <p className="mt-5 text-base text-muted-foreground font-light leading-relaxed max-w-xl mx-auto">
              {t("landing.usecase_desc")}
            </p>
          </FadeUp>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              { icon: UtensilsCrossed, title: t("landing.usecase_restaurant_title"), desc: t("landing.usecase_restaurant_desc"), bullets: ["Speisekarte", "Reservierungen", "Galerie"] },
              { icon: ChefHat,         title: t("landing.usecase_cafe_title"),       desc: t("landing.usecase_cafe_desc"),       bullets: ["Atmosphäre", "Tagesmenü", "Mobile First"] },
              { icon: Sparkles,        title: t("landing.usecase_finedining_title"), desc: t("landing.usecase_finedining_desc"), bullets: ["Editorial Hero", "Premium UX", "Mehrsprachig"] },
            ].map(({ icon: Icon, title, desc, bullets }, i) => (
              <FadeUp key={title} delay={i * 0.1}>
                <div className="group h-full rounded-xl border border-border/70 bg-card p-6 sm:p-7 hover:border-foreground/25 hover:shadow-lg hover:shadow-foreground/[0.04] transition-all duration-300">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent/10 mb-5">
                    <Icon size={19} className="text-accent" />
                  </div>
                  <h3 className="font-serif text-xl font-semibold mb-2.5 leading-snug">{title}</h3>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed mb-5">{desc}</p>
                  <ul className="space-y-2 pt-5 border-t border-border/50">
                    {bullets.map((b) => (
                      <li key={b} className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                        <Check size={13} className="text-accent shrink-0" strokeWidth={2.5} />
                        {b}
                      </li>
                    ))}
                  </ul>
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
            <div aria-hidden className="absolute -top-32 -right-24 w-80 h-80 rounded-full bg-accent/25 blur-[80px]" />
            <div aria-hidden className="absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-accent/15 blur-[60px]" />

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
              {([1, 2, 3, 4, 5, 6, 7] as const).map((n) => (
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
                href={`mailto:ilyassdablaq@outlook.de?subject=${encodeURIComponent(t("landing.support_subject"))}`}
                className="text-accent font-medium hover:underline"
              >
                ilyassdablaq@outlook.de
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
              <div aria-hidden className="absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] h-[400px] rounded-full bg-accent/10 blur-[100px]" />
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
                  <a href={`mailto:ilyassdablaq@outlook.de?subject=${encodeURIComponent(t("landing.support_subject"))}&body=${encodeURIComponent(t("landing.support_body"))}`} className="hover:text-foreground transition-colors">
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
