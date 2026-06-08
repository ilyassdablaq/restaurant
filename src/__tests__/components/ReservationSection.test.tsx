import { describe, it, expect } from "vitest";
import {
  getError,
  reservationHasDarkBg as hasDarkBg,
  guestsToInt,
} from "@/components/ReservationSection.logic";

// getError looks up a per-field validation message. hasDarkBg decides the dark
// colour scheme (any custom bg that is not white). The Supabase fallback maps
// the "more" guests option to the integer 9 ("more than 8").

describe("ReservationSection.getError", () => {
  it("returns the message for a field with an error", () => {
    expect(getError({ name: "Pflichtfeld" }, "name")).toBe("Pflichtfeld");
  });

  it("returns undefined for a field without an error", () => {
    expect(getError({ name: "x" }, "email")).toBeUndefined();
  });
});

describe("ReservationSection.hasDarkBg", () => {
  it("is false when no custom background is set", () => {
    expect(hasDarkBg("")).toBe(false);
  });

  it("is false for white (#ffffff and #fff)", () => {
    expect(hasDarkBg("#ffffff")).toBe(false);
    expect(hasDarkBg("#fff")).toBe(false);
  });

  it("is true for a dark custom background", () => {
    expect(hasDarkBg("#1a1a1a")).toBe(true);
  });

  it("trims whitespace before deciding", () => {
    expect(hasDarkBg("  #ffffff  ")).toBe(false);
    expect(hasDarkBg("  #222  ")).toBe(true);
  });
});

describe("ReservationSection guests mapping", () => {
  it("maps 'more' to 9 (more than 8)", () => {
    expect(guestsToInt("more")).toBe(9);
  });

  it("parses a numeric guest count", () => {
    expect(guestsToInt("4")).toBe(4);
    expect(guestsToInt("1")).toBe(1);
  });
});
