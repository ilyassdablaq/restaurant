import { Link } from "react-router-dom";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";

const Impressum = () => {
  const s = useRestaurantSettings();

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="section-padding">
        <div className="container mx-auto max-w-3xl px-4 sm:px-6">
          <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">Rechtliches</p>
          <h1 className="font-serif text-4xl md:text-6xl font-bold mb-8">Impressum</h1>

          <div className="space-y-8 text-sm md:text-base leading-7 text-muted-foreground">
            <div>
              <h2 className="text-foreground font-semibold mb-2">Angaben gemäß § 5 TMG</h2>
              <p>Restaurant {s.name}</p>
              <p>{s.companyName}</p>
              <p>{s.legalStreet}</p>
              <p>{s.legalCity}</p>
            </div>

            <div>
              <h2 className="text-foreground font-semibold mb-2">Kontakt</h2>
              <p>Telefon: {s.legalPhone}</p>
              <p>E-Mail: {s.legalEmail}</p>
              <p>Geschäftsführer/in: {s.geschaeftsfuehrer}</p>
              <p>{s.hrNummer}</p>
              <p>Steuernummer: {s.steuernummer}</p>
              <p>USt-ID: {s.ustId}</p>
            </div>

            <div>
              <h2 className="text-foreground font-semibold mb-2">Streitschlichtung</h2>
              <p>
                Die Europäische Kommission stellt eine Plattform für die außergerichtliche
                Online-Streitbeilegung (OS-Plattform) bereit, die unter{" "}
                <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                  www.ec.europa.eu/consumers/odr
                </a>{" "}
                aufrufbar ist. Unsere E-Mail-Adresse lautet {s.legalEmail}. Wir nehmen am
                Streitschlichtungsverfahren teil.
              </p>
            </div>
          </div>

          <div className="mt-10">
            <Link to="/" className="text-accent hover:underline">Zur Startseite</Link>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Impressum;
