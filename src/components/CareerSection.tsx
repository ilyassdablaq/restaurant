import "./CareerSection.css";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { useCareerJobs } from "@/hooks/useCareerJobs";

const CareerSection = () => {
  const s = useRestaurantSettings();
  const jobs = useCareerJobs();
  const activeJobs = jobs.filter((j) => j.active);

  return (
    <section id="karriere" className="career section-padding" aria-labelledby="career-title">
      <div className="career__container container mx-auto">
        <header className="career__header" role="banner">
          <p className="career__eyebrow">Karriere bei {s.name}</p>
          <h2 id="career-title" className="career__title">Werde Teil unseres Teams</h2>
          <p className="career__subtitle">
            Wir suchen motivierte Menschen, die unsere Leidenschaft für gutes Essen und herzlichen Service teilen.
          </p>
        </header>

        {activeJobs.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">Aktuell keine offenen Stellen.</p>
        ) : (
          <div className="career__grid" role="list" aria-label="Offene Stellen">
            {activeJobs.map((job) => (
              <article key={job.id} className="career-card" role="listitem">
                <h3 className="career-card__title">{job.title}</h3>
                <p className="career-card__description">{job.description}</p>
                <ul className="career-card__meta" aria-label={`Details ${job.title}`}>
                  <li className="career-card__meta-item">
                    <svg viewBox="0 0 24 24" className="career-card__icon" aria-hidden="true">
                      <path d="M3 7a2 2 0 0 1 2-2h4v4H3V7Zm6-2h6a2 2 0 0 1 2 2v2H9V5Zm8 0h2a2 2 0 0 1 2 2v2h-4V5ZM3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8Z" />
                    </svg>
                    <span>Arbeitsbereich: {job.area}</span>
                  </li>
                  <li className="career-card__meta-item">
                    <svg viewBox="0 0 24 24" className="career-card__icon" aria-hidden="true">
                      <path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm1 5h-2v6l5 3 1-1.73-4-2.27V7Z" />
                    </svg>
                    <span>Arbeitszeit: {job.hours}</span>
                  </li>
                  <li className="career-card__meta-item">
                    <svg viewBox="0 0 24 24" className="career-card__icon" aria-hidden="true">
                      <path d="M12 2a7 7 0 0 1 7 7c0 5.2-7 13-7 13S5 14.2 5 9a7 7 0 0 1 7-7Zm0 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
                    </svg>
                    <span>Standort: {s.city}</span>
                  </li>
                </ul>
                <a
                  className="career-card__button"
                  href={`mailto:${s.email}?subject=Bewerbung%20als%20${encodeURIComponent(job.title)}`}
                >
                  Jetzt bewerben
                </a>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default CareerSection;
