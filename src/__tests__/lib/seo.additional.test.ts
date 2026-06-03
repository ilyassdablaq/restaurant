import { describe, it, expect } from "vitest";
import {
  restaurantJsonLd,
  menuJsonLd,
  organizationJsonLd,
  websiteJsonLd,
} from "@/lib/seo";

const sampleRestaurantInfo = {
  name: "Test Restaurant",
  street: "Test Street 1",
  city: "Test City",
  phone: "+49123456789",
  email: "test@example.com",
  hoursJson: '[{"day":"Montag","time":"10:00-22:00"}]',
  instagramUrl: "https://instagram.com/test",
  facebookUrl: "https://facebook.com/test",
  description: "A test restaurant",
  priceRange: "€€",
  servesCuisine: ["Italian", "Pizza"],
};

describe("restaurantJsonLd", () => {
  it("generates valid Restaurant schema", () => {
    const result = restaurantJsonLd(sampleRestaurantInfo);
    expect(result["@type"]).toBe("Restaurant");
    expect(result["@context"]).toBe("https://schema.org");
    expect(result.name).toBe("Test Restaurant");
  });

  it("includes address information", () => {
    const result = restaurantJsonLd(sampleRestaurantInfo);
    expect(result.address).toBeDefined();
    expect(result.address.streetAddress).toBe("Test Street 1");
    expect(result.address.addressLocality).toBe("Test City");
  });

  it("includes contact information", () => {
    const result = restaurantJsonLd(sampleRestaurantInfo);
    expect(result.telephone).toBe("+49123456789");
    expect(result.email).toBe("test@example.com");
  });

  it("includes optional image if provided", () => {
    const infoWithImage = { ...sampleRestaurantInfo, image: "https://example.com/image.jpg" };
    const result = restaurantJsonLd(infoWithImage);
    expect(result.image).toBe("https://example.com/image.jpg");
  });

  it("does not include image if not provided", () => {
    // sampleRestaurantInfo never had an image field, so no destructure needed.
    const result = restaurantJsonLd(sampleRestaurantInfo);
    expect(result.image).toBeUndefined();
  });

  it("includes cuisine types", () => {
    const result = restaurantJsonLd(sampleRestaurantInfo);
    expect(result.servesCuisine).toEqual(["Italian", "Pizza"]);
  });

  it("includes price range", () => {
    const result = restaurantJsonLd(sampleRestaurantInfo);
    expect(result.priceRange).toBe("€€");
  });
});

describe("menuJsonLd", () => {
  it("generates valid Menu schema", () => {
    const result = menuJsonLd([]);
    expect(result["@type"]).toBe("Menu");
    expect(result.hasMenuSection).toBeDefined();
  });

  it("includes menu sections and items", () => {
    const categories = [
      {
        label: "Pizza",
        items: [
          { name: "Margherita", description: "Klassisch", price: "10" },
          { name: "Diavola", description: "Scharf", price: "12" },
        ],
      },
    ];
    const result = menuJsonLd(categories);
    expect(result.hasMenuSection).toHaveLength(1);
    expect(result.hasMenuSection[0].hasMenuItem).toHaveLength(2);
  });

  it("handles empty categories", () => {
    const result = menuJsonLd([]);
    expect(result.hasMenuSection).toHaveLength(0);
  });
});

describe("organizationJsonLd", () => {
  it("generates valid Organization schema", () => {
    const result = organizationJsonLd(sampleRestaurantInfo);
    expect(result["@type"]).toBe("Organization");
    expect(result["@context"]).toBe("https://schema.org");
    expect(result.name).toBe("Test Restaurant");
  });

  it("includes social media URLs", () => {
    const result = organizationJsonLd(sampleRestaurantInfo);
    expect(result.sameAs).toContain("https://instagram.com/test");
    expect(result.sameAs).toContain("https://facebook.com/test");
  });
});

describe("websiteJsonLd", () => {
  it("generates valid WebSite schema", () => {
    const result = websiteJsonLd();
    expect(result["@type"]).toBe("WebSite");
    expect(result["@context"]).toBe("https://schema.org");
  });

  it("includes search action", () => {
    const result = websiteJsonLd();
    expect(result.potentialAction).toBeDefined();
    expect(result.potentialAction["@type"]).toBe("SearchAction");
  });
});
