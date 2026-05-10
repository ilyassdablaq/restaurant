import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Save, Upload, Image, Loader2, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/client";
import { hasSupabaseConfig } from "@/integrations/client";
import { loadSettings, saveSettings, type RestaurantSettings } from "@/hooks/useRestaurantSettings";

const STORAGE_BUCKET = "media";

async function uploadToSupabase(file: File, path: string): Promise<string> {
  if (!supabase) throw new Error("Supabase nicht konfiguriert.");
  const { error } = await (supabase as any).storage
    .from(STORAGE_BUCKET)
    .upload(path, file, { upsert: true, contentType: file.type });
  if (error) throw new Error(error.message);
  const { data } = (supabase as any).storage.from(STORAGE_BUCKET).getPublicUrl(path);
  // Cache-buster so the browser fetches the new image even if the path is the same
  return `${data.publicUrl as string}?t=${Date.now()}`;
}

async function deleteFromSupabase(path: string): Promise<void> {
  if (!supabase) return;
  await (supabase as any).storage.from(STORAGE_BUCKET).remove([path]);
}

function storagePath(url: string): string {
  const marker = `/${STORAGE_BUCKET}/`;
  const clean = url.split("?")[0]; // strip cache-buster query param
  const idx = clean.indexOf(marker);
  return idx === -1 ? clean : clean.slice(idx + marker.length);
}

type ImageSlot = {
  key: keyof RestaurantSettings;
  labelKey: string;
  storagePrefix: string;
};

const IMAGE_SLOTS: ImageSlot[] = [
  { key: "heroImageUrl",  labelKey: "admin.media_hero",      storagePrefix: "hero" },
  { key: "logoUrl",       labelKey: "admin.media_logo",      storagePrefix: "logo" },
  { key: "gallery1Url",   labelKey: "admin.media_gallery1",  storagePrefix: "gallery/1" },
  { key: "gallery2Url",   labelKey: "admin.media_gallery2",  storagePrefix: "gallery/2" },
  { key: "gallery3Url",   labelKey: "admin.media_gallery3",  storagePrefix: "gallery/3" },
  { key: "gallery4Url",   labelKey: "admin.media_gallery4",  storagePrefix: "gallery/4" },
  { key: "gallery5Url",   labelKey: "admin.media_gallery5",  storagePrefix: "gallery/5" },
  { key: "gallery6Url",   labelKey: "admin.media_gallery6",  storagePrefix: "gallery/6" },
  { key: "gallery7Url",   labelKey: "admin.media_gallery7",  storagePrefix: "gallery/7" },
  { key: "gallery8Url",   labelKey: "admin.media_gallery8",  storagePrefix: "gallery/8" },
  { key: "gallery9Url",   labelKey: "admin.media_gallery9",  storagePrefix: "gallery/9" },
  { key: "gallery10Url",  labelKey: "admin.media_gallery10", storagePrefix: "gallery/10" },
  { key: "about1Url",     labelKey: "admin.media_about1",    storagePrefix: "about/1" },
  { key: "about2Url",     labelKey: "admin.media_about2",    storagePrefix: "about/2" },
];

function ImageCard({
  slot, currentUrl, restaurantId, onUploaded, onDeleted,
}: {
  slot: ImageSlot;
  currentUrl: string;
  restaurantId: string;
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
      // Namespace storage path per restaurant to avoid collisions
      const path = `${restaurantId}/${slot.storagePrefix}.${ext}`;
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
    <div className="rounded-lg border border-warm-dark/15 bg-white p-3 shadow-sm flex flex-col gap-2 sm:p-4 sm:gap-3">
      <p className="text-xs font-semibold text-warm-dark/80 sm:text-sm">{t(slot.labelKey)}</p>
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
          className="flex-1 flex items-center justify-center gap-1 rounded-sm border border-warm-dark/20 px-2 py-2.5 text-xs font-medium hover:bg-warm-dark hover:text-warm-cream disabled:opacity-50 transition-colors min-h-[44px]"
        >
          {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          <span className="hidden sm:inline">{t("admin.media_upload")}</span>
        </button>
        {currentUrl && (
          <button
            type="button"
            onClick={() => void handleDelete()}
            disabled={uploading || deleting}
            className="flex items-center justify-center gap-1 rounded-sm border border-red-200 px-2 py-2.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors min-h-[44px]"
          >
            {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            <span className="hidden sm:inline">{t("admin.media_delete")}</span>
          </button>
        )}
      </div>
    </div>
  );
}

export function MediaTab({ restaurantId }: { restaurantId: string }) {
  const { t } = useTranslation();
  const [form, setForm] = useState<RestaurantSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    loadSettings(restaurantId).then((s) => { setForm(s); setIsLoading(false); });
  }, [restaurantId]);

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
    const err = await saveSettings(form, restaurantId);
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
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {IMAGE_SLOTS.map((slot) => (
            <ImageCard
              key={slot.key}
              slot={slot}
              currentUrl={(form[slot.key] as string) || ""}
              restaurantId={restaurantId}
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
