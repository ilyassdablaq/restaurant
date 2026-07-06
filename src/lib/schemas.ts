import { z } from "zod";

const VALID_TIMES = ["12:00","12:30","13:00","13:30","14:00","18:00","18:30","19:00","19:30","20:00","20:30","21:00","21:30"] as const;
const VALID_GUESTS = ["1","2","3","4","5","6","7","8","more"] as const;

export const reservationSchema = z.object({
  name: z.string().min(2, "Name muss mindestens 2 Zeichen haben").max(100, "Name zu lang"),
  email: z.string().email("Ungültige E-Mail-Adresse"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ungültiges Datum").refine((d) => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return new Date(d) >= today;
  }, "Datum darf nicht in der Vergangenheit liegen"),
  time: z.enum(VALID_TIMES, { errorMap: () => ({ message: "Ungültige Uhrzeit" }) }),
  guests: z.enum(VALID_GUESTS, { errorMap: () => ({ message: "Ungültige Gästezahl" }) }),
  notes: z.string().max(500, "Notiz zu lang").optional(),
});

export type ReservationData = z.infer<typeof reservationSchema>;

const PRICE_RE = /^\d+([.,]\d{1,2})?$/;

// A single size a dish can be ordered in, e.g. { label: "Groß", price: "14,90" }.
export const menuVariantSchema = z.object({
  label: z.string().min(1, "Größenname fehlt").max(40, "Größenname zu lang"),
  price: z.string().regex(PRICE_RE, "Preis ungültig (z.B. 12 oder 12,90)"),
});

export const menuItemSchema = z
  .object({
    category_id: z.string().min(1, "Kategorie auswählen"),
    name: z.string().min(1, "Name ist erforderlich").max(120, "Name zu lang"),
    description: z.string().min(1, "Beschreibung ist erforderlich").max(400, "Beschreibung zu lang"),
    // Optional at field level: a dish either has a flat price OR size variants.
    price: z.string(),
    variants: z.array(menuVariantSchema).max(10, "Höchstens 10 Größen").nullable().optional(),
    tags: z.array(z.enum(["v", "vg", "spicy"])).nullable(),
    image_url: z.string().url().nullable().optional(),
    sort_order: z.number().int().min(0),
    active: z.boolean(),
  })
  .superRefine((data, ctx) => {
    // With size variants the flat price is optional; without them it is required.
    if (!data.variants?.length && !PRICE_RE.test(data.price)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["price"],
        message: "Preis ungültig (z.B. 12 oder 12,90) — oder Größen mit Preis hinzufügen",
      });
    }
  });

export type MenuItemData = z.infer<typeof menuItemSchema>;

export const careerJobSchema = z.object({
  title: z.string().min(2, "Titel ist erforderlich").max(120, "Titel zu lang"),
  description: z.string().min(10, "Beschreibung zu kurz").max(2000, "Beschreibung zu lang"),
  area: z.string().min(1, "Bereich ist erforderlich").max(80, "Bereich zu lang"),
  hours: z.string().min(1, "Arbeitszeit ist erforderlich").max(80, "Zu lang"),
  active: z.boolean(),
  sort_order: z.number().int().min(0),
});

export type CareerJobData = z.infer<typeof careerJobSchema>;

export const settingsSchema = z.object({
  name: z.string().max(120).optional().default(""),
  tagline: z.string().max(200).optional().default(""),
  phone: z.string().max(30).optional().default(""),
  phoneDisplay: z.string().max(30).optional().default(""),
  email: z.string().email("Ungültige E-Mail").or(z.literal("")).optional().default(""),
  street: z.string().max(150).optional().default(""),
  city: z.string().max(100).optional().default(""),
  mapsQuery: z.string().max(300).optional().default(""),
  instagramUrl: z.string().url("Ungültige URL").or(z.literal("")).optional().default(""),
  facebookUrl: z.string().url("Ungültige URL").or(z.literal("")).optional().default(""),
  whatsappUrl: z.string().url("Ungültige URL").or(z.literal("")).optional().default(""),
  companyName: z.string().max(150).optional().default(""),
  geschaeftsfuehrer: z.string().max(100).optional().default(""),
  legalStreet: z.string().max(150).optional().default(""),
  legalCity: z.string().max(100).optional().default(""),
  legalPhone: z.string().max(30).optional().default(""),
  legalEmail: z.string().email("Ungültige E-Mail").or(z.literal("")).optional().default(""),
  hrNummer: z.string().max(30).optional().default(""),
  steuernummer: z.string().max(30).optional().default(""),
  ustId: z.string().max(20).optional().default(""),
  template: z.enum(["restaurant", "cafe", "elegant", "modern", "bazaar", "asia", "pizza", "doener"]).optional().default("restaurant"),
  notifyAdminOnReservation: z.enum(["true", "false"]).optional().default("true"),
});

export type SettingsData = z.infer<typeof settingsSchema>;

// ── Lieferung (delivery, "Bestellung über das System" — Cash on Delivery) ──────
export const deliveryItemSchema = z.object({
  name: z.string().min(1).max(120),
  price: z.string().max(20),
  qty: z.number().int().min(1).max(50),
});

export const deliveryOrderSchema = z.object({
  name: z.string().min(2, "Name muss mindestens 2 Zeichen haben").max(100, "Name zu lang"),
  email: z.string().email("Ungültige E-Mail-Adresse"),
  phone: z.string().min(5, "Telefonnummer ist erforderlich").max(30, "Telefonnummer zu lang"),
  address: z.string().min(5, "Lieferadresse ist erforderlich").max(300, "Adresse zu lang"),
  items: z.array(deliveryItemSchema).min(1, "Bitte mindestens ein Gericht auswählen"),
  notes: z.string().max(500, "Notiz zu lang").optional(),
});

export type DeliveryItem = z.infer<typeof deliveryItemSchema>;
export type DeliveryOrderData = z.infer<typeof deliveryOrderSchema>;

// ── Too Good To Waste (surplus food, reservation — Pay on Pickup) ──────────────
export const tgtwReservationSchema = z.object({
  name: z.string().min(2, "Name muss mindestens 2 Zeichen haben").max(100, "Name zu lang"),
  email: z.string().email("Ungültige E-Mail-Adresse"),
  phone: z.string().min(5, "Telefonnummer ist erforderlich").max(30, "Telefonnummer zu lang"),
  quantity: z.number().int().min(1, "Mindestens eine Tüte").max(20, "Zu viele auf einmal"),
});

export type TgtwReservationData = z.infer<typeof tgtwReservationSchema>;
