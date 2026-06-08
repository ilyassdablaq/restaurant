// Empty job/translation factories for CareerTab — kept in a separate module so
// the page file only exports a component.
import type { SupportedLang } from "@/hooks/useTranslations";
import type { CareerJobDraft } from "@/hooks/useCareerJobs";

export type JobTranslations = Record<SupportedLang, { title: string; description: string; area: string; hours: string }>;

export const JOB_TR_KEYS = ["title", "description", "area", "hours"] as const;

export function emptyJobTr(): JobTranslations {
  const empty = { title: "", description: "", area: "", hours: "" };
  return { de: { ...empty }, en: { ...empty }, fr: { ...empty }, ar: { ...empty }, es: { ...empty }, it: { ...empty } };
}

export const emptyJob = (): CareerJobDraft => ({
  title: "", description: "", area: "", hours: "", active: true, sort_order: 0,
});
