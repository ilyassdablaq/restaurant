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
              <p>Farina Gelsenkirchen</p>
              <p>Crangerstr. 188</p>
              <p>45891 Gelsenkirchen</p>
            </div>

            <div>
              <h2 className="text-foreground font-semibold mb-2">Kontakt</h2>
              <p>Telefon: 020993896400</p>
              <p>E-Mail: info@gelsenkirchen-farina.de</p>
            </div>

            <div>
              <h2 className="text-foreground font-semibold mb-2">Hinweis</h2>
              <p>
                Weitere gesetzlich erforderliche Angaben wie Vertretungsberechtigte, Registereintrag oder Umsatzsteuer-ID
                können hier bei Bedarf ergänzt werden.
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
