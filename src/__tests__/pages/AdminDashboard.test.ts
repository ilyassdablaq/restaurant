import { describe, it, expect } from "vitest";
import AdminDashboard from "@/pages/AdminDashboard";

describe("AdminDashboard page", () => {
  it("exports a component function as default", () => {
    expect(typeof AdminDashboard).toBe("function");
  });
});
