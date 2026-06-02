import { useState, useEffect, useContext } from "react";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { getTenantId, loadTenant } from "./useTenant";
import { DemoModeContext } from "@/context/DemoModeContext";

export type SupportedLang = "de" | "en" | "fr" | "ar" | "es" | "it";
export const SUPPORTED_LANGS: SupportedLang[] = ["de", "en", "fr", "ar", "es", "it"];

export type TranslationSection = "about" | "career_job" | "menu_category" | "menu_item" | "news";

export type TranslationRow = {
  restaurant_id: string;
  lang: SupportedLang;
  section: TranslationSection;
  ref_id: string; // "about" for about-section, job id or item id otherwise
  key: string;
  value: string;
};

// cache[restaurantId][lang][`${section}:${ref_id}:${key}`] = value
type TranslationMap = Record<string, string>;

const cache = new Map<string, Record<SupportedLang, TranslationMap>>();
const listeners = new Map<string, Set<() => void>>();

export function emptyLangMap(): Record<SupportedLang, TranslationMap> {
  return { de: {}, en: {}, fr: {}, ar: {}, es: {}, it: {} };
}

function rowKey(section: string, refId: string, key: string) {
  return `${section}:${refId}:${key}`;
}

function notify(restaurantId: string) {
  listeners.get(restaurantId)?.forEach((fn) => fn());
}

export async function loadTranslations(restaurantId?: string | null): Promise<Record<SupportedLang, TranslationMap>> {
  if (!hasSupabaseConfig || !supabase) return emptyLangMap();

  const rid = restaurantId ?? getTenantId();
  if (!rid) return emptyLangMap();

  const { data, error } = await supabase
    .from("restaurant_translations")
    .select("lang, section, ref_id, key, value")
    .eq("restaurant_id", rid);

  if (error || !data) return emptyLangMap();

  const result = emptyLangMap();
  for (const row of data as TranslationRow[]) {
    if (!result[row.lang]) result[row.lang] = {};
    result[row.lang][rowKey(row.section, row.ref_id, row.key)] = row.value;
  }

  cache.set(rid, result);
  notify(rid);
  return result;
}

export async function saveTranslations(
  rows: Omit<TranslationRow, "restaurant_id">[],
  restaurantId?: string | null,
): Promise<string | null> {
  if (!hasSupabaseConfig || !supabase) return "Supabase nicht konfiguriert.";

  const rid = restaurantId ?? getTenantId();
  if (!rid) return "Kein Restaurant-Kontext gefunden.";

  const payload = rows.map((r) => ({ ...r, restaurant_id: rid }));

  const { error } = await supabase
    .from("restaurant_translations")
    .upsert(payload, { onConflict: "restaurant_id,lang,section,ref_id,key" });

  if (error) return error.message;

  // Refresh cache
  await loadTranslations(rid);
  return null;
}

export async function deleteTranslations(
  section: TranslationSection,
  refId: string,
  restaurantId?: string | null,
): Promise<void> {
  if (!hasSupabaseConfig || !supabase) return;

  const rid = restaurantId ?? getTenantId();
  if (!rid) return;

  await supabase
    .from("restaurant_translations")
    .delete()
    .eq("restaurant_id", rid)
    .eq("section", section)
    .eq("ref_id", refId);

  await loadTranslations(rid);
}

/** Returns the translated value for a given section/refId/key and language, falling back through langs. */
export function getTranslation(
  map: Record<SupportedLang, TranslationMap>,
  section: TranslationSection,
  refId: string,
  key: string,
  lang: SupportedLang,
  fallbackLang: SupportedLang = "de",
): string {
  const k = rowKey(section, refId, key);
  return map[lang]?.[k] || map[fallbackLang]?.[k] || "";
}

export function useTranslations(restaurantId?: string | null): {
  translations: Record<SupportedLang, TranslationMap>;
  isLoaded: boolean;
} {
  const demo = useContext(DemoModeContext);
  const effectiveId = restaurantId ?? getTenantId();
  const cached = !demo && effectiveId ? cache.get(effectiveId) : null;
  const [translations, setTranslations] = useState<Record<SupportedLang, TranslationMap>>(cached ?? emptyLangMap());
  const [isLoaded, setIsLoaded] = useState(!!cached);

  useEffect(() => {
    if (demo) { setTranslations(emptyLangMap()); setIsLoaded(true); return; }
    if (!effectiveId) {
      // Tenant not yet known — wait for it (same pattern as useRestaurantSettings)
      loadTenant().then((t) => {
        if (t) void loadTranslations(t.id).then((tr) => { setTranslations(tr); setIsLoaded(true); });
      });
      return;
    }

    const set = listeners.get(effectiveId) ?? new Set();
    const handler = () => {
      const c = cache.get(effectiveId);
      if (c) { setTranslations(c); setIsLoaded(true); }
    };
    set.add(handler);
    listeners.set(effectiveId, set);

    if (!cache.has(effectiveId)) {
      void loadTranslations(effectiveId).then((t) => { setTranslations(t); setIsLoaded(true); });
    }

    return () => { set.delete(handler); };
  }, [effectiveId, demo]);

  return { translations, isLoaded };
}

export const SQL_TRANSLATIONS_SETUP = `create table public.restaurant_translations (
  id bigint generated by default as identity primary key,
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  lang text not null,
  section text not null,
  ref_id text not null,
  key text not null,
  value text not null default '',
  constraint restaurant_translations_unique unique (restaurant_id, lang, section, ref_id, key)
);
alter table public.restaurant_translations enable row level security;
create policy "public_read_translations" on public.restaurant_translations for select to anon using (true);
create policy "auth_write_translations" on public.restaurant_translations for all to authenticated using (true) with check (true);`;
