import { describe, it, expect } from "vitest";
import {
  resolveEffectiveTemplate as effectiveTemplate,
  templateLayoutKey as layoutFor,
  KNOWN_TEMPLATES as KNOWN,
} from "@/pages/Index.logic";

// In demo mode a ?template= query param overrides the stored setting; otherwise
// the saved template wins. The chosen key maps to one of the known layouts, with
// "restaurant" as the catch-all default.

describe("Index.effectiveTemplate", () => {
  it("uses the stored template when not in demo mode", () => {
    expect(effectiveTemplate(false, "cafe", "modern")).toBe("modern");
  });

  it("lets the query param override the setting in demo mode", () => {
    expect(effectiveTemplate(true, "cafe", "modern")).toBe("cafe");
  });

  it("falls back to the setting in demo mode without a param", () => {
    expect(effectiveTemplate(true, null, "asia")).toBe("asia");
  });
});

describe("Index.layoutFor", () => {
  it("maps each known template to itself", () => {
    KNOWN.forEach((tpl) => expect(layoutFor(tpl)).toBe(tpl));
  });

  it("defaults to the restaurant layout for an unknown template", () => {
    expect(layoutFor("does-not-exist")).toBe("restaurant");
    expect(layoutFor("")).toBe("restaurant");
  });

  it("treats the literal 'restaurant' as the default", () => {
    expect(layoutFor("restaurant")).toBe("restaurant");
  });
});
