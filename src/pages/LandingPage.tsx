import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChefHat, Smartphone, ArrowRight, Download } from "lucide-react";
import restaurantImg from "@/assets/restaurant.jpg";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function LandingPage() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [installClicked, setInstallClicked] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);

    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    setInstallClicked(true);
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") setIsInstalled(true);
    setDeferredPrompt(null);
    setInstallClicked(false);
  };

  return (
    <div className="min-h-screen bg-warm-cream font-sans">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-warm-cream/90 backdrop-blur-sm border-b border-border/40">
        <div className="container mx-auto flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <ChefHat size={22} className="text-accent" />
            <span className="font-serif text-lg font-semibold text-foreground tracking-wide">
              RestaurantOS
            </span>
          </div>
          <Link
            to="/admin"
            className="flex items-center gap-2 rounded-sm bg-accent px-5 py-2 text-sm font-medium text-accent-foreground hover:bg-accent/90 transition-colors"
          >
            Restaurant-Login
            <ArrowRight size={15} />
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-24 pb-16 px-6">
        <div className="container mx-auto grid lg:grid-cols-2 gap-12 items-center">
          {/* Text */}
          <div className="max-w-xl">
            <p className="text-accent text-sm uppercase tracking-[0.2em] font-medium mb-4">
              Die Plattform für Restaurants
            </p>
            <h1 className="font-serif text-4xl md:text-5xl xl:text-6xl font-bold text-foreground leading-tight mb-6">
              Dein Restaurant.<br />
              <span className="italic text-accent">Online & professionell.</span>
            </h1>
            <p className="text-muted-foreground text-lg font-light leading-relaxed mb-10">
              Erstelle deine eigene Restaurant-Website in Minuten — mit Speisekarte,
              Reservierungssystem, Karrierebereich und mehrsprachigen Inhalten.
              Alles über ein einfaches Admin-Panel verwaltbar.
            </p>

            <div className="flex flex-wrap gap-4">
              <Link
                to="/admin"
                className="flex items-center gap-2 rounded-sm bg-foreground px-7 py-3.5 text-sm font-medium text-background hover:bg-foreground/90 transition-colors"
              >
                <ChefHat size={16} />
                Zum Restaurant-Dashboard
              </Link>

              {!isInstalled && deferredPrompt && (
                <button
                  onClick={() => void handleInstall()}
                  disabled={installClicked}
                  className="flex items-center gap-2 rounded-sm border border-border px-7 py-3.5 text-sm font-medium text-foreground hover:bg-secondary transition-colors disabled:opacity-50"
                >
                  <Download size={16} />
                  App installieren
                </button>
              )}

              {!isInstalled && !deferredPrompt && (
                <button
                  onClick={() => setInstallClicked(true)}
                  className="flex items-center gap-2 rounded-sm border border-border px-7 py-3.5 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
                >
                  <Smartphone size={16} />
                  Als App öffnen
                </button>
              )}

              {isInstalled && (
                <span className="flex items-center gap-2 text-sm text-muted-foreground py-3.5">
                  <Smartphone size={16} className="text-accent" />
                  App installiert
                </span>
              )}
            </div>

            {/* PWA hint after click on iOS */}
            {installClicked && !deferredPrompt && (
              <div className="mt-4 rounded-sm border border-border bg-secondary/50 px-4 py-3 text-sm text-muted-foreground">
                <strong className="text-foreground">Auf iPhone/iPad:</strong> Tippe auf{" "}
                <span className="font-medium text-foreground">Teilen → Zum Home-Bildschirm</span>{" "}
                um die App zu installieren.
              </div>
            )}
          </div>

          {/* Image */}
          <div className="relative">
            <div className="absolute -inset-4 bg-accent/10 rounded-sm -z-10" />
            <img
              src={restaurantImg}
              alt="Restaurant Vorschau"
              className="w-full rounded-sm shadow-2xl object-cover aspect-[4/3]"
            />
            {/* Floating card */}
            <div className="absolute -bottom-5 -left-5 bg-warm-cream border border-border rounded-sm px-5 py-3 shadow-lg">
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">Ihre Website</p>
              <p className="font-serif text-lg font-semibold text-foreground">restaurant.de</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6 bg-secondary/30">
        <div className="container mx-auto">
          <div className="text-center mb-14">
            <p className="text-accent text-sm uppercase tracking-[0.2em] font-medium mb-3">Features</p>
            <h2 className="font-serif text-3xl md:text-4xl font-bold text-foreground">
              Alles was dein Restaurant braucht
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {[
              { title: "Speisekarte", desc: "Gerichte, Kategorien und Preise einfach verwalten — mit Vegetarisch/Vegan/Scharf Markierungen." },
              { title: "Reservierungen", desc: "Tischreservierungen direkt online entgegennehmen und im Dashboard verwalten." },
              { title: "Mehrsprachig", desc: "Inhalte in Deutsch, Englisch, Französisch und Arabisch — automatisch je nach Sprache des Besuchers." },
              { title: "Karriere", desc: "Offene Stellen veröffentlichen und Bewerbungen per E-Mail entgegennehmen." },
              { title: "Galerie & Medien", desc: "Bilder hochladen für Hero, Galerie und Über-uns-Bereich." },
              { title: "Custom Domain", desc: "Eigene Domain verbinden — dein Restaurant unter restaurant.de erreichbar." },
            ].map((f) => (
              <div key={f.title} className="bg-warm-cream border border-border/50 rounded-sm p-6 hover:border-accent/30 transition-colors">
                <h3 className="font-serif text-lg font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="text-muted-foreground text-sm font-light leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6">
        <div className="container mx-auto text-center max-w-xl">
          <h2 className="font-serif text-3xl md:text-4xl font-bold text-foreground mb-4">
            Bereit loszulegen?
          </h2>
          <p className="text-muted-foreground font-light mb-8">
            Melde dich in deinem Restaurant-Dashboard an und verwalte deine Website.
          </p>
          <Link
            to="/admin"
            className="inline-flex items-center gap-2 rounded-sm bg-accent px-8 py-4 text-sm font-medium text-accent-foreground hover:bg-accent/90 transition-colors"
          >
            <ChefHat size={16} />
            Restaurant-Login
            <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-6">
        <div className="container mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <ChefHat size={16} className="text-accent" />
            <span className="font-serif font-semibold text-foreground">RestaurantOS</span>
          </div>
          <p>© {new Date().getFullYear()} RestaurantOS. Alle Rechte vorbehalten.</p>
        </div>
      </footer>
    </div>
  );
}
