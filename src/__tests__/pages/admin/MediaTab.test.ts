import { describe, it, expect } from "vitest";
import { MediaTab } from "@/pages/admin/MediaTab";

// MediaTab is a media-management UI with no exported pure helpers; the
// meaningful guarantee is that the module compiles and exports the component.

describe("MediaTab", () => {
  it("exports a component function", () => {
    expect(typeof MediaTab).toBe("function");
  });
});
