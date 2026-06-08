import { describe, it, expect } from "vitest";
import PlatformDatenschutz from "@/pages/PlatformDatenschutz";

describe("PlatformDatenschutz page", () => {
  it("exports a component function as default", () => {
    expect(typeof PlatformDatenschutz).toBe("function");
  });
});
