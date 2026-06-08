import { describe, it, expect } from "vitest";
import { JOB_TR_KEYS, emptyJob, emptyJobTr } from "@/pages/admin/CareerTab.logic";

describe("CareerTab.emptyJob", () => {
  it("starts a new job as active with sort_order 0", () => {
    const job = emptyJob();
    expect(job.active).toBe(true);
    expect(job.sort_order).toBe(0);
  });

  it("starts all text fields empty", () => {
    const job = emptyJob();
    JOB_TR_KEYS.forEach((key) => expect(job[key]).toBe(""));
  });
});

describe("CareerTab.emptyJobTr", () => {
  it("creates a translation entry for all six languages", () => {
    expect(Object.keys(emptyJobTr())).toEqual(["de", "en", "fr", "ar", "es", "it"]);
  });

  it("each language entry covers every translatable key", () => {
    const tr = emptyJobTr();
    Object.values(tr).forEach((lang) => {
      JOB_TR_KEYS.forEach((key) => expect(lang).toHaveProperty(key, ""));
    });
  });

  it("returns independent objects per language (no shared reference)", () => {
    const tr = emptyJobTr();
    expect(tr.de).not.toBe(tr.en);
  });
});
