import { describe, it, expect } from "vitest";
import PlatformFaq from "@/pages/PlatformFaq";

describe("PlatformFaq page", () => {
  it("exports a component function as default", () => {
    expect(typeof PlatformFaq).toBe("function");
  });
});
