import { Link } from "react-router-dom";
import { ChefHat, Check, X, MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function PlatformPricing() {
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

      <main className="container mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16">
        <div className="text-center mb-12">
          <p className="text-accent text-xs uppercase tracking-[0.2em] font-medium mb-3">
            {t("platform_pages.pricing_eyebrow")}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-foreground mb-4">
            {t("platform_pages.pricing_title")}
          </h1>
          <p className="text-muted-foreground leading-7 max-w-xl mx-auto">
            {t("platform_pages.pricing_intro")}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-14">
          {/* Free */}
          <div className="border border-border rounded-sm p-6 sm:p-8 bg-warm-cream">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              {t("platform_pages.pricing_plan1_name")}
            </p>
            <p className="font-serif text-4xl font-bold text-foreground mb-1">
              {t("platform_pages.pricing_plan1_price")}
            </p>
            <p className="text-sm text-muted-foreground mb-6">{t("platform_pages.pricing_per_month")}</p>
            <ul className="space-y-2 text-sm mb-8">
              {(["1", "2", "3", "4"] as const).map((n) => (
                <li key={n} className="flex items-start gap-2 text-muted-foreground">
                  <Check size={14} className="text-accent mt-0.5 shrink-0" />
                  {t(`platform_pages.pricing_plan1_f${n}`)}
                </li>
              ))}
              <li className="flex items-start gap-2 text-muted-foreground/60">
                <X size={14} className="text-destructive mt-0.5 shrink-0" />
                {t("platform_pages.pricing_plan1_no_domain")}
              </li>
              <li className="flex items-start gap-2 text-muted-foreground/60">
                <X size={14} className="text-destructive mt-0.5 shrink-0" />
                {t("platform_pages.pricing_plan1_trial")}
              </li>
            </ul>
            <Link
              to="/register"
              className="block text-center rounded-sm border border-border px-5 py-2.5 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
            >
              {t("platform_pages.pricing_free_cta")}
            </Link>
          </div>

          {/* Pro */}
          <div className="border-2 border-accent rounded-sm p-6 sm:p-8 bg-warm-cream relative">
            <span className="absolute -top-3 left-6 bg-accent text-accent-foreground text-xs font-semibold px-3 py-1 rounded-sm">
              {t("platform_pages.pricing_popular")}
            </span>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              {t("platform_pages.pricing_plan2_name")}
            </p>
            <p className="font-serif text-4xl font-bold text-foreground mb-1">
              {t("platform_pages.pricing_plan2_price")}
            </p>
            <p className="text-sm text-muted-foreground mb-6">{t("platform_pages.pricing_per_month")}</p>
            <ul className="space-y-2 text-sm text-muted-foreground mb-8">
              {(["1", "2", "3", "4", "5"] as const).map((n) => (
                <li key={n} className="flex items-start gap-2">
                  <Check size={14} className="text-accent mt-0.5 shrink-0" />
                  {t(`platform_pages.pricing_plan2_f${n}`)}
                </li>
              ))}
            </ul>
            <a
              href={`mailto:ilyassdablaq@outlook.de?subject=${encodeURIComponent(t("landing.support_subject"))}`}
              className="block text-center rounded-sm bg-accent px-5 py-2.5 text-sm font-medium text-accent-foreground hover:bg-accent/90 transition-colors"
            >
              {t("platform_pages.pricing_cta")}
            </a>
          </div>
        </div>

        <div className="text-center border border-border/50 rounded-sm p-6 sm:p-8 bg-secondary/30">
          <p className="font-semibold text-foreground mb-2">{t("platform_pages.pricing_custom_title")}</p>
          <p className="text-sm text-muted-foreground mb-4">{t("platform_pages.pricing_custom_text")}</p>
          <a
            href={`mailto:ilyassdablaq@outlook.de?subject=${encodeURIComponent(t("landing.support_subject"))}`}
            className="inline-flex items-center gap-2 text-sm font-medium text-accent hover:underline"
          >
            <MessageCircle size={14} />
            {t("landing.support_btn")}
          </a>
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
