import { Link } from "react-router-dom";
import { ChefHat, Check, X, Zap, Globe, HeadphonesIcon, CalendarDays, BookOpen, Star, Truck, BarChart3, Sprout } from "lucide-react";

const FREE_FEATURES = [
  { icon: BookOpen,      label: "Professionelle Restaurant-Website" },
  { icon: BookOpen,      label: "Speisekarte verwalten" },
  { icon: CalendarDays,  label: "Erste 30 Reservierungen / Monat kostenlos" },
  { icon: Truck,         label: "Erste 30 Lieferungen / Monat kostenlos" },
  { icon: Sprout,        label: "Erste 30 Too Good To Waste-Tüten / Monat kostenlos" },
  { icon: Star,          label: "Bewertungen & Ratings" },
];

const PRO_FEATURES = [
  { icon: Zap,              label: "Alles aus Free" },
  { icon: CalendarDays,     label: "Unbegrenzte Reservierungen" },
  { icon: Truck,            label: "Unbegrenzte Lieferungen" },
  { icon: Sprout,           label: "Unbegrenzte Too Good To Waste-Tüten" },
  { icon: BarChart3,        label: "Erweiterte Statistiken" },
  { icon: Globe,            label: "Eigene Domain Verbindung" },
  { icon: HeadphonesIcon,   label: "Priorisierter Support" },
];

const COMPARE_ROWS: { label: string; free: string | boolean; pro: string | boolean }[] = [
  { label: "Restaurant-Website",         free: true,  pro: true  },
  { label: "Speisekarte",               free: true,  pro: true  },
  { label: "Online-Reservierungen",      free: "30 / Monat",  pro: "Unbegrenzt"  },
  { label: "Lieferungen",                free: "30 / Monat",  pro: "Unbegrenzt"  },
  { label: "Too Good To Waste",          free: "30 / Monat",  pro: "Unbegrenzt"  },
  { label: "Statistiken & Diagramme",    free: "Basis",       pro: "Erweitert"   },
  { label: "E-Mail-Benachrichtigungen",  free: true,  pro: true  },
  { label: "Galerie & Medien",           free: true,  pro: true  },
  { label: "Bewertungen",               free: true,  pro: true  },
  { label: "Karriere-Seite",            free: true,  pro: true  },
  { label: "News & Aktionen",           free: true,  pro: true  },
  { label: "Mehrsprachige Inhalte",     free: true,  pro: true  },
  { label: "Eigene Domain Verbindung",  free: false, pro: true  },
  { label: "Design-Vorlagen (alle)",    free: false, pro: true  },
  { label: "Priorisierter Support",     free: false, pro: true  },
];

export default function PlatformPricing() {
  return (
    <div className="min-h-screen bg-warm-cream font-sans">
      <header className="border-b border-border/40 py-4 px-4 sm:px-6">
        <div className="container mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <ChefHat size={20} className="text-accent" />
            <span className="font-serif text-base font-semibold text-foreground">Rest-OS</span>
          </Link>
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            ← Zurück
          </Link>
        </div>
      </header>

      <main className="container mx-auto max-w-5xl px-4 sm:px-6 py-14 sm:py-20">

        {/* Hero */}
        <div className="text-center mb-14">
          <p className="text-accent text-xs uppercase tracking-[0.2em] font-medium mb-3">Preise</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold text-foreground mb-4">
            Einfach. Transparent. Fair.
          </h1>
          <p className="text-muted-foreground leading-7 max-w-lg mx-auto text-base">
            Starte kostenlos — upgrade nur wenn du eine eigene Domain möchtest.
            Keine Einrichtungsgebühr, jederzeit kündbar.
          </p>
        </div>

        {/* Plan cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-16">

          {/* Free */}
          <div className="border border-border rounded-xl p-7 sm:p-9 bg-white flex flex-col">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Free</p>
            <div className="flex items-end gap-1 mb-1">
              <span className="font-serif text-5xl font-bold text-foreground">0 €</span>
              <span className="text-sm text-muted-foreground mb-2">/ Monat</span>
            </div>
            <p className="text-sm text-muted-foreground mb-7">Für immer kostenlos — ohne Kreditkarte.</p>
            <ul className="space-y-3 text-sm mb-8 flex-1">
              {FREE_FEATURES.map(({ label }) => (
                <li key={label} className="flex items-center gap-2.5 text-foreground/80">
                  <Check size={15} className="text-accent shrink-0" strokeWidth={2.5} />
                  {label}
                </li>
              ))}
              <li className="flex items-center gap-2.5 text-muted-foreground/50">
                <X size={15} className="text-destructive/60 shrink-0" />
                Keine eigene Domain
              </li>
            </ul>
            <Link
              to="/register"
              className="block text-center rounded-lg border border-border px-5 py-3 text-sm font-semibold text-foreground hover:bg-secondary transition-colors"
            >
              Kostenlos starten
            </Link>
          </div>

          {/* Pro */}
          <div className="border-2 border-accent rounded-xl p-7 sm:p-9 bg-white flex flex-col relative shadow-lg shadow-accent/10">
            <span className="absolute -top-3.5 left-7 bg-accent text-accent-foreground text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
              Empfohlen
            </span>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Pro</p>
            <div className="flex items-end gap-1 mb-1">
              <span className="font-serif text-5xl font-bold text-foreground">50 €</span>
              <span className="text-sm text-muted-foreground mb-2">/ Monat</span>
            </div>
            <p className="text-sm text-muted-foreground mb-7">Monatlich kündbar — keine Mindestlaufzeit.</p>
            <ul className="space-y-3 text-sm mb-8 flex-1">
              {PRO_FEATURES.map(({ label }) => (
                <li key={label} className="flex items-center gap-2.5 text-foreground/80">
                  <Check size={15} className="text-accent shrink-0" strokeWidth={2.5} />
                  {label}
                </li>
              ))}
            </ul>
            <Link
              to="/register"
              className="block text-center rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground hover:bg-accent/90 transition-colors"
            >
              Jetzt Pro testen
            </Link>
          </div>
        </div>

        {/* Feature comparison table */}
        <div className="mb-16">
          <h2 className="font-serif text-2xl font-bold text-foreground text-center mb-8">Was ist enthalten?</h2>
          <div className="rounded-xl border border-border overflow-hidden bg-white">
            <div className="grid grid-cols-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground bg-secondary/40 px-6 py-3 border-b border-border">
              <span>Feature</span>
              <span className="text-center">Free</span>
              <span className="text-center">Pro</span>
            </div>
            {COMPARE_ROWS.map((row, i) => (
              <div
                key={row.label}
                className={`grid grid-cols-3 items-center px-6 py-3.5 text-sm ${i % 2 === 0 ? "bg-white" : "bg-secondary/20"}`}
              >
                <span className="text-foreground/80">{row.label}</span>
                <span className="flex justify-center text-center text-xs font-medium text-foreground/70">
                  {typeof row.free === "string"
                    ? row.free
                    : row.free
                      ? <Check size={16} className="text-accent" strokeWidth={2.5} />
                      : <X size={16} className="text-muted-foreground/30" />}
                </span>
                <span className="flex justify-center text-center text-xs font-medium text-foreground/70">
                  {typeof row.pro === "string"
                    ? row.pro
                    : row.pro
                      ? <Check size={16} className="text-accent" strokeWidth={2.5} />
                      : <X size={16} className="text-muted-foreground/30" />}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Trust strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-14 text-center">
          {[
            { title: "Keine Einrichtungsgebühr", desc: "Direkt loslegen, ohne Vorabkosten." },
            { title: "Jederzeit kündbar",        desc: "Monatlich — kein Vertrag, kein Risiko." },
            { title: "DSGVO-konform",            desc: "Server in der EU, Daten bleiben bei dir." },
          ].map(({ title, desc }) => (
            <div key={title} className="rounded-xl border border-border bg-white px-5 py-5">
              <p className="font-semibold text-foreground text-sm mb-1">{title}</p>
              <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>

        {/* Footer links */}
        <div className="flex flex-wrap gap-4 text-sm">
          <Link to="/platform/impressum" className="text-accent hover:underline">Impressum</Link>
          <Link to="/platform/datenschutz" className="text-accent hover:underline">Datenschutz</Link>
          <Link to="/platform/agb" className="text-accent hover:underline">AGB</Link>
          <Link to="/" className="text-muted-foreground hover:text-foreground">Zurück zur Startseite</Link>
        </div>
      </main>
    </div>
  );
}
