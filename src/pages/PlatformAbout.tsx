import { Link } from "react-router-dom";
import { ChefHat, Check } from "lucide-react";
import { useTranslation } from "react-i18next";

const features = [
  "product_f1", "product_f2", "product_f3", "product_f4", "product_f5", "product_f6",
  "product_f7", "product_f8", "product_f9", "product_f10", "product_f11", "product_f12",
  "product_f13", "product_f14", "product_f15", "product_f16", "product_f17", "product_f18",
  "product_f19", "product_f20", "product_f21", "product_f22",
];

export default function PlatformAbout() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-warm-cream font-sans">
      <header className="border-b border-border/40 py-4 px-4 sm:px-6">
        <div className="container mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <ChefHat size={20} className="text-accent" />
            <span className="font-serif text-base font-semibold text-foreground">RestaurantOS</span>
          </Link>
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            ← {t("platform_legal.back")}
          </Link>
        </div>
      </header>

      <main className="container mx-auto max-w-3xl px-4 sm:px-6 py-12 sm:py-16">
        <p className="text-accent text-xs uppercase tracking-[0.2em] font-medium mb-3">
          {t("platform_pages.product_eyebrow")}
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-foreground mb-4">
          {t("platform_pages.product_title")}
        </h1>
        <p className="text-muted-foreground leading-7 mb-10">
          {t("platform_pages.product_intro")}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-12">
          {features.map((key) => (
            <div key={key} className="flex items-start gap-3 bg-white border border-border/50 rounded-sm px-4 py-3">
              <Check size={15} className="text-accent mt-0.5 shrink-0" />
              <span className="text-sm text-foreground leading-snug">{t(`platform_pages.${key}`)}</span>
            </div>
          ))}
        </div>

        <div className="text-center border border-accent/30 rounded-sm p-8 bg-accent/5">
          <h2 className="font-serif text-2xl font-bold text-foreground mb-3">
            {t("platform_pages.product_cta_title")}
          </h2>
          <p className="text-muted-foreground text-sm mb-6">
            {t("platform_pages.product_cta_desc")}
          </p>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 rounded-sm bg-accent px-7 py-3 text-sm font-medium text-accent-foreground hover:bg-accent/90 transition-colors"
          >
            {t("landing.register_btn")}
          </Link>
        </div>

        <div className="mt-12 flex flex-wrap gap-4 text-sm">
          <Link to="/platform/impressum" className="text-accent hover:underline">{t("platform_legal.impressum_link")}</Link>
          <Link to="/platform/datenschutz" className="text-accent hover:underline">{t("platform_legal.privacy_link")}</Link>
          <Link to="/platform/agb" className="text-accent hover:underline">{t("platform_legal.agb_link")}</Link>
          <Link to="/" className="text-muted-foreground hover:text-foreground">{t("platform_legal.back")}</Link>
        </div>
      </main>
    </div>
  );
}
