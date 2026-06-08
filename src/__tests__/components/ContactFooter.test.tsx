import { describe, it, expect } from "vitest";
import {
  isClosedHours as isClosed,
  splitCity,
  showExtraLocations,
  footerCopyright,
} from "@/components/ContactFooter.logic";

// Opening-hours rows colour their time differently when the value has no digit
// (e.g. "Geschlossen"). The address splits the city string into postal code +
// locality. Extra locations only show when present AND not hidden. The footer
// copyright falls back to a generated line.

describe("ContactFooter opening-hours colour", () => {
  it("flags a row with no digits as closed", () => {
    expect(isClosed("Geschlossen")).toBe(true);
  });

  it("treats a row containing a time as open", () => {
    expect(isClosed("12:00 – 22:00")).toBe(false);
  });
});

describe("ContactFooter city splitting", () => {
  it("splits postal code from locality", () => {
    expect(splitCity("80331 München")).toEqual({ postalCode: "80331", locality: "München" });
  });

  it("keeps multi-word localities intact", () => {
    expect(splitCity("60311 Frankfurt am Main")).toEqual({
      postalCode: "60311",
      locality: "Frankfurt am Main",
    });
  });

  it("handles a city with no postal code", () => {
    expect(splitCity("Berlin")).toEqual({ postalCode: "Berlin", locality: "" });
  });
});

describe("ContactFooter extra locations visibility", () => {
  it("shows extra locations when present and not hidden", () => {
    expect(showExtraLocations(2, undefined)).toBe(true);
  });

  it("hides when explicitly disabled", () => {
    expect(showExtraLocations(2, "false")).toBe(false);
  });

  it("hides when there are none", () => {
    expect(showExtraLocations(0, "true")).toBe(false);
  });
});

describe("ContactFooter copyright fallback", () => {
  it("uses a custom copyright when provided", () => {
    expect(footerCopyright("© 2099 Custom", 2024, "X", "rights")).toBe("© 2099 Custom");
  });

  it("generates a copyright line when none is set", () => {
    expect(footerCopyright("", 2024, "Bella", "Alle Rechte vorbehalten.")).toBe(
      "© 2024 Bella. Alle Rechte vorbehalten.",
    );
  });
});
