import { describe, it, expect } from "vitest";
import { AccountTab } from "@/pages/admin/AccountTab";

// AccountTab renders account info and a delete flow; the module-level guarantee
// is that it compiles and exports the component.

describe("AccountTab", () => {
  it("exports a component function", () => {
    expect(typeof AccountTab).toBe("function");
  });
});
