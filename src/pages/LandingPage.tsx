import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChefHat, Smartphone, ArrowRight, Download, Menu, X, UserPlus, Globe, MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import restaurantImg from "@/assets/restaurant.jpg";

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

export default function LandingPage() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === "ar";
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const currentLang = LANGS.find((l) => l.code === i18n.language?.slice(0, 2)) ?? LANGS[0];

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [installClicked, setInstallClicked] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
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

  return (
    <div className="min-h-screen bg-warm-cream font-sans" dir={isRtl ? "rtl" : "ltr"}>
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-warm-cream/95 backdrop-blur-sm border-b border-border/40">
        <div className="container mx-auto flex items-center justify-between px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-2">
            <ChefHat size={20} className="text-accent" />
            <span className="font-serif text-base sm:text-lg font-semibold text-foreground tracking-wide">
              RestaurantOS
            </span>
          </div>

          {/* Desktop nav */}
          <div className="hidden sm:flex items-center gap-4">
            {/* Language dropdown */}
            <div className="relative" ref={langRef}>
              <button
                onClick={() => setLangOpen(!langOpen)}
                className="flex items-center gap-1.5 rounded-sm border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
              >
                <Globe size={14} />
                {currentLang.label}
              </button>
              {langOpen && (
                <div className="absolute top-full mt-1 right-0 z-50 bg-warm-cream border border-border rounded-sm shadow-lg py-1 min-w-[140px]">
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
                </div>
              )}
            </div>
            <Link
              to="/admin"
              className="flex items-center gap-2 rounded-sm border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
            >
              {t("landing.admin_login")}
            </Link>
            <Link
              to="/register"
              className="flex items-center gap-2 rounded-sm bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:bg-accent/90 transition-colors"
            >
              <UserPlus size={14} />
              {t("landing.register_btn")}
            </Link>
          </div>

          {/* Mobile: hamburger */}
          <button
            className="sm:hidden p-2 text-foreground"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menü"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {/* Mobile dropdown */}
        {menuOpen && (
          <div className="sm:hidden border-t border-border/20 bg-warm-cream/95 px-4 py-4 flex flex-col gap-3">
            {/* Language grid mobile */}
            <div className="grid grid-cols-3 gap-1.5">
              {LANGS.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => { i18n.changeLanguage(lang.code); }}
                  className={`rounded-sm border px-2 py-2 text-xs font-medium transition-colors ${
                    currentLang.code === lang.code
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-border text-foreground hover:bg-secondary"
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
            <Link
              to="/admin"
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-center gap-2 rounded-sm border border-border px-4 py-2.5 text-sm font-medium text-foreground"
            >
              {t("landing.admin_login")}
            </Link>
            <Link
              to="/register"
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-center gap-2 rounded-sm bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground"
            >
              <UserPlus size={14} />
              {t("landing.register_btn")}
              <ArrowRight size={14} className={isRtl ? "rotate-180" : ""} />
            </Link>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="pt-20 sm:pt-24 pb-16 px-4 sm:px-6">
        <div className="container mx-auto grid lg:grid-cols-2 gap-10 lg:gap-12 items-center">
          {/* Text */}
          <div className="max-w-xl">
            <p className="text-accent text-xs sm:text-sm uppercase tracking-[0.2em] font-medium mb-3 sm:mb-4">
              {t("landing.platform")}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl xl:text-6xl font-bold text-foreground leading-tight mb-4 sm:mb-6">
              {t("landing.headline1")}<br />
              <span className="italic text-accent">{t("landing.headline2")}</span>
            </h1>
            <p className="text-muted-foreground text-base sm:text-lg font-light leading-relaxed mb-7 sm:mb-10">
              {t("landing.description")}
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4">
              <Link
                to="/register"
                className="flex items-center justify-center gap-2 rounded-sm bg-foreground px-6 py-3 sm:px-7 sm:py-3.5 text-sm font-medium text-background hover:bg-foreground/90 transition-colors"
              >
                <UserPlus size={16} />
                {t("landing.register_btn")}
              </Link>
              <Link
                to="/admin"
                className="flex items-center justify-center gap-2 rounded-sm border border-border px-6 py-3 sm:px-7 sm:py-3.5 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
              >
                <ChefHat size={16} />
                {t("landing.cta_dashboard")}
              </Link>

              {!isInstalled && deferredPrompt && (
                <button
                  onClick={() => void handleInstall()}
                  disabled={installClicked}
                  className="flex items-center justify-center gap-2 rounded-sm border border-border px-6 py-3 sm:px-7 sm:py-3.5 text-sm font-medium text-foreground hover:bg-secondary transition-colors disabled:opacity-50"
                >
                  <Download size={16} />
                  {t("landing.cta_install")}
                </button>
              )}

              {!isInstalled && !deferredPrompt && (
                <button
                  onClick={() => setInstallClicked(true)}
                  className="flex items-center justify-center gap-2 rounded-sm border border-border px-6 py-3 sm:px-7 sm:py-3.5 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
                >
                  <Smartphone size={16} />
                  {t("landing.cta_open_app")}
                </button>
              )}

              {isInstalled && (
                <span className="flex items-center gap-2 text-sm text-muted-foreground py-3">
                  <Smartphone size={16} className="text-accent" />
                  {t("landing.cta_installed")}
                </span>
              )}
            </div>

            {installClicked && !deferredPrompt && (
              <div className="mt-4 rounded-sm border border-border bg-secondary/50 px-4 py-3 text-sm text-muted-foreground">
                <strong className="text-foreground">{t("landing.ios_hint_title")}</strong>{" "}
                {t("landing.ios_hint_body")}
              </div>
            )}
          </div>

          {/* Image */}
          <div className="relative mt-8 lg:mt-0 mb-6 lg:mb-0">
            <div className="absolute -inset-3 sm:-inset-4 bg-accent/10 rounded-sm -z-10" />
            <button
              onClick={() => {
                navigate("/?demo=true");
                window.scrollTo({ top: 0, behavior: "instant" });
              }}
              className="block w-full group"
              title={t("landing.demo_hint")}
            >
              <img
                src={restaurantImg}
                alt="Restaurant Vorschau"
                className="w-full rounded-sm shadow-2xl object-cover aspect-[4/3] group-hover:brightness-90 transition-all duration-300"
              />
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <span className="bg-foreground/80 text-background text-sm font-medium px-4 py-2 rounded-sm backdrop-blur-sm">
                  {t("landing.demo_hint")}
                </span>
              </div>
            </button>
            <div className={`absolute -bottom-4 ${isRtl ? "-right-3 sm:-right-5" : "-left-3 sm:-left-5"} bg-warm-cream border border-border rounded-sm px-3 sm:px-5 py-2 sm:py-3 shadow-lg`}>
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">{t("landing.your_website")}</p>
              <p className="font-serif text-base sm:text-lg font-semibold text-foreground">restaurant.com</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 bg-secondary/30">
        <div className="container mx-auto">
          <div className="text-center mb-10 sm:mb-14">
            <p className="text-accent text-xs sm:text-sm uppercase tracking-[0.2em] font-medium mb-3">
              {t("landing.features_eyebrow")}
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-foreground">
              {t("landing.features_title")}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 max-w-5xl mx-auto">
            {features.map((f) => (
              <div key={f.title} className="bg-warm-cream border border-border/50 rounded-sm p-5 sm:p-6 hover:border-accent/30 transition-colors">
                <h3 className="font-serif text-base sm:text-lg font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="text-muted-foreground text-sm font-light leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-14 sm:py-20 px-4 sm:px-6">
        <div className="container mx-auto text-center max-w-xl">
          <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-4">
            {t("landing.cta_title")}
          </h2>
          <p className="text-muted-foreground font-light mb-6 sm:mb-8">
            {t("landing.cta_desc")}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-sm bg-accent px-6 sm:px-8 py-3.5 sm:py-4 text-sm font-medium text-accent-foreground hover:bg-accent/90 transition-colors"
            >
              <UserPlus size={16} />
              {t("landing.register_btn")}
              <ArrowRight size={14} className={isRtl ? "rotate-180" : ""} />
            </Link>
            <a
              href={`mailto:ilyassdablaq@outlook.de?subject=${encodeURIComponent(t("landing.support_subject"))}&body=${encodeURIComponent(t("landing.support_body"))}`}
              className="inline-flex items-center gap-2 rounded-sm border border-border px-6 sm:px-8 py-3.5 sm:py-4 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
            >
              <MessageCircle size={16} />
              {t("landing.support_btn")}
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-warm-cream pt-12 pb-8 px-4 sm:px-6">
        <div className="container mx-auto">
          {/* Top row: brand + columns */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mb-10">
            {/* Brand */}
            <div className="col-span-2 sm:col-span-1">
              <div className="flex items-center gap-2 mb-3">
                <ChefHat size={18} className="text-accent" />
                <span className="font-serif font-semibold text-foreground text-base">RestaurantOS</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {t("landing.footer_tagline")}
              </p>
            </div>

            {/* Legal */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground mb-3">{t("landing.footer_col_legal")}</p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link to="/platform/impressum" className="hover:text-foreground transition-colors">
                    {t("landing.footer_impressum")}
                  </Link>
                </li>
                <li>
                  <Link to="/platform/datenschutz" className="hover:text-foreground transition-colors">
                    {t("landing.footer_datenschutz")}
                  </Link>
                </li>
                <li>
                  <Link to="/platform/agb" className="hover:text-foreground transition-colors">
                    {t("landing.footer_agb")}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Unternehmen */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground mb-3">{t("landing.footer_col_company")}</p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link to="/platform/about" className="hover:text-foreground transition-colors">
                    {t("landing.footer_about")}
                  </Link>
                </li>
                <li>
                  <Link to="/platform/about" className="hover:text-foreground transition-colors">
                    {t("landing.footer_col_product")}
                  </Link>
                </li>
                <li>
                  <Link to="/platform/pricing" className="hover:text-foreground transition-colors">
                    {t("landing.footer_price")}
                  </Link>
                </li>
                <li>
                  <Link to="/platform/faq" className="hover:text-foreground transition-colors">
                    {t("landing.footer_faq")}
                  </Link>
                </li>
                <li>
                  <Link to="/platform/jobs" className="hover:text-foreground transition-colors">
                    {t("landing.footer_jobs")}
                  </Link>
                </li>
                <li>
                  <a
                    href={`mailto:ilyassdablaq@outlook.de?subject=${encodeURIComponent(t("landing.support_subject"))}&body=${encodeURIComponent(t("landing.support_body"))}`}
                    className="hover:text-foreground transition-colors"
                  >
                    {t("landing.support_btn")}
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom bar */}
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
