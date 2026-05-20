import { useState, useEffect } from "react";
import { Plus, Trash2, Save, Loader2, GripVertical } from "lucide-react";
import { loadSettings, saveSettings, type RestaurantSettings } from "@/hooks/useRestaurantSettings";
import { toast } from "@/components/ui/sonner";

type Post = {
  date: string;
  category: string;
  title: string;
  excerpt: string;
};

const EMPTY_POST: Post = { date: "", category: "", title: "", excerpt: "" };

const CATEGORY_SUGGESTIONS = [
  "Neuigkeiten", "Angebot", "Saison", "Event", "Frühstück",
  "News", "Offer", "Season", "Nouveauté", "Offre",
];

export function NewsTab({ restaurantId }: { restaurantId: string }) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [showSection, setShowSection] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    loadSettings(restaurantId).then((s) => {
      try {
        const parsed = s.newsPostsJson ? JSON.parse(s.newsPostsJson) : [];
        setPosts(Array.isArray(parsed) ? parsed : []);
      } catch {
        setPosts([]);
      }
      setShowSection(s.showBlogSection);
      setIsLoading(false);
    });
  }, [restaurantId]);

  const update = (i: number, field: keyof Post, value: string) =>
    setPosts((prev) => prev.map((p, idx) => idx === i ? { ...p, [field]: value } : p));

  const addPost = () => {
    if (posts.length >= 3) return;
    setPosts((prev) => [...prev, { ...EMPTY_POST }]);
  };

  const removePost = (i: number) =>
    setPosts((prev) => prev.filter((_, idx) => idx !== i));

  const handleSave = async () => {
    setIsSaving(true);
    const current = await loadSettings(restaurantId);
    const toSave: RestaurantSettings = { ...current, newsPostsJson: JSON.stringify(posts), showBlogSection: showSection };
    const err = await saveSettings(toSave, restaurantId);
    setIsSaving(false);
    if (err) {
      toast.error(`Fehler: ${err}`);
    } else {
      toast.success("News gespeichert.");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-warm-dark">News & Aktionen</h2>
          <p className="mt-1 text-xs text-warm-dark/50">
            Bis zu 3 Beiträge – erscheinen auf der Website im News-Bereich.
          </p>
        </div>
        <button
          onClick={() => void handleSave()}
          disabled={isSaving}
          className="flex items-center gap-2 rounded-sm bg-accent px-5 py-2.5 text-sm font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
        >
          {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          Speichern
        </button>
      </div>

      {/* Sektion ein-/ausblenden */}
      <div className="flex items-center justify-between rounded-lg border border-warm-dark/10 bg-white px-4 py-3">
        <div>
          <p className="text-sm font-medium text-warm-dark">Sektion auf Website anzeigen</p>
          <p className="text-xs text-warm-dark/40 mt-0.5">Ausschalten um die News-Sektion zu verstecken.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowSection((v) => !v)}
          className={`flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors ${showSection ? "bg-accent" : "bg-warm-dark/20"}`}
        >
          <span className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${showSection ? "translate-x-6" : "translate-x-1"}`} />
        </button>
      </div>

      <div className="space-y-4">
        {posts.length === 0 && (
          <div className="rounded-lg border-2 border-dashed border-warm-dark/15 py-16 text-center text-sm text-warm-dark/40">
            Noch keine Beiträge – klicke unten auf „Beitrag hinzufügen".
          </div>
        )}

        {posts.map((post, i) => (
          <div
            key={i}
            className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-warm-dark/40">
                <GripVertical size={16} />
                <span className="text-xs font-semibold uppercase tracking-wider">Beitrag {i + 1}</span>
              </div>
              <button
                type="button"
                onClick={() => removePost(i)}
                className="flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-xs text-red-500 hover:bg-red-50 transition-colors"
              >
                <Trash2 size={13} />
                Entfernen
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-warm-dark/70">Datum</label>
                <input
                  type="text"
                  value={post.date}
                  onChange={(e) => update(i, "date", e.target.value)}
                  placeholder="z.B. Mai 2025"
                  className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-warm-dark/70">Kategorie</label>
                <input
                  type="text"
                  value={post.category}
                  onChange={(e) => update(i, "category", e.target.value)}
                  placeholder="z.B. Angebot, Event, Saison …"
                  list={`cat-suggestions-${i}`}
                  className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
                />
                <datalist id={`cat-suggestions-${i}`}>
                  {CATEGORY_SUGGESTIONS.map((s) => <option key={s} value={s} />)}
                </datalist>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-warm-dark/70">Titel</label>
                <input
                  type="text"
                  value={post.title}
                  onChange={(e) => update(i, "title", e.target.value)}
                  placeholder="Titel des Beitrags"
                  maxLength={100}
                  className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-warm-dark/70">Beschreibung</label>
                <textarea
                  rows={3}
                  value={post.excerpt}
                  onChange={(e) => update(i, "excerpt", e.target.value)}
                  placeholder="Kurze Beschreibung oder Aktionstext …"
                  maxLength={300}
                  className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none resize-none"
                />
                <p className="mt-1 text-xs text-warm-dark/30 text-right">{post.excerpt.length}/300</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {posts.length < 3 && (
        <button
          type="button"
          onClick={addPost}
          className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-accent/30 py-4 text-sm text-accent hover:border-accent/60 hover:bg-accent/5 transition-all"
        >
          <Plus size={16} />
          Beitrag hinzufügen ({posts.length}/3)
        </button>
      )}

      <div className="flex justify-end pt-2">
        <button
          onClick={() => void handleSave()}
          disabled={isSaving}
          className="flex items-center gap-2 rounded-sm bg-accent px-6 py-3 text-sm font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
        >
          {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          Speichern
        </button>
      </div>
    </div>
  );
}
