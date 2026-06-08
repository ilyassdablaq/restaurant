import { describe, it, expect, vi } from "vitest";

vi.mock("@/integrations/client", () => ({
  supabase: null,
  hasSupabaseConfig: false,
}));

import { loadJobs, saveJob, deleteJob } from "@/hooks/useCareerJobs";
import type { CareerJobDraft } from "@/hooks/useCareerJobs";

// With no Supabase configured the data layer falls back to the bundled
// DEFAULT_JOBS and short-circuits every write with an i18n error key.

describe("loadJobs (no Supabase config)", () => {
  it("returns the three default jobs", async () => {
    const jobs = await loadJobs("rid-1");
    expect(jobs).toHaveLength(3);
  });

  it("returns active jobs with the expected shape", async () => {
    const jobs = await loadJobs();
    expect(jobs[0]).toMatchObject({
      id: expect.any(Number),
      title: expect.any(String),
      area: expect.any(String),
      active: true,
    });
  });

  it("returns jobs ordered by sort_order", async () => {
    const jobs = await loadJobs("rid-1");
    const orders = jobs.map((j) => j.sort_order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });
});

describe("saveJob (no Supabase config)", () => {
  const draft: CareerJobDraft = {
    title: "Test",
    description: "Desc",
    area: "Service",
    hours: "Vollzeit",
    active: true,
    sort_order: 9,
  };

  it("returns the no_supabase error key when creating", async () => {
    expect(await saveJob(draft)).toBe("errors.no_supabase");
  });

  it("returns the no_supabase error key when updating", async () => {
    expect(await saveJob(draft, 1, "rid-1")).toBe("errors.no_supabase");
  });
});

describe("deleteJob (no Supabase config)", () => {
  it("resolves without throwing", async () => {
    await expect(deleteJob(1, "rid-1")).resolves.toBeUndefined();
  });
});
