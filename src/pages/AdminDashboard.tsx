import { FormEvent, useMemo, useState, useEffect, useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { restaurantConfig } from "@/config/restaurant";
import { Pencil, Trash2, Plus, X, Check, ChevronUp, ChevronDown, Save, Upload, Image, Loader2 } from "lucide-react";
import type { MenuItemRow, MenuCategoryRow } from "@/integrations/types";
import { loadSettings, saveSettings, parsedHours, type RestaurantSettings } from "@/hooks/useRestaurantSettings";
import { loadJobs, saveJob, deleteJob, type CareerJob, type CareerJobDraft } from "@/hooks/useCareerJobs";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import Seo from "@/components/Seo";

// ─── Reservierungen ───────────────────────────────────────────────────────────

type ReservationRow = {
  id: number | string;
  created_at: string | null;
  name: string | null;
  email: string | null;
  date: string | null;
  time: string | null;
  guests: number | string | null;
  notes: string | null;
};

const formatCreatedAt = (value: string | null) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(date);
};

const normalizeGuests = (value: number | string | null) => {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? 0 : parsed;
};

const sortByDateAndTime = (rows: ReservationRow[]) =>
  [...rows].sort((a, b) => {
    const dateA = `${a.date ?? ""}T${a.time ?? "00:00"}`;
    const dateB = `${b.date ?? ""}T${b.time ?? "00:00"}`;
    return new Date(dateA).getTime() - new Date(dateB).getTime();
  });

// ─── Menü-Verwaltung ─────────────────────────────────────────────────────────

type MenuTag = "v" | "vg" | "spicy";

const emptyItem = (): Omit<MenuItemRow, "id" | "created_at"> => ({
  category_id: "",
  name: "",
  description: "",
  price: "",
  tags: null,
  sort_order: 0,
  active: true,
});

type ItemFormState = ReturnType<typeof emptyItem>;

function ItemForm({
  initial,
  categories,
  onSave,
  onCancel,
  isSaving,
}: {
  initial: ItemFormState;
  categories: MenuCategoryRow[];
  onSave: (data: ItemFormState) => void;
  onCancel: () => void;
  isSaving: boolean;
}) {
  const { t } = useTranslation();
  const [form, setForm] = useState<ItemFormState>(initial);

  const set = (key: keyof ItemFormState, value: unknown) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const toggleTag = (tag: MenuTag) => {
    const curr = (form.tags ?? []) as MenuTag[];
    set("tags", curr.includes(tag) ? curr.filter((tg) => tg !== tag) : [...curr, tag]);
  };

  const TAG_LABELS: Record<MenuTag, string> = {
    v: t("admin.menu_tag_v"),
    vg: t("admin.menu_tag_vg"),
    spicy: t("admin.menu_tag_spicy"),
  };

  return (
    <div className="grid gap-3 rounded-lg border border-warm-dark/15 bg-warm-cream/50 p-4 sm:grid-cols-2">
      <div className="sm:col-span-2 grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.menu_category_label")}</label>
          <select
            required
            value={form.category_id}
            onChange={(e) => set("category_id", e.target.value)}
            className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
          >
            <option value="">{t("admin.menu_category_select")}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.menu_name_label")}</label>
          <input
            required
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder={t("admin.menu_name_placeholder")}
            className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      <div className="sm:col-span-2">
        <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.menu_desc_label")}</label>
        <input
          required
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder={t("admin.menu_desc_placeholder")}
          className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.menu_price_label")}</label>
        <input
          required
          value={form.price}
          onChange={(e) => set("price", e.target.value)}
          placeholder={t("admin.menu_price_placeholder")}
          className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.menu_order_label")}</label>
        <input
          type="number"
          value={form.sort_order}
          onChange={(e) => set("sort_order", Number(e.target.value))}
          className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
        />
      </div>

      <div className="sm:col-span-2">
        <label className="mb-2 block text-xs font-medium text-warm-dark/70">{t("admin.menu_tags")}</label>
        <div className="flex gap-3">
          {(Object.entries(TAG_LABELS) as [MenuTag, string][]).map(([tag, label]) => {
            const active = (form.tags ?? []).includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`rounded-sm border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-warm-dark/20 text-warm-dark/60 hover:border-accent"
                }`}
              >
                {label}
              </button>
            );
          })}
          <label className="flex items-center gap-1.5 text-xs text-warm-dark/70 cursor-pointer ml-auto">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => set("active", e.target.checked)}
              className="accent-accent"
            />
            {t("admin.menu_visible_label")}
          </label>
        </div>
      </div>

      <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="flex items-center gap-1 rounded-sm border border-warm-dark/20 px-4 py-2 text-sm hover:bg-warm-dark/5"
        >
          <X size={14} /> {t("admin.cancel")}
        </button>
        <button
          type="button"
          disabled={isSaving || !form.name || !form.category_id || !form.price}
          onClick={() => onSave(form)}
          className="flex items-center gap-1 rounded-sm bg-warm-dark px-4 py-2 text-sm text-warm-cream hover:bg-warm-dark/90 disabled:opacity-50"
        >
          <Check size={14} /> {isSaving ? t("admin.saving") : t("admin.save")}
        </button>
      </div>
    </div>
  );
}

// ─── Menü Tab ─────────────────────────────────────────────────────────────────

function MenuTab() {
  const { t } = useTranslation();
  const [categories, setCategories] = useState<MenuCategoryRow[]>([]);
  const [items, setItems] = useState<MenuItemRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | "new" | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [filterCat, setFilterCat] = useState<string>("all");

  const [newCatLabel, setNewCatLabel] = useState("");
  const [isAddingCat, setIsAddingCat] = useState(false);
  const [isSavingCat, setIsSavingCat] = useState(false);

  const load = useCallback(async () => {
    if (!hasSupabaseConfig || !supabase) {
      setError(t("admin.error_no_supabase"));
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);

    const [catRes, itemRes] = await Promise.all([
      (supabase as any).from("menu_categories").select("*").order("sort_order"),
      (supabase as any).from("menu_items").select("*").order("sort_order"),
    ]);

    setIsLoading(false);

    if (catRes.error) {
      setError(
        catRes.error.message.includes("does not exist")
          ? t("admin.menu_sql_missing")
          : `Fehler: ${catRes.error.message}`,
      );
      return;
    }

    setCategories(catRes.data ?? []);
    setItems(itemRes.data ?? []);
  }, [t]);

  useEffect(() => { void load(); }, [load]);

  const saveItem = async (data: ItemFormState, id?: number) => {
    if (!supabase) return;
    setIsSaving(true);
    const payload = { ...data, tags: data.tags?.length ? data.tags : null };

    const res = id != null
      ? await (supabase as any).from("menu_items").update(payload).eq("id", id)
      : await (supabase as any).from("menu_items").insert([payload]);

    setIsSaving(false);
    if (res.error) { setError(`Fehler: ${res.error.message}`); return; }
    setEditingId(null);
    void load();
  };

  const deleteItem = async (id: number) => {
    if (!supabase) return;
    if (!window.confirm(t("admin.menu_delete_dish_confirm"))) return;
    await (supabase as any).from("menu_items").delete().eq("id", id);
    void load();
  };

  const saveCat = async () => {
    if (!supabase || !newCatLabel.trim()) return;
    setIsSavingCat(true);
    const maxOrder = categories.reduce((m, c) => Math.max(m, c.sort_order), 0);
    const id = newCatLabel.trim().toLowerCase().replace(/\s+/g, "_");
    await (supabase as any).from("menu_categories").insert([{ id, label: newCatLabel.trim(), sort_order: maxOrder + 1 }]);
    setIsSavingCat(false);
    setNewCatLabel("");
    setIsAddingCat(false);
    void load();
  };

  const deleteCat = async (id: string) => {
    if (!supabase) return;
    if (!window.confirm(t("admin.menu_delete_cat_confirm"))) return;
    await (supabase as any).from("menu_items").delete().eq("category_id", id);
    await (supabase as any).from("menu_categories").delete().eq("id", id);
    void load();
  };

  const moveCat = async (id: string, direction: "up" | "down") => {
    if (!supabase) return;
    const idx = categories.findIndex((c) => c.id === id);
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= categories.length) return;
    const a = categories[idx];
    const b = categories[swapIdx];
    await Promise.all([
      (supabase as any).from("menu_categories").update({ sort_order: b.sort_order }).eq("id", a.id),
      (supabase as any).from("menu_categories").update({ sort_order: a.sort_order }).eq("id", b.id),
    ]);
    void load();
  };

  const visibleItems = filterCat === "all" ? items : items.filter((i) => i.category_id === filterCat);
  const getCatLabel = (id: string) => categories.find((c) => c.id === id)?.label ?? id;

  if (isLoading) return <p className="py-10 text-center text-warm-dark/50">{t("admin.loading")}</p>;

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 whitespace-pre-wrap">
          {error}
          {error.includes("missing") || error.includes("fehlen") ? (
            <details className="mt-3">
              <summary className="cursor-pointer font-semibold">SQL-Setup</summary>
              <pre className="mt-2 overflow-x-auto rounded bg-red-100 p-3 text-xs">{SQL_SETUP}</pre>
            </details>
          ) : null}
        </div>
      )}

      {/* Kategorien */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-serif text-xl font-semibold">{t("admin.menu_categories")}</h3>
          <button
            onClick={() => setIsAddingCat((v) => !v)}
            className="flex items-center gap-1 rounded-sm border border-warm-dark/20 px-3 py-1.5 text-sm hover:bg-warm-dark hover:text-warm-cream"
          >
            <Plus size={14} /> {t("admin.menu_new_category")}
          </button>
        </div>

        {isAddingCat && (
          <div className="mb-3 flex gap-2">
            <input
              value={newCatLabel}
              onChange={(e) => setNewCatLabel(e.target.value)}
              placeholder={t("admin.menu_category_placeholder")}
              className="flex-1 rounded-sm border border-warm-dark/20 px-3 py-2 text-sm focus:border-accent focus:outline-none"
              onKeyDown={(e) => e.key === "Enter" && void saveCat()}
            />
            <button
              onClick={() => void saveCat()}
              disabled={isSavingCat || !newCatLabel.trim()}
              className="rounded-sm bg-warm-dark px-4 py-2 text-sm text-warm-cream disabled:opacity-50"
            >
              {isSavingCat ? "…" : t("admin.menu_add")}
            </button>
            <button onClick={() => setIsAddingCat(false)} className="px-3 py-2 text-warm-dark/50 hover:text-warm-dark">
              <X size={16} />
            </button>
          </div>
        )}

        {categories.length === 0 ? (
          <p className="text-sm text-warm-dark/40">{t("admin.menu_no_categories")}</p>
        ) : (
          <div className="divide-y divide-warm-dark/10">
            {categories.map((cat, idx) => (
              <div key={cat.id} className="flex items-center gap-2 py-2">
                <span className="flex-1 font-medium">{cat.label}</span>
                <span className="text-xs text-warm-dark/40">{items.filter((i) => i.category_id === cat.id).length} {t("admin.menu_dishes_count")}</span>
                <button onClick={() => void moveCat(cat.id, "up")} disabled={idx === 0} className="p-1 text-warm-dark/40 hover:text-warm-dark disabled:opacity-20"><ChevronUp size={14} /></button>
                <button onClick={() => void moveCat(cat.id, "down")} disabled={idx === categories.length - 1} className="p-1 text-warm-dark/40 hover:text-warm-dark disabled:opacity-20"><ChevronDown size={14} /></button>
                <button onClick={() => void deleteCat(cat.id)} className="p-1 text-red-400 hover:text-red-600"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Gerichte */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-xl font-semibold">{t("admin.menu_dishes")}</h3>
          <div className="flex items-center gap-2">
            <select
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value)}
              className="rounded-sm border border-warm-dark/20 px-3 py-1.5 text-sm focus:border-accent focus:outline-none"
            >
              <option value="all">{t("admin.menu_all_categories")}</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <button
              onClick={() => setEditingId("new")}
              disabled={categories.length === 0}
              className="flex items-center gap-1 rounded-sm bg-warm-dark px-3 py-1.5 text-sm text-warm-cream hover:bg-warm-dark/90 disabled:opacity-50"
            >
              <Plus size={14} /> {t("admin.menu_new_dish")}
            </button>
          </div>
        </div>

        {editingId === "new" && (
          <div className="mb-4">
            <ItemForm
              initial={{ ...emptyItem(), category_id: filterCat !== "all" ? filterCat : "" }}
              categories={categories}
              onSave={(data) => void saveItem(data)}
              onCancel={() => setEditingId(null)}
              isSaving={isSaving}
            />
          </div>
        )}

        {visibleItems.length === 0 && editingId !== "new" ? (
          <p className="py-6 text-center text-sm text-warm-dark/40">{t("admin.menu_no_dishes")}</p>
        ) : (
          <div className="divide-y divide-warm-dark/10">
            {visibleItems.map((item) => (
              <div key={item.id}>
                {editingId === item.id ? (
                  <div className="py-3">
                    <ItemForm
                      initial={{
                        category_id: item.category_id,
                        name: item.name,
                        description: item.description,
                        price: item.price,
                        tags: item.tags as MenuTag[] | null,
                        sort_order: item.sort_order,
                        active: item.active,
                      }}
                      categories={categories}
                      onSave={(data) => void saveItem(data, item.id)}
                      onCancel={() => setEditingId(null)}
                      isSaving={isSaving}
                    />
                  </div>
                ) : (
                  <div className={`flex items-start gap-3 py-3 ${!item.active ? "opacity-40" : ""}`}>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">{item.name}</p>
                      <p className="truncate text-sm text-warm-dark/55">{item.description}</p>
                      <p className="text-xs text-warm-dark/40 mt-0.5">
                        {getCatLabel(item.category_id)}{item.tags?.length ? ` · ${item.tags.join(", ")}` : ""}
                        {!item.active ? ` · ${t("admin.menu_hidden")}` : ""}
                      </p>
                    </div>
                    <span className="font-serif font-semibold whitespace-nowrap text-accent">{item.price} €</span>
                    <button onClick={() => setEditingId(item.id)} className="p-1.5 text-warm-dark/40 hover:text-warm-dark"><Pencil size={15} /></button>
                    <button onClick={() => void deleteItem(item.id)} className="p-1.5 text-red-400 hover:text-red-600"><Trash2 size={15} /></button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// ─── Einstellungen Tab ───────────────────────────────────────────────────────

function Field({
  label, value, onChange, type = "text", placeholder, hint,
}: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; hint?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-warm-dark/70">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
      />
      {hint && <p className="mt-1 text-xs text-warm-dark/40">{hint}</p>}
    </div>
  );
}

// ─── Medien / Bilder Tab ──────────────────────────────────────────────────────

const STORAGE_BUCKET = "media";

async function uploadToSupabase(file: File, path: string): Promise<string> {
  if (!supabase) throw new Error("Supabase nicht konfiguriert.");
  const { error } = await (supabase as any).storage
    .from(STORAGE_BUCKET)
    .upload(path, file, { upsert: true, contentType: file.type });
  if (error) throw new Error(error.message);
  const { data } = (supabase as any).storage.from(STORAGE_BUCKET).getPublicUrl(path);
  return data.publicUrl as string;
}

async function deleteFromSupabase(path: string): Promise<void> {
  if (!supabase) return;
  await (supabase as any).storage.from(STORAGE_BUCKET).remove([path]);
}

function storagePath(url: string): string {
  const marker = `/${STORAGE_BUCKET}/`;
  const idx = url.indexOf(marker);
  return idx === -1 ? url : url.slice(idx + marker.length);
}

type ImageSlot = {
  key: keyof RestaurantSettings;
  labelKey: string;
  storagePrefix: string;
};

const IMAGE_SLOTS: ImageSlot[] = [
  { key: "heroImageUrl",  labelKey: "admin.media_hero",     storagePrefix: "hero" },
  { key: "logoUrl",       labelKey: "admin.media_logo",     storagePrefix: "logo" },
  { key: "gallery1Url",   labelKey: "admin.media_gallery1", storagePrefix: "gallery/1" },
  { key: "gallery2Url",   labelKey: "admin.media_gallery2", storagePrefix: "gallery/2" },
  { key: "gallery3Url",   labelKey: "admin.media_gallery3", storagePrefix: "gallery/3" },
  { key: "gallery4Url",   labelKey: "admin.media_gallery4", storagePrefix: "gallery/4" },
  { key: "about1Url",     labelKey: "admin.media_about1",   storagePrefix: "about/1" },
  { key: "about2Url",     labelKey: "admin.media_about2",   storagePrefix: "about/2" },
];

function ImageCard({
  slot,
  currentUrl,
  onUploaded,
  onDeleted,
}: {
  slot: ImageSlot;
  currentUrl: string;
  onUploaded: (key: keyof RestaurantSettings, url: string) => void;
  onDeleted: (key: keyof RestaurantSettings) => void;
}) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) { setError(t("admin.media_invalid_type")); return; }
    if (file.size > 5 * 1024 * 1024) { setError(t("admin.media_too_large")); return; }
    setError(null);
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() ?? "jpg";
      const path = `${slot.storagePrefix}.${ext}`;
      const url = await uploadToSupabase(file, path);
      onUploaded(slot.key, url);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!currentUrl) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteFromSupabase(storagePath(currentUrl));
      onDeleted(slot.key);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="rounded-lg border border-warm-dark/15 bg-white p-4 shadow-sm flex flex-col gap-3">
      <p className="text-sm font-semibold text-warm-dark/80">{t(slot.labelKey)}</p>

      {/* Preview */}
      <div
        className="relative w-full aspect-video rounded-sm bg-warm-cream/60 border border-dashed border-warm-dark/20 overflow-hidden flex items-center justify-center group cursor-pointer"
        onClick={() => !uploading && !deleting && inputRef.current?.click()}
      >
        {currentUrl ? (
          <>
            <img src={currentUrl} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <Upload size={28} className="text-white" />
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 text-warm-dark/30">
            {uploading ? <Loader2 size={28} className="animate-spin text-accent" /> : <Image size={28} />}
            <span className="text-xs">{t("admin.media_click_upload")}</span>
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
            <Loader2 size={28} className="animate-spin text-accent" />
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleFile(f); e.target.value = ""; }}
      />

      {error && <p className="text-xs text-red-600">{error}</p>}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading || deleting}
          className="flex-1 flex items-center justify-center gap-1.5 rounded-sm border border-warm-dark/20 px-3 py-2 text-xs font-medium hover:bg-warm-dark hover:text-warm-cream disabled:opacity-50 transition-colors"
        >
          {uploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
          {t("admin.media_upload")}
        </button>
        {currentUrl && (
          <button
            type="button"
            onClick={() => void handleDelete()}
            disabled={uploading || deleting}
            className="flex items-center justify-center gap-1.5 rounded-sm border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors"
          >
            {deleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
            {t("admin.media_delete")}
          </button>
        )}
      </div>
    </div>
  );
}

function MediaTab() {
  const { t } = useTranslation();
  const [form, setForm] = useState<RestaurantSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    loadSettings().then((s) => { setForm(s); setIsLoading(false); });
  }, []);

  const handleUploaded = (key: keyof RestaurantSettings, url: string) => {
    setForm((prev) => prev ? { ...prev, [key]: url } : prev);
  };

  const handleDeleted = (key: keyof RestaurantSettings) => {
    setForm((prev) => prev ? { ...prev, [key]: "" } : prev);
  };

  const handleSave = async () => {
    if (!form) return;
    setIsSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);
    const err = await saveSettings(form);
    setIsSaving(false);
    if (err) {
      setErrorMsg(`Fehler: ${err}`);
    } else {
      setSuccessMsg(t("admin.media_saved"));
      setTimeout(() => setSuccessMsg(null), 4000);
    }
  };

  if (!hasSupabaseConfig) {
    return (
      <div className="rounded-sm border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
        {t("admin.error_no_supabase")}
      </div>
    );
  }

  if (isLoading || !form) {
    return <p className="py-10 text-center text-warm-dark/50">{t("admin.settings_loading")}</p>;
  }

  return (
    <div className="space-y-6">
      {successMsg && (
        <div className="rounded-sm border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{successMsg}</div>
      )}
      {errorMsg && (
        <div className="rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errorMsg}</div>
      )}

      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.media_title")}</h3>
        <p className="mb-5 text-xs text-warm-dark/50">{t("admin.media_desc")}</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {IMAGE_SLOTS.map((slot) => (
            <ImageCard
              key={slot.key}
              slot={slot}
              currentUrl={(form[slot.key] as string) || ""}
              onUploaded={handleUploaded}
              onDeleted={handleDeleted}
            />
          ))}
        </div>
      </section>

      <div className="flex justify-end">
        <button
          onClick={() => void handleSave()}
          disabled={isSaving}
          className="flex items-center gap-2 rounded-sm bg-accent px-6 py-3 text-sm font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
        >
          <Save size={16} />
          {isSaving ? t("admin.settings_saving") : t("admin.settings_save")}
        </button>
      </div>
    </div>
  );
}

// ─── Einstellungen Tab ────────────────────────────────────────────────────────

type HourRow = { day: string; time: string };

function SettingsTab() {
  const { t } = useTranslation();
  const [form, setForm] = useState<RestaurantSettings | null>(null);
  const [hours, setHours] = useState<HourRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sqlMissing, setSqlMissing] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    loadSettings().then((s) => {
      setForm(s);
      setHours(parsedHours(s.hoursJson));
      setIsLoading(false);
    });
  }, []);

  const set = (key: keyof RestaurantSettings, value: string) =>
    setForm((prev) => prev ? { ...prev, [key]: value } : prev);

  const setHourRow = (i: number, field: keyof HourRow, value: string) =>
    setHours((prev) => prev.map((r, idx) => idx === i ? { ...r, [field]: value } : r));

  const addHourRow = () => setHours((prev) => [...prev, { day: "", time: "" }]);
  const removeHourRow = (i: number) => setHours((prev) => prev.filter((_, idx) => idx !== i));

  const handleSave = async () => {
    if (!form) return;
    setIsSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    const merged: RestaurantSettings = { ...form, hoursJson: JSON.stringify(hours) };
    const err = await saveSettings(merged);
    setIsSaving(false);

    if (err) {
      if (err.includes("does not exist") || err.includes("relation")) {
        setSqlMissing(true);
        setErrorMsg(t("admin.settings_sql_missing"));
      } else {
        setErrorMsg(`Fehler: ${err}`);
      }
    } else {
      setSuccessMsg(t("admin.settings_saved"));
      setTimeout(() => setSuccessMsg(null), 4000);
    }
  };

  if (isLoading || !form) return <p className="py-10 text-center text-warm-dark/50">{t("admin.settings_loading")}</p>;

  return (
    <div className="space-y-6">
      {successMsg && (
        <div className="rounded-sm border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{successMsg}</div>
      )}
      {errorMsg && (
        <div className="rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMsg}
          {sqlMissing && (
            <details className="mt-3">
              <summary className="cursor-pointer font-semibold">SQL-Setup</summary>
              <pre className="mt-2 overflow-x-auto rounded bg-red-100 p-3 text-xs">{SQL_SETTINGS_SETUP}</pre>
            </details>
          )}
        </div>
      )}

      {/* Restaurant */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-4">{t("admin.settings_restaurant")}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("admin.settings_name_label")} value={form.name} onChange={(v) => set("name", v)} placeholder={t("admin.settings_name_placeholder")} />
          <Field label={t("admin.settings_tagline_label")} value={form.tagline} onChange={(v) => set("tagline", v)} placeholder={t("admin.settings_tagline_placeholder")} />
        </div>
      </section>

      {/* Philosophie */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.settings_philosophy")}</h3>
        <p className="mb-4 text-xs text-warm-dark/50">{t("admin.settings_philosophy_desc")}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("admin.settings_about_eyebrow")} value={form.aboutEyebrow} onChange={(v) => set("aboutEyebrow", v)} placeholder={t("admin.settings_about_eyebrow_placeholder")} />
          <Field label={t("admin.settings_about_title")} value={form.aboutTitle} onChange={(v) => set("aboutTitle", v)} placeholder={t("admin.settings_about_title_placeholder")} />
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.settings_about_description")}</label>
            <textarea
              rows={2}
              value={form.aboutDescription}
              onChange={(e) => set("aboutDescription", e.target.value)}
              placeholder={t("admin.settings_about_description_placeholder")}
              className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none resize-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.settings_about_quote")}</label>
            <textarea
              rows={2}
              value={form.aboutQuote}
              onChange={(e) => set("aboutQuote", e.target.value)}
              placeholder={t("admin.settings_about_quote_placeholder")}
              className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none resize-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.settings_about_body")}</label>
            <textarea
              rows={3}
              value={form.aboutBody}
              onChange={(e) => set("aboutBody", e.target.value)}
              placeholder={t("admin.settings_about_body_placeholder")}
              className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none resize-none"
            />
          </div>
        </div>

        <p className="mt-5 mb-3 text-xs font-semibold text-warm-dark/60 uppercase tracking-wide">{t("admin.settings_features")}</p>
        <div className="grid gap-5">
          {([
            { titleKey: "feature1Title" as const, descKey: "feature1Desc" as const, label: t("admin.settings_feature1") },
            { titleKey: "feature2Title" as const, descKey: "feature2Desc" as const, label: t("admin.settings_feature2") },
            { titleKey: "feature3Title" as const, descKey: "feature3Desc" as const, label: t("admin.settings_feature3") },
          ]).map((f) => (
            <div key={f.titleKey} className="rounded-sm border border-warm-dark/10 p-3 grid gap-3 sm:grid-cols-2">
              <p className="sm:col-span-2 text-xs font-medium text-warm-dark/50">{f.label}</p>
              <Field label={t("admin.settings_feature_title")} value={form[f.titleKey]} onChange={(v) => set(f.titleKey, v)} placeholder="z.B. Pasta Fresca" />
              <Field label={t("admin.settings_feature_desc")} value={form[f.descKey]} onChange={(v) => set(f.descKey, v)} placeholder="z.B. Täglich frisch zubereitet..." />
            </div>
          ))}
        </div>
      </section>

      {/* Kontakt */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-4">{t("admin.settings_contact")}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("admin.settings_phone_label")} value={form.phone} onChange={(v) => set("phone", v)} placeholder="+49 000 000000" hint={t("admin.settings_phone_hint")} />
          <Field label={t("admin.settings_phone_display_label")} value={form.phoneDisplay} onChange={(v) => set("phoneDisplay", v)} placeholder="000 000 000" hint={t("admin.settings_phone_display_hint")} />
          <Field label={t("admin.settings_email_label")} value={form.email} onChange={(v) => set("email", v)} type="email" placeholder="info@restaurant.de" />
          <Field label={t("admin.settings_street_label")} value={form.street} onChange={(v) => set("street", v)} placeholder={t("admin.settings_maps_placeholder")} />
          <Field label={t("admin.settings_city_label")} value={form.city} onChange={(v) => set("city", v)} placeholder="12345 Stadt" />
          <Field label={t("admin.settings_maps_label")} value={form.mapsQuery} onChange={(v) => set("mapsQuery", v)} placeholder={t("admin.settings_maps_placeholder")} hint={t("admin.settings_maps_hint")} />
        </div>
      </section>

      {/* Öffnungszeiten */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-serif text-xl font-semibold">{t("admin.settings_hours")}</h3>
          <button
            onClick={addHourRow}
            className="flex items-center gap-1 rounded-sm border border-warm-dark/20 px-3 py-1.5 text-sm hover:bg-warm-dark hover:text-warm-cream"
          >
            <Plus size={14} /> {t("admin.settings_hours_add")}
          </button>
        </div>
        <div className="space-y-2">
          {hours.map((row, i) => (
            <div key={i} className="flex gap-2 items-center">
              <input
                value={row.day}
                onChange={(e) => setHourRow(i, "day", e.target.value)}
                placeholder={t("admin.settings_hours_day_placeholder")}
                className="flex-1 rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
              />
              <input
                value={row.time}
                onChange={(e) => setHourRow(i, "time", e.target.value)}
                placeholder={t("admin.settings_hours_time_placeholder")}
                className="flex-1 rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
              />
              <button onClick={() => removeHourRow(i)} className="p-2 text-red-400 hover:text-red-600">
                <X size={15} />
              </button>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-warm-dark/40">{t("admin.settings_hours_hint")}</p>
      </section>

      {/* Social */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-4">{t("admin.settings_social")}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("admin.settings_instagram_label")} value={form.instagramUrl} onChange={(v) => set("instagramUrl", v)} placeholder="https://instagram.com/..." />
          <Field label={t("admin.settings_facebook_label")} value={form.facebookUrl} onChange={(v) => set("facebookUrl", v)} placeholder="https://facebook.com/..." />
        </div>
      </section>

      {/* Impressum / Rechtliches */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.settings_legal")}</h3>
        <p className="mb-4 text-xs text-warm-dark/50">{t("admin.settings_legal_desc")}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("admin.settings_company_label")} value={form.companyName} onChange={(v) => set("companyName", v)} placeholder="Muster GmbH" />
          <Field label={t("admin.settings_manager_label")} value={form.geschaeftsfuehrer} onChange={(v) => set("geschaeftsfuehrer", v)} placeholder="Max Mustermann" />
          <Field label={t("admin.settings_legal_street_label")} value={form.legalStreet} onChange={(v) => set("legalStreet", v)} placeholder="Musterstraße 1" />
          <Field label={t("admin.settings_legal_city_label")} value={form.legalCity} onChange={(v) => set("legalCity", v)} placeholder="12345 Musterstadt" />
          <Field label={t("admin.settings_legal_phone_label")} value={form.legalPhone} onChange={(v) => set("legalPhone", v)} placeholder="+49 000 000000" />
          <Field label={t("admin.settings_legal_email_label")} value={form.legalEmail} onChange={(v) => set("legalEmail", v)} type="email" placeholder="info@restaurant.de" />
          <Field label={t("admin.settings_hr_label")} value={form.hrNummer} onChange={(v) => set("hrNummer", v)} placeholder="HRB 00000" />
          <Field label={t("admin.settings_tax_label")} value={form.steuernummer} onChange={(v) => set("steuernummer", v)} placeholder="000/0000/0000" />
          <Field label={t("admin.settings_vat_label")} value={form.ustId} onChange={(v) => set("ustId", v)} placeholder="DE000000000" />
        </div>
      </section>

      {/* Speichern */}
      <div className="flex justify-end">
        <button
          onClick={() => void handleSave()}
          disabled={isSaving}
          className="flex items-center gap-2 rounded-sm bg-accent px-6 py-3 text-sm font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
        >
          <Save size={16} />
          {isSaving ? t("admin.settings_saving") : t("admin.settings_save")}
        </button>
      </div>
    </div>
  );
}

// ─── Karriere Tab ────────────────────────────────────────────────────────────

const emptyJob = (): CareerJobDraft => ({
  title: "", description: "", area: "", hours: "", active: true, sort_order: 0,
});

function JobForm({
  initial, onSave, onCancel, isSaving,
}: {
  initial: CareerJobDraft;
  onSave: (d: CareerJobDraft) => void;
  onCancel: () => void;
  isSaving: boolean;
}) {
  const { t } = useTranslation();
  const [form, setForm] = useState<CareerJobDraft>(initial);
  const set = (k: keyof CareerJobDraft, v: unknown) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="grid gap-3 rounded-lg border border-warm-dark/15 bg-warm-cream/50 p-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.career_title_label")}</label>
        <input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder={t("admin.career_title_placeholder")}
          className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none" />
      </div>
      <div className="sm:col-span-2">
        <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.career_desc_label")}</label>
        <textarea rows={3} value={form.description} onChange={(e) => set("description", e.target.value)}
          placeholder={t("admin.career_desc_placeholder")}
          className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none resize-none" />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.career_area_label")}</label>
        <input value={form.area} onChange={(e) => set("area", e.target.value)} placeholder={t("admin.career_area_placeholder")}
          className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none" />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.career_hours_label")}</label>
        <input value={form.hours} onChange={(e) => set("hours", e.target.value)} placeholder={t("admin.career_hours_placeholder")}
          className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none" />
      </div>
      <div className="sm:col-span-2 flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} className="accent-accent" />
          {t("admin.career_active_label")}
        </label>
        <div className="flex gap-2">
          <button type="button" onClick={onCancel}
            className="flex items-center gap-1 rounded-sm border border-warm-dark/20 px-4 py-2 text-sm hover:bg-warm-dark/5">
            <X size={14} /> {t("admin.cancel")}
          </button>
          <button type="button" disabled={isSaving || !form.title || !form.area || !form.hours}
            onClick={() => onSave(form)}
            className="flex items-center gap-1 rounded-sm bg-warm-dark px-4 py-2 text-sm text-warm-cream hover:bg-warm-dark/90 disabled:opacity-50">
            <Check size={14} /> {isSaving ? t("admin.saving") : t("admin.save")}
          </button>
        </div>
      </div>
    </div>
  );
}

function CareerTab() {
  const { t } = useTranslation();
  const [jobs, setJobs] = useState<CareerJob[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | "new" | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sqlMissing, setSqlMissing] = useState(false);

  const [careerVisible, setCareerVisible] = useState(true);
  const [isTogglingVisibility, setIsTogglingVisibility] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    const data = await loadJobs();
    setJobs(data);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!hasSupabaseConfig || !supabase) { setIsLoading(false); return; }
    void load();
    (supabase as any)
      .from("restaurant_settings")
      .select("value")
      .eq("key", "careerVisible")
      .maybeSingle()
      .then(({ data }: any) => {
        if (data) setCareerVisible(data.value !== "false");
      });
  }, [load]);

  const toggleVisibility = async (visible: boolean) => {
    if (!hasSupabaseConfig || !supabase) return;
    setIsTogglingVisibility(true);
    await (supabase as any)
      .from("restaurant_settings")
      .upsert([{ key: "careerVisible", value: String(visible) }], { onConflict: "key" });
    setCareerVisible(visible);
    setIsTogglingVisibility(false);
  };

  const handleSave = async (draft: CareerJobDraft, id?: number) => {
    setIsSaving(true);
    setError(null);
    const err = await saveJob(draft, id);
    setIsSaving(false);
    if (err) {
      if (err.includes("does not exist") || err.includes("relation")) {
        setSqlMissing(true);
        setError(t("admin.career_sql_missing"));
      } else {
        setError(`Fehler: ${err}`);
      }
      return;
    }
    setEditingId(null);
    void load();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm(t("admin.career_delete_confirm"))) return;
    await deleteJob(id);
    void load();
  };

  if (isLoading) return <p className="py-10 text-center text-warm-dark/50">{t("admin.loading")}</p>;

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          {sqlMissing && (
            <details className="mt-3">
              <summary className="cursor-pointer font-semibold">SQL-Setup</summary>
              <pre className="mt-2 overflow-x-auto rounded bg-red-100 p-3 text-xs">{SQL_CAREER_SETUP}</pre>
            </details>
          )}
        </div>
      )}

      {/* Sichtbarkeit */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-xl font-semibold">{t("admin.career_section_title")}</h3>
            <p className="mt-1 text-sm text-warm-dark/55">{t("admin.career_section_desc")}</p>
          </div>
          <button
            onClick={() => void toggleVisibility(!careerVisible)}
            disabled={isTogglingVisibility}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none disabled:opacity-50 ${
              careerVisible ? "bg-accent" : "bg-warm-dark/20"
            }`}
          >
            <span className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ${
              careerVisible ? "translate-x-5" : "translate-x-0"
            }`} />
          </button>
        </div>
        <p className="mt-3 text-xs text-warm-dark/40">
          Status: <span className={careerVisible ? "text-green-600 font-medium" : "text-red-500 font-medium"}>
            {careerVisible ? t("admin.career_visible") : t("admin.career_hidden")}
          </span>
        </p>
      </section>

      {/* Stellen */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-serif text-xl font-semibold">{t("admin.career_jobs_title")}</h3>
          <button
            onClick={() => setEditingId("new")}
            className="flex items-center gap-1 rounded-sm bg-warm-dark px-3 py-1.5 text-sm text-warm-cream hover:bg-warm-dark/90"
          >
            <Plus size={14} /> {t("admin.career_new_job")}
          </button>
        </div>

        {editingId === "new" && (
          <div className="mb-4">
            <JobForm
              initial={emptyJob()}
              onSave={(d) => void handleSave(d)}
              onCancel={() => setEditingId(null)}
              isSaving={isSaving}
            />
          </div>
        )}

        {jobs.length === 0 && editingId !== "new" ? (
          <p className="py-6 text-center text-sm text-warm-dark/40">{t("admin.career_no_jobs")}</p>
        ) : (
          <div className="divide-y divide-warm-dark/10">
            {jobs.map((job) => (
              <div key={job.id}>
                {editingId === job.id ? (
                  <div className="py-3">
                    <JobForm
                      initial={{ title: job.title, description: job.description, area: job.area, hours: job.hours, active: job.active, sort_order: job.sort_order }}
                      onSave={(d) => void handleSave(d, job.id)}
                      onCancel={() => setEditingId(null)}
                      isSaving={isSaving}
                    />
                  </div>
                ) : (
                  <div className={`flex items-start gap-3 py-3 ${!job.active ? "opacity-40" : ""}`}>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">{job.title}</p>
                      <p className="text-xs text-warm-dark/50 mt-0.5">
                        {job.area} · {job.hours}
                        {!job.active && ` · ${t("admin.career_hidden")}`}
                      </p>
                      <p className="truncate text-sm text-warm-dark/55 mt-1">{job.description}</p>
                    </div>
                    <button onClick={() => setEditingId(job.id)} className="p-1.5 text-warm-dark/40 hover:text-warm-dark"><Pencil size={15} /></button>
                    <button onClick={() => void handleDelete(job.id)} className="p-1.5 text-red-400 hover:text-red-600"><Trash2 size={15} /></button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// ─── SQL Setup ────────────────────────────────────────────────────────────────

const SQL_CAREER_SETUP = `create table public.career_jobs (
  id bigint generated by default as identity primary key,
  title text not null,
  description text not null,
  area text not null,
  hours text not null,
  active boolean not null default true,
  sort_order integer not null default 0
);
alter table public.career_jobs enable row level security;
create policy "public_read_jobs" on public.career_jobs for select to anon using (true);
create policy "anon_write_jobs" on public.career_jobs for all to anon using (true) with check (true);`;

const SQL_SETTINGS_SETUP = `create table public.restaurant_settings (
  key text primary key,
  value text not null default ''
);
alter table public.restaurant_settings enable row level security;
create policy "public_read_settings" on public.restaurant_settings for select to anon using (true);
create policy "anon_write_settings" on public.restaurant_settings for all to anon using (true) with check (true);`;

const SQL_SETUP = `create table public.menu_categories (
  id text primary key,
  label text not null,
  sort_order integer not null default 0
);
create table public.menu_items (
  id bigint generated by default as identity primary key,
  created_at timestamp with time zone default now(),
  category_id text not null references menu_categories(id) on delete cascade,
  name text not null,
  description text not null,
  price text not null,
  tags text[] null,
  sort_order integer not null default 0,
  active boolean not null default true
);
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
create policy "public_read_categories" on public.menu_categories for select to anon using (true);
create policy "public_read_items" on public.menu_items for select to anon using (true);
create policy "anon_write_categories" on public.menu_categories for all to anon using (true) with check (true);
create policy "anon_write_items" on public.menu_items for all to anon using (true) with check (true);`;

// ─── Haupt-Dashboard ──────────────────────────────────────────────────────────

type Tab = "reservierungen" | "speisekarte" | "karriere" | "medien" | "einstellungen";

const AdminDashboard = () => {
  const { t } = useTranslation();

  // Render admin SEO blocker first via fragment below; keep state hooks intact.
  const [inputPassword, setInputPassword] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("reservierungen");

  const [rows, setRows] = useState<ReservationRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const configuredPassword = import.meta.env.VITE_ADMIN_DASHBOARD_PASSWORD;

  const totals = useMemo(() => ({
    reservationCount: rows.length,
    guestCount: rows.reduce((sum, row) => sum + normalizeGuests(row.guests), 0),
  }), [rows]);

  const loadReservations = async () => {
    if (!hasSupabaseConfig || !supabase) {
      setLoadError(t("admin.error_no_supabase"));
      return;
    }
    setLoadError(null);
    setIsLoading(true);

    const columns = "id, created_at, name, email, date, time, guests, notes";
    let response = await (supabase as any)
      .from("Reservierung")
      .select(columns)
      .order("date", { ascending: true })
      .order("time", { ascending: true });

    let { data, error } = response;

    if (error?.message?.toLowerCase().includes("does not exist")) {
      response = await (supabase as any)
        .from("reservierung")
        .select(columns)
        .order("date", { ascending: true })
        .order("time", { ascending: true });
      data = response.data;
      error = response.error;
    }

    setIsLoading(false);

    if (error) {
      const details = [error.message, error.details, error.hint].filter(Boolean).join(" | ");
      setLoadError(`Fehler: ${details || "Unbekannter Fehler"}`);
      return;
    }

    setRows(sortByDateAndTime((data ?? []) as ReservationRow[]));
  };

  const handleLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginError(null);

    if (!configuredPassword) {
      setLoginError(t("admin.login_error_no_pw"));
      return;
    }
    if (inputPassword !== configuredPassword) {
      setLoginError(t("admin.login_error_wrong"));
      return;
    }

    setIsAuthenticated(true);
    void loadReservations();
  };

  const TAB_LABELS: Record<Tab, string> = {
    reservierungen: t("admin.tab_reservations"),
    speisekarte: t("admin.tab_menu"),
    karriere: t("admin.tab_career"),
    medien: t("admin.tab_media"),
    einstellungen: t("admin.tab_settings"),
  };

  return (
    <>
      <Seo
        title={`${t("admin.dashboard")} – ${restaurantConfig.admin.title}`}
        description="Internes Admin-Dashboard."
        path="/admin"
        noindex
        hreflang={false}
      />
    <main className="min-h-screen bg-warm-cream px-4 py-8 text-warm-dark sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-6xl">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-accent">{restaurantConfig.admin.title}</p>
            <h1 className="font-serif text-3xl font-bold sm:text-4xl">{t("admin.dashboard")}</h1>
            <p className="mt-1 text-sm text-warm-dark/60">{t("admin.subtitle")}</p>
          </div>
          <a
            href="/"
            className="rounded-sm border border-warm-dark/20 px-4 py-2 text-sm font-medium transition-colors hover:bg-warm-dark hover:text-warm-cream"
          >
            {t("admin.to_website")}
          </a>
          <LanguageSwitcher />
        </div>

        {/* Login */}
        {!isAuthenticated ? (
          <section className="mx-auto max-w-md rounded-lg border border-warm-dark/15 bg-white p-6 shadow-sm">
            <h2 className="font-serif text-2xl font-semibold">{t("admin.login_title")}</h2>
            <p className="mt-2 text-sm text-warm-dark/70">{t("admin.login_desc")}</p>
            <form onSubmit={handleLogin} className="mt-5 space-y-3">
              <input
                type="password"
                value={inputPassword}
                onChange={(e) => setInputPassword(e.target.value)}
                placeholder={t("admin.password_placeholder")}
                className="w-full rounded-sm border border-warm-dark/20 bg-warm-cream px-4 py-2.5 text-sm focus:border-accent focus:outline-none"
                required
              />
              {loginError && (
                <p className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{loginError}</p>
              )}
              <button
                type="submit"
                className="w-full rounded-sm bg-warm-dark px-4 py-2.5 text-sm font-medium text-warm-cream transition-colors hover:bg-warm-dark/90"
              >
                {t("admin.login_btn")}
              </button>
            </form>
          </section>
        ) : (
          <>
            {/* Tabs */}
            <div className="mb-6 flex gap-1 border-b border-warm-dark/15">
              {(["reservierungen", "speisekarte", "karriere", "medien", "einstellungen"] as Tab[]).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-5 py-3 text-sm font-medium transition-colors ${
                    activeTab === tab
                      ? "border-b-2 border-accent text-accent"
                      : "text-warm-dark/50 hover:text-warm-dark"
                  }`}
                >
                  {TAB_LABELS[tab]}
                </button>
              ))}
            </div>

            {/* Reservierungen Tab */}
            {activeTab === "reservierungen" && (
              <>
                <section className="mb-6 grid gap-4 sm:grid-cols-2">
                  <article className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
                    <p className="text-sm text-warm-dark/65">{t("admin.reservations_total")}</p>
                    <p className="mt-1 font-serif text-4xl font-bold">{totals.reservationCount}</p>
                  </article>
                  <article className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
                    <p className="text-sm text-warm-dark/65">{t("admin.guests_total")}</p>
                    <p className="mt-1 font-serif text-4xl font-bold">{totals.guestCount}</p>
                  </article>
                </section>

                <section className="rounded-lg border border-warm-dark/15 bg-white p-4 shadow-sm sm:p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-serif text-2xl font-semibold">{t("admin.reservations_title")}</h2>
                    <button
                      onClick={() => void loadReservations()}
                      type="button"
                      disabled={isLoading}
                      className="rounded-sm border border-warm-dark/20 px-4 py-2 text-sm font-medium transition-colors hover:bg-warm-dark hover:text-warm-cream disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isLoading ? t("admin.loading") : t("admin.refresh")}
                    </button>
                  </div>

                  {loadError && (
                    <p className="mb-4 rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{loadError}</p>
                  )}

                  <div className="overflow-x-auto">
                    <table className="min-w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-warm-dark/15 text-warm-dark/70">
                          <th className="px-2 py-3 font-medium">{t("admin.col_date")}</th>
                          <th className="px-2 py-3 font-medium">{t("admin.col_time")}</th>
                          <th className="px-2 py-3 font-medium">{t("admin.col_name")}</th>
                          <th className="px-2 py-3 font-medium">{t("admin.col_email")}</th>
                          <th className="px-2 py-3 font-medium">{t("admin.col_guests")}</th>
                          <th className="px-2 py-3 font-medium">{t("admin.col_notes")}</th>
                          <th className="px-2 py-3 font-medium">{t("admin.col_received")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-2 py-6 text-center text-warm-dark/55">
                              {t("admin.no_reservations")}
                            </td>
                          </tr>
                        ) : (
                          rows.map((row) => (
                            <tr key={row.id} className="border-b border-warm-dark/10">
                              <td className="px-2 py-3">{row.date || "-"}</td>
                              <td className="px-2 py-3">{row.time || "-"}</td>
                              <td className="px-2 py-3">{row.name || "-"}</td>
                              <td className="px-2 py-3">{row.email || "-"}</td>
                              <td className="px-2 py-3">{row.guests || "-"}</td>
                              <td className="px-2 py-3">{row.notes || "-"}</td>
                              <td className="px-2 py-3">{formatCreatedAt(row.created_at)}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}

            {activeTab === "speisekarte" && <MenuTab />}
            {activeTab === "karriere" && <CareerTab />}
            {activeTab === "medien" && <MediaTab />}
            {activeTab === "einstellungen" && <SettingsTab />}
          </>
        )}
      </div>
    </main>
    </>
  );
};

export default AdminDashboard;
