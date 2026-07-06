import { describe, it, expect } from "vitest";
import { reservationSchema, menuItemSchema, careerJobSchema, settingsSchema, tgtwReservationSchema } from "@/lib/schemas";

const today = new Date();
today.setHours(0, 0, 0, 0);

function toLocalDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const tomorrow = toLocalDateStr(new Date(today.getTime() + 86400000));
const yesterday = toLocalDateStr(new Date(today.getTime() - 86400000));
const todayStr = toLocalDateStr(today);

// ─── reservationSchema ────────────────────────────────────────

describe("reservationSchema", () => {
  const valid = {
    name: "Max Mustermann",
    email: "max@example.com",
    date: tomorrow,
    time: "18:00",
    guests: "2",
    notes: "Fensterplatz bitte",
  };

  it("accepts a fully valid reservation", () => {
    expect(() => reservationSchema.parse(valid)).not.toThrow();
  });

  it("accepts reservation without optional notes", () => {
    const { notes: _, ...withoutNotes } = valid;
    expect(() => reservationSchema.parse(withoutNotes)).not.toThrow();
  });

  it("accepts today as date", () => {
    expect(() => reservationSchema.parse({ ...valid, date: todayStr })).not.toThrow();
  });

  // Name
  it("rejects name shorter than 2 chars", () => {
    expect(() => reservationSchema.parse({ ...valid, name: "A" })).toThrow();
  });

  it("rejects name longer than 100 chars", () => {
    expect(() => reservationSchema.parse({ ...valid, name: "A".repeat(101) })).toThrow();
  });

  // Email
  it("rejects email without @", () => {
    expect(() => reservationSchema.parse({ ...valid, email: "notanemail" })).toThrow();
  });

  it("rejects email with only @", () => {
    expect(() => reservationSchema.parse({ ...valid, email: "@" })).toThrow();
  });

  it("rejects email without domain part", () => {
    expect(() => reservationSchema.parse({ ...valid, email: "user@" })).toThrow();
  });

  it("rejects email without local part", () => {
    expect(() => reservationSchema.parse({ ...valid, email: "@domain.com" })).toThrow();
  });

  it("accepts sub-domain email", () => {
    expect(() => reservationSchema.parse({ ...valid, email: "user@mail.example.com" })).not.toThrow();
  });

  // Date
  it("rejects a past date", () => {
    expect(() => reservationSchema.parse({ ...valid, date: yesterday })).toThrow();
  });

  it("rejects date in wrong format (DD.MM.YYYY)", () => {
    expect(() => reservationSchema.parse({ ...valid, date: "01.01.2025" })).toThrow();
  });

  it("rejects date in wrong format (MM/DD/YYYY)", () => {
    expect(() => reservationSchema.parse({ ...valid, date: "01/01/2025" })).toThrow();
  });

  // Time
  it("rejects a time not on the allowed list", () => {
    expect(() => reservationSchema.parse({ ...valid, time: "11:00" })).toThrow();
  });

  it("rejects an arbitrary time string", () => {
    expect(() => reservationSchema.parse({ ...valid, time: "00:00" })).toThrow();
  });

  it("accepts all valid time slots", () => {
    const validTimes = ["12:00","12:30","13:00","13:30","14:00","18:00","18:30","19:00","19:30","20:00","20:30","21:00","21:30"];
    for (const time of validTimes) {
      expect(() => reservationSchema.parse({ ...valid, time })).not.toThrow();
    }
  });

  // Guests
  it("rejects guest count not on the allowed list", () => {
    expect(() => reservationSchema.parse({ ...valid, guests: "15" })).toThrow();
  });

  it("rejects guest count of 0", () => {
    expect(() => reservationSchema.parse({ ...valid, guests: "0" })).toThrow();
  });

  it("accepts 'more' as guest count", () => {
    expect(() => reservationSchema.parse({ ...valid, guests: "more" })).not.toThrow();
  });

  it("accepts all valid guest counts 1–8", () => {
    for (let i = 1; i <= 8; i++) {
      expect(() => reservationSchema.parse({ ...valid, guests: String(i) })).not.toThrow();
    }
  });

  // Notes
  it("rejects notes longer than 500 chars", () => {
    expect(() => reservationSchema.parse({ ...valid, notes: "x".repeat(501) })).toThrow();
  });

  it("accepts notes at the 500 char limit", () => {
    expect(() => reservationSchema.parse({ ...valid, notes: "x".repeat(500) })).not.toThrow();
  });
});

// ─── menuItemSchema ───────────────────────────────────────────

describe("menuItemSchema", () => {
  const valid = {
    category_id: "cat-uuid-123",
    name: "Margherita",
    description: "Klassische Pizza mit Tomatensauce und Mozzarella",
    price: "12,90",
    tags: ["v"],
    sort_order: 0,
    active: true,
  };

  it("accepts a valid menu item", () => {
    expect(() => menuItemSchema.parse(valid)).not.toThrow();
  });

  it("accepts integer price", () => {
    expect(() => menuItemSchema.parse({ ...valid, price: "12" })).not.toThrow();
  });

  it("accepts price with dot decimal separator", () => {
    expect(() => menuItemSchema.parse({ ...valid, price: "12.90" })).not.toThrow();
  });

  it("accepts price with one decimal place", () => {
    expect(() => menuItemSchema.parse({ ...valid, price: "9.5" })).not.toThrow();
  });

  it("rejects alphabetic price", () => {
    expect(() => menuItemSchema.parse({ ...valid, price: "abc" })).toThrow();
  });

  it("rejects price with 3 decimal places", () => {
    expect(() => menuItemSchema.parse({ ...valid, price: "12.999" })).toThrow();
  });

  it("rejects empty price", () => {
    expect(() => menuItemSchema.parse({ ...valid, price: "" })).toThrow();
  });

  it("rejects name longer than 120 chars", () => {
    expect(() => menuItemSchema.parse({ ...valid, name: "a".repeat(121) })).toThrow();
  });

  it("rejects empty name", () => {
    expect(() => menuItemSchema.parse({ ...valid, name: "" })).toThrow();
  });

  it("rejects description longer than 400 chars", () => {
    expect(() => menuItemSchema.parse({ ...valid, description: "a".repeat(401) })).toThrow();
  });

  it("accepts null tags", () => {
    expect(() => menuItemSchema.parse({ ...valid, tags: null })).not.toThrow();
  });

  it("accepts empty tags array", () => {
    expect(() => menuItemSchema.parse({ ...valid, tags: [] })).not.toThrow();
  });

  it("accepts all valid tag values", () => {
    expect(() => menuItemSchema.parse({ ...valid, tags: ["v", "vg", "spicy"] })).not.toThrow();
  });

  it("rejects unknown tag value", () => {
    expect(() => menuItemSchema.parse({ ...valid, tags: ["invalid"] })).toThrow();
  });

  it("rejects negative sort_order", () => {
    expect(() => menuItemSchema.parse({ ...valid, sort_order: -1 })).toThrow();
  });

  // ── size variants (Klein / Medium / Groß …) ──
  it("accepts a dish with size variants", () => {
    expect(() => menuItemSchema.parse({
      ...valid,
      variants: [{ label: "Klein", price: "8,90" }, { label: "Groß", price: "14,90" }],
    })).not.toThrow();
  });

  it("allows an empty price when size variants are present", () => {
    expect(() => menuItemSchema.parse({
      ...valid,
      price: "",
      variants: [{ label: "Klein", price: "8,90" }],
    })).not.toThrow();
  });

  it("rejects a variant with an empty label", () => {
    expect(() => menuItemSchema.parse({
      ...valid,
      variants: [{ label: "", price: "8,90" }],
    })).toThrow();
  });

  it("rejects a variant with an invalid price", () => {
    expect(() => menuItemSchema.parse({
      ...valid,
      price: "",
      variants: [{ label: "Klein", price: "abc" }],
    })).toThrow();
  });

  it("accepts null variants (plain single-price dish)", () => {
    expect(() => menuItemSchema.parse({ ...valid, variants: null })).not.toThrow();
  });
});

// ─── careerJobSchema ──────────────────────────────────────────

describe("careerJobSchema", () => {
  const valid = {
    title: "Küchenhilfe",
    description: "Wir suchen eine engagierte Küchenhilfe für unser Restaurant-Team.",
    area: "Küche",
    hours: "Vollzeit",
    active: true,
    sort_order: 0,
  };

  it("accepts a valid job posting", () => {
    expect(() => careerJobSchema.parse(valid)).not.toThrow();
  });

  it("rejects title shorter than 2 chars", () => {
    expect(() => careerJobSchema.parse({ ...valid, title: "A" })).toThrow();
  });

  it("rejects title longer than 120 chars", () => {
    expect(() => careerJobSchema.parse({ ...valid, title: "a".repeat(121) })).toThrow();
  });

  it("rejects description shorter than 10 chars", () => {
    expect(() => careerJobSchema.parse({ ...valid, description: "Zu kurz" })).toThrow();
  });

  it("rejects description longer than 2000 chars", () => {
    expect(() => careerJobSchema.parse({ ...valid, description: "a".repeat(2001) })).toThrow();
  });

  it("rejects empty area", () => {
    expect(() => careerJobSchema.parse({ ...valid, area: "" })).toThrow();
  });

  it("rejects empty hours", () => {
    expect(() => careerJobSchema.parse({ ...valid, hours: "" })).toThrow();
  });

  it("rejects negative sort_order", () => {
    expect(() => careerJobSchema.parse({ ...valid, sort_order: -1 })).toThrow();
  });
});

// ─── settingsSchema ───────────────────────────────────────────

describe("settingsSchema", () => {
  it("accepts completely empty settings (all fields optional)", () => {
    expect(() => settingsSchema.parse({})).not.toThrow();
  });

  it("accepts valid email", () => {
    expect(() => settingsSchema.parse({ email: "info@restaurant.de" })).not.toThrow();
  });

  it("rejects malformed email", () => {
    expect(() => settingsSchema.parse({ email: "notanemail" })).toThrow();
  });

  it("accepts empty string for email", () => {
    expect(() => settingsSchema.parse({ email: "" })).not.toThrow();
  });

  it("accepts valid legalEmail", () => {
    expect(() => settingsSchema.parse({ legalEmail: "legal@firma.de" })).not.toThrow();
  });

  it("rejects malformed legalEmail", () => {
    expect(() => settingsSchema.parse({ legalEmail: "not-an-email" })).toThrow();
  });

  it("accepts valid Instagram URL", () => {
    expect(() => settingsSchema.parse({ instagramUrl: "https://instagram.com/restaurant" })).not.toThrow();
  });

  it("rejects invalid Instagram URL", () => {
    expect(() => settingsSchema.parse({ instagramUrl: "not-a-url" })).toThrow();
  });

  it("accepts empty string for social URL", () => {
    expect(() => settingsSchema.parse({ instagramUrl: "", facebookUrl: "" })).not.toThrow();
  });

  it("rejects name longer than 120 chars", () => {
    expect(() => settingsSchema.parse({ name: "a".repeat(121) })).toThrow();
  });

  it("rejects tagline longer than 200 chars", () => {
    expect(() => settingsSchema.parse({ tagline: "a".repeat(201) })).toThrow();
  });

  it("rejects ustId longer than 20 chars", () => {
    expect(() => settingsSchema.parse({ ustId: "a".repeat(21) })).toThrow();
  });

  it("accepts notifyAdminOnReservation 'true'", () => {
    expect(() => settingsSchema.parse({ notifyAdminOnReservation: "true" })).not.toThrow();
  });

  it("accepts notifyAdminOnReservation 'false'", () => {
    expect(() => settingsSchema.parse({ notifyAdminOnReservation: "false" })).not.toThrow();
  });

  it("rejects notifyAdminOnReservation with arbitrary string", () => {
    expect(() => settingsSchema.parse({ notifyAdminOnReservation: "yes" })).toThrow();
  });

  it("defaults notifyAdminOnReservation to 'true' when omitted", () => {
    const result = settingsSchema.parse({});
    expect(result.notifyAdminOnReservation).toBe("true");
  });

  // ── template enum ──────────────────────────────────────────────

  it('accepts "pizza" as a valid template value', () => {
    expect(() => settingsSchema.parse({ template: "pizza" })).not.toThrow();
  });

  it('accepts all built-in template values', () => {
    const templates = ["restaurant", "cafe", "elegant", "modern", "bazaar", "asia", "pizza", "doener"];
    for (const template of templates) {
      expect(() => settingsSchema.parse({ template })).not.toThrow();
    }
  });

  it('rejects an unknown template value', () => {
    expect(() => settingsSchema.parse({ template: "sushi" })).toThrow();
  });

  it('defaults template to "restaurant" when omitted', () => {
    const result = settingsSchema.parse({});
    expect(result.template).toBe("restaurant");
  });

  it('"pizza" template parses to the literal string "pizza"', () => {
    const result = settingsSchema.parse({ template: "pizza" });
    expect(result.template).toBe("pizza");
  });
});

// ─── tgtwReservationSchema (Too Good To Waste — Pay on Pickup) ──

describe("tgtwReservationSchema", () => {
  const valid = {
    name: "Max Mustermann",
    email: "max@example.com",
    phone: "+49 30 1234567",
    quantity: 1,
  };

  it("accepts a fully valid reservation", () => {
    expect(() => tgtwReservationSchema.parse(valid)).not.toThrow();
  });

  it("rejects a name shorter than 2 chars", () => {
    expect(() => tgtwReservationSchema.parse({ ...valid, name: "A" })).toThrow();
  });

  it("rejects a malformed email", () => {
    expect(() => tgtwReservationSchema.parse({ ...valid, email: "notanemail" })).toThrow();
  });

  it("rejects a phone number shorter than 5 chars", () => {
    expect(() => tgtwReservationSchema.parse({ ...valid, phone: "123" })).toThrow();
  });

  it("rejects a quantity below 1", () => {
    expect(() => tgtwReservationSchema.parse({ ...valid, quantity: 0 })).toThrow();
  });

  it("rejects a quantity above 20", () => {
    expect(() => tgtwReservationSchema.parse({ ...valid, quantity: 21 })).toThrow();
  });

  it("rejects a non-integer quantity", () => {
    expect(() => tgtwReservationSchema.parse({ ...valid, quantity: 1.5 })).toThrow();
  });

  it("accepts the boundary quantities 1 and 20", () => {
    expect(() => tgtwReservationSchema.parse({ ...valid, quantity: 1 })).not.toThrow();
    expect(() => tgtwReservationSchema.parse({ ...valid, quantity: 20 })).not.toThrow();
  });
});
