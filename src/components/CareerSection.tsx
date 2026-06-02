import "./CareerSection.css";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings, DemoModeContext } from "@/hooks/useRestaurantSettings";
import { useCareerJobs } from "@/hooks/useCareerJobs";
import { useTranslations, getTranslation, type SupportedLang } from "@/hooks/useTranslations";
import { useContext } from "react";

function hexBrightness(hex: string): number {
  const h = (hex || "").replace("#", "");
  if (h.length < 6) return 200;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

const CareerSection = () => {
  const { t, i18n } = useTranslation();
  const s = useRestaurantSettings();
  const demo = useContext(DemoModeContext);
  const { jobs } = useCareerJobs();
  const { translations } = useTranslations();
  const lang = i18n.language.split("-")[0] as SupportedLang;
  const activeJobs = jobs.filter((j) => j.active);

  const darkTemplates = ["cafe", "bazaar", "asia"];
  const hasDarkBg = s.careerBgColor ? hexBrightness(s.careerBgColor) < 128 : darkTemplates.includes(s.template ?? "");
  const isDark = hasDarkBg;

  return (
    <section
      id="karriere"
      className="career section-padding"
      data-dark={isDark ? "true" : undefined}
      data-custom-text={s.careerTextColor ? "1" : undefined}
      style={{ ...(s.careerBgColor ? { background: s.careerBgColor } : {}), ...(s.careerTextColor ? { color: s.careerTextColor } : {}) }}
      aria-labelledby="career-title"
    >
      <div className="career__container container mx-auto">
        <header className="career__header" role="banner">
          <p className="career__eyebrow">{t("career.eyebrow")} {s.name}</p>
          <h2 id="career-title" className="career__title">{t("career.title")}</h2>
          <p className="career__subtitle">{t("career.subtitle")}</p>
        </header>

        {activeJobs.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">{t("career.no_jobs")}</p>
        ) : (
          <div className="career__grid" role="list" aria-label={t("career.title")}>
            {activeJobs.map((job) => {
              const jobId = String(job.id);
              const jobTitle = getTranslation(translations, "career_job", jobId, "title", lang) || job.title;
              const jobDesc  = getTranslation(translations, "career_job", jobId, "description", lang) || job.description;
              const jobArea  = getTranslation(translations, "career_job", jobId, "area", lang) || job.area;
              const jobHours = getTranslation(translations, "career_job", jobId, "hours", lang) || job.hours;
              return (
              <article key={job.id} className="career-card" role="listitem">
                <h3 className="career-card__title">{jobTitle}</h3>
                <p className="career-card__description">{jobDesc}</p>
                <ul className="career-card__meta" aria-label={`Details ${jobTitle}`}>
                  <li className="career-card__meta-item">
                    <svg viewBox="0 0 24 24" className="career-card__icon" aria-hidden="true">
                      <path d="M3 7a2 2 0 0 1 2-2h4v4H3V7Zm6-2h6a2 2 0 0 1 2 2v2H9V5Zm8 0h2a2 2 0 0 1 2 2v2h-4V5ZM3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8Z" />
                    </svg>
                    <span>{t("career.area")}: {jobArea}</span>
                  </li>
                  <li className="career-card__meta-item">
                    <svg viewBox="0 0 24 24" className="career-card__icon" aria-hidden="true">
                      <path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm1 5h-2v6l5 3 1-1.73-4-2.27V7Z" />
                    </svg>
                    <span>{t("career.hours")}: {jobHours}</span>
                  </li>
                  <li className="career-card__meta-item">
                    <svg viewBox="0 0 24 24" className="career-card__icon" aria-hidden="true">
                      <path d="M12 2a7 7 0 0 1 7 7c0 5.2-7 13-7 13S5 14.2 5 9a7 7 0 0 1 7-7Zm0 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
                    </svg>
                    <span>{t("career.location")}: {s.city}</span>
                  </li>
                </ul>
                {demo ? (
                  <span className="career-card__button" style={{ opacity: 0.45, cursor: "not-allowed" }}>
                    {t("career.apply")}
                  </span>
                ) : (
                  <a
                    className="career-card__button"
                    href={`mailto:${s.email}?subject=${encodeURIComponent(t("career.subject") + " " + jobTitle)}`}
                  >
                    {t("career.apply")}
                  </a>
                )}
              </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default CareerSection;
