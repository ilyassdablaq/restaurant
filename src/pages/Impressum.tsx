import { Link } from "react-router-dom";
import { restaurantConfig } from "@/config/restaurant";

const { legal, name } = restaurantConfig;

const Impressum = () => {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="section-padding">
        <div className="container mx-auto max-w-3xl px-4 sm:px-6">
          <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">Rechtliches</p>
          <h1 className="font-serif text-4xl md:text-6xl font-bold mb-8">Impressum</h1>

          <div className="space-y-8 text-sm md:text-base leading-7 text-muted-foreground">
            <div>
              <h2 className="text-foreground font-semibold mb-2">Angaben gemäß § 5 TMG</h2>
              <p>Restaurant {name}</p>
              <p>{legal.companyName}</p>
              <p>{legal.street}</p>
              <p>{legal.city}</p>
            </div>

            <div>
              <h2 className="text-foreground font-semibold mb-2">Kontakt</h2>
              <p>Telefon: {legal.phone}</p>
              <p>E-Mail: {legal.email}</p>
              <p>Geschäftsführer/in: {legal.geschaeftsfuehrer}</p>
              <p>{legal.hrNummer}</p>
              <p>Steuernummer: {legal.steuernummer}</p>
              <p>USt-ID: {legal.ustId}</p>
            </div>

            <div>
              <h2 className="text-foreground font-semibold mb-2">Streitschlichtung</h2>
              <p>
                Die Europäische Kommission stellt eine Plattform für die außergerichtliche
                Online-Streitbeilegung (OS-Plattform) bereit, die unter{" "}
                <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                  www.ec.europa.eu/consumers/odr
                </a>{" "}
                aufrufbar ist. Unsere E-Mail-Adresse lautet {legal.email}. Wir nehmen am
                Streitschlichtungsverfahren teil.
              </p>
            </div>
          </div>

          <div className="mt-10">
            <Link to="/" className="text-accent hover:underline">
              Zur Startseite
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Impressum;
