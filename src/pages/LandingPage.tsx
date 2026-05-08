import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChefHat, Smartphone, ArrowRight, Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import restaurantImg from "@/assets/restaurant.jpg";
import LanguageSwitcher from "@/components/LanguageSwitcher";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function LandingPage() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === "ar";
  const navigate = useNavigate();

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
      <header className="fixed top-0 left-0 right-0 z-50 bg-warm-cream/90 backdrop-blur-sm border-b border-border/40">
        <div className="container mx-auto flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <ChefHat size={22} className="text-accent" />
            <span className="font-serif text-lg font-semibold text-foreground tracking-wide">
              RestaurantOS
            </span>
          </div>
          <div className="flex items-center gap-4">
            <LanguageSwitcher />
            <Link
              to="/admin"
              className="flex items-center gap-2 rounded-sm bg-accent px-5 py-2 text-sm font-medium text-accent-foreground hover:bg-accent/90 transition-colors"
            >
              {t("landing.admin_login")}
              <ArrowRight size={15} className={isRtl ? "rotate-180" : ""} />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-24 pb-16 px-6">
        <div className="container mx-auto grid lg:grid-cols-2 gap-12 items-center">
          {/* Text */}
          <div className="max-w-xl">
            <p className="text-accent text-sm uppercase tracking-[0.2em] font-medium mb-4">
              {t("landing.platform")}
            </p>
            <h1 className="font-serif text-4xl md:text-5xl xl:text-6xl font-bold text-foreground leading-tight mb-6">
              {t("landing.headline1")}<br />
              <span className="italic text-accent">{t("landing.headline2")}</span>
            </h1>
            <p className="text-muted-foreground text-lg font-light leading-relaxed mb-10">
              {t("landing.description")}
            </p>

            <div className="flex flex-wrap gap-4">
              <Link
                to="/admin"
                className="flex items-center gap-2 rounded-sm bg-foreground px-7 py-3.5 text-sm font-medium text-background hover:bg-foreground/90 transition-colors"
              >
                <ChefHat size={16} />
                {t("landing.cta_dashboard")}
              </Link>

              {!isInstalled && deferredPrompt && (
                <button
                  onClick={() => void handleInstall()}
                  disabled={installClicked}
                  className="flex items-center gap-2 rounded-sm border border-border px-7 py-3.5 text-sm font-medium text-foreground hover:bg-secondary transition-colors disabled:opacity-50"
                >
                  <Download size={16} />
                  {t("landing.cta_install")}
                </button>
              )}

              {!isInstalled && !deferredPrompt && (
                <button
                  onClick={() => setInstallClicked(true)}
                  className="flex items-center gap-2 rounded-sm border border-border px-7 py-3.5 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
                >
                  <Smartphone size={16} />
                  {t("landing.cta_open_app")}
                </button>
              )}

              {isInstalled && (
                <span className="flex items-center gap-2 text-sm text-muted-foreground py-3.5">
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
          <div className="relative">
            <div className="absolute -inset-4 bg-accent/10 rounded-sm -z-10" />
            <button
              onClick={() => navigate("/?demo=true")}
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
            <div className={`absolute -bottom-5 ${isRtl ? "-right-5" : "-left-5"} bg-warm-cream border border-border rounded-sm px-5 py-3 shadow-lg`}>
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">{t("landing.your_website")}</p>
              <p className="font-serif text-lg font-semibold text-foreground">restaurant.com</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6 bg-secondary/30">
        <div className="container mx-auto">
          <div className="text-center mb-14">
            <p className="text-accent text-sm uppercase tracking-[0.2em] font-medium mb-3">
              {t("landing.features_eyebrow")}
            </p>
            <h2 className="font-serif text-3xl md:text-4xl font-bold text-foreground">
              {t("landing.features_title")}
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {features.map((f) => (
              <div key={f.title} className="bg-warm-cream border border-border/50 rounded-sm p-6 hover:border-accent/30 transition-colors">
                <h3 className="font-serif text-lg font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="text-muted-foreground text-sm font-light leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6">
        <div className="container mx-auto text-center max-w-xl">
          <h2 className="font-serif text-3xl md:text-4xl font-bold text-foreground mb-4">
            {t("landing.cta_title")}
          </h2>
          <p className="text-muted-foreground font-light mb-8">
            {t("landing.cta_desc")}
          </p>
          <Link
            to="/admin"
            className="inline-flex items-center gap-2 rounded-sm bg-accent px-8 py-4 text-sm font-medium text-accent-foreground hover:bg-accent/90 transition-colors"
          >
            <ChefHat size={16} />
            {t("landing.admin_login")}
            <ArrowRight size={15} className={isRtl ? "rotate-180" : ""} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-6">
        <div className="container mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <ChefHat size={16} className="text-accent" />
            <span className="font-serif font-semibold text-foreground">RestaurantOS</span>
          </div>
          <p>© {new Date().getFullYear()} RestaurantOS. {t("landing.footer_rights")}</p>
        </div>
      </footer>
    </div>
  );
}
