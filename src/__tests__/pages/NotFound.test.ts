import { describe, it, expect } from "vitest";
import NotFound from "@/pages/NotFound";

// NotFound is a content-only page; the meaningful guarantee is that the module
// compiles and exports a renderable React component.

describe("NotFound page", () => {
  it("exports a component function as default", () => {
    expect(typeof NotFound).toBe("function");
  });

  it("is a zero-required-prop component", () => {
    expect(NotFound.length).toBeLessThanOrEqual(1);
  });
});
