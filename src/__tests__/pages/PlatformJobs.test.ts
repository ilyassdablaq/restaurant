import { describe, it, expect } from "vitest";
import PlatformJobs from "@/pages/PlatformJobs";

describe("PlatformJobs page", () => {
  it("exports a component function as default", () => {
    expect(typeof PlatformJobs).toBe("function");
  });
});
