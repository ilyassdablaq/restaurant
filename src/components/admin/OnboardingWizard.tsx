import { useState } from "react";
import { CheckCircle2, ChefHat, Settings, BookOpen, ArrowRight, X } from "lucide-react";
import { hasSupabaseConfig, supabase } from "@/integrations/client";

interface OnboardingWizardProps {
  restaurantId: string;
  restaurantSlug: string | null;
  onComplete: () => void;
}

const STEPS = [
  {
    id: "welcome",
    icon: ChefHat,
    title: "Willkommen bei Rest-OS!",
    desc: "In nur wenigen Schritten ist Ihr Restaurant startklar.",
  },
  {
    id: "settings",
    icon: Settings,
    title: "Grundeinstellungen",
    desc: "Name, Kontakt und Öffnungszeiten hinterlegen.",
  },
  {
    id: "menu",
    icon: BookOpen,
    title: "Speisekarte anlegen",
    desc: "Kategorien und Gerichte hinzufügen.",
  },
  {
    id: "done",
    icon: CheckCircle2,
    title: "Alles bereit!",
    desc: "Ihr Restaurant ist online und bereit für Gäste.",
  },
] as const;

export function OnboardingWizard({ restaurantId, restaurantSlug, onComplete }: OnboardingWizardProps) {
  const [step, setStep] = useState(0);

  const markDone = async () => {
    // Local cache for instant re-renders in the same browser
    localStorage.setItem(`ros_onboarding_${restaurantId}`, "1");
    // Persist to DB so other browsers / incognito sessions don't re-show the wizard
    if (hasSupabaseConfig && supabase) {
      await supabase
        .from("restaurant_settings")
        .upsert(
          { restaurant_id: restaurantId, key: "onboardingCompleted", value: "1" },
          { onConflict: "restaurant_id,key" },
        );
    }
    onComplete();
  };

  const current = STEPS[step];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md rounded-xl border border-warm-dark/15 bg-warm-cream p-8 shadow-2xl">
        {/* Skip button */}
        <button
          type="button"
          onClick={markDone}
          className="absolute top-4 right-4 rounded p-1 text-warm-dark/30 transition-colors hover:text-warm-dark/70"
          aria-label="Onboarding überspringen"
        >
          <X size={18} />
        </button>

        {/* Progress dots */}
        <div className="mb-8 flex justify-center gap-2">
          {STEPS.map((s, i) => (
            <div
              key={s.id}
              className={`h-2 rounded-full transition-all duration-300 ${
                i <= step ? "w-8 bg-accent" : "w-2 bg-warm-dark/15"
              }`}
            />
          ))}
        </div>

        {/* Icon + heading */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent/10">
            <Icon size={28} className="text-accent" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-warm-dark mb-2">{current.title}</h2>
          <p className="text-sm text-warm-dark/60">{current.desc}</p>
        </div>

        {/* Step-specific content */}
        {step === 0 && (
          <div className="mb-8 space-y-2.5">
            {[
              { n: 1, label: "Einstellungen konfigurieren (Name, Öffnungszeiten, Farben)" },
              { n: 2, label: "Speisekarte mit Kategorien und Gerichten befüllen" },
              { n: 3, label: "Fertig – Ihre Restaurant-Seite ist sofort online" },
            ].map(({ n, label }) => (
              <div key={n} className="flex items-start gap-3 rounded-lg bg-warm-dark/5 px-4 py-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/20 text-xs font-bold text-accent">
                  {n}
                </span>
                <span className="text-sm text-warm-dark/80">{label}</span>
              </div>
            ))}
          </div>
        )}

        {step === 1 && (
          <div className="mb-8 rounded-lg border border-warm-dark/10 bg-warm-dark/5 px-4 py-4 text-sm text-warm-dark/70 space-y-2">
            <p className="font-medium text-warm-dark">Im Tab <span className="text-accent">Einstellungen</span> können Sie:</p>
            <ul className="mt-2 list-inside list-disc space-y-1">
              <li>Restaurant-Name und Kontaktdaten eintragen</li>
              <li>Öffnungszeiten festlegen</li>
              <li>Akzentfarbe und Design anpassen</li>
              <li>Rechtliche Texte hinterlegen</li>
            </ul>
          </div>
        )}

        {step === 2 && (
          <div className="mb-8 rounded-lg border border-warm-dark/10 bg-warm-dark/5 px-4 py-4 text-sm text-warm-dark/70 space-y-2">
            <p className="font-medium text-warm-dark">Im Tab <span className="text-accent">Speisekarte</span> können Sie:</p>
            <ul className="mt-2 list-inside list-disc space-y-1">
              <li>Kategorien anlegen (z. B. Vorspeisen, Hauptgerichte)</li>
              <li>Gerichte mit Preis und Beschreibung hinzufügen</li>
              <li>Tags wie vegetarisch oder scharf setzen</li>
              <li>Mehrsprachige Inhalte pflegen</li>
            </ul>
          </div>
        )}

        {step === 3 && (
          <div className="mb-8 rounded-lg border border-accent/20 bg-accent/5 px-4 py-4 text-center text-sm">
            <p className="text-warm-dark/70">Ihre Restaurant-Seite ist erreichbar unter:</p>
            {restaurantSlug ? (
              <a
                href={`/?r=${restaurantSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 block font-mono text-sm font-semibold text-accent hover:underline"
              >
                restaurantos.app/?r={restaurantSlug}
              </a>
            ) : (
              <span className="mt-1 block font-mono text-sm text-warm-dark/50">Slug wird geladen…</span>
            )}
          </div>
        )}

        {/* Navigation */}
        <div className="flex gap-3">
          {step > 0 && !isLast && (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="flex-1 rounded-sm border border-warm-dark/20 px-4 py-3 text-sm font-medium transition-colors hover:bg-warm-dark/5"
            >
              Zurück
            </button>
          )}
          {isLast ? (
            <button
              type="button"
              onClick={markDone}
              className="flex-1 flex items-center justify-center gap-2 rounded-sm bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent/90"
            >
              <CheckCircle2 size={16} />
              Dashboard öffnen
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="flex-1 flex items-center justify-center gap-2 rounded-sm bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent/90"
            >
              Weiter
              <ArrowRight size={14} />
            </button>
          )}
        </div>

        <p className="mt-4 text-center text-xs text-warm-dark/35">
          Schritt {step + 1} von {STEPS.length}
        </p>
      </div>
    </div>
  );
}
