import { describe, it, expect } from "vitest";
import {
  categoryToSchemaType, countryToIso2, restaurantJsonLd, buildRestaurantSeoData, defaultSeoTitle, defaultSeoDescription,
  parseSeoList, stringifySeoList, SEO_CATEGORY_OPTIONS, SEO_PRICE_RANGE_OPTIONS,
  type RestaurantInfo,
} from "@/lib/seo";
import { defaultSettings, type RestaurantSettings } from "@/hooks/useRestaurantSettings";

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

describe("categoryToSchemaType", () => {
  it("maps known categories to their schema.org @type", () => {
    expect(categoryToSchemaType("Café")).toBe("CafeOrCoffeeShop");
    expect(categoryToSchemaType("Bar")).toBe("BarOrPub");
    expect(categoryToSchemaType("Bäckerei")).toBe("Bakery");
    expect(categoryToSchemaType("Imbiss / Fast Food")).toBe("FastFoodRestaurant");
  });

  it("falls back to Restaurant for unknown or empty input", () => {
    expect(categoryToSchemaType("")).toBe("Restaurant");
    expect(categoryToSchemaType("Nonsense")).toBe("Restaurant");
  });

  it("every documented option resolves to a schema type", () => {
    for (const opt of SEO_CATEGORY_OPTIONS) {
      expect(typeof categoryToSchemaType(opt)).toBe("string");
    }
  });
});

describe("SEO_PRICE_RANGE_OPTIONS", () => {
  it("offers the four common price tiers", () => {
    expect(SEO_PRICE_RANGE_OPTIONS).toEqual(["€", "€€", "€€€", "€€€€"]);
  });
});

describe("countryToIso2", () => {
  it("maps common German-language country names", () => {
    expect(countryToIso2("Deutschland")).toBe("DE");
    expect(countryToIso2("Österreich")).toBe("AT");
    expect(countryToIso2("Schweiz")).toBe("CH");
  });

  it("uppercases a 2-letter code as-is", () => {
    expect(countryToIso2("de")).toBe("DE");
  });

  it("defaults to DE for empty input", () => {
    expect(countryToIso2("")).toBe("DE");
  });

  it("passes through unrecognized country names", () => {
    expect(countryToIso2("Portugal")).toBe("Portugal");
  });
});

describe("restaurantJsonLd — SEO & GEO extensions", () => {
  it("defaults @type to Restaurant when no schemaType given", () => {
    expect(restaurantJsonLd(baseInfo)["@type"]).toBe("Restaurant");
  });

  it("uses a custom schemaType when provided", () => {
    expect(restaurantJsonLd({ ...baseInfo, schemaType: "CafeOrCoffeeShop" })["@type"]).toBe("CafeOrCoffeeShop");
  });

  it("omits alternateName when not provided", () => {
    expect(restaurantJsonLd(baseInfo).alternateName).toBeUndefined();
  });

  it("includes alternateName when provided", () => {
    const ld = restaurantJsonLd({ ...baseInfo, alternateName: ["Ristorante Da Mario"] });
    expect(ld.alternateName).toEqual(["Ristorante Da Mario"]);
  });

  it("omits disambiguatingDescription when not provided", () => {
    expect(restaurantJsonLd(baseInfo).disambiguatingDescription).toBeUndefined();
  });

  it("includes disambiguatingDescription when provided", () => {
    const ld = restaurantJsonLd({ ...baseInfo, disambiguatingDescription: "Familiengeführt seit 1998." });
    expect(ld.disambiguatingDescription).toBe("Familiengeführt seit 1998.");
  });

  it("omits geo when no coordinates are given", () => {
    expect(restaurantJsonLd(baseInfo).geo).toBeUndefined();
  });

  it("includes geo when valid coordinates are given", () => {
    const ld = restaurantJsonLd({ ...baseInfo, latitude: "51.5", longitude: "7.1" });
    expect(ld.geo).toEqual({ "@type": "GeoCoordinates", latitude: 51.5, longitude: 7.1 });
  });

  it("omits geo when coordinates are not numeric", () => {
    const ld = restaurantJsonLd({ ...baseInfo, latitude: "not-a-number", longitude: "7.1" });
    expect(ld.geo).toBeUndefined();
  });

  it("maps district to areaServed", () => {
    expect(restaurantJsonLd({ ...baseInfo, district: "Altstadt" }).areaServed).toBe("Altstadt");
  });

  it("defaults addressCountry to DE", () => {
    expect(restaurantJsonLd(baseInfo).address.addressCountry).toBe("DE");
  });

  it("resolves a given country to its ISO code", () => {
    expect(restaurantJsonLd({ ...baseInfo, country: "Österreich" }).address.addressCountry).toBe("AT");
  });
});

describe("parseSeoList / stringifySeoList", () => {
  it("round-trips a keyword list", () => {
    expect(parseSeoList(stringifySeoList(["a", "b"]))).toEqual(["a", "b"]);
  });

  it("returns [] for malformed input", () => {
    expect(parseSeoList("{broken")).toEqual([]);
  });
});

describe("defaultSeoTitle", () => {
  it("builds a title with category and city when both are known", () => {
    expect(defaultSeoTitle("Farina", "Café", "45879 Gelsenkirchen", "restaurant"))
      .toBe("Farina – Café in Gelsenkirchen");
  });

  it("falls back to Café for the cafe template when no category set", () => {
    expect(defaultSeoTitle("Café Lumière", "", "", "cafe")).toBe("Café Lumière – Café");
  });

  it("falls back to Restaurant for other templates when no category set", () => {
    expect(defaultSeoTitle("La Trattoria", "", "", "restaurant")).toBe("La Trattoria – Restaurant");
  });

  it("omits the city segment when city is empty", () => {
    expect(defaultSeoTitle("Farina", "Restaurant", "", "restaurant")).toBe("Farina – Restaurant");
  });
});

describe("buildRestaurantSeoData", () => {
  const settings: RestaurantSettings = { ...defaultSettings, name: "Farina", city: "45879 Gelsenkirchen" };

  it("falls back to a generated title when seoTitle is empty", () => {
    const data = buildRestaurantSeoData(settings);
    expect(data.title).toBe("Farina – Restaurant in Gelsenkirchen");
  });

  it("uses the custom seoTitle when set", () => {
    const data = buildRestaurantSeoData({ ...settings, seoTitle: "Custom Title" });
    expect(data.title).toBe("Custom Title");
  });

  it("falls back to a generated description when both seoMetaDescription and heroDescription are empty", () => {
    const data = buildRestaurantSeoData(settings);
    expect(data.description).toBe(defaultSeoDescription("Farina", "", "45879 Gelsenkirchen", "restaurant"));
  });

  it("falls back to heroDescription when only seoMetaDescription is empty", () => {
    const data = buildRestaurantSeoData({ ...settings, heroDescription: "Familiengeführt seit 1998." });
    expect(data.description).toBe("Familiengeführt seit 1998.");
  });

  it("uses the custom seoMetaDescription when set, even if heroDescription is also set", () => {
    const data = buildRestaurantSeoData({ ...settings, seoMetaDescription: "Custom description", heroDescription: "Hero text" });
    expect(data.description).toBe("Custom description");
  });

  it("combines main keyword, keywords and local keywords into the meta keywords string", () => {
    const data = buildRestaurantSeoData({
      ...settings,
      seoMainKeyword: "Italienisches Restaurant",
      seoKeywordsJson: stringifySeoList(["Pizza Köln"]),
      seoLocalKeywordsJson: stringifySeoList(["Restaurant Köln"]),
    });
    expect(data.keywords).toBe("Italienisches Restaurant, Pizza Köln, Restaurant Köln");
  });

  it("deduplicates keywords across the three keyword fields", () => {
    const data = buildRestaurantSeoData({
      ...settings,
      seoMainKeyword: "Pizza Köln",
      seoKeywordsJson: stringifySeoList(["Pizza Köln"]),
    });
    expect(data.keywords).toBe("Pizza Köln");
  });

  it("produces exactly one Restaurant JSON-LD block", () => {
    const data = buildRestaurantSeoData(settings);
    const restaurantBlocks = data.jsonLd.filter((b) => b["@type"] === "Restaurant");
    expect(restaurantBlocks).toHaveLength(1);
  });

  it("applies the schema type mapped from seoCategory", () => {
    const data = buildRestaurantSeoData({ ...settings, seoCategory: "Bar" });
    expect(data.jsonLd[0]["@type"]).toBe("BarOrPub");
  });
});

describe("defaultSeoDescription", () => {
  it("never depends on i18next — pure from settings fields", () => {
    const result = defaultSeoDescription("Farina", "Café", "45879 Gelsenkirchen", "restaurant");
    expect(result).toContain("Farina");
    expect(result).toContain("Café in Gelsenkirchen");
    expect(result.length).toBeGreaterThan(0);
  });

  it("falls back to Café for the cafe template when no category set", () => {
    expect(defaultSeoDescription("Café Lumière", "", "", "cafe")).toContain("Café Lumière – Café.");
  });
});
