import { describe, it, expect } from "vitest";
import Datenschutz from "@/pages/Datenschutz";

describe("Datenschutz page", () => {
  it("exports a component function as default", () => {
    expect(typeof Datenschutz).toBe("function");
  });
});
