// OCR-Import: Speisekarten-Foto hochladen → Edge Function "menu-ocr" extrahiert
// Gerichte/Preise → Admin prüft & korrigiert die Vorschau → Übernahme ins Menü.
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScanLine, Upload, X, Check, Loader2 } from "lucide-react";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import type { MenuCategoryRow, TablesInsert } from "@/integrations/types";
import { saveTranslations } from "@/hooks/useTranslations";
import { toast } from "@/components/ui/sonner";
import { logAudit } from "@/hooks/useAuditLog";
import {
  type OcrCategory, type ReviewCategory,
  toReviewState, isItemValid, countImportable, buildNewCategoryId, OCR_PRICE_RE, normalizeOcrPrice,
} from "./MenuOcrImport.logic";

// Opus 4.7+ nutzt Bilder bis 2576px Kantenlänge — 2200px reicht für Speisekarten
// und hält den Upload klein.
const MAX_EDGE_PX = 2200;

async function fileToScanPayload(file: File): Promise<{ image: string; media_type: string }> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE_PX / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas context");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    return { image: dataUrl.slice(dataUrl.indexOf(",") + 1), media_type: "image/jpeg" };
  } catch {
    // Fallback: Original unverändert schicken (z.B. wenn createImageBitmap das Format nicht kennt)
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
    return { image: dataUrl.slice(dataUrl.indexOf(",") + 1), media_type: file.type || "image/jpeg" };
  }
}

export function MenuOcrImport({
  restaurantId, categories, itemCountByCat, onImported,
}: {
  restaurantId: string;
  categories: MenuCategoryRow[];
  /** Anzahl vorhandener Gerichte je Kategorie — für fortlaufende sort_order. */
  itemCountByCat: Record<string, number>;
  onImported: () => void;
}) {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<"idle" | "scanning" | "review" | "importing">("idle");
  const [review, setReview] = useState<ReviewCategory[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scan = async (file: File) => {
    if (!hasSupabaseConfig || !supabase) return;
    setPhase("scanning");
    try {
      const payload = await fileToScanPayload(file);
      const { data, error } = await supabase.functions.invoke("menu-ocr", {
        body: { restaurant_id: restaurantId, ...payload },
      });
      if (error) {
        // FunctionsHttpError: eigentliche Fehlermeldung steckt im Response-Body
        let msg = "";
        let status = 0;
        try {
          const ctx = (error as { context?: Response }).context;
          if (ctx) {
            status = ctx.status;
            const body = await ctx.json();
            msg = body?.error ?? body?.message ?? "";
          }
        } catch { /* Body nicht lesbar — generische Meldung */ }
        console.error("menu-ocr failed:", status, msg || error);
        if (status === 404) {
          msg = t("admin.menu_ocr_not_deployed", { defaultValue: "OCR-Funktion ist nicht eingerichtet (Edge Function \"menu-ocr\" nicht deployed)." });
        }
        toast.error(msg || t("admin.menu_ocr_error", { defaultValue: "Scan fehlgeschlagen. Bitte erneut versuchen." }));
        setPhase("idle");
        return;
      }
      const cats = (data?.categories ?? []) as OcrCategory[];
      if (cats.length === 0) {
        toast.error(t("admin.menu_ocr_empty", { defaultValue: "Keine Gerichte erkannt — bitte ein schärferes Foto versuchen." }));
        setPhase("idle");
        return;
      }
      setReview(toReviewState(cats, categories));
      setPhase("review");
    } catch {
      toast.error(t("admin.menu_ocr_error", { defaultValue: "Scan fehlgeschlagen. Bitte erneut versuchen." }));
      setPhase("idle");
    }
  };

  const setItem = (ci: number, ii: number, patch: Partial<ReviewCategory["items"][number]>) =>
    setReview((prev) => prev.map((cat, i) => i !== ci ? cat : {
      ...cat,
      items: cat.items.map((it, j) => j !== ii ? it : { ...it, ...patch }),
    }));

  const setVariantPrice = (ci: number, ii: number, vi: number, price: string) =>
    setReview((prev) => prev.map((cat, i) => i !== ci ? cat : {
      ...cat,
      items: cat.items.map((it, j) => j !== ii ? it : {
        ...it,
        variants: it.variants.map((v, k) => k !== vi ? v : { ...v, price }),
      }),
    }));

  const doImport = async () => {
    if (!supabase) return;
    setPhase("importing");
    try {
      const maxOrder = categories.reduce((m, c) => Math.max(m, c.sort_order), 0);
      let newCatOffset = 0;

      // 1. Fehlende Kategorien anlegen (dedupliziert, falls zwei OCR-Kategorien
      //    auf denselben neuen Namen zeigen)
      const newCatIds = new Map<string, string>(); // review-index → category_id
      const catRows: { id: string; label: string; sort_order: number; restaurant_id: string }[] = [];
      const catTrRows: Parameters<typeof saveTranslations>[0] = [];
      review.forEach((cat, i) => {
        if (cat.items.every((it) => !it.selected || !isItemValid(it))) return;
        if (cat.targetCategoryId) { newCatIds.set(String(i), cat.targetCategoryId); return; }
        const id = buildNewCategoryId(restaurantId, cat.name);
        newCatIds.set(String(i), id);
        if (!catRows.some((r) => r.id === id) && !categories.some((c) => c.id === id)) {
          newCatOffset += 1;
          catRows.push({ id, label: cat.name.trim(), sort_order: maxOrder + newCatOffset, restaurant_id: restaurantId });
          catTrRows.push({ lang: "de", section: "menu_category", ref_id: id, key: "label", value: cat.name.trim() });
        }
      });
      if (catRows.length > 0) {
        const { error } = await supabase.from("menu_categories").insert(catRows);
        if (error) throw new Error(error.message);
        await saveTranslations(catTrRows, restaurantId);
      }

      // 2. Gerichte einfügen (sort_order je Kategorie fortlaufend hinter Bestand)
      const nextOrder: Record<string, number> = { ...itemCountByCat };
      const itemRows: TablesInsert<"menu_items">[] = [];
      const itemTrRows: Parameters<typeof saveTranslations>[0] = [];
      review.forEach((cat, i) => {
        const categoryId = newCatIds.get(String(i));
        if (!categoryId) return;
        for (const it of cat.items) {
          if (!it.selected || !isItemValid(it)) continue;
          const variants = it.variants.filter((v) => v.label.trim() && OCR_PRICE_RE.test(normalizeOcrPrice(v.price)));
          const name = it.name.trim();
          const description = it.description.trim();
          nextOrder[categoryId] = (nextOrder[categoryId] ?? 0) + 1;
          itemRows.push({
            category_id: categoryId,
            name,
            description,
            price: variants.length > 0 ? "" : normalizeOcrPrice(it.price),
            variants: variants.length > 0
              ? variants.map((v) => ({ label: v.label.trim(), price: normalizeOcrPrice(v.price) }))
              : null,
            sort_order: nextOrder[categoryId],
            active: true,
            restaurant_id: restaurantId,
          });
          const refId = `${categoryId}:${name}`;
          itemTrRows.push(
            { lang: "de", section: "menu_item", ref_id: refId, key: "name", value: name },
            { lang: "de", section: "menu_item", ref_id: refId, key: "description", value: description },
          );
        }
      });
      if (itemRows.length === 0) {
        setPhase("review");
        return;
      }
      const { error: itemErr } = await supabase.from("menu_items").insert(itemRows);
      if (itemErr) throw new Error(itemErr.message);
      await saveTranslations(itemTrRows, restaurantId);

      void logAudit({
        action: "menu.ocr.import", restaurantId, entity: "menu_items", entityId: "bulk",
        meta: { items: itemRows.length, newCategories: catRows.length },
      });
      toast.success(t("admin.menu_ocr_imported", { n: itemRows.length, defaultValue: "{{n}} Gerichte importiert." }));
      setReview([]);
      setPhase("idle");
      onImported();
    } catch (e) {
      toast.error(`${t("admin.menu_ocr_import_error", { defaultValue: "Import fehlgeschlagen" })}: ${e instanceof Error ? e.message : ""}`);
      setPhase("review");
    }
  };

  const importable = countImportable(review);

  return (
    <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <ScanLine size={16} className="text-accent" />
        <h3 className="font-serif text-lg font-semibold">
          {t("admin.menu_ocr_title", { defaultValue: "Speisekarte scannen" })}
        </h3>
      </div>
      <p className="text-xs text-warm-dark/50 mb-4">
        {t("admin.menu_ocr_desc", { defaultValue: "Foto oder Screenshot deiner Speisekarte hochladen — Gerichte, Beschreibungen und Preise werden automatisch erkannt. Vor dem Übernehmen kannst du alles prüfen und korrigieren." })}
      </p>

      {phase === "idle" && (
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void scan(file);
              if (fileInputRef.current) fileInputRef.current.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 rounded-sm bg-warm-dark px-4 py-2.5 text-sm text-warm-cream hover:bg-warm-dark/90 min-h-[44px]"
          >
            <Upload size={15} /> {t("admin.menu_ocr_upload", { defaultValue: "Speisekarten-Foto hochladen" })}
          </button>
          <p className="mt-1.5 text-[10px] text-warm-dark/35">
            {t("admin.menu_ocr_hint", { defaultValue: "JPG, PNG oder WebP · ein gut lesbares Foto pro Seite" })}
          </p>
        </div>
      )}

      {phase === "scanning" && (
        <div className="flex items-center gap-3 py-4 text-sm text-warm-dark/60">
          <Loader2 size={18} className="animate-spin text-accent" />
          {t("admin.menu_ocr_scanning", { defaultValue: "Speisekarte wird gelesen … das kann bis zu einer Minute dauern." })}
        </div>
      )}

      {(phase === "review" || phase === "importing") && (
        <div className="space-y-4">
          <p className="text-xs text-warm-dark/50">
            {t("admin.menu_ocr_review_hint", { defaultValue: "Erkannte Gerichte prüfen und bei Bedarf korrigieren — nur ausgewählte Einträge werden übernommen." })}
          </p>

          <div className="max-h-[28rem] overflow-y-auto space-y-4 pr-1">
            {review.map((cat, ci) => (
              <div key={ci} className="rounded-md border border-warm-dark/10 bg-warm-cream/40 p-3">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="font-medium text-sm">{cat.name}</span>
                  <span className="text-xs text-warm-dark/40">→</span>
                  <select
                    value={cat.targetCategoryId}
                    onChange={(e) => setReview((prev) => prev.map((c, i) => i === ci ? { ...c, targetCategoryId: e.target.value } : c))}
                    className="rounded-sm border border-warm-dark/20 bg-white px-2 py-1.5 text-xs focus:border-accent focus:outline-none"
                  >
                    <option value="">{t("admin.menu_ocr_new_category", { defaultValue: "Neue Kategorie anlegen" })}</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </div>

                <div className="divide-y divide-warm-dark/5">
                  {cat.items.map((it, ii) => {
                    const valid = isItemValid(it);
                    return (
                      <div key={ii} className={`py-2 ${!it.selected ? "opacity-40" : ""}`}>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={it.selected}
                            onChange={(e) => setItem(ci, ii, { selected: e.target.checked })}
                            className="accent-accent h-4 w-4 shrink-0"
                          />
                          <input
                            value={it.name}
                            onChange={(e) => setItem(ci, ii, { name: e.target.value })}
                            className="flex-1 min-w-0 rounded-sm border border-warm-dark/15 bg-white px-2 py-1.5 text-sm focus:border-accent focus:outline-none"
                          />
                          {it.variants.length === 0 && (
                            <input
                              value={it.price}
                              onChange={(e) => setItem(ci, ii, { price: e.target.value })}
                              placeholder={t("admin.menu_price_placeholder")}
                              className={`w-20 rounded-sm border bg-white px-2 py-1.5 text-sm text-right focus:outline-none ${
                                it.selected && !valid ? "border-red-400" : "border-warm-dark/15 focus:border-accent"
                              }`}
                            />
                          )}
                        </div>
                        {it.variants.length > 0 && (
                          <div className="mt-1.5 ml-6 flex flex-wrap gap-2">
                            {it.variants.map((v, vi) => (
                              <span key={vi} className="flex items-center gap-1 text-xs text-warm-dark/60">
                                {v.label}
                                <input
                                  value={v.price}
                                  onChange={(e) => setVariantPrice(ci, ii, vi, e.target.value)}
                                  className="w-16 rounded-sm border border-warm-dark/15 bg-white px-1.5 py-1 text-xs text-right focus:border-accent focus:outline-none"
                                />
                              </span>
                            ))}
                          </div>
                        )}
                        {it.description && (
                          <input
                            value={it.description}
                            onChange={(e) => setItem(ci, ii, { description: e.target.value })}
                            className="mt-1.5 ml-6 w-[calc(100%-1.5rem)] rounded-sm border border-warm-dark/10 bg-white px-2 py-1 text-xs text-warm-dark/60 focus:border-accent focus:outline-none"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={phase === "importing"}
              onClick={() => { setReview([]); setPhase("idle"); }}
              className="flex items-center gap-1.5 rounded-sm border border-warm-dark/20 px-5 py-2.5 text-sm hover:bg-warm-dark/5 disabled:opacity-50 min-h-[44px]"
            >
              <X size={15} /> {t("admin.menu_ocr_discard", { defaultValue: "Verwerfen" })}
            </button>
            <button
              type="button"
              disabled={phase === "importing" || importable === 0}
              onClick={() => void doImport()}
              className="flex items-center gap-1.5 rounded-sm bg-warm-dark px-5 py-2.5 text-sm text-warm-cream hover:bg-warm-dark/90 disabled:opacity-50 min-h-[44px]"
            >
              {phase === "importing" ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
              {t("admin.menu_ocr_import_button", { n: importable, defaultValue: "{{n}} Gerichte übernehmen" })}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
