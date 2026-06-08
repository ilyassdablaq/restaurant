import { describe, it, expect } from "vitest";
import Impressum from "@/pages/Impressum";

describe("Impressum page", () => {
  it("exports a component function as default", () => {
    expect(typeof Impressum).toBe("function");
  });
});
