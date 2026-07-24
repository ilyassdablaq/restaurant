import { describe, it, expect } from "vitest";
import { parsedHours, defaultSettings } from "@/hooks/useRestaurantSettings";

describe("parsedHours", () => {
  it("parses valid JSON array", () => {
    const input = JSON.stringify([{ day: "Montag", time: "12:00 - 22:00" }]);
    expect(parsedHours(input)).toEqual([{ day: "Montag", time: "12:00 - 22:00" }]);
  });

  it("returns config default for empty string", () => {
    const result = parsedHours("");
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });

  it("returns config default for invalid JSON", () => {
    const result = parsedHours("not-json{{{");
    expect(Array.isArray(result)).toBe(true);
  });

  it("returns config default for null-ish input", () => {
    expect(Array.isArray(parsedHours(""))).toBe(true);
  });

  it("parses multiple days", () => {
    const days = [
      { day: "Mo–Fr", time: "11:00 - 23:00" },
      { day: "Samstag", time: "12:00 - 24:00" },
      { day: "Sonntag", time: "Geschlossen" },
    ];
    expect(parsedHours(JSON.stringify(days))).toEqual(days);
  });

  it("preserves unicode in day/time strings", () => {
    const input = JSON.stringify([{ day: "الاثنين", time: "12:00 - 22:00" }]);
    expect(parsedHours(input)[0].day).toBe("الاثنين");
  });
});

describe("defaultSettings", () => {
  it("has required string fields", () => {
    expect(typeof defaultSettings.name).toBe("string");
    expect(typeof defaultSettings.phone).toBe("string");
    expect(typeof defaultSettings.email).toBe("string");
    expect(typeof defaultSettings.street).toBe("string");
    expect(typeof defaultSettings.city).toBe("string");
  });

  it("has valid hoursJson that parsedHours can handle", () => {
    const hours = parsedHours(defaultSettings.hoursJson);
    expect(Array.isArray(hours)).toBe(true);
  });

  it("showBlogSection defaults to boolean", () => {
    expect(typeof defaultSettings.showBlogSection).toBe("boolean");
  });

  it("visibility fields default to 'true' string", () => {
    expect(defaultSettings.careerVisible).toBe("true");
    expect(defaultSettings.reservationVisible).toBe("true");
    expect(defaultSettings.menuVisible).toBe("true");
    expect(defaultSettings.reviewsVisible).toBe("true");
  });

  it("template defaults to restaurant", () => {
    expect(defaultSettings.template).toBe("restaurant");
  });

  it("currency defaults to euro sign", () => {
    expect(defaultSettings.currency).toBe("€");
  });

  it("enabledLanguages contains de", () => {
    expect(defaultSettings.enabledLanguages).toContain("de");
  });

  it("notifyAdminOnReservation defaults to 'true'", () => {
    expect(defaultSettings.notifyAdminOnReservation).toBe("true");
  });

  it("contact fields default to empty strings", () => {
    expect(defaultSettings.name).toBe("");
    expect(defaultSettings.phone).toBe("");
    expect(defaultSettings.email).toBe("");
    expect(defaultSettings.street).toBe("");
    expect(defaultSettings.city).toBe("");
    expect(defaultSettings.tagline).toBe("");
  });

  it("heroSubtitle and footerSubtitle default to empty strings", () => {
    expect(defaultSettings.heroSubtitle).toBe("");
    expect(defaultSettings.footerSubtitle).toBe("");
  });

  it("social URLs default to empty strings", () => {
    expect(defaultSettings.instagramUrl).toBe("");
    expect(defaultSettings.facebookUrl).toBe("");
    expect(defaultSettings.whatsappUrl).toBe("");
  });

  it("legal fields default to empty strings", () => {
    expect(defaultSettings.companyName).toBe("");
    expect(defaultSettings.geschaeftsfuehrer).toBe("");
    expect(defaultSettings.hrNummer).toBe("");
    expect(defaultSettings.steuernummer).toBe("");
    expect(defaultSettings.ustId).toBe("");
  });

  it("faqVisible defaults to 'false' and faqJson to empty array", () => {
    expect(defaultSettings.faqVisible).toBe("false");
    expect(defaultSettings.faqJson).toBe("[]");
  });

  it("per-section FAQ colors default to empty strings (inherit template)", () => {
    // Empty means "use the template default" — the Design tab overrides these.
    expect(defaultSettings.faqBgColor).toBe("");
    expect(defaultSettings.faqTextColor).toBe("");
  });

  it("per-section eyebrows default to empty strings (inherit translated default)", () => {
    expect(defaultSettings.faqEyebrow).toBe("");
    expect(defaultSettings.faqTitle).toBe("");
    expect(defaultSettings.galleryEyebrow).toBe("");
    expect(defaultSettings.reviewsEyebrow).toBe("");
    expect(defaultSettings.reservationEyebrow).toBe("");
    expect(defaultSettings.careerEyebrow).toBe("");
    expect(defaultSettings.newsEyebrow).toBe("");
    expect(defaultSettings.contactEyebrow).toBe("");
  });

  it("Too Good To Waste section defaults to off / own management", () => {
    expect(defaultSettings.tgtwVisible).toBe("false");
    expect(defaultSettings.tgtwMethod).toBe("own");
    expect(defaultSettings.tgtwProvidersJson).toBe("[]");
    expect(defaultSettings.tgtwBgColor).toBe("");
    expect(defaultSettings.tgtwTextColor).toBe("");
  });

  it("popup announcement defaults to off with no content", () => {
    expect(defaultSettings.popupVisible).toBe("false");
    expect(defaultSettings.popupTitle).toBe("");
    expect(defaultSettings.popupMessage).toBe("");
    expect(defaultSettings.popupButtonLabel).toBe("");
  });

  it("popup announcement defaults to the megaphone icon", () => {
    expect(defaultSettings.popupIcon).toBe("megaphone");
  });

  it("popup colors default to empty strings (inherit auto contrast)", () => {
    expect(defaultSettings.popupBgColor).toBe("");
    expect(defaultSettings.popupTextColor).toBe("");
    expect(defaultSettings.popupAccentColor).toBe("");
  });

  it("popup social icons default to hidden", () => {
    expect(defaultSettings.popupShowSocial).toBe("false");
  });
});
