import { describe, it, expect } from "vitest";
import {
  absoluteUrl,
  ogLocale,
  breadcrumbJsonLd,
  restaurantJsonLd,
  menuJsonLd,
  websiteJsonLd,
  SITE_URL,
  type RestaurantInfo,
} from "@/lib/seo";

// ─── absoluteUrl ──────────────────────────────────────────────

describe("absoluteUrl", () => {
  it("returns SITE_URL for empty string", () => {
    expect(absoluteUrl("")).toBe(SITE_URL);
  });

  it("returns absolute URL unchanged", () => {
    const url = "https://example.com/foo";
    expect(absoluteUrl(url)).toBe(url);
  });

  it("prepends SITE_URL to path with leading slash", () => {
    expect(absoluteUrl("/impressum")).toBe(`${SITE_URL}/impressum`);
  });

  it("prepends SITE_URL with separator to path without leading slash", () => {
    expect(absoluteUrl("about")).toBe(`${SITE_URL}/about`);
  });

  it("does not double-slash for leading slash paths", () => {
    const result = absoluteUrl("/test");
    expect(result).not.toContain("//test");
  });
});

// ─── ogLocale ─────────────────────────────────────────────────

describe("ogLocale", () => {
  it("maps de → de_DE", () => expect(ogLocale("de")).toBe("de_DE"));
  it("maps en → en_US", () => expect(ogLocale("en")).toBe("en_US"));
  it("maps fr → fr_FR", () => expect(ogLocale("fr")).toBe("fr_FR"));
  it("falls back to de_DE for unknown locale", () => expect(ogLocale("ja")).toBe("de_DE"));
  it("falls back to de_DE for empty string", () => expect(ogLocale("")).toBe("de_DE"));
});

// ─── breadcrumbJsonLd ─────────────────────────────────────────

describe("breadcrumbJsonLd", () => {
  it("generates correct @type", () => {
    const result = breadcrumbJsonLd([{ name: "Home", path: "/" }]);
    expect(result["@type"]).toBe("BreadcrumbList");
    expect(result["@context"]).toBe("https://schema.org");
  });

  it("assigns 1-based positions", () => {
    const result = breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Impressum", path: "/impressum" },
    ]);
    expect(result.itemListElement[0].position).toBe(1);
    expect(result.itemListElement[1].position).toBe(2);
  });

  it("converts relative paths to absolute URLs", () => {
    const result = breadcrumbJsonLd([{ name: "Impressum", path: "/impressum" }]);
    expect(result.itemListElement[0].item).toBe(`${SITE_URL}/impressum`);
  });

  it("preserves item names", () => {
    const result = breadcrumbJsonLd([{ name: "Speisekarte", path: "/menu" }]);
    expect(result.itemListElement[0].name).toBe("Speisekarte");
  });

  it("handles empty array", () => {
    const result = breadcrumbJsonLd([]);
    expect(result.itemListElement).toHaveLength(0);
  });

  it("handles single item", () => {
    const result = breadcrumbJsonLd([{ name: "Home", path: "/" }]);
    expect(result.itemListElement).toHaveLength(1);
  });
});

// ─── restaurantJsonLd ─────────────────────────────────────────

const baseInfo: RestaurantInfo = {
  name: "Farina",
  street: "Hauptstraße 1",
  city: "45879 Gelsenkirchen",
  phone: "+4920912345",
  email: "info@farina.de",
  hoursJson: "[]",
  instagramUrl: "",
  facebookUrl: "",
};

describe("restaurantJsonLd", () => {
  it("includes @context and @type Restaurant", () => {
    const ld = restaurantJsonLd(baseInfo);
    expect(ld["@context"]).toBe("https://schema.org");
    expect(ld["@type"]).toBe("Restaurant");
  });

  it("splits 'PLZ Stadt' city format correctly", () => {
    const ld = restaurantJsonLd(baseInfo);
    expect(ld.address.postalCode).toBe("45879");
    expect(ld.address.addressLocality).toBe("Gelsenkirchen");
  });

  it("handles city without postal code", () => {
    const ld = restaurantJsonLd({ ...baseInfo, city: "Berlin" });
    expect(ld.address.postalCode).toBe("");
    expect(ld.address.addressLocality).toBe("Berlin");
  });

  it("handles 4-digit postal code (Austria)", () => {
    const ld = restaurantJsonLd({ ...baseInfo, city: "1010 Wien" });
    expect(ld.address.postalCode).toBe("1010");
    expect(ld.address.addressLocality).toBe("Wien");
  });

  it("omits sameAs when social URLs are empty", () => {
    const ld = restaurantJsonLd({ ...baseInfo, instagramUrl: "", facebookUrl: "" });
    expect(ld.sameAs).toBeUndefined();
  });

  it("includes valid social URLs in sameAs", () => {
    const ld = restaurantJsonLd({
      ...baseInfo,
      instagramUrl: "https://instagram.com/farina",
      facebookUrl: "https://facebook.com/farina",
    });
    expect(ld.sameAs).toContain("https://instagram.com/farina");
    expect(ld.sameAs).toContain("https://facebook.com/farina");
  });

  it("sets acceptsReservations to true", () => {
    expect(restaurantJsonLd(baseInfo).acceptsReservations).toBe(true);
  });

  it("defaults priceRange to €€ when not provided", () => {
    expect(restaurantJsonLd(baseInfo).priceRange).toBe("€€");
  });

  it("uses provided priceRange", () => {
    expect(restaurantJsonLd({ ...baseInfo, priceRange: "€€€" }).priceRange).toBe("€€€");
  });

  it("parses single-day opening hours", () => {
    const hoursJson = JSON.stringify([{ day: "Montag", time: "12:00 - 22:00" }]);
    const ld = restaurantJsonLd({ ...baseInfo, hoursJson });
    expect(ld.openingHoursSpecification).toHaveLength(1);
    expect(ld.openingHoursSpecification[0].dayOfWeek).toContain("https://schema.org/Monday");
    expect(ld.openingHoursSpecification[0].opens).toBe("12:00");
    expect(ld.openingHoursSpecification[0].closes).toBe("22:00");
  });

  it("parses day range opening hours", () => {
    const hoursJson = JSON.stringify([{ day: "Montag - Freitag", time: "12:00 - 22:00" }]);
    const ld = restaurantJsonLd({ ...baseInfo, hoursJson });
    expect(ld.openingHoursSpecification[0].dayOfWeek).toHaveLength(5);
  });

  it("parses hours with em-dash separator", () => {
    const hoursJson = JSON.stringify([{ day: "Dienstag", time: "18:00 – 23:00" }]);
    const ld = restaurantJsonLd({ ...baseInfo, hoursJson });
    expect(ld.openingHoursSpecification[0].opens).toBe("18:00");
    expect(ld.openingHoursSpecification[0].closes).toBe("23:00");
  });

  it("ignores closed days (Ruhetag)", () => {
    const hoursJson = JSON.stringify([
      { day: "Montag", time: "Ruhetag" },
      { day: "Dienstag", time: "18:00 - 23:00" },
    ]);
    const ld = restaurantJsonLd({ ...baseInfo, hoursJson });
    expect(ld.openingHoursSpecification).toHaveLength(1);
  });

  it("handles malformed hoursJson gracefully", () => {
    const ld = restaurantJsonLd({ ...baseInfo, hoursJson: "not-valid-json" });
    expect(ld.openingHoursSpecification).toHaveLength(0);
  });

  it("handles empty hoursJson array", () => {
    const ld = restaurantJsonLd({ ...baseInfo, hoursJson: "[]" });
    expect(ld.openingHoursSpecification).toHaveLength(0);
  });
});

// ─── menuJsonLd ───────────────────────────────────────────────

describe("menuJsonLd", () => {
  it("generates @type Menu", () => {
    expect(menuJsonLd([])["@type"]).toBe("Menu");
  });

  it("replaces comma decimal separator with dot in price", () => {
    const ld = menuJsonLd([{
      label: "Pizza",
      items: [{ name: "Margherita", description: "Klassisch", price: "12,90" }],
    }]);
    expect(ld.hasMenuSection[0].hasMenuItem[0].offers.price).toBe("12.90");
  });

  it("leaves dot decimal prices unchanged", () => {
    const ld = menuJsonLd([{
      label: "Pizza",
      items: [{ name: "Margherita", description: "Klassisch", price: "12.90" }],
    }]);
    expect(ld.hasMenuSection[0].hasMenuItem[0].offers.price).toBe("12.90");
  });

  it("sets priceCurrency to EUR", () => {
    const ld = menuJsonLd([{
      label: "Pizza",
      items: [{ name: "Margherita", description: "Klassisch", price: "12" }],
    }]);
    expect(ld.hasMenuSection[0].hasMenuItem[0].offers.priceCurrency).toBe("EUR");
  });

  it("handles empty categories", () => {
    const ld = menuJsonLd([]);
    expect(ld.hasMenuSection).toHaveLength(0);
  });

  it("handles multiple categories and items", () => {
    const ld = menuJsonLd([
      { label: "Pizza", items: [{ name: "M", description: "D", price: "10" }, { name: "N", description: "E", price: "11" }] },
      { label: "Pasta", items: [{ name: "P", description: "F", price: "9" }] },
    ]);
    expect(ld.hasMenuSection).toHaveLength(2);
    expect(ld.hasMenuSection[0].hasMenuItem).toHaveLength(2);
    expect(ld.hasMenuSection[1].hasMenuItem).toHaveLength(1);
  });
});

// ─── websiteJsonLd ────────────────────────────────────────────

describe("websiteJsonLd", () => {
  it("generates @type WebSite", () => {
    expect(websiteJsonLd()["@type"]).toBe("WebSite");
  });

  it("includes potentialAction SearchAction", () => {
    expect(websiteJsonLd().potentialAction["@type"]).toBe("SearchAction");
  });
});
