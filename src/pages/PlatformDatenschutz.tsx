import { Link } from "react-router-dom";
import { ChefHat } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function PlatformDatenschutz() {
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
          {t("platform_legal.privacy_title")}
        </h1>
        <p className="text-muted-foreground leading-7 mb-10">{t("platform_legal.privacy_intro")}</p>

        <div className="space-y-8 text-sm sm:text-base leading-7 text-muted-foreground">
          <div>
            <h2 className="text-foreground font-semibold mb-2">{t("platform_legal.p_responsible_title")}</h2>
            <p>RestaurantOS UG (haftungsbeschränkt)</p>
            <p>E-Mail: <a href="mailto:ilyassjesuis@gmail.com" className="text-accent hover:underline">ilyassjesuis@gmail.com</a></p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">{t("platform_legal.p_data_title")}</h2>
            <p className="mb-3">{t("platform_legal.p_data_intro")}</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>{t("platform_legal.p_data_1")}</li>
              <li>{t("platform_legal.p_data_2")}</li>
              <li>{t("platform_legal.p_data_3")}</li>
              <li>{t("platform_legal.p_data_4")}</li>
            </ul>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">{t("platform_legal.p_hosting_title")}</h2>
            <p>{t("platform_legal.p_hosting_text")}</p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">{t("platform_legal.p_supabase_title")}</h2>
            <p>{t("platform_legal.p_supabase_text")}</p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">{t("platform_legal.p_cookies_title")}</h2>
            <p>{t("platform_legal.p_cookies_text")}</p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">{t("platform_legal.p_rights_title")}</h2>
            <p className="mb-3">{t("platform_legal.p_rights_intro")}</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>{t("platform_legal.p_rights_1")}</li>
              <li>{t("platform_legal.p_rights_2")}</li>
              <li>{t("platform_legal.p_rights_3")}</li>
              <li>{t("platform_legal.p_rights_4")}</li>
              <li>{t("platform_legal.p_rights_5")}</li>
            </ul>
            <p className="mt-3">
              {t("platform_legal.p_rights_contact")}{" "}
              <a href="mailto:ilyassjesuis@gmail.com" className="text-accent hover:underline">ilyassjesuis@gmail.com</a>
            </p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">{t("platform_legal.p_retention_title")}</h2>
            <p>{t("platform_legal.p_retention_text")}</p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">{t("platform_legal.p_supervisory_title")}</h2>
            <p>{t("platform_legal.p_supervisory_text")}</p>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap gap-4 text-sm">
          <Link to="/platform/impressum" className="text-accent hover:underline">{t("platform_legal.impressum_link")}</Link>
          <Link to="/platform/agb" className="text-accent hover:underline">{t("platform_legal.agb_link")}</Link>
          <Link to="/" className="text-muted-foreground hover:text-foreground">{t("platform_legal.back")}</Link>
        </div>
      </main>
    </div>
  );
}
