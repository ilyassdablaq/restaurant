import { describe, it, expect } from "vitest";
import { shouldBlockEnable } from "@/pages/admin/PopupTab.logic";

describe("shouldBlockEnable", () => {
  it("blocks when both title and message are empty", () => {
    expect(shouldBlockEnable("", "")).toBe(true);
  });

  it("blocks when both are whitespace-only", () => {
    expect(shouldBlockEnable("   ", "\n\t")).toBe(true);
  });

  it("allows enabling with only a title", () => {
    expect(shouldBlockEnable("Sommerfest", "")).toBe(false);
  });

  it("allows enabling with only a message", () => {
    expect(shouldBlockEnable("", "Wir haben am 24.12. geschlossen.")).toBe(false);
  });

  it("allows enabling when both are filled in", () => {
    expect(shouldBlockEnable("Sommerfest", "Feiere mit uns!")).toBe(false);
  });

  it("does not treat a whitespace-padded real title as empty", () => {
    expect(shouldBlockEnable("  Sommerfest  ", "")).toBe(false);
  });
});
