// Category suggestions + empty translation factory for NewsTab — kept in a
// separate module so the page file only exports a component.
import { SUPPORTED_LANGS, type SupportedLang } from "@/hooks/useTranslations";

export const CATEGORY_SUGGESTIONS = [
  "Neuigkeiten", "Angebot", "Saison", "Event", "Frühstück",
  "News", "Offer", "Season", "Nouveauté", "Offre",
];

// Per-post translations keyed by lang → field
export type PostTranslations = Record<SupportedLang, { title: string; excerpt: string; category: string; date: string }>;

export function emptyPostTr(): PostTranslations {
  return Object.fromEntries(
    SUPPORTED_LANGS.map((l) => [l, { title: "", excerpt: "", category: "", date: "" }])
  ) as PostTranslations;
}
