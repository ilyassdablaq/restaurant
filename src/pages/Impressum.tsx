import { Link } from "react-router-dom";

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
              <p>Restaurant Farina </p>
              <p> A + M Gastronomie UG & Co.KG</p>
              <p>Crangerstr. 188</p>
              <p>45891 Gelsenkirchen</p>
            </div>

            <div>
              <h2 className="text-foreground font-semibold mb-2">Kontakt</h2>
              <p>Telefon: 020993896400</p>
              <p>E-Mail: info@gelsenkirchen-farina.de</p>
              <p>Geschäftsführerin: Athanasia Tzintala</p>
               <p>HRA 5062</p>
                <p>Steuernummer: 381/5805/0613</p>
                <p>USt-ID: DE290688805</p>
            </div>

            <div>
              <h2 className="text-foreground font-semibold mb-2">Hinweis</h2>
              <p>Die Europäische Kommission stellt eine Plattform für die außergerichtliche Online-Streitbeilegung (OS-Plattform) bereit, die unter www.ec.europa.eu/consumers/odr aufrufbar ist. Unsere E-Mail-Adresse lautet info@gelsenkirchen-farina.de. Wir nehmen am Streitschlichtungsverfahren teil. Eine Liste mit den Kontaktdaten der anerkannten Streitschlichtungsstellen finden Sie unter https://ec.europa.eu/consumers/odr/main/index.cfm?event=main.adr.show.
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
