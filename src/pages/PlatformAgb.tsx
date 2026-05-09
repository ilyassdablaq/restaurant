import { Link } from "react-router-dom";
import { ChefHat } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function PlatformAgb() {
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
          {t("platform_legal.label")}
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-foreground mb-4">
          {t("platform_legal.agb_title")}
        </h1>
        <p className="text-muted-foreground text-sm mb-10">{t("platform_legal.agb_last_updated")}: 01.05.2026</p>

        <div className="space-y-8 text-sm sm:text-base leading-7 text-muted-foreground">
          <div>
            <h2 className="text-foreground font-semibold mb-2">§ 1 {t("platform_legal.agb_s1_title")}</h2>
            <p>{t("platform_legal.agb_s1_text")}</p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">§ 2 {t("platform_legal.agb_s2_title")}</h2>
            <p>{t("platform_legal.agb_s2_text")}</p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">§ 3 {t("platform_legal.agb_s3_title")}</h2>
            <p>{t("platform_legal.agb_s3_text")}</p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">§ 4 {t("platform_legal.agb_s4_title")}</h2>
            <p className="mb-3">{t("platform_legal.agb_s4_text")}</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>{t("platform_legal.agb_s4_1")}</li>
              <li>{t("platform_legal.agb_s4_2")}</li>
              <li>{t("platform_legal.agb_s4_3")}</li>
            </ul>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">§ 5 {t("platform_legal.agb_s5_title")}</h2>
            <p>{t("platform_legal.agb_s5_text")}</p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">§ 6 {t("platform_legal.agb_s6_title")}</h2>
            <p>{t("platform_legal.agb_s6_text")}</p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">§ 7 {t("platform_legal.agb_s7_title")}</h2>
            <p>{t("platform_legal.agb_s7_text")}</p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">§ 8 {t("platform_legal.agb_s8_title")}</h2>
            <p>{t("platform_legal.agb_s8_text")}</p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">§ 9 {t("platform_legal.agb_s9_title")}</h2>
            <p>{t("platform_legal.agb_s9_text")}</p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">§ 10 {t("platform_legal.agb_s10_title")}</h2>
            <p>{t("platform_legal.agb_s10_text")}</p>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap gap-4 text-sm">
          <Link to="/platform/impressum" className="text-accent hover:underline">{t("platform_legal.impressum_link")}</Link>
          <Link to="/platform/datenschutz" className="text-accent hover:underline">{t("platform_legal.privacy_link")}</Link>
          <Link to="/" className="text-muted-foreground hover:text-foreground">{t("platform_legal.back")}</Link>
        </div>
      </main>
    </div>
  );
}
