import { describe, it, expect } from "vitest";
import { cn } from "@/lib/utils";

describe("cn utility", () => {
  it("combines single class", () => {
    expect(cn("px-2")).toBe("px-2");
  });

  it("combines multiple classes", () => {
    const result = cn("px-2", "py-3", "text-lg");
    expect(result).toContain("px-2");
    expect(result).toContain("py-3");
    expect(result).toContain("text-lg");
  });

  it("removes conflicting Tailwind classes", () => {
    const result = cn("px-2 px-4");
    expect(result).toContain("px-4");
    expect(result).not.toContain("px-2 px-4");
  });

  it("handles empty strings", () => {
    expect(cn("", "px-2", "")).toBe("px-2");
  });

  it("merges conditional classes", () => {
    const isActive = true;
    const result = cn(isActive && "bg-blue-500", "text-white");
    expect(result).toContain("bg-blue-500");
    expect(result).toContain("text-white");
  });

  it("handles false conditional classes", () => {
    const isActive = false;
    const result = cn(isActive && "bg-blue-500", "text-white");
    expect(result).not.toContain("bg-blue-500");
    expect(result).toContain("text-white");
  });

  it("resolves Tailwind precedence correctly", () => {
    const result = cn("p-2", "px-4");
    expect(result).toContain("px-4");
  });

  it("handles object syntax", () => {
    const result = cn({
      "px-2": true,
      "py-4": true,
      "text-red-500": false,
    });
    expect(result).toContain("px-2");
    expect(result).toContain("py-4");
    expect(result).not.toContain("text-red-500");
  });

  it("combines multiple arguments including objects", () => {
    const result = cn("p-2", { "bg-blue": true }, "text-lg");
    expect(result).toContain("p-2");
    expect(result).toContain("text-lg");
  });
});
