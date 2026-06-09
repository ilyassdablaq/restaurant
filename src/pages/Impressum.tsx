import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings, getDemoSettings } from "@/hooks/useRestaurantSettings";
import { useTenant } from "@/hooks/useTenant";
import { useLegalPageTheme } from "@/hooks/useLegalPageTheme";
import Seo from "@/components/Seo";
import { breadcrumbJsonLd } from "@/lib/seo";

const Impressum = () => {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const isDemo = params.get("demo") === "true";
  const template = params.get("template") ?? undefined;
  const realSettings = useRestaurantSettings();
  const tenant = useTenant();
  // In demo mode show generic placeholder legal data, never the cached real
  // tenant. The home link must also return to the demo template, not the
  // owner's real restaurant.
  const s = isDemo ? getDemoSettings(template) : realSettings;
  useLegalPageTheme(s.impressumBgColor || s.bgColor, s.accentColor, s.impressumTextColor);
  const homeHref = isDemo
    ? `/?demo=true${template ? `&template=${encodeURIComponent(template)}` : ""}`
    : tenant?.slug ? `/?r=${tenant.slug}` : "/";

  return (
    <main className="min-h-screen bg-background text-foreground">
      <Seo
        title={`${t("legal.imprint_title")} – Restaurant ${s.name}`}
        description={`Impressum & rechtliche Angaben gemäß § 5 TMG für Restaurant ${s.name} in ${s.legalCity}.`}
        path="/impressum"
        jsonLd={breadcrumbJsonLd([
          { name: t("legal.home"), path: "/" },
          { name: t("legal.imprint_title"), path: "/impressum" },
        ])}
      />
      <section className="section-padding">
        <div className="container mx-auto max-w-3xl px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted-foreground">
            <ol className="flex flex-wrap items-center gap-2">
              <li><Link to={homeHref} className="hover:text-accent">{t("legal.home")}</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-foreground">{t("legal.imprint_title")}</li>
            </ol>
          </nav>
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
              {s.legalPhone && <p>{t("legal.phone")}: {s.legalPhone}</p>}
              {s.legalEmail && <p>{t("legal.email")}: {s.legalEmail}</p>}
              {s.geschaeftsfuehrer && <p>{t("legal.manager")}: {s.geschaeftsfuehrer}</p>}
              {s.hrNummer && <p>{s.hrNummer}</p>}
              {s.steuernummer && <p>{t("admin.settings_tax_label")}: {s.steuernummer}</p>}
              {s.ustId && <p>{t("admin.settings_vat_label")}: {s.ustId}</p>}
            </div>

            <div>
              <h2 className="text-foreground font-semibold mb-2">{t("legal.dispute")}</h2>
              <p>
                {t("legal.dispute_text")}{" "}
                <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                  www.ec.europa.eu/consumers/odr
                </a>{" "}
                {t("legal.dispute_text2")}{s.legalEmail ? ` ${s.legalEmail}.` : "."} {t("legal.dispute_text3")}
              </p>
            </div>
          </div>

          <div className="mt-10">
            <Link to={homeHref} className="text-accent hover:underline">{t("legal.home")}</Link>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Impressum;
