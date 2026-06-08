import { describe, it, expect } from "vitest";
import PlatformAbout from "@/pages/PlatformAbout";

describe("PlatformAbout page", () => {
  it("exports a component function as default", () => {
    expect(typeof PlatformAbout).toBe("function");
  });
});
