import { Link } from "react-router-dom";
import { restaurantConfig } from "@/config/restaurant";

const { legal, name } = restaurantConfig;

const Datenschutz = () => {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="section-padding">
        <div className="container mx-auto max-w-3xl px-4 sm:px-6">
          <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">Rechtliches</p>
          <h1 className="font-serif text-4xl md:text-6xl font-bold mb-4">Datenschutzerklärung</h1>
          <p className="text-muted-foreground leading-7 mb-8">
            Der Schutz Ihrer personenbezogenen Daten ist uns wichtig. Nachfolgend informieren wir Sie über Art, Umfang
            und Zweck der Verarbeitung personenbezogener Daten auf dieser Website.
          </p>

          <div className="rounded-sm border border-border/50 bg-secondary/20 p-5 mb-8">
            <h2 className="text-foreground font-semibold mb-3">Inhaltsübersicht</h2>
            <ul className="grid gap-2 text-sm text-muted-foreground">
              <li><a href="#verantwortlich" className="hover:text-accent transition-colors">1. Verantwortliche Stelle</a></li>
              <li><a href="#daten" className="hover:text-accent transition-colors">2. Welche Daten wir verarbeiten</a></li>
              <li><a href="#zwecke" className="hover:text-accent transition-colors">3. Zwecke und Rechtsgrundlagen</a></li>
              <li><a href="#cookies" className="hover:text-accent transition-colors">4. Cookies</a></li>
              <li><a href="#maps" className="hover:text-accent transition-colors">5. Google Maps</a></li>
              <li><a href="#rechte" className="hover:text-accent transition-colors">6. Ihre Rechte</a></li>
              <li><a href="#speicherung" className="hover:text-accent transition-colors">7. Speicherdauer</a></li>
              <li><a href="#kontakt" className="hover:text-accent transition-colors">8. Kontakt zum Datenschutz</a></li>
            </ul>
          </div>

          <div className="space-y-10 text-sm md:text-base leading-7 text-muted-foreground">
            <section id="verantwortlich">
              <h2 className="text-foreground font-semibold text-xl mb-3">1. Verantwortliche Stelle</h2>
              <p>Restaurant {name}</p>
              <p>{legal.street}, {legal.city}</p>
              <p>E-Mail: {legal.email}</p>
              <p>Telefon: {legal.phone}</p>
            </section>

            <section id="daten">
              <h2 className="text-foreground font-semibold text-xl mb-3">2. Welche Daten wir verarbeiten</h2>
              <p className="mb-3">Beim Besuch der Website können insbesondere folgende Daten verarbeitet werden:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Bestandsdaten (z. B. Name, Adresse)</li>
                <li>Kontaktdaten (z. B. E-Mail-Adresse, Telefonnummer)</li>
                <li>Nutzungsdaten (z. B. besuchte Seiten, Zugriffszeit)</li>
                <li>Meta- und Kommunikationsdaten (z. B. IP-Adresse, Geräteinformationen)</li>
                <li>Inhaltsdaten bei Kontaktaufnahme (z. B. Nachrichten)</li>
              </ul>
            </section>

            <section id="zwecke">
              <h2 className="text-foreground font-semibold text-xl mb-3">3. Zwecke und Rechtsgrundlagen</h2>
              <p className="mb-3">Die Verarbeitung erfolgt insbesondere zu folgenden Zwecken:</p>
              <ul className="list-disc pl-5 space-y-1 mb-3">
                <li>Bereitstellung und Sicherheit der Website</li>
                <li>Bearbeitung von Anfragen per E-Mail oder Telefon</li>
                <li>Organisation und Verwaltung betrieblicher Abläufe</li>
              </ul>
              <p>
                Rechtsgrundlagen sind insbesondere Art. 6 Abs. 1 lit. a, b, c und f DSGVO, je nachdem, ob eine
                Einwilligung vorliegt, ein Vertrag vorbereitet/erfüllt wird, eine gesetzliche Pflicht besteht oder ein
                berechtigtes Interesse gegeben ist.
              </p>
            </section>

            <section id="cookies">
              <h2 className="text-foreground font-semibold text-xl mb-3">4. Cookies</h2>
              <p>
                Unsere Website kann Cookies verwenden, um Funktionen technisch bereitzustellen und die Nutzung zu
                verbessern. Sie können Cookies in den Einstellungen Ihres Browsers einschränken oder löschen. Bitte
                beachten Sie, dass dadurch einzelne Funktionen eingeschränkt sein können.
              </p>
            </section>

            <section id="maps">
              <h2 className="text-foreground font-semibold text-xl mb-3">5. Einbindung von Google Maps</h2>
              <p>
                Auf dieser Website ist eine Karte von Google Maps eingebunden. Anbieter ist Google LLC. Bei der
                Nutzung können personenbezogene Daten (insbesondere IP-Adresse und ggf. Standortdaten) an Google
                übermittelt werden. Weitere Informationen finden Sie in der{" "}
                <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                  Datenschutzerklärung von Google
                </a>.
              </p>
            </section>

            <section id="rechte">
              <h2 className="text-foreground font-semibold text-xl mb-3">6. Ihre Rechte</h2>
              <p className="mb-3">Sie haben nach DSGVO insbesondere folgende Rechte:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Auskunft (Art. 15 DSGVO)</li>
                <li>Berichtigung (Art. 16 DSGVO)</li>
                <li>Löschung (Art. 17 DSGVO)</li>
                <li>Einschränkung der Verarbeitung (Art. 18 DSGVO)</li>
                <li>Datenübertragbarkeit (Art. 20 DSGVO)</li>
                <li>Widerspruch gegen Verarbeitungen (Art. 21 DSGVO)</li>
                <li>Widerruf erteilter Einwilligungen mit Wirkung für die Zukunft (Art. 7 Abs. 3 DSGVO)</li>
                <li>Beschwerde bei einer Aufsichtsbehörde (Art. 77 DSGVO)</li>
              </ul>
            </section>

            <section id="speicherung">
              <h2 className="text-foreground font-semibold text-xl mb-3">7. Speicherdauer</h2>
              <p>
                Wir speichern personenbezogene Daten nur so lange, wie es für die jeweiligen Zwecke erforderlich ist
                oder gesetzliche Aufbewahrungspflichten bestehen. Danach werden Daten gelöscht oder gesperrt.
              </p>
            </section>

            <section id="kontakt">
              <h2 className="text-foreground font-semibold text-xl mb-3">8. Kontakt zum Datenschutz</h2>
              <p>
                Bei Fragen zur Verarbeitung Ihrer personenbezogenen Daten können Sie uns jederzeit kontaktieren:{" "}
                <a href={`mailto:${legal.email}`} className="text-accent hover:underline">{legal.email}</a>
              </p>
            </section>
          </div>

          <div className="mt-10 flex items-center gap-6">
            <Link to="/impressum" className="text-accent hover:underline">Zum Impressum</Link>
            <Link to="/" className="text-accent hover:underline">Zur Startseite</Link>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Datenschutz;
