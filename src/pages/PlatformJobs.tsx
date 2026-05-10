import { Link } from "react-router-dom";
import { ChefHat, MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function PlatformJobs() {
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
          {t("platform_pages.jobs_eyebrow")}
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-foreground mb-4">
          {t("platform_pages.jobs_title")}
        </h1>
        <p className="text-muted-foreground leading-7 mb-10">{t("platform_pages.jobs_intro")}</p>

        <div className="space-y-6 mb-12">
          <div className="border border-border/50 rounded-sm p-5 sm:p-6 hover:border-accent/40 transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
              <h2 className="font-serif text-lg font-semibold text-foreground">
                {t("platform_pages.jobs_role1_title")}
              </h2>
              <span className="text-xs bg-secondary text-muted-foreground px-3 py-1 rounded-sm self-start sm:self-auto">
                {t("platform_pages.jobs_role1_type")}
              </span>
            </div>
            <p className="text-sm text-muted-foreground leading-6 mb-4">
              {t("platform_pages.jobs_role1_desc")}
            </p>
            <a
              href={`mailto:ilyassjesuis@gmail.com?subject=${encodeURIComponent(t("platform_pages.jobs_apply_subject_1"))}`}
              className="inline-flex items-center gap-2 text-sm font-medium text-accent hover:underline"
            >
              <MessageCircle size={13} />
              {t("platform_pages.jobs_apply_btn")}
            </a>
          </div>

          <div className="border border-border/50 rounded-sm p-5 sm:p-6 hover:border-accent/40 transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
              <h2 className="font-serif text-lg font-semibold text-foreground">
                {t("platform_pages.jobs_role2_title")}
              </h2>
              <span className="text-xs bg-secondary text-muted-foreground px-3 py-1 rounded-sm self-start sm:self-auto">
                {t("platform_pages.jobs_role2_type")}
              </span>
            </div>
            <p className="text-sm text-muted-foreground leading-6 mb-4">
              {t("platform_pages.jobs_role2_desc")}
            </p>
            <a
              href={`mailto:ilyassjesuis@gmail.com?subject=${encodeURIComponent(t("platform_pages.jobs_apply_subject_2"))}`}
              className="inline-flex items-center gap-2 text-sm font-medium text-accent hover:underline"
            >
              <MessageCircle size={13} />
              {t("platform_pages.jobs_apply_btn")}
            </a>
          </div>
        </div>

        <div className="border border-border/50 rounded-sm p-5 sm:p-6 bg-secondary/30 text-sm text-muted-foreground">
          <p className="font-semibold text-foreground mb-1">{t("platform_pages.jobs_spontaneous_title")}</p>
          <p className="mb-3">{t("platform_pages.jobs_spontaneous_text")}</p>
          <a
            href={`mailto:ilyassjesuis@gmail.com?subject=${encodeURIComponent(t("platform_pages.jobs_spontaneous_subject"))}`}
            className="inline-flex items-center gap-2 font-medium text-accent hover:underline"
          >
            <MessageCircle size={13} />
            ilyassjesuis@gmail.com
          </a>
        </div>

        <div className="mt-12 flex flex-wrap gap-4 text-sm">
          <Link to="/platform/about" className="text-accent hover:underline">{t("platform_pages.about_title")}</Link>
          <Link to="/platform/impressum" className="text-accent hover:underline">{t("platform_legal.impressum_link")}</Link>
          <Link to="/" className="text-muted-foreground hover:text-foreground">{t("platform_legal.back")}</Link>
        </div>
      </main>
    </div>
  );
}
