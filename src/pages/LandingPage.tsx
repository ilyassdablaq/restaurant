import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChefHat, Smartphone, ArrowRight, Download, Menu, X,
  UserPlus, Globe, MessageCircle, UtensilsCrossed, CalendarDays,
  Languages, Briefcase, Images, Star, ShieldCheck, Zap, Plus,
} from "lucide-react";
import { motion, useInView, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";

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

/* ── Reusable scroll-triggered fade-up wrapper ─────────────────────── */
function FadeUp({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-72px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 28 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-border/60 rounded-sm overflow-hidden bg-warm-cream">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-secondary/40 transition-colors"
      >
        <span className="font-medium text-foreground text-sm sm:text-base leading-snug">{question}</span>
        <motion.div animate={{ rotate: open ? 45 : 0 }} transition={{ duration: 0.2 }} className="shrink-0">
          <Plus size={16} className="text-accent" />
        </motion.div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <p className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed border-t border-border/40 pt-3">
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

const FEATURE_ICONS = [
  UtensilsCrossed,
  CalendarDays,
  Languages,
  Briefcase,
  Images,
  Star,
];

export default function LandingPage() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === "ar";
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [slugQuery, setSlugQuery] = useState("");
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const currentLang = LANGS.find((l) => l.code === i18n.language?.slice(0, 2)) ?? LANGS[0];

  useEffect(() => {
    document.title = "RestaurantOS – Restaurant-Website erstellen";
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

  const features = [
    { title: t("landing.f1_title"), desc: t("landing.f1_desc") },
    { title: t("landing.f2_title"), desc: t("landing.f2_desc") },
    { title: t("landing.f3_title"), desc: t("landing.f3_desc") },
    { title: t("landing.f4_title"), desc: t("landing.f4_desc") },
    { title: t("landing.f5_title"), desc: t("landing.f5_desc") },
    { title: t("landing.f6_title"), desc: t("landing.f6_desc") },
  ];

  const stats = [
    { num: "0 €", label: t("landing.stat_free"), icon: Zap },
    { num: "6", label: t("landing.stat_langs"), icon: Globe },
    { num: "<10", label: t("landing.stat_setup"), icon: Smartphone },
    { num: "100%", label: t("landing.stat_dsgvo"), icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen bg-warm-cream font-sans" dir={isRtl ? "rtl" : "ltr"}>

      {/* ── Header ──────────────────────────────────────────────── */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-warm-cream/90 backdrop-blur-md border-b border-border/50">
        <div className="container mx-auto flex items-center justify-between px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-2">
            <ChefHat size={19} className="text-accent" />
            <span className="font-serif text-base sm:text-lg font-semibold text-foreground tracking-wide">RestaurantOS</span>
          </div>

          {/* Desktop nav */}
          <div className="hidden sm:flex items-center gap-3">
            <div className="relative" ref={langRef}>
              <button
                onClick={() => setLangOpen(!langOpen)}
                className="flex items-center gap-1.5 rounded-sm border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
              >
                <Globe size={13} />
                {currentLang.label}
              </button>
              <AnimatePresence>
                {langOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute top-full mt-1 right-0 z-50 bg-warm-cream border border-border rounded-sm shadow-xl py-1 min-w-[140px]"
                  >
                    {LANGS.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => { i18n.changeLanguage(lang.code); setLangOpen(false); }}
                        className={`w-full text-left px-4 py-2 text-sm transition-colors hover:bg-secondary ${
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
            <Link to="/admin" className="flex items-center gap-1.5 rounded-sm border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary transition-colors">
              {t("landing.admin_login")}
            </Link>
            <Link to="/register" className="flex items-center gap-1.5 rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent/90 transition-colors">
              <UserPlus size={14} />
              {t("landing.register_btn")}
            </Link>
          </div>

          {/* Mobile hamburger */}
          <button className="sm:hidden p-2 text-foreground" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menü">
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="sm:hidden overflow-hidden border-t border-border/20 bg-warm-cream/95"
            >
              <div className="px-4 py-4 flex flex-col gap-3">
                <div className="grid grid-cols-3 gap-1.5">
                  {LANGS.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => { i18n.changeLanguage(lang.code); }}
                      className={`rounded-sm border px-2 py-2 text-xs font-medium transition-colors ${
                        currentLang.code === lang.code ? "border-accent bg-accent/10 text-accent" : "border-border text-foreground hover:bg-secondary"
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
                <Link to="/admin" onClick={() => setMenuOpen(false)} className="flex items-center justify-center gap-2 rounded-sm border border-border px-4 py-2.5 text-sm font-medium text-foreground">
                  {t("landing.admin_login")}
                </Link>
                <Link to="/register" onClick={() => setMenuOpen(false)} className="flex items-center justify-center gap-2 rounded-sm bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground">
                  <UserPlus size={14} />
                  {t("landing.register_btn")}
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ── Hero ────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-24 sm:pt-28 pb-16 sm:pb-24 px-4 sm:px-6">
        {/* Background decoration */}
        <div className="absolute inset-0 -z-10 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] rounded-full bg-accent/6 blur-[120px]" />
          <div className="absolute top-32 right-0 w-[400px] h-[400px] rounded-full bg-accent/4 blur-[80px]" />
        </div>

        <div className="container mx-auto grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left: Text */}
          <div className="max-w-xl">
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/8 px-3.5 py-1.5 text-xs font-semibold text-accent uppercase tracking-[0.18em] mb-5"
            >
              <ChefHat size={12} />
              {t("landing.platform")}
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="font-serif text-4xl sm:text-5xl xl:text-6xl font-bold text-foreground leading-[1.08] tracking-tight mb-5 sm:mb-7"
            >
              {t("landing.headline1")}<br />
              <span className="italic text-accent">{t("landing.headline2")}</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.32 }}
              className="text-muted-foreground text-base sm:text-lg font-light leading-relaxed mb-8 sm:mb-10 max-w-lg"
            >
              {t("landing.description")}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.44 }}
              className="flex flex-col sm:flex-row flex-wrap gap-3"
            >
              <Link
                to="/register"
                className="group inline-flex items-center justify-center gap-2 rounded-sm bg-foreground px-6 py-3.5 text-sm font-semibold text-background hover:bg-foreground/85 transition-all duration-200 shadow-sm hover:shadow-md"
              >
                <UserPlus size={15} />
                {t("landing.register_btn")}
                <ArrowRight size={14} className={`transition-transform group-hover:translate-x-0.5 ${isRtl ? "rotate-180" : ""}`} />
              </Link>

              <button
                onClick={() => { window.location.href = "/?demo=true"; }}
                className="inline-flex items-center justify-center gap-2 rounded-sm border border-border px-6 py-3.5 text-sm font-medium text-foreground hover:bg-secondary hover:border-foreground/20 transition-all duration-200"
              >
                <ChefHat size={15} />
                {t("landing.demo_hint")}
              </button>

              {!isInstalled && deferredPrompt && (
                <button
                  onClick={() => void handleInstall()}
                  disabled={installClicked}
                  className="inline-flex items-center justify-center gap-2 rounded-sm border border-border px-6 py-3.5 text-sm font-medium text-foreground hover:bg-secondary transition-colors disabled:opacity-50"
                >
                  <Download size={15} />
                  {t("landing.cta_install")}
                </button>
              )}
              {isInstalled && (
                <span className="inline-flex items-center gap-2 text-sm text-muted-foreground py-3">
                  <Smartphone size={15} className="text-accent" />
                  {t("landing.cta_installed")}
                </span>
              )}
            </motion.div>

            {installClicked && !deferredPrompt && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 rounded-sm border border-border bg-secondary/60 px-4 py-3 text-sm text-muted-foreground"
              >
                <strong className="text-foreground">{t("landing.ios_hint_title")}</strong>{" "}
                {t("landing.ios_hint_body")}
              </motion.div>
            )}
          </div>

          {/* Right: Image */}
          <motion.div
            initial={{ opacity: 0, x: 32, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="relative mt-4 lg:mt-0"
          >
            {/* Glow */}
            <div className="absolute -inset-4 bg-accent/10 rounded-sm blur-2xl -z-10" />
            <button
              onClick={() => { window.location.href = "/?demo=true"; }}
              className="block w-full group rounded-sm overflow-hidden shadow-2xl ring-1 ring-border/40 hover:ring-accent/30 transition-all duration-300"
              title={t("landing.demo_hint")}
            >
              <div className="w-full aspect-[4/3] bg-gradient-to-br from-neutral-900 via-stone-800 to-amber-950 group-hover:scale-[1.02] transition-transform duration-500 flex items-center justify-center">
                <UtensilsCrossed size={48} className="text-white/20" />
              </div>
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-foreground/20 backdrop-blur-[2px]">
                <span className="bg-foreground/90 text-background text-sm font-semibold px-5 py-2.5 rounded-sm shadow-lg">
                  {t("landing.demo_hint")} →
                </span>
              </div>
            </button>

          </motion.div>
        </div>
      </section>

      {/* ── Template Showcase ───────────────────────────────────── */}
      <section className="py-20 sm:py-28 px-4 sm:px-6">
        <div className="container mx-auto">
          <FadeUp className="text-center mb-12 sm:mb-16">
            <p className="text-accent text-xs sm:text-sm uppercase tracking-[0.22em] font-semibold mb-3">Design-Vorlagen</p>
            <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-foreground leading-tight">
              Drei Stile. Ein System.
            </h2>
            <p className="text-muted-foreground text-base font-light mt-4 max-w-md mx-auto leading-relaxed">
              Wähle eine professionelle Vorlage – jede mit eigenem Charakter und vollständiger Funktionalität.
            </p>
          </FadeUp>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">

            {/* ── Restaurant ── */}
            <FadeUp delay={0}>
              <div className="group flex flex-col rounded-sm overflow-hidden border border-border/60 hover:border-accent/40 hover:shadow-xl transition-all duration-300 bg-warm-cream">
                {/* Mockup */}
                <div className="relative overflow-hidden" style={{ background: "#f5f5f0", height: 220 }}>
                  {/* Nav bar */}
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
                  {/* Hero area */}
                  <div className="absolute inset-0 top-9" style={{ background: "linear-gradient(160deg, #2c2520 0%, #4a3828 40%, #3d2e20 100%)" }}>
                    <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, transparent 60%)" }} />
                    {/* Bottom-left text */}
                    <div className="absolute bottom-4 left-4">
                      <div className="w-8 h-px mb-2" style={{ background: "rgba(130,180,130,0.6)" }} />
                      <div className="font-serif font-bold text-white mb-1" style={{ fontSize: 14, letterSpacing: "-0.01em" }}>Restaurant</div>
                      <div className="text-[7px] uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.4)" }}>Klassisch · Elegant</div>
                    </div>
                    {/* CTA buttons */}
                    <div className="absolute bottom-4 right-4 flex flex-col gap-1">
                      <div className="h-4 w-14 rounded-sm" style={{ background: "rgba(120,160,120,0.7)" }} />
                      <div className="h-4 w-14 rounded-sm border" style={{ borderColor: "rgba(255,255,255,0.2)" }} />
                    </div>
                  </div>
                </div>
                {/* Info */}
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-serif text-lg font-semibold text-foreground">Restaurant</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full border border-accent/30 text-accent uppercase tracking-wider">Standard</span>
                  </div>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed mb-4 flex-1">
                    Klassisch & vielseitig. Vollbild-Hero, Speisekarte, Galerie, Reservierungen – alles an einem Ort.
                  </p>
                  <a
                    href="/?demo=true&template=restaurant"
                    className="inline-flex items-center justify-center gap-2 rounded-sm border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-secondary hover:border-foreground/20 transition-all duration-200 group-hover:border-accent/30"
                  >
                    <ChefHat size={14} />
                    Demo ansehen
                  </a>
                </div>
              </div>
            </FadeUp>

            {/* ── Café ── */}
            <FadeUp delay={0.1}>
              <div className="group flex flex-col rounded-sm overflow-hidden border border-border/60 hover:border-accent/40 hover:shadow-xl transition-all duration-300 bg-warm-cream">
                {/* Mockup */}
                <div className="relative overflow-hidden" style={{ background: "#162b1e", height: 220 }}>
                  {/* Nav bar */}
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
                  {/* Giant COFFEE text */}
                  <div className="absolute inset-0 top-9 flex flex-col items-center justify-center overflow-hidden">
                    {["COFFEE","COFFEE","COFFEE","COFFEE"].map((w, i) => (
                      <div key={i} className="font-serif font-bold select-none whitespace-nowrap" style={{ fontSize: 28, letterSpacing: "0.06em", color: "rgba(201,162,39,0.09)", lineHeight: 0.88 }}>{w}</div>
                    ))}
                  </div>
                  {/* Center portrait */}
                  <div className="absolute inset-0 top-9 flex items-center justify-center">
                    <div style={{ width: 52, height: 68, background: "rgba(201,162,39,0.12)", border: "1px solid rgba(201,162,39,0.2)", borderRadius: 1 }} />
                  </div>
                  {/* Bottom labels */}
                  <div className="absolute bottom-3 left-3 right-3 flex justify-between">
                    <span className="text-[6px] italic" style={{ color: "rgba(201,162,39,0.5)" }}>Freshly roasted specialty coffee</span>
                    <span className="text-[6px] uppercase tracking-widest" style={{ color: "rgba(201,162,39,0.4)" }}>Since 1995</span>
                  </div>
                </div>
                {/* Info */}
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-serif text-lg font-semibold text-foreground">Café</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full border border-accent/30 text-accent uppercase tracking-wider">Kaffee</span>
                  </div>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed mb-4 flex-1">
                    Dunkel & markant. Dekoratives „COFFEE"-Hintergrundmotiv, zentriertes Produktbild, anpassbares Dunkelgrün.
                  </p>
                  <a
                    href="/?demo=true&template=cafe"
                    className="inline-flex items-center justify-center gap-2 rounded-sm border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-secondary hover:border-foreground/20 transition-all duration-200 group-hover:border-accent/30"
                  >
                    <ChefHat size={14} />
                    Demo ansehen
                  </a>
                </div>
              </div>
            </FadeUp>

            {/* ── Elegant ── */}
            <FadeUp delay={0.2}>
              <div className="group flex flex-col rounded-sm overflow-hidden border border-border/60 hover:border-accent/40 hover:shadow-xl transition-all duration-300 bg-warm-cream">
                {/* Mockup */}
                <div className="relative overflow-hidden" style={{ height: 220 }}>
                  {/* Left large panel (~75%) */}
                  <div className="absolute top-0 left-0 bottom-0" style={{ right: "27%", background: "linear-gradient(135deg,#1a1510 0%,#2d2418 100%)" }}>
                    <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.88) 0%, transparent 60%)" }} />
                    {/* Overlay nav */}
                    <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-3 py-2">
                      <div className="flex items-center gap-2">
                        <svg width="10" height="8" viewBox="0 0 10 8" fill="none"><line x1="0" y1="1" x2="10" y2="1" stroke="rgba(255,255,255,0.5)" strokeWidth="1.2"/><line x1="0" y1="4" x2="10" y2="4" stroke="rgba(255,255,255,0.5)" strokeWidth="1.2"/><line x1="0" y1="7" x2="10" y2="7" stroke="rgba(255,255,255,0.5)" strokeWidth="1.2"/></svg>
                        <span className="text-[6px] uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.7)" }}>Name</span>
                      </div>
                      <div className="rounded-full border px-1.5 py-0.5 text-[5px] uppercase tracking-widest" style={{ borderColor: "rgba(255,255,255,0.3)", color: "rgba(255,255,255,0.6)" }}>Book a Table</div>
                    </div>
                    {/* Restaurant name bottom-left */}
                    <div className="absolute bottom-3 left-3">
                      <div className="font-serif font-bold text-white" style={{ fontSize: 16, letterSpacing: "-0.01em", lineHeight: 0.9, textTransform: "uppercase" }}>RESTAURANT</div>
                      <div className="font-serif font-bold text-white" style={{ fontSize: 16, letterSpacing: "-0.01em", lineHeight: 0.9, textTransform: "uppercase" }}>NAME</div>
                      <div className="w-5 h-px mt-2" style={{ background: "rgba(140,100,60,0.8)" }} />
                    </div>
                  </div>
                  {/* Right 3 stacked panels (~25%) */}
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
                {/* Info */}
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-serif text-lg font-semibold text-foreground">Elegant</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full border border-accent/30 text-accent uppercase tracking-wider">Qitchen</span>
                  </div>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed mb-4 flex-1">
                    Splitscreen-Hero: großes Bild links mit Restaurantname, drei anklickbare Panels rechts für Menü & Reservierung.
                  </p>
                  <a
                    href="/?demo=true&template=elegant"
                    className="inline-flex items-center justify-center gap-2 rounded-sm border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-secondary hover:border-foreground/20 transition-all duration-200 group-hover:border-accent/30"
                  >
                    <ChefHat size={14} />
                    Demo ansehen
                  </a>
                </div>
              </div>
            </FadeUp>

          </div>
        </div>
      </section>

      {/* ── Stats bar ───────────────────────────────────────────── */}
      <FadeUp>
        <section className="border-y border-border/60 bg-secondary/20 py-12 sm:py-16 px-4 sm:px-6">
          <div className="container mx-auto">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-10 sm:gap-8 max-w-4xl mx-auto">
              {stats.map(({ num, label, icon: Icon }, i) => (
                <motion.div
                  key={num + label}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08, duration: 0.4 }}
                  className="flex flex-col items-center text-center gap-2"
                >
                  <div className="flex items-center justify-center w-12 h-12 rounded-full bg-accent/12 mb-1">
                    <Icon size={22} className="text-accent" />
                  </div>
                  <p className="font-serif text-3xl sm:text-4xl font-bold text-foreground leading-none">{num}</p>
                  <p className="text-sm text-muted-foreground font-medium">{label}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </FadeUp>

      {/* ── Features ────────────────────────────────────────────── */}
      <section className="py-20 sm:py-28 px-4 sm:px-6">
        <div className="container mx-auto">
          <FadeUp className="text-center mb-12 sm:mb-16">
            <p className="text-accent text-xs sm:text-sm uppercase tracking-[0.22em] font-semibold mb-3">
              {t("landing.features_eyebrow")}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-foreground leading-tight">
              {t("landing.features_title")}
            </h2>
          </FadeUp>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 max-w-5xl mx-auto">
            {features.map((f, i) => {
              const Icon = FEATURE_ICONS[i];
              return (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ delay: (i % 3) * 0.1, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="group relative bg-warm-cream border border-border/60 rounded-sm p-6 hover:border-accent/40 hover:shadow-lg transition-all duration-300"
                >
                  {/* Subtle hover glow */}
                  <div className="absolute inset-0 rounded-sm bg-accent/0 group-hover:bg-accent/3 transition-colors duration-300 pointer-events-none" />
                  <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-accent/10 mb-4 group-hover:bg-accent/18 transition-colors duration-300">
                    <Icon size={17} className="text-accent" />
                  </div>
                  <h3 className="font-serif text-base sm:text-lg font-semibold text-foreground mb-2 leading-snug">{f.title}</h3>
                  <p className="text-muted-foreground text-sm font-light leading-relaxed">{f.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── FAQ ─────────────────────────────────────────────────── */}
      <section className="py-20 sm:py-28 px-4 sm:px-6 bg-secondary/20 border-y border-border/40">
        <div className="container mx-auto max-w-3xl">
          <FadeUp className="text-center mb-12">
            <p className="text-accent text-xs sm:text-sm uppercase tracking-[0.22em] font-semibold mb-3">
              {t("platform_pages.faq_eyebrow")}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-foreground">
              {t("platform_pages.faq_title")}
            </h2>
          </FadeUp>

          <FadeUp delay={0.05}>
            <div className="space-y-2">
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
                className="text-accent hover:underline"
              >
                ilyassdablaq@outlook.de
              </a>
            </p>
          </FadeUp>
        </div>
      </section>

      {/* ── Domain / Slug Finder ────────────────────────────────── */}
      <FadeUp>
        <section className="mx-4 sm:mx-6 mb-16 sm:mb-24 rounded-sm overflow-hidden">
          <div className="relative bg-foreground px-8 sm:px-16 py-14 sm:py-20 text-center overflow-hidden">
            {/* Background decorations */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-accent/20 blur-[60px]" />
              <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-accent/15 blur-[50px]" />
            </div>

            <div className="relative z-10 max-w-2xl mx-auto">
              <p className="text-accent text-xs uppercase tracking-[0.22em] font-semibold mb-4">
                {t("landing.domain_eyebrow")}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-background leading-tight mb-4">
                {t("landing.domain_title")}
              </h2>
              <p className="text-background/60 font-light mb-8 text-base leading-relaxed">
                {t("landing.domain_desc")}
              </p>

              {/* Slug search bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  navigate(`/register${slugQuery ? `?slug=${encodeURIComponent(slugQuery)}` : ""}`);
                }}
                className="flex items-stretch rounded-sm overflow-hidden shadow-2xl mb-5 text-left"
              >
                <span className="hidden sm:flex items-center px-4 text-sm text-muted-foreground border-r border-border bg-secondary/60 select-none shrink-0 font-mono">
                  restaurantos.app/
                </span>
                <input
                  type="text"
                  value={slugQuery}
                  onChange={(e) => setSlugQuery(toSlug(e.target.value))}
                  placeholder={t("landing.domain_placeholder")}
                  className="flex-1 px-4 py-4 text-sm text-foreground bg-background focus:outline-none placeholder:text-muted-foreground min-w-0"
                />
                <button
                  type="submit"
                  className="px-6 py-4 bg-accent text-accent-foreground text-sm font-semibold hover:bg-accent/90 transition-colors shrink-0 flex items-center gap-2 whitespace-nowrap"
                >
                  <ArrowRight size={15} className={isRtl ? "rotate-180" : ""} />
                  {t("landing.domain_cta")}
                </button>
              </form>

              <p className="text-background/50 text-xs leading-relaxed">
                {t("landing.domain_hint")}
              </p>
            </div>
          </div>
        </section>
      </FadeUp>

      {/* ── Footer ──────────────────────────────────────────────── */}
      <footer className="border-t border-border bg-warm-cream pt-12 pb-8 px-4 sm:px-6">
        <div className="container mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mb-10">
            <div className="col-span-2 sm:col-span-1">
              <div className="flex items-center gap-2 mb-3">
                <ChefHat size={17} className="text-accent" />
                <span className="font-serif font-semibold text-foreground text-base">RestaurantOS</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{t("landing.footer_tagline")}</p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground mb-3">{t("landing.footer_col_legal")}</p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link to="/platform/impressum" className="hover:text-foreground transition-colors">{t("landing.footer_impressum")}</Link></li>
                <li><Link to="/platform/datenschutz" className="hover:text-foreground transition-colors">{t("landing.footer_datenschutz")}</Link></li>
                <li><Link to="/platform/agb" className="hover:text-foreground transition-colors">{t("landing.footer_agb")}</Link></li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground mb-3">{t("landing.footer_col_company")}</p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link to="/platform/about" className="hover:text-foreground transition-colors">{t("landing.footer_about")}</Link></li>
                <li><Link to="/platform/pricing" className="hover:text-foreground transition-colors">{t("landing.footer_price")}</Link></li>
                <li><Link to="/platform/faq" className="hover:text-foreground transition-colors">{t("landing.footer_faq")}</Link></li>
                <li><Link to="/platform/jobs" className="hover:text-foreground transition-colors">{t("landing.footer_jobs")}</Link></li>
                <li>
                  <a href={`mailto:ilyassdablaq@outlook.de?subject=${encodeURIComponent(t("landing.support_subject"))}&body=${encodeURIComponent(t("landing.support_body"))}`} className="hover:text-foreground transition-colors">
                    {t("landing.support_btn")}
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-border/40 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
            <p>© {new Date().getFullYear()} RestaurantOS. {t("landing.footer_rights")}</p>
            <div className="flex items-center gap-4">
              <Link to="/platform/impressum" className="hover:text-foreground transition-colors">{t("landing.footer_impressum")}</Link>
              <Link to="/platform/datenschutz" className="hover:text-foreground transition-colors">{t("landing.footer_datenschutz")}</Link>
              <Link to="/platform/agb" className="hover:text-foreground transition-colors">{t("landing.footer_agb")}</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
