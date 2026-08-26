import { useState, useEffect, useContext } from "react";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { getTenantId, resolveTenantId } from "./useTenant";
import { DemoModeContext } from "@/context/DemoModeContext";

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

// Per-tenant cache
const jobsCache = new Map<string, CareerJob[]>();
const jobsListeners = new Map<string, Set<(j: CareerJob[]) => void>>();

function getListeners(rid: string) {
  if (!jobsListeners.has(rid)) jobsListeners.set(rid, new Set());
  return jobsListeners.get(rid)!;
}

export async function loadJobs(restaurantId?: string | null): Promise<CareerJob[]> {
  if (!hasSupabaseConfig || !supabase) return DEFAULT_JOBS;

  const rid = restaurantId ?? getTenantId();
  if (!rid) return DEFAULT_JOBS;

  const { data, error } = await supabase
    .from("career_jobs")
    .select("*")
    .eq("restaurant_id", rid)
    .order("sort_order", { ascending: true });

  if (error) throw new Error(error.message);
  if (!data) return DEFAULT_JOBS;

  const jobs = data as CareerJob[];
  jobsCache.set(rid, jobs);
  getListeners(rid).forEach((fn) => fn(jobs));
  return jobs;
}

export async function saveJob(draft: CareerJobDraft, id?: number, restaurantId?: string | null): Promise<string | null> {
  if (!hasSupabaseConfig || !supabase) return "errors.no_supabase";

  const rid = restaurantId ?? getTenantId();
  if (!rid) return "errors.no_restaurant";

  const payload = { ...draft, restaurant_id: rid };

  const res = id != null
    ? await supabase.from("career_jobs").update(payload).eq("id", id).eq("restaurant_id", rid)
    : await supabase.from("career_jobs").insert([payload]);

  if (res.error) return res.error.message;
  jobsCache.delete(rid);
  const jobs = await loadJobs(rid);
  getListeners(rid).forEach((fn) => fn(jobs));
  return null;
}

export async function deleteJob(id: number, restaurantId?: string | null): Promise<void> {
  if (!hasSupabaseConfig || !supabase) return;

  const rid = restaurantId ?? getTenantId();
  if (!rid) return;

  const { error } = await supabase.from("career_jobs").delete().eq("id", id).eq("restaurant_id", rid);
  if (error) throw new Error(error.message);
  jobsCache.delete(rid);
  const jobs = await loadJobs(rid);
  getListeners(rid).forEach((fn) => fn(jobs));
}

export function useCareerJobs(restaurantId?: string | null): { jobs: CareerJob[]; error: string | null } {
  const demo = useContext(DemoModeContext);
  const rid = restaurantId ?? getTenantId();
  const cached = !demo && rid ? jobsCache.get(rid) : null;
  const [jobs, setJobs] = useState<CareerJob[]>(cached ?? DEFAULT_JOBS);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (demo) { setJobs(DEFAULT_JOBS); return; }
    if (!rid) {
      // Cache was empty/stale at render time — resolve fresh instead of
      // giving up, so switching tenants in the same browser session still
      // picks up the right restaurant's jobs.
      resolveTenantId().then((freshId) => {
        if (!freshId) return;
        loadJobs(freshId)
          .then(setJobs)
          .catch((err) => setError(err instanceof Error ? err.message : "Unknown error"));
      });
      return;
    }
    const listeners = getListeners(rid);
    listeners.add(setJobs);
    if (!jobsCache.has(rid)) {
      loadJobs(rid)
        .then(setJobs)
        .catch((err) => setError(err instanceof Error ? err.message : "Unknown error"));
    }
    return () => { listeners.delete(setJobs); };
  }, [rid, demo]);

  return { jobs, error };
}
