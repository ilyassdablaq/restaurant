import { useState, useEffect } from "react";
import { Plus, Trash2, Save, Loader2, Pencil, X, Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { loadSettings, saveSettings, type RestaurantSettings } from "@/hooks/useRestaurantSettings";
import {
  loadTranslations,
  saveTranslations,
  emptyLangMap,
  SUPPORTED_LANGS,
  type SupportedLang,
} from "@/hooks/useTranslations";
import { toast } from "@/components/ui/sonner";
import { CATEGORY_SUGGESTIONS, emptyPostTr, type PostTranslations } from "./NewsTab.logic";

type Post = {
  date: string;
  category: string;
  title: string;
  excerpt: string;
};

const EMPTY_POST: Post = { date: "", category: "", title: "", excerpt: "" };

const LANG_LABELS: Record<SupportedLang, string> = {
  de: "DE", en: "EN", fr: "FR", ar: "AR", es: "ES", it: "IT",
};

function PostForm({
  initial,
  initialTr,
  onSave,
  onCancel,
  isSaving,
  t,
}: {
  initial: Post;
  initialTr: PostTranslations;
  onSave: (p: Post, tr: PostTranslations) => void;
  onCancel: () => void;
  isSaving: boolean;
  t: (key: string) => string;
}) {
  const [form, setForm] = useState<Post>(initial);
  const [tr, setTr] = useState<PostTranslations>(initialTr);
  const [lang, setLang] = useState<SupportedLang>("de");

  const setField = (k: keyof Post, v: string) => setForm((p) => ({ ...p, [k]: v }));
  const setTrField = (l: SupportedLang, k: keyof PostTranslations[SupportedLang], v: string) =>
    setTr((prev) => ({ ...prev, [l]: { ...prev[l], [k]: v } }));

  const inputCls = "w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none";
  const labelCls = "mb-1 block text-xs font-medium text-warm-dark/70";

  return (
    <div className="pt-3 border-t border-warm-dark/10 mt-3 space-y-4">
      {/* DE base fields (stored in newsPostsJson as fallback) */}
      <div>
        <p className="text-xs font-semibold text-warm-dark/50 uppercase tracking-widest mb-3 flex items-center gap-1.5">
          <Globe size={12} />
          Basisdaten (Deutsch — Fallback für alle Sprachen)
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>{t("admin.news_field_date")}</label>
            <input type="text" value={form.date} onChange={(e) => setField("date", e.target.value)}
              placeholder={t("admin.news_date_placeholder")} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t("admin.news_field_category")}</label>
            <input type="text" value={form.category} onChange={(e) => setField("category", e.target.value)}
              placeholder={t("admin.news_category_placeholder")} list="cat-suggestions" className={inputCls} />
            <datalist id="cat-suggestions">
              {CATEGORY_SUGGESTIONS.map((s) => <option key={s} value={s} />)}
            </datalist>
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>{t("admin.news_field_title")}</label>
            <input type="text" value={form.title} onChange={(e) => setField("title", e.target.value)}
              placeholder={t("admin.news_title_placeholder")} maxLength={100} className={inputCls} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>{t("admin.news_field_excerpt")}</label>
            <textarea rows={3} value={form.excerpt} onChange={(e) => setField("excerpt", e.target.value)}
              placeholder={t("admin.news_excerpt_placeholder")} maxLength={300}
              className={`${inputCls} resize-none`} />
            <p className="mt-1 text-xs text-warm-dark/30 text-right">{form.excerpt.length}/300</p>
          </div>
        </div>
      </div>

      {/* Übersetzungen */}
      <div>
        <p className="text-xs font-semibold text-warm-dark/50 uppercase tracking-widest mb-3 flex items-center gap-1.5">
          <Globe size={12} />
          Übersetzungen
        </p>

        {/* Lang tabs */}
        <div className="mb-3 flex gap-1 overflow-x-auto scrollbar-none border-b border-warm-dark/10 pb-1">
          {SUPPORTED_LANGS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              className={`shrink-0 px-3 py-1.5 text-xs font-medium rounded-t-sm transition-colors ${
                lang === l ? "bg-accent text-accent-foreground" : "text-warm-dark/50 hover:text-warm-dark"
              }`}
            >
              {LANG_LABELS[l]}
            </button>
          ))}
        </div>

        {SUPPORTED_LANGS.map((l) => (
          <div key={l} className={l === lang ? "grid gap-3 sm:grid-cols-2" : "hidden"}>
            <div>
              <label className={labelCls}>{t("admin.news_field_date")} ({LANG_LABELS[l]})</label>
              <input type="text" value={tr[l].date} onChange={(e) => setTrField(l, "date", e.target.value)}
                placeholder={form.date || t("admin.news_date_placeholder")} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t("admin.news_field_category")} ({LANG_LABELS[l]})</label>
              <input type="text" value={tr[l].category} onChange={(e) => setTrField(l, "category", e.target.value)}
                placeholder={form.category || t("admin.news_category_placeholder")} className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>{t("admin.news_field_title")} ({LANG_LABELS[l]})</label>
              <input type="text" value={tr[l].title} onChange={(e) => setTrField(l, "title", e.target.value)}
                placeholder={form.title || t("admin.news_title_placeholder")} maxLength={100} className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>{t("admin.news_field_excerpt")} ({LANG_LABELS[l]})</label>
              <textarea rows={3} value={tr[l].excerpt} onChange={(e) => setTrField(l, "excerpt", e.target.value)}
                placeholder={form.excerpt || t("admin.news_excerpt_placeholder")} maxLength={300}
                className={`${inputCls} resize-none`} />
              <p className="mt-1 text-xs text-warm-dark/30 text-right">{tr[l].excerpt.length}/300</p>
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-2 justify-end pt-1">
        <button type="button" onClick={onCancel}
          className="flex items-center gap-1.5 rounded-sm border border-warm-dark/20 px-4 py-2 text-sm text-warm-dark/60 hover:text-warm-dark transition-colors">
          <X size={14} />
          {t("admin.cancel") || "Abbrechen"}
        </button>
        <button type="button" onClick={() => onSave(form, tr)} disabled={isSaving}
          className="flex items-center gap-2 rounded-sm bg-accent px-5 py-2 text-sm font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50">
          {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          {t("admin.save") || "Speichern"}
        </button>
      </div>
    </div>
  );
}

export function NewsTab({ restaurantId }: { restaurantId: string }) {
  const { t } = useTranslation();
  const [posts, setPosts] = useState<Post[]>([]);
  const [postsTr, setPostsTr] = useState<PostTranslations[]>([]);
  const [showSection, setShowSection] = useState(true);
  // Which restaurant `posts` was loaded for — see SettingsTab.tsx for why
  // this matters: without it, switching restaurants leaves the previous
  // restaurant's posts (with add/edit/delete buttons already wired to the
  // *new* restaurantId) visible for the whole network round-trip.
  const [postsRestaurantId, setPostsRestaurantId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [editingIdx, setEditingIdx] = useState<number | "new" | null>(null);

  useEffect(() => {
    setIsLoading(true);
    Promise.all([loadSettings(restaurantId), loadTranslations(restaurantId)]).then(([s, tr]) => {
      let parsed: Post[] = [];
      try {
        const p = s.newsPostsJson ? JSON.parse(s.newsPostsJson) : [];
        parsed = Array.isArray(p) ? p : [];
      } catch { /* ignore */ }
      setPosts(parsed);
      setShowSection(s.showBlogSection);

      // Restore saved translations per post index
      const restored = parsed.map((_, i) => {
        const pt = emptyPostTr();
        for (const lang of SUPPORTED_LANGS) {
          const base = `news:post_${i}:`;
          pt[lang].title    = tr[lang]?.[`${base}title`]    ?? "";
          pt[lang].excerpt  = tr[lang]?.[`${base}excerpt`]  ?? "";
          pt[lang].category = tr[lang]?.[`${base}category`] ?? "";
          pt[lang].date     = tr[lang]?.[`${base}date`]     ?? "";
        }
        return pt;
      });
      setPostsTr(restored);
      setPostsRestaurantId(restaurantId);
      setIsLoading(false);
    });
  }, [restaurantId]);

  const saveAll = async (updatedPosts: Post[], updatedTr: PostTranslations[], updatedShow?: boolean) => {
    setIsSaving(true);
    const current = await loadSettings(restaurantId);
    const toSave: RestaurantSettings = {
      ...current,
      newsPostsJson: JSON.stringify(updatedPosts),
      showBlogSection: updatedShow ?? showSection,
    };
    const err = await saveSettings(toSave, restaurantId);

    // Save translations for all posts
    // (t is from the outer NewsTab closure)
    const trRows: Parameters<typeof saveTranslations>[0] = [];
    updatedPosts.forEach((_, i) => {
      const pt = updatedTr[i] ?? emptyPostTr();
      for (const lang of SUPPORTED_LANGS) {
        const refId = `post_${i}`;
        trRows.push({ lang, section: "news", ref_id: refId, key: "title",    value: pt[lang].title    });
        trRows.push({ lang, section: "news", ref_id: refId, key: "excerpt",  value: pt[lang].excerpt  });
        trRows.push({ lang, section: "news", ref_id: refId, key: "category", value: pt[lang].category });
        trRows.push({ lang, section: "news", ref_id: refId, key: "date",     value: pt[lang].date     });
      }
    });
    const trErr = trRows.length > 0 ? await saveTranslations(trRows, restaurantId) : null;

    setIsSaving(false);
    if (err || trErr) {
      toast.error(`Fehler: ${err || trErr}`);
    } else {
      toast.success(t("admin.news_save_ok"));
    }
  };

  const handleSavePost = async (post: Post, tr: PostTranslations, idx: number | "new") => {
    let updatedPosts: Post[];
    let updatedTr: PostTranslations[];
    if (idx === "new") {
      updatedPosts = [...posts, post];
      updatedTr = [...postsTr, tr];
    } else {
      updatedPosts = posts.map((p, i) => i === idx ? post : p);
      updatedTr = postsTr.map((t, i) => i === idx ? tr : t);
    }
    setPosts(updatedPosts);
    setPostsTr(updatedTr);
    await saveAll(updatedPosts, updatedTr);
    setEditingIdx(null);
  };

  const handleDelete = async (idx: number) => {
    const updatedPosts = posts.filter((_, i) => i !== idx);
    const updatedTr = postsTr.filter((_, i) => i !== idx);
    setPosts(updatedPosts);
    setPostsTr(updatedTr);
    await saveAll(updatedPosts, updatedTr);
  };

  const toggleSection = async () => {
    const next = !showSection;
    setShowSection(next);
    await saveAll(posts, postsTr, next);
  };

  if (isLoading || postsRestaurantId !== restaurantId) {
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
            <h3 className="font-serif text-xl font-semibold">{t("admin.news_section_title")}</h3>
            <p className="mt-1 text-sm text-warm-dark/55">{t("admin.news_section_desc")}</p>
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
            {showSection ? t("admin.news_visible") : t("admin.news_hidden")}
          </span>
        </p>
      </section>

      {/* Beiträge */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-serif text-xl font-semibold">{t("admin.news_posts_title")}</h3>
          {posts.length < 3 && editingIdx !== "new" && (
            <button
              type="button"
              onClick={() => setEditingIdx("new")}
              className="flex items-center gap-1.5 rounded-sm bg-warm-dark px-4 py-2.5 text-sm text-warm-cream hover:bg-warm-dark/90"
            >
              <Plus size={15} />
              {t("admin.news_add_post")}
            </button>
          )}
        </div>

        {editingIdx === "new" && (
          <PostForm
            initial={EMPTY_POST}
            initialTr={emptyPostTr()}
            onSave={(p, tr) => void handleSavePost(p, tr, "new")}
            onCancel={() => setEditingIdx(null)}
            isSaving={isSaving}
            t={t}
          />
        )}

        {posts.length === 0 && editingIdx !== "new" && (
          <p className="py-8 text-center text-sm text-warm-dark/40">
            {t("admin.news_no_posts")}
          </p>
        )}

        <div className="divide-y divide-warm-dark/10">
          {posts.map((post, i) => (
            <div key={i}>
              {editingIdx === i ? (
                <PostForm
                  initial={post}
                  initialTr={postsTr[i] ?? emptyPostTr()}
                  onSave={(p, tr) => void handleSavePost(p, tr, i)}
                  onCancel={() => setEditingIdx(null)}
                  isSaving={isSaving}
                  t={t}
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
                    {/* Translation indicator */}
                    {postsTr[i] && SUPPORTED_LANGS.some((l) => postsTr[i][l].title) && (
                      <p className="mt-1 text-xs text-accent flex items-center gap-1">
                        <Globe size={10} />
                        {SUPPORTED_LANGS.filter((l) => postsTr[i][l].title).map((l) => LANG_LABELS[l]).join(", ")}
                      </p>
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
