import { useState, useEffect } from "react";
import { Plus, Trash2, Save, Loader2, Pencil, X } from "lucide-react";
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

function PostForm({
  initial,
  onSave,
  onCancel,
  isSaving,
}: {
  initial: Post;
  onSave: (p: Post) => void;
  onCancel: () => void;
  isSaving: boolean;
}) {
  const [form, setForm] = useState<Post>(initial);
  const set = (k: keyof Post, v: string) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="grid gap-4 sm:grid-cols-2 pt-3 border-t border-warm-dark/10 mt-3">
      <div>
        <label className="mb-1 block text-xs font-medium text-warm-dark/70">Datum</label>
        <input
          type="text"
          value={form.date}
          onChange={(e) => set("date", e.target.value)}
          placeholder="z.B. Mai 2025"
          className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-warm-dark/70">Kategorie</label>
        <input
          type="text"
          value={form.category}
          onChange={(e) => set("category", e.target.value)}
          placeholder="z.B. Angebot, Event, Saison …"
          list="cat-suggestions"
          className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
        />
        <datalist id="cat-suggestions">
          {CATEGORY_SUGGESTIONS.map((s) => <option key={s} value={s} />)}
        </datalist>
      </div>

      <div className="sm:col-span-2">
        <label className="mb-1 block text-xs font-medium text-warm-dark/70">Titel</label>
        <input
          type="text"
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="Titel des Beitrags"
          maxLength={100}
          className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
        />
      </div>

      <div className="sm:col-span-2">
        <label className="mb-1 block text-xs font-medium text-warm-dark/70">Beschreibung</label>
        <textarea
          rows={3}
          value={form.excerpt}
          onChange={(e) => set("excerpt", e.target.value)}
          placeholder="Kurze Beschreibung oder Aktionstext …"
          maxLength={300}
          className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none resize-none"
        />
        <p className="mt-1 text-xs text-warm-dark/30 text-right">{form.excerpt.length}/300</p>
      </div>

      <div className="sm:col-span-2 flex gap-2 justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="flex items-center gap-1.5 rounded-sm border border-warm-dark/20 px-4 py-2 text-sm text-warm-dark/60 hover:text-warm-dark transition-colors"
        >
          <X size={14} />
          Abbrechen
        </button>
        <button
          type="button"
          onClick={() => onSave(form)}
          disabled={isSaving}
          className="flex items-center gap-2 rounded-sm bg-accent px-5 py-2 text-sm font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
        >
          {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          Speichern
        </button>
      </div>
    </div>
  );
}

export function NewsTab({ restaurantId }: { restaurantId: string }) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [showSection, setShowSection] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [editingIdx, setEditingIdx] = useState<number | "new" | null>(null);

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

  const saveAll = async (updatedPosts: Post[], updatedShow?: boolean) => {
    setIsSaving(true);
    const current = await loadSettings(restaurantId);
    const toSave: RestaurantSettings = {
      ...current,
      newsPostsJson: JSON.stringify(updatedPosts),
      showBlogSection: updatedShow ?? showSection,
    };
    const err = await saveSettings(toSave, restaurantId);
    setIsSaving(false);
    if (err) {
      toast.error(`Fehler: ${err}`);
    } else {
      toast.success("News gespeichert.");
    }
  };

  const handleSavePost = async (post: Post, idx: number | "new") => {
    let updated: Post[];
    if (idx === "new") {
      updated = [...posts, post];
    } else {
      updated = posts.map((p, i) => i === idx ? post : p);
    }
    setPosts(updated);
    await saveAll(updated);
    setEditingIdx(null);
  };

  const handleDelete = async (idx: number) => {
    const updated = posts.filter((_, i) => i !== idx);
    setPosts(updated);
    await saveAll(updated);
  };

  const toggleSection = async () => {
    const next = !showSection;
    setShowSection(next);
    await saveAll(posts, next);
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
      {/* Sektion ein-/ausblenden */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-xl font-semibold">News & Aktionen-Sektion</h3>
            <p className="mt-1 text-sm text-warm-dark/55">
              Blendet den gesamten News-Bereich auf der Website ein oder aus.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void toggleSection()}
            disabled={isSaving}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none disabled:opacity-50 ${
              showSection ? "bg-accent" : "bg-warm-dark/20"
            }`}
          >
            <span className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ${
              showSection ? "translate-x-5" : "translate-x-0"
            }`} />
          </button>
        </div>
        <p className="mt-3 text-xs text-warm-dark/40">
          Status:{" "}
          <span className={showSection ? "text-green-600 font-medium" : "text-red-500 font-medium"}>
            {showSection ? "Sichtbar" : "Versteckt"}
          </span>
        </p>
      </section>

      {/* Beiträge */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-serif text-xl font-semibold">Beiträge</h3>
          {posts.length < 3 && editingIdx !== "new" && (
            <button
              type="button"
              onClick={() => setEditingIdx("new")}
              className="flex items-center gap-1.5 rounded-sm bg-warm-dark px-4 py-2.5 text-sm text-warm-cream hover:bg-warm-dark/90"
            >
              <Plus size={15} />
              Beitrag hinzufügen
            </button>
          )}
        </div>

        {editingIdx === "new" && (
          <PostForm
            initial={EMPTY_POST}
            onSave={(p) => void handleSavePost(p, "new")}
            onCancel={() => setEditingIdx(null)}
            isSaving={isSaving}
          />
        )}

        {posts.length === 0 && editingIdx !== "new" && (
          <p className="py-8 text-center text-sm text-warm-dark/40">
            Noch keine Beiträge – klicke auf „Beitrag hinzufügen".
          </p>
        )}

        <div className="divide-y divide-warm-dark/10">
          {posts.map((post, i) => (
            <div key={i}>
              {editingIdx === i ? (
                <PostForm
                  initial={post}
                  onSave={(p) => void handleSavePost(p, i)}
                  onCancel={() => setEditingIdx(null)}
                  isSaving={isSaving}
                />
              ) : (
                <div className="flex items-start gap-2 py-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-warm-dark">{post.title || "—"}</p>
                    <p className="text-xs text-warm-dark/50 mt-0.5">
                      {[post.category, post.date].filter(Boolean).join(" · ")}
                    </p>
                    {post.excerpt && (
                      <p className="mt-1 text-sm text-warm-dark/55 line-clamp-2">{post.excerpt}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingIdx(i)}
                    className="p-2.5 text-warm-dark/40 hover:text-warm-dark min-h-[44px] min-w-[44px] flex items-center justify-center"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(i)}
                    className="p-2.5 text-red-400 hover:text-red-600 min-h-[44px] min-w-[44px] flex items-center justify-center"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
