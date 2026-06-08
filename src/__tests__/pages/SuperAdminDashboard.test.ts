import { describe, it, expect } from "vitest";
import SuperAdminDashboard from "@/pages/SuperAdminDashboard";

describe("SuperAdminDashboard page", () => {
  it("exports a component function as default", () => {
    expect(typeof SuperAdminDashboard).toBe("function");
  });
});
