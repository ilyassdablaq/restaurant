import "./CareerSection.css";
import { restaurantConfig } from "@/config/restaurant";

const { contact, name } = restaurantConfig;

const CareerSection = () => {
  return (
    <section id="karriere" className="career section-padding" aria-labelledby="career-title">
      <div className="career__container container mx-auto">
        <header className="career__header" role="banner">
          <p className="career__eyebrow">Karriere bei {name}</p>
          <h2 id="career-title" className="career__title">Werde Teil unseres Teams</h2>
          <p className="career__subtitle">
            Wir suchen motivierte Menschen, die unsere Leidenschaft für gutes Essen und herzlichen Service teilen.
          </p>
        </header>

        <div className="career__grid" role="list" aria-label="Offene Stellen">
          <article className="career-card" role="listitem">
            <h3 className="career-card__title">Koch / Köchin (m/w/d)</h3>
            <p className="career-card__description">
              Erfahrener Koch mit Leidenschaft für authentische italienische Küche. Kenntnisse in Pasta fresca und
              Pizzabäckerei von Vorteil.
            </p>
            <ul className="career-card__meta" aria-label="Details zur Stelle Koch / Köchin">
              <li className="career-card__meta-item">
                <svg viewBox="0 0 24 24" className="career-card__icon" aria-hidden="true">
                  <path d="M3 7a2 2 0 0 1 2-2h4v4H3V7Zm6-2h6a2 2 0 0 1 2 2v2H9V5Zm8 0h2a2 2 0 0 1 2 2v2h-4V5ZM3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8Z" />
                </svg>
                <span>Arbeitsbereich: Küche</span>
              </li>
              <li className="career-card__meta-item">
                <svg viewBox="0 0 24 24" className="career-card__icon" aria-hidden="true">
                  <path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm1 5h-2v6l5 3 1-1.73-4-2.27V7Z" />
                </svg>
                <span>Arbeitszeit: Vollzeit</span>
              </li>
              <li className="career-card__meta-item">
                <svg viewBox="0 0 24 24" className="career-card__icon" aria-hidden="true">
                  <path d="M12 2a7 7 0 0 1 7 7c0 5.2-7 13-7 13S5 14.2 5 9a7 7 0 0 1 7-7Zm0 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
                </svg>
                <span>Standort: {contact.address.city}</span>
              </li>
            </ul>
            <a
              className="career-card__button"
              href={`mailto:${contact.email}?subject=Bewerbung%20als%20Koch`}
            >
              Jetzt bewerben
            </a>
          </article>

          <article className="career-card" role="listitem">
            <h3 className="career-card__title">Servicekraft (m/w/d)</h3>
            <p className="career-card__description">
              Freundliche und belastbare Persönlichkeit mit Erfahrung in der Gastronomie. Teamfähigkeit und
              gepflegtes Auftreten erforderlich.
            </p>
            <ul className="career-card__meta" aria-label="Details zur Stelle Servicekraft">
              <li className="career-card__meta-item">
                <svg viewBox="0 0 24 24" className="career-card__icon" aria-hidden="true">
                  <path d="M3 7a2 2 0 0 1 2-2h4v4H3V7Zm6-2h6a2 2 0 0 1 2 2v2H9V5Zm8 0h2a2 2 0 0 1 2 2v2h-4V5ZM3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8Z" />
                </svg>
                <span>Arbeitsbereich: Service</span>
              </li>
              <li className="career-card__meta-item">
                <svg viewBox="0 0 24 24" className="career-card__icon" aria-hidden="true">
                  <path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm1 5h-2v6l5 3 1-1.73-4-2.27V7Z" />
                </svg>
                <span>Arbeitszeit: Voll- oder Teilzeit</span>
              </li>
              <li className="career-card__meta-item">
                <svg viewBox="0 0 24 24" className="career-card__icon" aria-hidden="true">
                  <path d="M12 2a7 7 0 0 1 7 7c0 5.2-7 13-7 13S5 14.2 5 9a7 7 0 0 1 7-7Zm0 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
                </svg>
                <span>Standort: {contact.address.city}</span>
              </li>
            </ul>
            <a
              className="career-card__button"
              href={`mailto:${contact.email}?subject=Bewerbung%20als%20Servicekraft`}
            >
              Jetzt bewerben
            </a>
          </article>

          <article className="career-card" role="listitem">
            <h3 className="career-card__title">Aushilfe Service (m/w/d)</h3>
            <p className="career-card__description">
              Ideal für Studierende oder als Nebenjob. Flexible Arbeitszeiten am Wochenende und abends.
            </p>
            <ul className="career-card__meta" aria-label="Details zur Stelle Aushilfe Service">
              <li className="career-card__meta-item">
                <svg viewBox="0 0 24 24" className="career-card__icon" aria-hidden="true">
                  <path d="M3 7a2 2 0 0 1 2-2h4v4H3V7Zm6-2h6a2 2 0 0 1 2 2v2H9V5Zm8 0h2a2 2 0 0 1 2 2v2h-4V5ZM3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8Z" />
                </svg>
                <span>Arbeitsbereich: Service</span>
              </li>
              <li className="career-card__meta-item">
                <svg viewBox="0 0 24 24" className="career-card__icon" aria-hidden="true">
                  <path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm1 5h-2v6l5 3 1-1.73-4-2.27V7Z" />
                </svg>
                <span>Arbeitszeit: Minijob / Teilzeit</span>
              </li>
              <li className="career-card__meta-item">
                <svg viewBox="0 0 24 24" className="career-card__icon" aria-hidden="true">
                  <path d="M12 2a7 7 0 0 1 7 7c0 5.2-7 13-7 13S5 14.2 5 9a7 7 0 0 1 7-7Zm0 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
                </svg>
                <span>Standort: {contact.address.city}</span>
              </li>
            </ul>
            <a
              className="career-card__button"
              href={`mailto:${contact.email}?subject=Bewerbung%20als%20Aushilfe%20Service`}
            >
              Jetzt bewerben
            </a>
          </article>
        </div>
      </div>
    </section>
  );
};

export default CareerSection;
