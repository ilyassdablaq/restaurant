import { useState, useEffect } from "react";
import { hasSupabaseConfig, supabase } from "@/integrations/client";

export type CareerJob = {
  id: number;
  title: string;
  description: string;
  area: string;
  hours: string;
  active: boolean;
  sort_order: number;
};

export type CareerJobDraft = Omit<CareerJob, "id">;

const DEFAULT_JOBS: CareerJob[] = [
  { id: 1, title: "Koch / Köchin (m/w/d)",   description: "Erfahrener Koch mit Leidenschaft für authentische italienische Küche. Kenntnisse in Pasta fresca und Pizzabäckerei von Vorteil.", area: "Küche",   hours: "Vollzeit",          active: true, sort_order: 1 },
  { id: 2, title: "Servicekraft (m/w/d)",     description: "Freundliche und belastbare Persönlichkeit mit Erfahrung in der Gastronomie. Teamfähigkeit und gepflegtes Auftreten erforderlich.",  area: "Service",  hours: "Voll- oder Teilzeit", active: true, sort_order: 2 },
  { id: 3, title: "Aushilfe Service (m/w/d)", description: "Ideal für Studierende oder als Nebenjob. Flexible Arbeitszeiten am Wochenende und abends.",                                           area: "Service",  hours: "Minijob / Teilzeit", active: true, sort_order: 3 },
];

let cachedJobs: CareerJob[] | null = null;
const listeners: Set<(j: CareerJob[]) => void> = new Set();

export async function loadJobs(): Promise<CareerJob[]> {
  if (!hasSupabaseConfig || !supabase) return DEFAULT_JOBS;

  const { data, error } = await (supabase as any)
    .from("career_jobs")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error || !data) return DEFAULT_JOBS;

  cachedJobs = data as CareerJob[];
  listeners.forEach((fn) => fn(cachedJobs!));
  return cachedJobs;
}

export async function saveJob(draft: CareerJobDraft, id?: number): Promise<string | null> {
  if (!hasSupabaseConfig || !supabase) return "Supabase nicht konfiguriert.";

  const res = id != null
    ? await (supabase as any).from("career_jobs").update(draft).eq("id", id)
    : await (supabase as any).from("career_jobs").insert([draft]);

  if (res.error) return res.error.message;
  cachedJobs = null;
  const jobs = await loadJobs();
  listeners.forEach((fn) => fn(jobs));
  return null;
}

export async function deleteJob(id: number): Promise<void> {
  if (!hasSupabaseConfig || !supabase) return;
  await (supabase as any).from("career_jobs").delete().eq("id", id);
  cachedJobs = null;
  const jobs = await loadJobs();
  listeners.forEach((fn) => fn(jobs));
}

export function useCareerJobs(): CareerJob[] {
  const [jobs, setJobs] = useState<CareerJob[]>(cachedJobs ?? DEFAULT_JOBS);

  useEffect(() => {
    listeners.add(setJobs);
    if (!cachedJobs) void loadJobs().then(setJobs);
    return () => { listeners.delete(setJobs); };
  }, []);

  return jobs;
}
