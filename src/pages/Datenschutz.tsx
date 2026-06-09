import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings, getDemoSettings } from "@/hooks/useRestaurantSettings";
import { useTenant } from "@/hooks/useTenant";
import { useTenantSearch } from "@/lib/tenantLinks";
import { useLegalPageTheme } from "@/hooks/useLegalPageTheme";
import Seo from "@/components/Seo";
import { breadcrumbJsonLd } from "@/lib/seo";

const Datenschutz = () => {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const isDemo = params.get("demo") === "true";
  const template = params.get("template") ?? undefined;
  const realSettings = useRestaurantSettings();
  const tenant = useTenant();
  // In demo mode use placeholder data and return to the demo template, never the
  // owner's real restaurant or the platform landing page (RootRoute keys off ?r=).
  const s = isDemo ? getDemoSettings(template) : realSettings;
  useLegalPageTheme(s.datenschutzBgColor || s.bgColor, s.accentColor, s.datenschutzTextColor);
  const q = useTenantSearch();
  const homeHref = isDemo
    ? `/?demo=true${template ? `&template=${encodeURIComponent(template)}` : ""}`
    : tenant?.slug ? `/?r=${tenant.slug}` : "/";

  return (
    <main className="min-h-screen bg-background text-foreground">
      <Seo
        title={`${t("legal.privacy_title")} – Restaurant ${s.name}`}
        description={`Datenschutzerklärung gemäß DSGVO für Restaurant ${s.name} in ${s.legalCity}. Informationen zu Datenverarbeitung, Cookies, Google Maps und Ihren Rechten.`}
        path="/datenschutz"
        jsonLd={breadcrumbJsonLd([
          { name: t("legal.home"), path: "/" },
          { name: t("legal.privacy_title"), path: "/datenschutz" },
        ])}
      />
      <section className="section-padding">
        <div className="container mx-auto max-w-3xl px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted-foreground">
            <ol className="flex flex-wrap items-center gap-2">
              <li><Link to={homeHref} className="hover:text-accent">{t("legal.home")}</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-foreground">{t("legal.privacy_title")}</li>
            </ol>
          </nav>
          <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">{t("legal.label")}</p>
          <h1 className="font-serif text-4xl md:text-6xl font-bold mb-4">{t("legal.privacy_title")}</h1>
          <p className="text-muted-foreground leading-7 mb-8">{t("legal.privacy_intro")}</p>

          <div className="rounded-sm border border-border/50 bg-secondary/20 p-5 mb-8">
            <h2 className="text-foreground font-semibold mb-3">{t("legal.toc")}</h2>
            <ul className="grid gap-2 text-sm text-muted-foreground">
              <li><a href="#verantwortlich" className="hover:text-accent transition-colors">{t("legal.s1")}</a></li>
              <li><a href="#daten"          className="hover:text-accent transition-colors">{t("legal.s2")}</a></li>
              <li><a href="#zwecke"         className="hover:text-accent transition-colors">{t("legal.s3")}</a></li>
              <li><a href="#cookies"        className="hover:text-accent transition-colors">{t("legal.s4")}</a></li>
              <li><a href="#maps"           className="hover:text-accent transition-colors">{t("legal.s5")}</a></li>
              <li><a href="#rechte"         className="hover:text-accent transition-colors">{t("legal.s6")}</a></li>
              <li><a href="#speicherung"    className="hover:text-accent transition-colors">{t("legal.s7")}</a></li>
              <li><a href="#kontakt"        className="hover:text-accent transition-colors">{t("legal.s8")}</a></li>
            </ul>
          </div>

          <div className="space-y-10 text-sm md:text-base leading-7 text-muted-foreground">
            <section id="verantwortlich">
              <h2 className="text-foreground font-semibold text-xl mb-3">{t("legal.s1")}</h2>
              <p>Restaurant {s.name}</p>
              <p>{s.legalStreet}, {s.legalCity}</p>
              <p>{t("legal.email")}: {s.legalEmail}</p>
              <p>{t("legal.phone")}: {s.legalPhone}</p>
            </section>

            <section id="daten">
              <h2 className="text-foreground font-semibold text-xl mb-3">{t("legal.s2")}</h2>
              <p className="mb-3">{t("legal.s2_intro")}</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>{t("legal.s2_1")}</li>
                <li>{t("legal.s2_2")}</li>
                <li>{t("legal.s2_3")}</li>
                <li>{t("legal.s2_4")}</li>
                <li>{t("legal.s2_5")}</li>
              </ul>
            </section>

            <section id="zwecke">
              <h2 className="text-foreground font-semibold text-xl mb-3">{t("legal.s3")}</h2>
              <p className="mb-3">{t("legal.s3_intro")}</p>
              <ul className="list-disc pl-5 space-y-1 mb-3">
                <li>{t("legal.s3_1")}</li>
                <li>{t("legal.s3_2")}</li>
                <li>{t("legal.s3_3")}</li>
              </ul>
              <p>{t("legal.s3_legal")}</p>
            </section>

            <section id="cookies">
              <h2 className="text-foreground font-semibold text-xl mb-3">{t("legal.s4")}</h2>
              <p>{t("legal.s4_text")}</p>
            </section>

            <section id="maps">
              <h2 className="text-foreground font-semibold text-xl mb-3">{t("legal.s5")}</h2>
              <p>
                {t("legal.s5_text")}{" "}
                <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                  {t("legal.s5_link")}
                </a>.
              </p>
            </section>

            <section id="rechte">
              <h2 className="text-foreground font-semibold text-xl mb-3">{t("legal.s6")}</h2>
              <p className="mb-3">{t("legal.s6_intro")}</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>{t("legal.s6_1")}</li>
                <li>{t("legal.s6_2")}</li>
                <li>{t("legal.s6_3")}</li>
                <li>{t("legal.s6_4")}</li>
                <li>{t("legal.s6_5")}</li>
                <li>{t("legal.s6_6")}</li>
                <li>{t("legal.s6_7")}</li>
                <li>{t("legal.s6_8")}</li>
              </ul>
            </section>

            <section id="speicherung">
              <h2 className="text-foreground font-semibold text-xl mb-3">{t("legal.s7")}</h2>
              <p>{t("legal.s7_text")}</p>
            </section>

            <section id="kontakt">
              <h2 className="text-foreground font-semibold text-xl mb-3">{t("legal.s8")}</h2>
              <p>
                {t("legal.s8_text")}{" "}
                <a href={`mailto:${s.legalEmail}`} className="text-accent hover:underline">{s.legalEmail}</a>
              </p>
            </section>
          </div>

          <div className="mt-10 flex items-center gap-6">
            <Link to={`/impressum${q}`} className="text-accent hover:underline">{t("legal.to_imprint")}</Link>
            <Link to={homeHref} className="text-accent hover:underline">{t("legal.home")}</Link>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Datenschutz;
