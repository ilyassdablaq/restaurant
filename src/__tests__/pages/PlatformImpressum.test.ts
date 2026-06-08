import { describe, it, expect } from "vitest";
import PlatformImpressum from "@/pages/PlatformImpressum";

describe("PlatformImpressum page", () => {
  it("exports a component function as default", () => {
    expect(typeof PlatformImpressum).toBe("function");
  });
});
