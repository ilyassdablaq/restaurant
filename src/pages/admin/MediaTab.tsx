import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Save, Upload, Image, Loader2, Trash2, Plus, Video, X } from "lucide-react";
import { supabase, hasSupabaseConfig } from "@/integrations/client";
import { loadSettings, saveSettings, type RestaurantSettings } from "@/hooks/useRestaurantSettings";
import {
  loadGalleryImages, addGalleryImage, deleteGalleryImage,
  type GalleryImage, SQL_GALLERY_SETUP,
} from "@/hooks/useGalleryImages";
import {
  loadHeroImages, addHeroImage, deleteHeroImage,
  type HeroImage, SQL_HERO_IMAGES_SETUP,
} from "@/hooks/useHeroImages";

const STORAGE_BUCKET = "media";

async function uploadFile(file: File, path: string): Promise<string> {
  if (!supabase) throw new Error("Supabase nicht konfiguriert.");
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, file, { upsert: true, contentType: file.type });
  if (error) throw new Error(error.message);
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  return `${data.publicUrl}?t=${Date.now()}`;
}

async function deleteFile(url: string): Promise<void> {
  if (!supabase || !url) return;
  const marker = `/${STORAGE_BUCKET}/`;
  const clean = url.split("?")[0];
  const idx = clean.indexOf(marker);
  const path = idx === -1 ? clean : clean.slice(idx + marker.length);
  await supabase.storage.from(STORAGE_BUCKET).remove([path]);
}

// ── Fixed slot card (image only) ──────────────────────────────────────────────

type FixedSlot = { key: keyof RestaurantSettings; labelKey: string; storagePrefix: string };

const FIXED_SLOTS: FixedSlot[] = [
  { key: "logoUrl",    labelKey: "admin.media_logo",   storagePrefix: "logo" },
  { key: "about1Url",  labelKey: "admin.media_about1", storagePrefix: "about/1" },
  { key: "about2Url",  labelKey: "admin.media_about2", storagePrefix: "about/2" },
];

function FixedImageCard({
  slot, currentUrl, restaurantId, onUploaded, onDeleted,
}: {
  slot: FixedSlot; currentUrl: string; restaurantId: string;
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
      const url = await uploadFile(file, `${restaurantId}/${slot.storagePrefix}.${ext}`);
      onUploaded(slot.key, url);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteFile(currentUrl);
      onDeleted(slot.key);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="rounded-lg border border-warm-dark/15 bg-white p-3 shadow-sm flex flex-col gap-2 sm:p-4 sm:gap-3">
      <p className="text-xs font-semibold text-warm-dark/80 sm:text-sm">{t(slot.labelKey)}</p>
      <button
        type="button"
        aria-label={t(slot.labelKey)}
        className="relative w-full aspect-video rounded-sm bg-warm-cream/60 border border-dashed border-warm-dark/20 overflow-hidden flex items-center justify-center group cursor-pointer text-left"
        onClick={() => !uploading && !deleting && inputRef.current?.click()}
      >
        {currentUrl ? (
          <>
            <img src={currentUrl} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <Upload size={24} className="text-white" />
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 text-warm-dark/30">
            {uploading ? <Loader2 size={24} className="animate-spin text-accent" /> : <Image size={24} />}
            <span className="text-xs">{t("admin.media_click_upload")}</span>
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
            <Loader2 size={24} className="animate-spin text-accent" />
          </div>
        )}
      </button>
      <input ref={inputRef} type="file" accept="image/*" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleFile(f); e.target.value = ""; }} />
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading || deleting}
          className="flex-1 flex items-center justify-center gap-1 rounded-sm border border-warm-dark/20 px-2 py-2.5 text-xs font-medium hover:bg-warm-dark hover:text-warm-cream disabled:opacity-50 transition-colors min-h-[44px]">
          {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          <span className="hidden sm:inline">{t("admin.media_upload")}</span>
        </button>
        {currentUrl && (
          <button type="button" onClick={() => void handleDelete()} disabled={uploading || deleting}
            className="flex items-center justify-center gap-1 rounded-sm border border-red-200 px-2 py-2.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors min-h-[44px]">
            {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            <span className="hidden sm:inline">{t("admin.media_delete")}</span>
          </button>
        )}
      </div>
    </div>
  );
}

// ── Hero card (image OR video) ────────────────────────────────────────────────

function HeroMediaCard({
  imageUrl, videoUrl, restaurantId, onImageUploaded, onVideoUploaded, onImageDeleted, onVideoDeleted,
}: {
  imageUrl: string; videoUrl: string; restaurantId: string;
  onImageUploaded: (url: string) => void; onVideoUploaded: (url: string) => void;
  onImageDeleted: () => void; onVideoDeleted: () => void;
}) {
  const { t } = useTranslation();
  const imgRef = useRef<HTMLInputElement>(null);
  const vidRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<"image" | "video" | null>(null);
  const [deleting, setDeleting] = useState<"image" | "video" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"image" | "video">(videoUrl ? "video" : "image");

  const handleImage = async (file: File) => {
    if (!file.type.startsWith("image/")) { setError(t("admin.media_invalid_type")); return; }
    if (file.size > 5 * 1024 * 1024) { setError(t("admin.media_too_large")); return; }
    setError(null); setUploading("image");
    try {
      const ext = file.name.split(".").pop() ?? "jpg";
      const url = await uploadFile(file, `${restaurantId}/hero.${ext}`);
      onImageUploaded(url);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setUploading(null); }
  };

  const handleVideo = async (file: File) => {
    if (!file.type.startsWith("video/")) { setError(t("admin.media_invalid_video_type")); return; }
    if (file.size > 100 * 1024 * 1024) { setError(t("admin.media_video_too_large")); return; }
    setError(null); setUploading("video");
    try {
      const ext = file.name.split(".").pop() ?? "mp4";
      const url = await uploadFile(file, `${restaurantId}/hero-video.${ext}`);
      onVideoUploaded(url);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setUploading(null); }
  };

  const deleteImage = async () => {
    setDeleting("image");
    try { await deleteFile(imageUrl); onImageDeleted(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setDeleting(null); }
  };

  const deleteVideo = async () => {
    setDeleting("video");
    try { await deleteFile(videoUrl); onVideoDeleted(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setDeleting(null); }
  };

  const busy = !!uploading || !!deleting;

  return (
    <div className="rounded-lg border border-warm-dark/15 bg-white p-4 shadow-sm space-y-4 sm:p-5">
      <div>
        <p className="text-sm font-semibold text-warm-dark/80">{t("admin.media_hero")}</p>
        <p className="text-xs text-warm-dark/40 mt-0.5">{t("admin.media_hero_hint")}</p>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 rounded-sm border border-warm-dark/15 p-1 w-fit">
        <button type="button" onClick={() => setTab("image")}
          className={`flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${tab === "image" ? "bg-warm-dark text-warm-cream" : "text-warm-dark/50 hover:text-warm-dark"}`}>
          <Image size={13} /> {t("admin.media_hero_image")}
        </button>
        <button type="button" onClick={() => setTab("video")}
          className={`flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${tab === "video" ? "bg-warm-dark text-warm-cream" : "text-warm-dark/50 hover:text-warm-dark"}`}>
          <Video size={13} /> {t("admin.media_hero_video")}
        </button>
      </div>

      {tab === "image" && (
        <div className="space-y-3">
          <button
            type="button"
            aria-label={t("admin.media_hero_image")}
            className="relative w-full aspect-video rounded-sm bg-warm-cream/60 border border-dashed border-warm-dark/20 overflow-hidden flex items-center justify-center group cursor-pointer text-left"
            onClick={() => !busy && imgRef.current?.click()}
          >
            {imageUrl ? (
              <>
                <img src={imageUrl} alt="" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Upload size={28} className="text-white" />
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-2 text-warm-dark/30">
                {uploading === "image" ? <Loader2 size={28} className="animate-spin text-accent" /> : <Image size={28} />}
                <span className="text-xs">{t("admin.media_click_upload")}</span>
              </div>
            )}
            {uploading === "image" && (
              <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
                <Loader2 size={28} className="animate-spin text-accent" />
              </div>
            )}
          </button>
          <input ref={imgRef} type="file" accept="image/*" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleImage(f); e.target.value = ""; }} />
          <div className="flex gap-2">
            <button type="button" onClick={() => imgRef.current?.click()} disabled={busy}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-sm border border-warm-dark/20 py-2.5 text-xs font-medium hover:bg-warm-dark hover:text-warm-cream disabled:opacity-50 min-h-[44px]">
              <Upload size={14} /> {t("admin.media_upload")}
            </button>
            {imageUrl && (
              <button type="button" onClick={() => void deleteImage()} disabled={busy}
                className="flex items-center justify-center gap-1.5 rounded-sm border border-red-200 px-3 py-2.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 min-h-[44px]">
                <Trash2 size={14} /> {t("admin.media_delete")}
              </button>
            )}
          </div>
        </div>
      )}

      {tab === "video" && (
        <div className="space-y-3">
          <div className="relative w-full aspect-video rounded-sm bg-warm-cream/60 border border-dashed border-warm-dark/20 overflow-hidden flex items-center justify-center group cursor-pointer"
            onClick={() => !busy && vidRef.current?.click()}>
            {videoUrl ? (
              <>
                <video src={videoUrl} className="w-full h-full object-cover" muted loop />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Upload size={28} className="text-white" />
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-2 text-warm-dark/30">
                {uploading === "video" ? <Loader2 size={28} className="animate-spin text-accent" /> : <Video size={28} />}
                <span className="text-xs">{t("admin.media_video_click_upload")}</span>
                <span className="text-xs text-warm-dark/25">{t("admin.media_video_max_size")}</span>
              </div>
            )}
            {uploading === "video" && (
              <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
                <Loader2 size={28} className="animate-spin text-accent" />
              </div>
            )}
          </div>
          <input ref={vidRef} type="file" accept="video/*" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleVideo(f); e.target.value = ""; }} />
          {videoUrl && (
            <p className="text-xs text-warm-dark/40 flex items-center gap-1">
              <Video size={12} /> {t("admin.media_video_active")}
            </p>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={() => vidRef.current?.click()} disabled={busy}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-sm border border-warm-dark/20 py-2.5 text-xs font-medium hover:bg-warm-dark hover:text-warm-cream disabled:opacity-50 min-h-[44px]">
              <Upload size={14} /> {t("admin.media_upload")}
            </button>
            {videoUrl && (
              <button type="button" onClick={() => void deleteVideo()} disabled={busy}
                className="flex items-center justify-center gap-1.5 rounded-sm border border-red-200 px-3 py-2.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 min-h-[44px]">
                <Trash2 size={14} /> {t("admin.media_delete")}
              </button>
            )}
          </div>
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

// ── Hero image card (dynamic, multi-image) ────────────────────────────────────

function HeroImageCard({
  image, onDeleted,
}: {
  image: HeroImage; onDeleted: (id: number) => void;
}) {
  const { t } = useTranslation();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteHeroImage(image.id);
      onDeleted(image.id);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="relative group rounded-sm overflow-hidden aspect-video bg-warm-cream/60 border border-warm-dark/10">
      <img src={image.url} alt="" className="w-full h-full object-cover" />
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors" />
      <button
        type="button"
        onClick={() => void handleDelete()}
        disabled={deleting}
        className="absolute top-1.5 right-1.5 rounded-full bg-black/60 p-1.5 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 disabled:opacity-50"
        aria-label={t("admin.media_delete")}
      >
        {deleting ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />}
      </button>
    </div>
  );
}

function AddHeroImageCard({
  restaurantId, sortOrder, onAdded, sqlMissing,
}: {
  restaurantId: string; sortOrder: number;
  onAdded: (img: HeroImage | null) => void;
  sqlMissing: boolean;
}) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) { setError(t("admin.media_invalid_type")); return; }
    if (file.size > 10 * 1024 * 1024) { setError(t("admin.media_gallery_too_large")); return; }
    setError(null); setUploading(true);
    try {
      const ext = file.name.split(".").pop() ?? "jpg";
      const path = `${restaurantId}/hero-slides/${Date.now()}.${ext}`;
      const url = await uploadFile(file, path);
      const img = await addHeroImage(restaurantId, url, sortOrder);
      onAdded(img);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setUploading(false);
    }
  };

  return (
    <button
      type="button"
      aria-label={t("admin.media_hero_add_slide")}
      className="relative rounded-sm overflow-hidden aspect-video bg-warm-cream/60 border-2 border-dashed border-warm-dark/20 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-accent hover:bg-accent/5 transition-colors"
      onClick={() => !uploading && !sqlMissing && inputRef.current?.click()}
    >
      {uploading ? (
        <Loader2 size={24} className="animate-spin text-accent" />
      ) : (
        <>
          <Plus size={24} className="text-warm-dark/30" />
          <span className="text-xs text-warm-dark/40">{t("admin.media_hero_add_slide")}</span>
        </>
      )}
      <input ref={inputRef} type="file" accept="image/*" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleFile(f); e.target.value = ""; }} />
      {error && (
        <p className="absolute bottom-1 left-1 right-1 text-center text-xs text-red-600 bg-white/80 rounded px-1">{error}</p>
      )}
    </button>
  );
}

// ── Gallery image card (dynamic) ──────────────────────────────────────────────

function GalleryImageCard({
  image, onDeleted,
}: {
  image: GalleryImage; onDeleted: (id: number) => void;
}) {
  const { t } = useTranslation();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteFile(image.url);
      await deleteGalleryImage(image.id);
      onDeleted(image.id);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="relative group rounded-sm overflow-hidden aspect-[4/3] bg-warm-cream/60 border border-warm-dark/10">
      <img src={image.url} alt="" className="w-full h-full object-cover" />
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors" />
      <button
        type="button"
        onClick={() => void handleDelete()}
        disabled={deleting}
        className="absolute top-1.5 right-1.5 rounded-full bg-black/60 p-1.5 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 disabled:opacity-50"
        aria-label="Löschen"
      >
        {deleting ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />}
      </button>
    </div>
  );
}

// ── Add gallery image card ────────────────────────────────────────────────────

function AddGalleryCard({
  restaurantId, sortOrder, onAdded, sqlMissing,
}: {
  restaurantId: string; sortOrder: number;
  onAdded: (img: GalleryImage) => void;
  sqlMissing: boolean;
}) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) { setError(t("admin.media_invalid_type")); return; }
    if (file.size > 10 * 1024 * 1024) { setError(t("admin.media_gallery_too_large")); return; }
    setError(null); setUploading(true);
    try {
      const ext = file.name.split(".").pop() ?? "jpg";
      const path = `${restaurantId}/gallery/${Date.now()}.${ext}`;
      const url = await uploadFile(file, path);
      const img = await addGalleryImage(restaurantId, url, sortOrder);
      if (img) onAdded(img);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setUploading(false);
    }
  };

  return (
    <button
      type="button"
      aria-label={t("admin.media_gallery_add")}
      className="relative rounded-sm overflow-hidden aspect-[4/3] bg-warm-cream/60 border-2 border-dashed border-warm-dark/20 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-accent hover:bg-accent/5 transition-colors"
      onClick={() => !uploading && !sqlMissing && inputRef.current?.click()}
    >
      {uploading ? (
        <Loader2 size={24} className="animate-spin text-accent" />
      ) : (
        <>
          <Plus size={24} className="text-warm-dark/30" />
          <span className="text-xs text-warm-dark/40">{t("admin.media_gallery_add")}</span>
        </>
      )}
      <input ref={inputRef} type="file" accept="image/*" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleFile(f); e.target.value = ""; }} />
      {error && (
        <p className="absolute bottom-1 left-1 right-1 text-center text-xs text-red-600 bg-white/80 rounded px-1">{error}</p>
      )}
    </button>
  );
}

// ── Main MediaTab ─────────────────────────────────────────────────────────────

export function MediaTab({ restaurantId }: { restaurantId: string }) {
  const { t } = useTranslation();
  const [form, setForm] = useState<RestaurantSettings | null>(null);
  // Which restaurant `form`/images were loaded for — see SettingsTab.tsx for
  // why this matters: without it, switching restaurants leaves the previous
  // restaurant's form (and uploads, whose storage path bakes in whichever
  // restaurantId is in scope at upload time) visible and editable for the
  // whole network round-trip, so a save or upload fired in that window
  // writes into the *new* restaurant's row/folder with the *old* one's data.
  const [formRestaurantId, setFormRestaurantId] = useState<string | null>(null);
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>([]);
  const [heroImages, setHeroImages] = useState<HeroImage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [gallerySqlMissing, setGallerySqlMissing] = useState(false);
  const [heroSqlMissing, setHeroSqlMissing] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    Promise.all([
      loadSettings(restaurantId),
      loadGalleryImages(restaurantId),
      loadHeroImages(restaurantId),
    ]).then(([s, imgs, heroImgs]) => {
      setForm(s);
      setGalleryImages(imgs);
      setHeroImages(heroImgs);
      setFormRestaurantId(restaurantId);
      setIsLoading(false);
    }).catch(() => setIsLoading(false));
  }, [restaurantId]);

  const set = (key: keyof RestaurantSettings, value: string) =>
    setForm((prev) => prev ? { ...prev, [key]: value } : prev);

  const handleSave = async () => {
    if (!form) return;
    setIsSaving(true); setSuccessMsg(null); setErrorMsg(null);
    const err = await saveSettings(form, restaurantId);
    setIsSaving(false);
    if (err) { setErrorMsg(`Fehler: ${err}`); }
    else { setSuccessMsg(t("admin.media_saved")); setTimeout(() => setSuccessMsg(null), 4000); }
  };

  if (!hasSupabaseConfig) {
    return (
      <div className="rounded-sm border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
        {t("admin.error_no_supabase")}
      </div>
    );
  }

  if (isLoading || !form || formRestaurantId !== restaurantId) {
    return <p className="py-10 text-center text-warm-dark/50">{t("admin.settings_loading")}</p>;
  }

  return (
    <div className="space-y-6">
      {successMsg && <div className="rounded-sm border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{successMsg}</div>}
      {errorMsg && <div className="rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errorMsg}</div>}

      <div className="flex justify-end">
        <button onClick={() => void handleSave()} disabled={isSaving}
          className="flex items-center gap-2 rounded-sm bg-accent px-6 py-3 text-sm font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50 min-h-[44px]">
          <Save size={16} />
          {isSaving ? t("admin.settings_saving") : t("admin.settings_save")}
        </button>
      </div>

      {/* Hero — image or video */}
      <HeroMediaCard
        imageUrl={form.heroImageUrl}
        videoUrl={form.heroVideoUrl}
        restaurantId={restaurantId}
        onImageUploaded={(url) => set("heroImageUrl", url)}
        onVideoUploaded={(url) => set("heroVideoUrl", url)}
        onImageDeleted={() => set("heroImageUrl", "")}
        onVideoDeleted={() => set("heroVideoUrl", "")}
      />

      {/* Elegant-Template Bild-Zuordnung */}
      {form.template === "elegant" && (
        <section className="rounded-lg border border-accent/30 bg-accent/5 p-4 shadow-sm sm:p-5">
          <h3 className="font-serif text-base font-semibold mb-1 text-accent">Elegant-Vorlage: Bildverteilung</h3>
          <p className="text-xs text-warm-dark/50 mb-4">
            Die Bilder werden automatisch in dieser Reihenfolge auf die Sektionen verteilt. Lade Bilder in der richtigen Reihenfolge als Hero-Slides hoch.
          </p>
          {/* Mini-Mockup */}
          <div className="grid grid-cols-2 gap-2 sm:gap-3 text-xs">
            {[
              { slot: "Bild 1", section: "Hero – Hauptfläche links", color: "bg-warm-dark/80" },
              { slot: "Bild 2", section: "Hero Panel 3 + About links", color: "bg-warm-dark/60" },
              { slot: "Bild 3", section: "Hero Panel 1 + Menü links", color: "bg-warm-dark/50" },
              { slot: "Bild 4", section: "Hero Panel 2 + Reservierung links", color: "bg-warm-dark/40" },
            ].map((row, i) => (
              <div key={i} className="flex items-center gap-2.5 rounded-sm border border-warm-dark/10 bg-white px-3 py-2.5">
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-sm text-white font-bold text-sm ${row.color}`}>
                  {i + 1}
                </div>
                <div>
                  <p className="font-semibold text-warm-dark/80">{row.slot}</p>
                  <p className="text-warm-dark/45 leading-tight">{row.section}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-warm-dark/40">
            Tipp: Mehr Bilder als Slots → restliche Bilder werden für Galerie und Fallbacks genutzt.
          </p>
        </section>
      )}

      {/* Hero slides — multiple images */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-serif text-xl font-semibold">{t("admin.media_hero_slides_title")}</h3>
          <span className="text-xs text-warm-dark/40">{heroImages.length} {t("admin.media_hero_slides_count")}</span>
        </div>
        <p className="mb-4 text-xs text-warm-dark/50">{t("admin.media_hero_slides_desc")}</p>

        {heroSqlMissing && (
          <div className="mb-4 rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {t("admin.media_hero_slides_sql_missing")}
            <details className="mt-2">
              <summary className="cursor-pointer font-semibold text-xs">SQL-Setup</summary>
              <pre className="mt-2 overflow-x-auto rounded bg-red-100 p-3 text-xs">{SQL_HERO_IMAGES_SETUP}</pre>
            </details>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {heroImages.map((img) => (
            <HeroImageCard
              key={img.id}
              image={img}
              onDeleted={(id) => setHeroImages((prev) => prev.filter((i) => i.id !== id))}
            />
          ))}
          <AddHeroImageCard
            restaurantId={restaurantId}
            sortOrder={heroImages.length}
            sqlMissing={heroSqlMissing}
            onAdded={(img) => {
              if (img) {
                setHeroImages((prev) => [...prev, img]);
              } else {
                setHeroSqlMissing(true);
              }
            }}
          />
        </div>
      </section>

      {/* Fixed slots: Logo + About images */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 shadow-sm sm:p-5">
        <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.media_fixed_title")}</h3>
        <p className="mb-4 text-xs text-warm-dark/50">{t("admin.media_fixed_desc")}</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {FIXED_SLOTS.map((slot) => (
            <FixedImageCard
              key={slot.key}
              slot={slot}
              currentUrl={(form[slot.key] as string) || ""}
              restaurantId={restaurantId}
              onUploaded={(key, url) => set(key, url)}
              onDeleted={(key) => set(key, "")}
            />
          ))}
        </div>
      </section>

      {/* Gallery — unlimited */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-3">
            <h3 className="font-serif text-xl font-semibold">{t("admin.media_gallery_title")}</h3>
            <span className="text-xs text-warm-dark/40">{galleryImages.length} {t("admin.media_gallery_count")}</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={form.galleryVisible !== "false"}
            onClick={() => set("galleryVisible", form.galleryVisible === "false" ? "true" : "false")}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
              form.galleryVisible !== "false" ? "bg-accent" : "bg-warm-dark/20"
            }`}
          >
            <span className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ${
              form.galleryVisible !== "false" ? "translate-x-5" : "translate-x-0"
            }`} />
          </button>
        </div>
        <p className="mb-1 text-xs text-warm-dark/50">{t("admin.media_gallery_desc")}</p>
        <p className="mb-4 text-xs text-warm-dark/40">
          Status: <span className={form.galleryVisible !== "false" ? "text-green-600 font-medium" : "text-red-500 font-medium"}>
            {form.galleryVisible !== "false" ? t("admin.delivery_on", { defaultValue: "Sichtbar" }) : t("admin.delivery_off", { defaultValue: "Ausgeblendet" })}
          </span>
        </p>

        {gallerySqlMissing && (
          <div className="mb-4 rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {t("admin.media_gallery_sql_missing")}
            <details className="mt-2">
              <summary className="cursor-pointer font-semibold text-xs">SQL-Setup</summary>
              <pre className="mt-2 overflow-x-auto rounded bg-red-100 p-3 text-xs">{SQL_GALLERY_SETUP}</pre>
            </details>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {galleryImages.map((img) => (
            <GalleryImageCard
              key={img.id}
              image={img}
              onDeleted={(id) => setGalleryImages((prev) => prev.filter((i) => i.id !== id))}
            />
          ))}
          <AddGalleryCard
            restaurantId={restaurantId}
            sortOrder={galleryImages.length}
            sqlMissing={gallerySqlMissing}
            onAdded={(img) => {
              if (img) {
                setGalleryImages((prev) => [...prev, img]);
              } else {
                setGallerySqlMissing(true);
              }
            }}
          />
        </div>
      </section>

      <div className="flex justify-end">
        <button onClick={() => void handleSave()} disabled={isSaving}
          className="flex items-center gap-2 rounded-sm bg-accent px-6 py-3 text-sm font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50 min-h-[44px]">
          <Save size={16} />
          {isSaving ? t("admin.settings_saving") : t("admin.settings_save")}
        </button>
      </div>
    </div>
  );
}
