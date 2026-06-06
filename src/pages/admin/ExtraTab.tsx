import { useState, useEffect } from "react";
import {
  Save, Loader2, ChevronUp, ChevronDown,
  Plus, Trash2, MapPin, BarChart2, Megaphone, HelpCircle,
} from "lucide-react";
import { loadSettings, saveSettings, type RestaurantSettings } from "@/hooks/useRestaurantSettings";
import { toast } from "@/components/ui/sonner";
import { Skeleton } from "@/components/ui/skeleton";

// ── Types ─────────────────────────────────────────────────────────────────────
type SectionKey = "locations" | "stats" | "marquee" | "faq";

type FaqItem = { question: string; answer: string };

const SECTION_META: Record<SectionKey, { label: string; desc: string; icon: React.ElementType }> = {
  locations: { label: "Standorte",    desc: "Karte mit allen Filialen / Adressen",         icon: MapPin     },
  stats:     { label: "Statistiken",  desc: "Kennzahlen (Jahre, Gerichte, Bewertung …)",    icon: BarChart2  },
  marquee:   { label: "Ticker-Band",  desc: "Horizontales Laufband mit Angeboten",          icon: Megaphone  },
  faq:       { label: "FAQ",          desc: "Häufig gestellte Fragen & Antworten",          icon: HelpCircle },
};

// ── VisibilityToggle ───────────────────────────────────────────────────────────
function VisibilityToggle({
  visible,
  onToggle,
  loading,
}: { visible: boolean; onToggle: () => void; loading: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={onToggle}
        disabled={loading}
        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none disabled:opacity-50 ${
          visible ? "bg-accent" : "bg-warm-dark/20"
        }`}
      >
        <span className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ${
          visible ? "translate-x-5" : "translate-x-0"
        }`} />
      </button>
      <span className={`text-xs font-medium ${visible ? "text-green-600" : "text-red-500"}`}>
        {visible ? "Sichtbar" : "Versteckt"}
      </span>
    </div>
  );
}

// ── SectionRow ────────────────────────────────────────────────────────────────
function SectionRow({
  sectionKey,
  visible,
  onToggle,
  toggling,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
  children,
}: {
  sectionKey: SectionKey;
  visible: boolean;
  onToggle: () => void;
  toggling: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  isFirst: boolean;
  isLast: boolean;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const meta = SECTION_META[sectionKey];
  const Icon = meta.icon;

  return (
    <div className="rounded-lg border border-warm-dark/15 bg-white shadow-sm overflow-hidden">
      {/* Header row */}
      <div className="flex items-center gap-3 px-4 py-3.5">
        {/* Order arrows */}
        <div className="flex flex-col gap-0.5 shrink-0">
          <button
            type="button" onClick={onMoveUp} disabled={isFirst}
            className="p-0.5 rounded text-warm-dark/30 hover:text-warm-dark disabled:opacity-20 transition-colors"
            title="Nach oben"
          ><ChevronUp size={14} /></button>
          <button
            type="button" onClick={onMoveDown} disabled={isLast}
            className="p-0.5 rounded text-warm-dark/30 hover:text-warm-dark disabled:opacity-20 transition-colors"
            title="Nach unten"
          ><ChevronDown size={14} /></button>
        </div>

        {/* Icon + label */}
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${visible ? "bg-accent/10" : "bg-warm-dark/6"}`}>
            <Icon size={16} className={visible ? "text-accent" : "text-warm-dark/40"} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-warm-dark leading-tight">{meta.label}</p>
            <p className="text-xs text-warm-dark/45 truncate">{meta.desc}</p>
          </div>
        </div>

        {/* Toggle */}
        <VisibilityToggle visible={visible} onToggle={onToggle} loading={toggling} />

        {/* Expand button (only if children provided) */}
        {children && (
          <button
            type="button" onClick={() => setOpen(o => !o)}
            className="ml-1 shrink-0 p-1.5 rounded-md text-warm-dark/40 hover:text-warm-dark hover:bg-warm-dark/6 transition-colors"
            title="Einstellungen"
          >
            <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        )}
      </div>

      {/* Expandable body */}
      {children && open && (
        <div className="border-t border-warm-dark/10 px-4 py-4 bg-warm-cream/20">
          {children}
        </div>
      )}
    </div>
  );
}

// ── Main ExtraTab ─────────────────────────────────────────────────────────────
export function ExtraTab({ restaurantId }: { restaurantId: string }) {
  const [form, setForm]               = useState<RestaurantSettings | null>(null);
  const [isLoading, setIsLoading]     = useState(true);
  const [isSaving, setIsSaving]       = useState(false);
  const [toggling, setToggling]       = useState<SectionKey | null>(null);
  const [order, setOrder]             = useState<SectionKey[]>(["locations", "stats", "marquee", "faq"]);
  const [faqItems, setFaqItems]       = useState<FaqItem[]>([]);
  const [faqDirty, setFaqDirty]       = useState(false);

  // Load settings
  useEffect(() => {
    setIsLoading(true);
    loadSettings(restaurantId).then((s) => {
      setForm(s);
      try {
        const parsed = JSON.parse(s.extraSectionOrder || "[]");
        if (Array.isArray(parsed) && parsed.length) setOrder(parsed as SectionKey[]);
      } catch { /* use default */ }
      try {
        const faq = JSON.parse(s.faqJson || "[]");
        if (Array.isArray(faq)) setFaqItems(faq);
      } catch { /* use default */ }
      setIsLoading(false);
    });
  }, [restaurantId]);

  // Persist a single key immediately (for toggles & order)
  const saveField = async (key: keyof RestaurantSettings, value: string) => {
    if (!form) return;
    const next = { ...form, [key]: value };
    setForm(next);
    await saveSettings(next, restaurantId);
  };

  const VIS_KEY: Record<SectionKey, keyof RestaurantSettings> = {
    locations: "locationsVisible",
    stats:     "statsVisible",
    marquee:   "marqueeVisible",
    faq:       "faqVisible",
  };

  const toggleVisible = async (key: SectionKey) => {
    if (!form) return;
    setToggling(key);
    const vk = VIS_KEY[key];
    const cur = (form[vk] as string) ?? "true";
    await saveField(vk, cur === "false" ? "true" : "false");
    setToggling(null);
  };

  const isVisible = (key: SectionKey): boolean => {
    if (!form) return true;
    return (form[VIS_KEY[key]] as string) !== "false";
  };

  // Move section up/down
  const moveSection = async (idx: number, dir: -1 | 1) => {
    const newOrder = [...order];
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= newOrder.length) return;
    [newOrder[idx], newOrder[swapIdx]] = [newOrder[swapIdx], newOrder[idx]];
    setOrder(newOrder);
    await saveField("extraSectionOrder", JSON.stringify(newOrder));
  };

  // Save FAQ
  const saveFaq = async () => {
    if (!form) return;
    setIsSaving(true);
    await saveField("faqJson", JSON.stringify(faqItems));
    setFaqDirty(false);
    setIsSaving(false);
    toast.success("FAQ gespeichert");
  };

  const addFaqItem = () => {
    setFaqItems(prev => [...prev, { question: "", answer: "" }]);
    setFaqDirty(true);
  };

  const updateFaq = (i: number, field: keyof FaqItem, val: string) => {
    setFaqItems(prev => prev.map((item, idx) => idx === i ? { ...item, [field]: val } : item));
    setFaqDirty(true);
  };

  const removeFaq = (i: number) => {
    setFaqItems(prev => prev.filter((_, idx) => idx !== i));
    setFaqDirty(true);
  };

  if (isLoading || !form) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="rounded-lg border border-warm-dark/10 bg-white p-4">
            <Skeleton className="h-8 w-full" />
          </div>
        ))}
      </div>
    );
  }

  const inputCls = "w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none";
  const labelCls = "mb-1 block text-xs font-medium text-warm-dark/70";

  return (
    <div className="space-y-4">

      {/* Intro */}
      <div className="rounded-lg border border-warm-dark/15 bg-warm-cream/40 px-4 py-3">
        <p className="text-xs text-warm-dark/60 leading-relaxed">
          Hier kannst du optionale Sektionen ein- oder ausblenden und ihre Reihenfolge auf der Website festlegen.
          Nutze die Pfeil-Buttons um die Sektionen zu sortieren.
        </p>
      </div>

      {/* Section rows in current order */}
      {order.map((key, idx) => (
        <SectionRow
          key={key}
          sectionKey={key}
          visible={isVisible(key)}
          onToggle={() => void toggleVisible(key)}
          toggling={toggling === key}
          onMoveUp={() => void moveSection(idx, -1)}
          onMoveDown={() => void moveSection(idx, 1)}
          isFirst={idx === 0}
          isLast={idx === order.length - 1}
        >
          {/* ── Locations: no extra config (managed via Einstellungen → Standorte) ── */}
          {key === "locations" && (
            <p className="text-xs text-warm-dark/50">
              Standorte werden unter <strong>Einstellungen → Standorte</strong> verwaltet.
              Diese Sektion erscheint automatisch wenn 2 oder mehr Standorte angelegt sind.
            </p>
          )}

          {/* ── Stats: quick edit ── */}
          {key === "stats" && (
            <div className="space-y-3">
              <p className="text-xs text-warm-dark/50 mb-2">
                Statistiken werden unter <strong>Einstellungen → Statistiken</strong> verwaltet.
              </p>
              <div className="grid grid-cols-3 gap-3">
                {([
                  { vk: "stat1Value", lk: "stat1Label", label: "Stat 1" },
                  { vk: "stat2Value", lk: "stat2Label", label: "Stat 2" },
                  { vk: "stat3Value", lk: "stat3Label", label: "Stat 3" },
                ] as { vk: keyof RestaurantSettings; lk: keyof RestaurantSettings; label: string }[]).map(({ vk, lk, label }) => (
                  <div key={label}>
                    <label className={labelCls}>{label}</label>
                    <input type="text" value={(form[vk] as string) || ""} placeholder="20+"
                      onChange={e => setForm(f => f ? { ...f, [vk]: e.target.value } : f)}
                      className={inputCls + " mb-1"} />
                    <input type="text" value={(form[lk] as string) || ""} placeholder="Jahre"
                      onChange={e => setForm(f => f ? { ...f, [lk]: e.target.value } : f)}
                      className={inputCls} />
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!form) return;
                  setIsSaving(true);
                  await saveSettings(form, restaurantId);
                  setIsSaving(false);
                  toast.success("Statistiken gespeichert");
                }}
                className="flex items-center gap-2 rounded-sm bg-accent px-3 py-2 text-xs font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
                disabled={isSaving}
              >
                {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                Speichern
              </button>
            </div>
          )}

          {/* ── Marquee: quick edit ── */}
          {key === "marquee" && (
            <div className="space-y-3">
              <div>
                <label className={labelCls}>Ticker-Text</label>
                <input
                  type="text"
                  value={(form.marqueeText as string) || ""}
                  placeholder="Angebot 1 | Angebot 2 | Angebot 3"
                  onChange={e => setForm(f => f ? { ...f, marqueeText: e.target.value } : f)}
                  className={inputCls}
                />
                <p className="mt-1 text-xs text-warm-dark/40">
                  Einträge mit <code className="bg-warm-dark/8 px-1 rounded">|</code> trennen
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!form) return;
                  setIsSaving(true);
                  await saveSettings(form, restaurantId);
                  setIsSaving(false);
                  toast.success("Ticker-Band gespeichert");
                }}
                className="flex items-center gap-2 rounded-sm bg-accent px-3 py-2 text-xs font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
                disabled={isSaving}
              >
                {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                Speichern
              </button>
            </div>
          )}

          {/* ── FAQ editor ── */}
          {key === "faq" && (
            <div className="space-y-4">
              {faqItems.length === 0 && (
                <p className="text-xs text-warm-dark/40 italic">Noch keine FAQ-Einträge. Klicke auf „Frage hinzufügen".</p>
              )}
              {faqItems.map((item, i) => (
                <div key={i} className="rounded-sm border border-warm-dark/15 p-3 space-y-2 bg-white">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-warm-dark/50 uppercase tracking-wide">Frage {i + 1}</span>
                    <button type="button" onClick={() => removeFaq(i)}
                      className="p-1 text-red-400 hover:text-red-600 transition-colors" title="Entfernen">
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div>
                    <label className={labelCls}>Frage</label>
                    <input type="text" value={item.question} placeholder="Wie kann ich reservieren?"
                      onChange={e => updateFaq(i, "question", e.target.value)}
                      className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Antwort</label>
                    <textarea value={item.answer} placeholder="Sie können online, telefonisch oder per E-Mail reservieren."
                      onChange={e => updateFaq(i, "answer", e.target.value)}
                      rows={3} className={inputCls + " resize-none"} />
                  </div>
                </div>
              ))}
              <div className="flex items-center gap-3 pt-1">
                <button type="button" onClick={addFaqItem}
                  className="flex items-center gap-2 rounded-sm border border-warm-dark/20 px-3 py-2 text-xs hover:bg-warm-dark hover:text-warm-cream transition-colors">
                  <Plus size={13} /> Frage hinzufügen
                </button>
                {faqDirty && (
                  <button type="button" onClick={() => void saveFaq()}
                    disabled={isSaving}
                    className="flex items-center gap-2 rounded-sm bg-accent px-3 py-2 text-xs font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50">
                    {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                    FAQ speichern
                  </button>
                )}
              </div>
            </div>
          )}
        </SectionRow>
      ))}
    </div>
  );
}
