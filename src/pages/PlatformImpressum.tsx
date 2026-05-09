import { Link } from "react-router-dom";
import { ChefHat } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function PlatformImpressum() {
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
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-foreground mb-10">
          {t("platform_legal.impressum_title")}
        </h1>

        <div className="space-y-8 text-sm sm:text-base leading-7 text-muted-foreground">
          <div>
            <h2 className="text-foreground font-semibold mb-2">{t("platform_legal.provider_title")}</h2>
            <p className="text-foreground font-medium">RestaurantOS UG (haftungsbeschränkt)</p>
            <p>{t("platform_legal.provider_desc")}</p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">{t("platform_legal.address_title")}</h2>
            <p>RestaurantOS UG (haftungsbeschränkt)</p>
            <p>[Straße und Hausnummer]</p>
            <p>[PLZ] [Stadt], Deutschland</p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">{t("platform_legal.contact_title")}</h2>
            <p>E-Mail: <a href="mailto:ilyassjesuis@gmail.com" className="text-accent hover:underline">ilyassjesuis@gmail.com</a></p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">{t("platform_legal.register_title")}</h2>
            <p>{t("platform_legal.register_court")}: [Amtsgericht Stadt]</p>
            <p>{t("platform_legal.register_number")}: HRB [Nummer]</p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">{t("platform_legal.vat_title")}</h2>
            <p>{t("platform_legal.vat_id")}: DE[Nummer]</p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">{t("platform_legal.ceo_title")}</h2>
            <p>Ilyass Dablaq</p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">{t("platform_legal.dispute_title")}</h2>
            <p>
              {t("platform_legal.dispute_text")}{" "}
              <a
                href="https://ec.europa.eu/consumers/odr"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                https://ec.europa.eu/consumers/odr
              </a>
              . {t("platform_legal.dispute_text2")}
            </p>
          </div>

          <div>
            <h2 className="text-foreground font-semibold mb-2">{t("platform_legal.liability_title")}</h2>
            <p>{t("platform_legal.liability_text")}</p>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap gap-4 text-sm">
          <Link to="/platform/datenschutz" className="text-accent hover:underline">{t("platform_legal.privacy_link")}</Link>
          <Link to="/platform/agb" className="text-accent hover:underline">{t("platform_legal.agb_link")}</Link>
          <Link to="/" className="text-muted-foreground hover:text-foreground">{t("platform_legal.back")}</Link>
        </div>
      </main>
    </div>
  );
}
