import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";

const Impressum = () => {
  const { t } = useTranslation();
  const s = useRestaurantSettings();

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="section-padding">
        <div className="container mx-auto max-w-3xl px-4 sm:px-6">
          <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">{t("legal.label")}</p>
          <h1 className="font-serif text-4xl md:text-6xl font-bold mb-8">{t("legal.imprint_title")}</h1>

          <div className="space-y-8 text-sm md:text-base leading-7 text-muted-foreground">
            <div>
              <h2 className="text-foreground font-semibold mb-2">{t("legal.tmg")}</h2>
              <p>Restaurant {s.name}</p>
              <p>{s.companyName}</p>
              <p>{s.legalStreet}</p>
              <p>{s.legalCity}</p>
            </div>

            <div>
              <h2 className="text-foreground font-semibold mb-2">{t("legal.contact_title")}</h2>
              <p>{t("legal.phone")}: {s.legalPhone}</p>
              <p>{t("legal.email")}: {s.legalEmail}</p>
              <p>{t("legal.manager")}: {s.geschaeftsfuehrer}</p>
              <p>{s.hrNummer}</p>
              <p>{t("admin.settings_tax_label")}: {s.steuernummer}</p>
              <p>{t("admin.settings_vat_label")}: {s.ustId}</p>
            </div>

            <div>
              <h2 className="text-foreground font-semibold mb-2">{t("legal.dispute")}</h2>
              <p>
                {t("legal.dispute_text")}{" "}
                <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                  www.ec.europa.eu/consumers/odr
                </a>{" "}
                {t("legal.dispute_text2")} {s.legalEmail}. {t("legal.dispute_text3")}
              </p>
            </div>
          </div>

          <div className="mt-10">
            <Link to="/" className="text-accent hover:underline">{t("legal.home")}</Link>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Impressum;
