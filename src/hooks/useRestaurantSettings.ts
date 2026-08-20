import { useState, useEffect, useContext, useMemo } from "react";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { restaurantConfig } from "@/config/restaurant";
import { getTenantId, loadTenant } from "./useTenant";
import { DemoModeContext } from "@/context/DemoModeContext";

// ── Domain sub-types ──────────────────────────────────────────────────────────
// Each domain groups related fields. RestaurantSettings is their intersection,
// so all existing code using `s.xyz` continues to work unchanged.

export type IdentitySettings = {
  name: string;
  tagline: string;
  currency: string;
  template: string;          // "restaurant" | "cafe"
  enabledLanguages: string;  // comma-separated, e.g. "de,en,fr"
  marqueeText: string;       // pipe-separated promo items for the ticker band
  marqueeBgColor: string;
  marqueeTextColor: string;
};

export type ContactSettings = {
  phone: string;
  phoneDisplay: string;
  email: string;
  street: string;
  city: string;
  hoursJson: string;         // JSON: [{day, time}]
  mapsQuery: string;
  instagramUrl: string;
  facebookUrl: string;
  whatsappUrl: string;
};

export type LegalSettings = {
  companyName: string;
  geschaeftsfuehrer: string;
  hrNummer: string;
  steuernummer: string;
  ustId: string;
  legalStreet: string;
  legalCity: string;
  legalPhone: string;
  legalEmail: string;
};

export type HeroSettings = {
  heroSubtitle: string;
  heroDescription: string;
  heroImageUrl: string;
  heroVideoUrl: string;
  logoUrl: string;
};

export type AboutSettings = {
  aboutEyebrow: string;
  aboutTitle: string;
  aboutDescription: string;
  aboutQuote: string;
  aboutBody: string;
  feature1Title: string;
  feature1Desc: string;
  feature2Title: string;
  feature2Desc: string;
  feature3Title: string;
  feature3Desc: string;
  stat1Value: string;
  stat1Label: string;
  stat2Value: string;
  stat2Label: string;
  stat3Value: string;
  stat3Label: string;
  statShape: string;  // "none" | "square" | "circle" | "diamond" | "hexagon"
  statColor: string;  // hex color for the shape background
  about1Url: string;
  about2Url: string;
};

export type MediaSettings = {
  gallery1Url: string;
  gallery2Url: string;
  gallery3Url: string;
  gallery4Url: string;
  gallery5Url: string;
  gallery6Url: string;
  gallery7Url: string;
  gallery8Url: string;
  gallery9Url: string;
  gallery10Url: string;
};

export type MenuSettings = {
  menuSectionTitle: string;
  menuEyebrow: string;
  menuVisible: string;       // "true" | "false"
};

export type VisibilitySettings = {
  careerVisible: string;     // "true" | "false"
  reservationVisible: string;
  reviewsVisible: string;
  galleryVisible: string;
  menuVisible: string;
  showBlogSection: boolean;
  newsPostsJson: string;
  notifyAdminOnReservation: string; // "true" | "false"
  // ── Lieferung (delivery) ──
  deliveryVisible: string;          // "true" | "false" — section on/off (default off)
  deliveryMethod: string;           // "own" | "thirdparty"
  deliveryOwnMode: string;          // "phone" | "system" — only relevant for "own"
  deliveryFeeEnabled: string;       // "true" | "false"
  deliveryFee: string;              // numeric string, e.g. "2.50"
  deliveryNotes: string;            // newline-separated guest-visible hints
  deliveryProvidersJson: string;    // JSON: [{name, url}] — third-party providers
  deliveryEyebrow: string;          // optional custom eyebrow
  deliveryTitle: string;            // optional custom title
  notifyAdminOnDelivery: string;    // "true" | "false"
  notifyGuestOnDelivery: string;    // "true" | "false"
  // ── Too Good To Waste (surplus food offers) ──
  tgtwVisible: string;              // "true" | "false" — section on/off (default off)
  tgtwMethod: string;              // "own" | "thirdparty"
  tgtwProvidersJson: string;       // JSON: [{name, url}] — third-party providers (e.g. Too Good To Go)
  tgtwEyebrow: string;             // optional custom eyebrow
  tgtwTitle: string;               // optional custom title
  notifyAdminOnTgtw: string;       // "true" | "false"
  notifyGuestOnTgtw: string;       // "true" | "false"
  locationsVisible: string;  // "true" | "false"
  statsVisible: string;      // "true" | "false"
  marqueeVisible: string;    // "true" | "false"
  faqVisible: string;        // "true" | "false"
  faqEyebrow: string;        // optional custom eyebrow above the FAQ title
  faqTitle: string;          // optional custom FAQ section title
  faqJson: string;           // JSON: [{question, answer}]
  // ── Per-section eyebrows (small heading above each section title) ──
  // Empty = fall back to the section's translated default.
  galleryEyebrow: string;
  reviewsEyebrow: string;
  reservationEyebrow: string;
  careerEyebrow: string;
  newsEyebrow: string;
  contactEyebrow: string;
  extraSectionOrder: string; // JSON: string[] — ordered section keys
  sectionOrder: string;      // JSON array of section keys for current template
  // ── Pop-up announcement (shown once per visitor session on the public site) ──
  popupVisible: string;      // "true" | "false" — default off, admin must publish
  popupTitle: string;
  popupMessage: string;
  popupButtonLabel: string;  // custom CTA text — empty falls back to the translated default
  popupIcon: string;         // key into POPUP_ICONS (src/lib/popupIcons.ts), default "megaphone"
  popupBgColor: string;      // custom card background — empty falls back to auto light/dark
  popupTextColor: string;    // custom title/message color — empty falls back to auto contrast
  popupAccentColor: string;  // custom badge/button color — empty falls back to the site accentColor
  popupShowSocial: string;   // "true" | "false" — show Instagram/Facebook/WhatsApp icons from Settings
};

export type DesignSettings = {
  visibleTags: string;   // JSON-Array: ["v","vg","spicy",...] — leer = alle anzeigen
  accentColor: string;
  bgColor: string;
  sectionBgColor: string;
  buttonStyle: string;       // "square" | "rounded" | "pill"
  ornamentStyle: string;     // "none" | "lines" | "oriental"
  bodyFont: string;          // CSS font-family for body text
  headingFont: string;       // CSS font-family for headings
  footerSubtitle: string;
  footerNameColor: string;
  footerCopyright: string;
  reservationBgColor: string;
  reservationTextColor: string;
  deliveryBgColor: string;
  deliveryTextColor: string;
  tgtwBgColor: string;
  tgtwTextColor: string;
  aboutBgColor: string;
  aboutTextColor: string;
  menuBgColor: string;
  menuTextColor: string;
  galleryBgColor: string;
  galleryTextColor: string;
  reviewsBgColor: string;
  reviewsTextColor: string;
  contactBgColor: string;
  contactTextColor: string;
  footerBgColor: string;
  footerTextColor: string;
  blogBgColor: string;
  blogTextColor: string;
  careerBgColor: string;
  careerTextColor: string;
  locationsBgColor: string;
  locationsTextColor: string;
  testimonialsBgColor: string;
  testimonialsTextColor: string;
  faqBgColor: string;
  faqTextColor: string;
  impressumBgColor: string;
  impressumTextColor: string;
  datenschutzBgColor: string;
  datenschutzTextColor: string;
  testimonialStyle: string;
};

export type SeoSettings = {
  seoTitle: string;                  // Custom <title> — falls back to an auto-generated title when empty
  seoMetaDescription: string;        // Custom <meta name="description">
  seoMainKeyword: string;            // Haupt-Schlüsselwort
  seoKeywordsJson: string;           // JSON string[] — weitere Schlüsselwörter
  seoLocalKeywordsJson: string;      // JSON string[] — lokale Schlüsselwörter (z. B. "Restaurant Stuttgart")
  seoAlternateNamesJson: string;     // JSON string[] — alternative Bezeichnungen / Suchbegriffe
  seoCuisineJson: string;            // JSON string[] — Küche / Spezialisierung, speist servesCuisine
  seoCategory: string;               // Restaurant-Kategorie, speist das schema.org @type
  seoDistrict: string;               // Stadtteil / Gegend
  seoCountry: string;                // Land
  seoPriceRange: string;             // "" | "€" | "€€" | "€€€" | "€€€€"
  seoLatitude: string;               // GEO-Koordinaten
  seoLongitude: string;
  seoSearchDescription: string;      // Beschreibung für Suchmaschinen (JSON-LD description)
  seoGeoDescription: string;         // Beschreibung für KI-/GEO-Systeme (JSON-LD disambiguatingDescription)
};

// Flat intersection — all existing consumers (s.name, s.accentColor, …) work unchanged.
export type RestaurantSettings =
  IdentitySettings &
  ContactSettings &
  Omit<LegalSettings, never> &
  HeroSettings &
  AboutSettings &
  MediaSettings &
  Omit<MenuSettings, "menuVisible"> &
  VisibilitySettings &
  DesignSettings &
  SeoSettings;

const DEFAULT: RestaurantSettings = {
  name:              restaurantConfig.name,
  tagline:           restaurantConfig.tagline,
  phone:             restaurantConfig.contact.phone,
  phoneDisplay:      restaurantConfig.contact.phoneDisplay,
  email:             restaurantConfig.contact.email,
  street:            restaurantConfig.contact.address.street,
  city:              restaurantConfig.contact.address.city,
  hoursJson:         JSON.stringify(restaurantConfig.hours),
  instagramUrl:      restaurantConfig.social.instagram,
  facebookUrl:       restaurantConfig.social.facebook,
  whatsappUrl:       "",
  mapsQuery:         restaurantConfig.maps.query,
  companyName:       restaurantConfig.legal.companyName,
  geschaeftsfuehrer: restaurantConfig.legal.geschaeftsfuehrer,
  hrNummer:          restaurantConfig.legal.hrNummer,
  steuernummer:      restaurantConfig.legal.steuernummer,
  ustId:             restaurantConfig.legal.ustId,
  legalStreet:       restaurantConfig.legal.street,
  legalCity:         restaurantConfig.legal.city,
  legalPhone:        restaurantConfig.legal.phone,
  legalEmail:        restaurantConfig.legal.email,
  careerVisible:     "true",
  reservationVisible: "true",
  reviewsVisible: "true",
  galleryVisible: "true",
  menuVisible:     "true",
  deliveryVisible:    "false",
  deliveryMethod:     "own",
  deliveryOwnMode:    "phone",
  deliveryFeeEnabled: "false",
  deliveryFee:        "",
  deliveryNotes:      "",
  deliveryProvidersJson: "[]",
  deliveryEyebrow:    "",
  deliveryTitle:      "",
  notifyAdminOnDelivery: "true",
  notifyGuestOnDelivery: "true",
  tgtwVisible:        "false",
  tgtwMethod:         "own",
  tgtwProvidersJson:  "[]",
  tgtwEyebrow:        "",
  tgtwTitle:          "",
  notifyAdminOnTgtw:  "true",
  notifyGuestOnTgtw:  "true",
  locationsVisible:   "true",
  statsVisible:       "true",
  marqueeVisible:     "true",
  faqVisible:         "false",
  faqEyebrow:         "",
  faqTitle:           "",
  faqJson:            "[]",
  galleryEyebrow:     "",
  reviewsEyebrow:     "",
  reservationEyebrow: "",
  careerEyebrow:      "",
  newsEyebrow:        "",
  contactEyebrow:     "",
  extraSectionOrder:  '["locations","stats","marquee","faq"]',
  sectionOrder:       '["about","marquee","menu","testimonials","gallery","blog","career","reservation","faq"]',
  popupVisible:       "false",
  popupTitle:         "",
  popupMessage:       "",
  popupButtonLabel:   "",
  popupIcon:          "megaphone",
  popupBgColor:       "",
  popupTextColor:     "",
  popupAccentColor:   "",
  popupShowSocial:    "false",
  currency: "€",
  footerSubtitle:    "",
  footerNameColor:   "#4d7060",
  footerCopyright:   "",
  heroSubtitle:      "",
  heroDescription:   "",
  aboutEyebrow:      "",
  aboutTitle:        "",
  aboutDescription:  "",
  aboutQuote:        "",
  aboutBody:         "",
  feature1Title:     "",
  feature1Desc:      "",
  feature2Title:     "",
  feature2Desc:      "",
  feature3Title:     "",
  feature3Desc:      "",
  stat1Value:        "",
  stat1Label:        "",
  stat2Value:        "",
  stat2Label:        "",
  stat3Value:        "",
  stat3Label:        "",
  statShape:         "none",
  statColor:         "",
  heroImageUrl:      "",
  heroVideoUrl:      "",
  logoUrl:           "",
  gallery1Url:       "",
  gallery2Url:       "",
  gallery3Url:       "",
  gallery4Url:       "",
  gallery5Url:       "",
  gallery6Url:       "",
  gallery7Url:       "",
  gallery8Url:       "",
  gallery9Url:       "",
  gallery10Url:      "",
  about1Url:         "",
  about2Url:         "",
  visibleTags:       "",   // leer = alle Tags sichtbar
  accentColor:       "",
  bgColor:           "",
  sectionBgColor:    "",
  reservationBgColor: "",
  reservationTextColor: "",
  deliveryBgColor: "",
  deliveryTextColor: "",
  tgtwBgColor: "",
  tgtwTextColor: "",
  aboutBgColor: "",
  aboutTextColor: "",
  menuBgColor: "",
  menuTextColor: "",
  galleryBgColor: "",
  galleryTextColor: "",
  reviewsBgColor: "",
  reviewsTextColor: "",
  contactBgColor: "",
  contactTextColor: "",
  footerBgColor: "",
  footerTextColor: "",
  blogBgColor: "",
  blogTextColor: "",
  careerBgColor: "",
  careerTextColor: "",
  locationsBgColor: "",
  locationsTextColor: "",
  testimonialsBgColor: "",
  testimonialsTextColor: "",
  faqBgColor: "",
  faqTextColor: "",
  impressumBgColor: "",
  impressumTextColor: "",
  datenschutzBgColor: "",
  datenschutzTextColor: "",
  testimonialStyle: "tape",
  buttonStyle:       "square",
  ornamentStyle:     "none",
  bodyFont:          "",
  headingFont:       "",
  enabledLanguages:  "de,en,fr,ar",
  marqueeText:       "",
  marqueeBgColor:    "",
  marqueeTextColor:  "",
  menuSectionTitle:  "",
  menuEyebrow:       "",
  template:          "restaurant",
  newsPostsJson:     "",
  showBlogSection:   true,
  notifyAdminOnReservation: "true",
  seoTitle:              "",
  seoMetaDescription:    "",
  seoMainKeyword:        "",
  seoKeywordsJson:       "[]",
  seoLocalKeywordsJson:  "[]",
  seoAlternateNamesJson: "[]",
  seoCuisineJson:        "[]",
  seoCategory:           "",
  seoDistrict:           "",
  seoCountry:            "Deutschland",
  seoPriceRange:         "",
  seoLatitude:           "",
  seoLongitude:          "",
  seoSearchDescription:  "",
  seoGeoDescription:     "",
};

// ── Template-spezifische Demo-Overrides ───────────────────────────────────────
const DEMO_OVERRIDES: Partial<Record<string, Partial<RestaurantSettings>>> = {
  restaurant: {
    name:             "La Trattoria",
    tagline:          "Cucina Italiana · Traditionell · Leidenschaftlich",
    template:         "restaurant",
    accentColor:      "#5f7d66",
    bgColor:          "#ffffff",
    footerSubtitle:   "Pizza · Pasta · Antipasti · Dolci",
    heroSubtitle:     "Pizza · Pasta · Antipasti · Dolci",
    heroDescription:  "Seit über 20 Jahren bringen wir die Aromen Italiens direkt auf Ihren Tisch — hausgemachte Pasta, knusprige Pizzen aus dem Holzofen und Tiramisu nach Nonna-Rezept.",
    aboutTitle:       "Ein Stück Italien in Ihrer Stadt",
    aboutDescription: "La Trattoria steht für echte italienische Küche ohne Kompromisse. Unser Küchenchef Marco Rossi stammt aus Neapel und bringt 25 Jahre Erfahrung mit. Wir verwenden ausschließlich frische, saisonale Zutaten — importierter San-Marzano-Tomaten, Büffelmozzarella und hausgemachte Pasta.",
    aboutQuote:       "La cucina è amore — Kochen ist Liebe.",
    feature1Title:    "Holzofen-Pizza",
    feature1Desc:     "Nach neapolitanischer Tradition, bei 450 °C in 90 Sekunden perfekt gebacken.",
    feature2Title:    "Hausgemachte Pasta",
    feature2Desc:     "Täglich frisch hergestellt — Tagliatelle, Gnocchi und Ravioli nach Familienrezept.",
    feature3Title:    "25+ Jahre Erfahrung",
    feature3Desc:     "Küchenchef Marco Rossi bringt die Seele Neapels in jedes Gericht.",
    stat1Value:       "20+",
    stat1Label:       "Jahre Erfahrung",
    stat2Value:       "80+",
    stat2Label:       "Gerichte",
    stat3Value:       "★ 4.8",
    stat3Label:       "Google Rating",
    street:           "Musterstraße 12",
    city:             "10115 Berlin",
    phone:            "+49 30 00000000",
    phoneDisplay:     "+49 30 000 000 00",
    email:            "info@musterrestaurant.de",
    hoursJson:        JSON.stringify([
      { day: "Di – Fr",  time: "12:00 – 14:30 & 18:00 – 22:30" },
      { day: "Sa – So",  time: "12:00 – 23:00" },
      { day: "Montag",   time: "Ruhetag" },
    ]),
  },
  elegant: {
    name:             "Villa Rosmarino",
    tagline:          "Fine Dining · Saisonal · Unverwechselbar",
    template:         "elegant",
    accentColor:      "#8b5e3c",
    bgColor:          "#f5efe6",
    careerBgColor:    "#111111",
    careerTextColor:  "#f5f0e8",
    blogBgColor:      "#111111",
    blogTextColor:    "#f5f0e8",
    galleryBgColor:   "#111111",
    galleryTextColor: "#f5f0e8",
    footerBgColor:    "#111111",
    footerTextColor:  "#f5f0e8",
    footerSubtitle:   "Saisonale Küche · Weinbegleitung · Private Dining",
    heroSubtitle:     "Saisonale Küche · Weinbegleitung · Private Dining",
    heroDescription:  "Villa Rosmarino ist ein Ort, an dem jedes Gericht eine Geschichte erzählt. Wir verbinden klassische europäische Küche mit modernen Aromen — immer saisonal, immer frisch, immer mit Liebe.",
    aboutTitle:       "Genuss auf höchstem Niveau",
    aboutDescription: "In der Villa Rosmarino dreht sich alles um den perfekten Moment am Tisch. Unsere Küchenchefin Sophia Klein setzt auf Produkte aus der Region, kuratierte Weinkarte und ein Ambiente, das jeden Abend besonders macht.",
    aboutQuote:       "Der Tisch ist der Ort, an dem Augenblicke zu Erinnerungen werden.",
    feature1Title:    "Regionale Zutaten",
    feature1Desc:     "Direktbeziehungen zu lokalen Bauern — für maximale Frische und Qualität.",
    feature2Title:    "Kuratierte Weinkarte",
    feature2Desc:     "Über 60 Positionen aus Deutschland, Frankreich und Italien, persönlich ausgewählt.",
    feature3Title:    "Private Dining",
    feature3Desc:     "Exklusive Abende für bis zu 12 Personen — auf Anfrage buchbar.",
    stat1Value:       "12+",
    stat1Label:       "Jahre Erfahrung",
    stat2Value:       "60+",
    stat2Label:       "Weinpositionen",
    stat3Value:       "★ 4.9",
    stat3Label:       "Google Rating",
    street:           "Musterstraße 8",
    city:             "70173 Stuttgart",
    phone:            "+49 711 00000000",
    phoneDisplay:     "+49 711 000 000 00",
    email:            "info@musterrestaurant.de",
    hoursJson:        JSON.stringify([
      { day: "Di – Sa",  time: "18:00 – 23:00" },
      { day: "Sonntag",  time: "12:00 – 15:00" },
      { day: "Montag",   time: "Ruhetag" },
    ]),
  },
  modern: {
    name:             "SALT & STONE",
    tagline:          "Urban Kitchen · Craft Drinks · Good Energy",
    template:         "modern",
    accentColor:      "#111111",
    bgColor:          "#ffffff",
    footerSubtitle:   "Burger · Bowls · Cocktails · Brunch",
    heroSubtitle:     "Burger · Bowls · Cocktails · Brunch",
    heroDescription:  "SALT & STONE steht für ehrliches Essen mit Charakter. Frische Zutaten, handgemachte Saucen, knackige Salate und Cocktails, die mit jeder Runde besser werden.",
    aboutTitle:       "Essen, das Spaß macht",
    aboutDescription: "Wir glauben, dass gutes Essen keine Kompromisse braucht. SALT & STONE kombiniert urbane Küche mit entspannter Atmosphäre — der perfekte Spot für Mittag, Abend oder einen langen Brunch am Wochenende.",
    aboutQuote:       "Good food, good mood.",
    feature1Title:    "Smash Burger",
    feature1Desc:     "Dry-aged Beef, doppelt gesmashed, handgemachte Saucen — der beste Burger der Stadt.",
    feature2Title:    "Power Bowls",
    feature2Desc:     "Vollgepackte Bowls mit Quinoa, Avocado, Proteinen und selbstgemachten Dressings.",
    feature3Title:    "Craft Cocktails",
    feature3Desc:     "Seasonal Signatures und klassische Longdrinks — jeden Abend frisch gemixt.",
    stat1Value:       "30+",
    stat1Label:       "Gerichte",
    stat2Value:       "20+",
    stat2Label:       "Cocktails",
    stat3Value:       "★ 4.7",
    stat3Label:       "Google Rating",
    street:           "Musterstraße 44",
    city:             "50667 Köln",
    phone:            "+49 221 00000000",
    phoneDisplay:     "+49 221 000 000 00",
    email:            "info@musterrestaurant.de",
    hoursJson:        JSON.stringify([
      { day: "Mo – Fr",  time: "11:30 – 23:00" },
      { day: "Sa – So",  time: "10:00 – 00:00" },
    ]),
  },
  bazaar: {
    name:             "Al Nakheel",
    tagline:          "Authentisch · Arabisch · Unvergesslich",
    template:         "bazaar",
    accentColor:      "#c9843a",
    bgColor:          "#1a0e00",
    footerSubtitle:   "Mezze · Tajine · Grill · Shisha",
    heroSubtitle:     "Mezze · Tajine · Grill · Shisha",
    heroDescription:  "Tauchen Sie ein in die reiche Aromenkultur des Nahen Ostens — handverlesene Gewürze, traditionelle Rezepte und ein Ambiente wie aus Tausendundeiner Nacht.",
    aboutTitle:       "Eine Reise durch den Orient",
    aboutDescription: "Al Nakheel — die Palme — steht für Gastfreundschaft und Wärme. In unserem Restaurant vereinen wir die kulinarischen Traditionen Marokkos, des Libanon und der Levante. Jedes Gericht erzählt eine Geschichte.",
    aboutQuote:       "الضيف حبيب — Der Gast ist ein Freund.",
    feature1Title:    "Halal & frisch",
    feature1Desc:     "Alle Speisen halal zertifiziert, täglich frisch zubereitet.",
    feature2Title:    "Mezze & Tajine",
    feature2Desc:     "Traditionelle Vorspeisen und langsam geschmorte Tajines nach Originalrezept.",
    feature3Title:    "Orientalisches Ambiente",
    feature3Desc:     "Handgefertigte Lampen, Mosaikfliesen und Musik aus der ganzen arabischen Welt.",
    street:           "Musterstraße 7",
    city:             "10245 Berlin",
    phone:            "+49 30 00000000",
    phoneDisplay:     "+49 30 000 000 00",
    email:            "info@musterrestaurant.de",
    hoursJson:        JSON.stringify([
      { day: "Mo – Do", time: "12:00 – 23:00" },
      { day: "Fr – Sa", time: "12:00 – 00:00" },
      { day: "Sonntag", time: "13:00 – 22:00" },
    ]),
  },
  cafe: {
    name:             "Café Lumière",
    tagline:          "Specialty Coffee · Slow Food · Good Vibes",
    template:         "cafe",
    accentColor:      "#c9a227",
    bgColor:          "#162b1e",
    footerSubtitle:   "Espresso · Latte · Kuchen · Frühstück",
    heroSubtitle:     "Espresso · Latte · Kuchen · Frühstück",
    heroDescription:  "Ein Ort zum Ankommen. Frisch gerösteter Specialty Coffee, hausgemachte Backwaren und ein Frühstück, das den Tag richtig beginnt.",
    aboutTitle:       "Mehr als nur Kaffee",
    aboutDescription: "Café Lumière wurde 2018 aus einer einfachen Überzeugung gegründet: Guter Kaffee braucht Zeit, Sorgfalt und die besten Bohnen. Wir beziehen unsere Kaffeebohnen direkt von kleinen Farmern in Äthiopien und Kolumbien — fair gehandelt, schonend geröstet.",
    aboutQuote:       "Ein guter Kaffee ist der erste Schritt in einen guten Tag.",
    feature1Title:    "Specialty Coffee",
    feature1Desc:     "Direktimport von Farmern in Äthiopien & Kolumbien — für maximale Frische.",
    feature2Title:    "Hausgemachtes Gebäck",
    feature2Desc:     "Croissants, Zimtschnecken & Muffins — täglich frisch aus dem Ofen.",
    feature3Title:    "Gemütliche Atmosphäre",
    feature3Desc:     "Holzmöbel, Pflanzen und sanfte Musik — dein zweites Wohnzimmer.",
    street:           "Musterstraße 23",
    city:             "20099 Hamburg",
    phone:            "+49 40 00000000",
    phoneDisplay:     "+49 40 000 000 00",
    email:            "info@musterrestaurant.de",
    hoursJson:        JSON.stringify([
      { day: "Mo – Fr", time: "07:30 – 19:00" },
      { day: "Samstag", time: "08:00 – 20:00" },
      { day: "Sonntag", time: "09:00 – 18:00" },
    ]),
  },
  asia: {
    name:             "Sakura Garden",
    tagline:          "Authentisch · Frisch · Leidenschaftlich",
    template:         "asia",
    accentColor:      "#c0392b",
    bgColor:          "#0d0d0d",
    footerSubtitle:   "Sushi · Ramen · Dim Sum · Wok",
    heroSubtitle:     "Sushi · Ramen · Dim Sum · Wok",
    heroDescription:  "Von der Kunst des Sushis bis zur Tiefe eines Ramens — Sakura Garden vereint die besten Aromen Japans, Chinas und Koreas in einem einzigartigen Erlebnis.",
    aboutTitle:       "Die Seele Asiens auf dem Teller",
    aboutDescription: "Chefkoch Kenji Tanaka bringt über 20 Jahre Erfahrung aus Tokio, Seoul und Shanghai mit. In unserem Restaurant wird jedes Gericht mit höchster Sorgfalt zubereitet — frischer Fisch täglich geliefert, Ramen-Brühe 18 Stunden gekocht, Dim Sum per Hand gefaltet.",
    aboutQuote:       "食は天下の最楽なり — Essen ist die größte Freude der Welt.",
    feature1Title:    "5+",
    feature1Desc:     "Jahre Erfahrung",
    feature2Title:    "15+",
    feature2Desc:     "Varianten",
    feature3Title:    "100%",
    feature3Desc:     "Frische Zutaten",
    stat1Value:       "5+",
    stat1Label:       "Jahre Erfahrung",
    stat2Value:       "15+",
    stat2Label:       "Varianten",
    stat3Value:       "100%",
    stat3Label:       "Frische Zutaten",
    street:           "Musterstraße 5",
    city:             "80333 München",
    phone:            "+49 89 00000000",
    phoneDisplay:     "+49 89 000 000 00",
    email:            "info@musterrestaurant.de",
    hoursJson:        JSON.stringify([
      { day: "Di – Fr",  time: "12:00 – 14:30 & 18:00 – 22:30" },
      { day: "Sa – So",  time: "12:00 – 23:00" },
      { day: "Montag",   time: "Ruhetag" },
    ]),
  },
  doener: {
    name:             "Sultan Grill",
    tagline:          "Döner · Shawarma · Falafel",
    template:         "doener",
    accentColor:      "#e8590c",
    bgColor:          "#14100c",
    footerSubtitle:   "Döner · Dürüm · Shawarma · Falafel",
    heroSubtitle:     "Döner · Dürüm · Shawarma · Falafel",
    heroDescription:  "Saftiges Fleisch vom Drehspieß, ofenfrisches Fladenbrot und hausgemachte Soßen — bei uns wird jeder Döner mit Liebe gebaut. 100 % Halal, täglich frisch.",
    aboutTitle:       "Vom Spieß direkt ins Brot",
    aboutDescription: "Was 1998 als kleiner Imbiss begann, ist heute die erste Adresse für Döner und Shawarma in der Stadt. Unser Fleisch marinieren wir nach eigenem Familienrezept, das Fladenbrot backen wir mehrmals täglich selbst — und an der Soßentheke wird nicht gespart.",
    aboutQuote:       "Ein guter Döner braucht drei Dinge: frisches Brot, ehrliches Fleisch und ordentlich Soße.",
    feature1Title:    "100% Halal",
    feature1Desc:     "Alle Fleischsorten halal zertifiziert, täglich frisch vom Spieß.",
    feature2Title:    "Frisch vom Spieß",
    feature2Desc:     "Kalb und Hähnchen, jeden Morgen neu aufgesetzt und über Stunden gegrillt.",
    feature3Title:    "Hausgemachte Soßen",
    feature3Desc:     "Knoblauch, Kräuter, scharf — alle Soßen nach eigenem Rezept gerührt.",
    stat1Value:       "25+",
    stat1Label:       "Jahre am Spieß",
    stat2Value:       "1000+",
    stat2Label:       "Döner pro Woche",
    stat3Value:       "★ 4.8",
    stat3Label:       "Google Rating",
    street:           "Musterstraße 18",
    city:             "60311 Frankfurt",
    phone:            "+49 69 00000000",
    phoneDisplay:     "+49 69 000 000 00",
    email:            "info@musterrestaurant.de",
    hoursJson:        JSON.stringify([
      { day: "Mo – Do", time: "10:00 – 23:00" },
      { day: "Fr – Sa", time: "10:00 – 02:00" },
      { day: "Sonntag", time: "12:00 – 23:00" },
    ]),
  },
};

// Generic placeholder legal data for demo templates. The real legal fields are
// empty by default, so without this a logged-in owner browsing the demo would
// see no Impressum data at all (or, before the link fix, their own real data).
// Deliberately fake "Muster…" values make it obvious this is a demo.
const DEMO_LEGAL: Partial<RestaurantSettings> = {
  companyName:       "Muster Gastro GmbH",
  geschaeftsfuehrer: "Max Mustermann",
  legalStreet:       "Musterstraße 1",
  legalCity:         "12345 Musterstadt",
  legalPhone:        "+49 30 1234567",
  legalEmail:        "info@muster-restaurant.de",
  hrNummer:          "HRB 12345, Amtsgericht Musterstadt",
  steuernummer:      "12/345/67890",
  ustId:             "DE123456789",
};

// Delivery demo defaults — so the new "Lieferung" section is visible in every
// template preview (it's off by default for real restaurants).
const DEMO_DELIVERY: Partial<RestaurantSettings> = {
  deliveryVisible:    "true",
  deliveryMethod:     "own",
  deliveryOwnMode:    "phone",
  deliveryFeeEnabled: "true",
  deliveryFee:        "2.50",
  deliveryNotes:      "Keine Lieferung am Wochenende\nLieferung nur zwischen 18:00 und 23:00 Uhr\nMindestbestellwert: 15 €",
};

// Too Good To Waste demo defaults — so the new surplus-food section is visible
// in every template preview (it's off by default for real restaurants).
const DEMO_TGTW: Partial<RestaurantSettings> = {
  tgtwVisible: "true",
  tgtwMethod:  "own",
};

export function getDemoSettings(template?: string): RestaurantSettings {
  const override = template ? DEMO_OVERRIDES[template] : undefined;
  return { ...DEFAULT, ...DEMO_LEGAL, ...DEMO_DELIVERY, ...DEMO_TGTW, ...override };
}

// Pizza demo preset — added here so getDemoSettings("pizza") returns correct colors
const _pizzaDemoOverride: Partial<RestaurantSettings> = {
  name:            "Pizza Roma",
  tagline:         "Hot Slices · Big Bites · No Regrets",
  template:        "pizza",
  accentColor:     "#E8260A",
  bgColor:         "#1A1A1A",
  heroDescription: "Hot Slices. Big Bites. No Regrets Forever More. Every pizza is handcrafted with love and the finest ingredients.",
  aboutDescription:"Since the first pie left our oven, we've believed that great pizza is more than dough and cheese — it's a moment of pure joy.",
  street:          "Pizzagasse 4",
  city:            "10115 Berlin",
  phone:           "+49 30 00000000",
  phoneDisplay:    "+49 30 000 000 00",
  email:           "info@pizzaroma.de",
  stat1Value:      "15+",  stat1Label: "Jahre Erfahrung",
  stat2Value:      "40+",  stat2Label: "Rezepte",
  stat3Value:      "10k+", stat3Label: "Happy Guests",
  hoursJson: JSON.stringify([
    { day: "Mo – Fr", time: "11:00 – 23:00" },
    { day: "Sa – So", time: "11:00 – 00:00" },
  ]),
};
// Register pizza in the overrides map
(DEMO_OVERRIDES as Record<string, Partial<RestaurantSettings>>)["pizza"] = _pizzaDemoOverride;

function rowsToSettings(rows: { key: string; value: string }[]): RestaurantSettings {
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    name:              map["name"]              ?? DEFAULT.name,
    tagline:           map["tagline"]           ?? DEFAULT.tagline,
    phone:             map["phone"]             ?? DEFAULT.phone,
    phoneDisplay:      map["phoneDisplay"]      ?? DEFAULT.phoneDisplay,
    email:             map["email"]             ?? DEFAULT.email,
    street:            map["street"]            ?? DEFAULT.street,
    city:              map["city"]              ?? DEFAULT.city,
    hoursJson:         map["hoursJson"]         ?? DEFAULT.hoursJson,
    instagramUrl:      map["instagramUrl"]      ?? DEFAULT.instagramUrl,
    facebookUrl:       map["facebookUrl"]       ?? DEFAULT.facebookUrl,
    whatsappUrl:       map["whatsappUrl"]       ?? DEFAULT.whatsappUrl,
    mapsQuery:         map["mapsQuery"]         ?? DEFAULT.mapsQuery,
    companyName:       map["companyName"]       ?? DEFAULT.companyName,
    geschaeftsfuehrer: map["geschaeftsfuehrer"] ?? DEFAULT.geschaeftsfuehrer,
    hrNummer:          map["hrNummer"]          ?? DEFAULT.hrNummer,
    steuernummer:      map["steuernummer"]      ?? DEFAULT.steuernummer,
    ustId:             map["ustId"]             ?? DEFAULT.ustId,
    legalStreet:       map["legalStreet"]       ?? DEFAULT.legalStreet,
    legalCity:         map["legalCity"]         ?? DEFAULT.legalCity,
    legalPhone:        map["legalPhone"]        ?? DEFAULT.legalPhone,
    legalEmail:        map["legalEmail"]        ?? DEFAULT.legalEmail,
    careerVisible:     map["careerVisible"]     ?? DEFAULT.careerVisible,
    reservationVisible: map["reservationVisible"] ?? DEFAULT.reservationVisible,
    reviewsVisible: map["reviewsVisible"] ?? DEFAULT.reviewsVisible,
    galleryVisible: map["galleryVisible"] ?? DEFAULT.galleryVisible,
    menuVisible:    map["menuVisible"]    ?? DEFAULT.menuVisible,
    deliveryVisible:       map["deliveryVisible"]       ?? DEFAULT.deliveryVisible,
    deliveryMethod:        map["deliveryMethod"]        ?? DEFAULT.deliveryMethod,
    deliveryOwnMode:       map["deliveryOwnMode"]       ?? DEFAULT.deliveryOwnMode,
    deliveryFeeEnabled:    map["deliveryFeeEnabled"]    ?? DEFAULT.deliveryFeeEnabled,
    deliveryFee:           map["deliveryFee"]           ?? DEFAULT.deliveryFee,
    deliveryNotes:         map["deliveryNotes"]         ?? DEFAULT.deliveryNotes,
    deliveryProvidersJson: map["deliveryProvidersJson"] ?? DEFAULT.deliveryProvidersJson,
    deliveryEyebrow:       map["deliveryEyebrow"]       ?? DEFAULT.deliveryEyebrow,
    deliveryTitle:         map["deliveryTitle"]         ?? DEFAULT.deliveryTitle,
    notifyAdminOnDelivery: map["notifyAdminOnDelivery"] ?? DEFAULT.notifyAdminOnDelivery,
    notifyGuestOnDelivery: map["notifyGuestOnDelivery"] ?? DEFAULT.notifyGuestOnDelivery,
    tgtwVisible:        map["tgtwVisible"]        ?? DEFAULT.tgtwVisible,
    tgtwMethod:         map["tgtwMethod"]         ?? DEFAULT.tgtwMethod,
    tgtwProvidersJson:  map["tgtwProvidersJson"]  ?? DEFAULT.tgtwProvidersJson,
    tgtwEyebrow:        map["tgtwEyebrow"]        ?? DEFAULT.tgtwEyebrow,
    tgtwTitle:          map["tgtwTitle"]          ?? DEFAULT.tgtwTitle,
    notifyAdminOnTgtw:  map["notifyAdminOnTgtw"]  ?? DEFAULT.notifyAdminOnTgtw,
    notifyGuestOnTgtw:  map["notifyGuestOnTgtw"]  ?? DEFAULT.notifyGuestOnTgtw,
    locationsVisible:   map["locationsVisible"]   ?? DEFAULT.locationsVisible,
    statsVisible:       map["statsVisible"]        ?? DEFAULT.statsVisible,
    marqueeVisible:     map["marqueeVisible"]      ?? DEFAULT.marqueeVisible,
    faqVisible:         map["faqVisible"]          ?? DEFAULT.faqVisible,
    faqEyebrow:         map["faqEyebrow"]          ?? DEFAULT.faqEyebrow,
    faqTitle:           map["faqTitle"]            ?? DEFAULT.faqTitle,
    faqJson:            map["faqJson"]             ?? DEFAULT.faqJson,
    galleryEyebrow:     map["galleryEyebrow"]      ?? DEFAULT.galleryEyebrow,
    reviewsEyebrow:     map["reviewsEyebrow"]      ?? DEFAULT.reviewsEyebrow,
    reservationEyebrow: map["reservationEyebrow"]  ?? DEFAULT.reservationEyebrow,
    careerEyebrow:      map["careerEyebrow"]       ?? DEFAULT.careerEyebrow,
    newsEyebrow:        map["newsEyebrow"]         ?? DEFAULT.newsEyebrow,
    contactEyebrow:     map["contactEyebrow"]      ?? DEFAULT.contactEyebrow,
    extraSectionOrder:  map["extraSectionOrder"]   ?? DEFAULT.extraSectionOrder,
    sectionOrder:       map["sectionOrder"]        ?? DEFAULT.sectionOrder,
    popupVisible:       map["popupVisible"]        ?? DEFAULT.popupVisible,
    popupTitle:         map["popupTitle"]          ?? DEFAULT.popupTitle,
    popupMessage:       map["popupMessage"]        ?? DEFAULT.popupMessage,
    popupButtonLabel:   map["popupButtonLabel"]    ?? DEFAULT.popupButtonLabel,
    popupIcon:          map["popupIcon"]           ?? DEFAULT.popupIcon,
    popupBgColor:       map["popupBgColor"]        ?? DEFAULT.popupBgColor,
    popupTextColor:     map["popupTextColor"]      ?? DEFAULT.popupTextColor,
    popupAccentColor:   map["popupAccentColor"]    ?? DEFAULT.popupAccentColor,
    popupShowSocial:    map["popupShowSocial"]     ?? DEFAULT.popupShowSocial,
    currency: map["currency"] ?? DEFAULT.currency,
    footerSubtitle:    map["footerSubtitle"]    ?? DEFAULT.footerSubtitle,
    footerNameColor:   map["footerNameColor"]   ?? DEFAULT.footerNameColor,
    footerCopyright:   map["footerCopyright"]   ?? DEFAULT.footerCopyright,
    heroSubtitle:      map["heroSubtitle"]      ?? DEFAULT.heroSubtitle,
    heroDescription:   map["heroDescription"]   ?? DEFAULT.heroDescription,
    aboutEyebrow:      map["aboutEyebrow"]      ?? DEFAULT.aboutEyebrow,
    aboutTitle:        map["aboutTitle"]        ?? DEFAULT.aboutTitle,
    aboutDescription:  map["aboutDescription"]  ?? DEFAULT.aboutDescription,
    aboutQuote:        map["aboutQuote"]        ?? DEFAULT.aboutQuote,
    aboutBody:         map["aboutBody"]         ?? DEFAULT.aboutBody,
    feature1Title:     map["feature1Title"]     ?? DEFAULT.feature1Title,
    feature1Desc:      map["feature1Desc"]      ?? DEFAULT.feature1Desc,
    feature2Title:     map["feature2Title"]     ?? DEFAULT.feature2Title,
    feature2Desc:      map["feature2Desc"]      ?? DEFAULT.feature2Desc,
    feature3Title:     map["feature3Title"]     ?? DEFAULT.feature3Title,
    feature3Desc:      map["feature3Desc"]      ?? DEFAULT.feature3Desc,
    stat1Value:        map["stat1Value"]        ?? DEFAULT.stat1Value,
    stat1Label:        map["stat1Label"]        ?? DEFAULT.stat1Label,
    stat2Value:        map["stat2Value"]        ?? DEFAULT.stat2Value,
    stat2Label:        map["stat2Label"]        ?? DEFAULT.stat2Label,
    stat3Value:        map["stat3Value"]        ?? DEFAULT.stat3Value,
    stat3Label:        map["stat3Label"]        ?? DEFAULT.stat3Label,
    statShape:         map["statShape"]         ?? DEFAULT.statShape,
    statColor:         map["statColor"]         ?? DEFAULT.statColor,
    heroImageUrl:      map["heroImageUrl"]      ?? DEFAULT.heroImageUrl,
    heroVideoUrl:      map["heroVideoUrl"]      ?? DEFAULT.heroVideoUrl,
    logoUrl:           map["logoUrl"]           ?? DEFAULT.logoUrl,
    gallery1Url:       map["gallery1Url"]       ?? DEFAULT.gallery1Url,
    gallery2Url:       map["gallery2Url"]       ?? DEFAULT.gallery2Url,
    gallery3Url:       map["gallery3Url"]       ?? DEFAULT.gallery3Url,
    gallery4Url:       map["gallery4Url"]       ?? DEFAULT.gallery4Url,
    gallery5Url:       map["gallery5Url"]       ?? DEFAULT.gallery5Url,
    gallery6Url:       map["gallery6Url"]       ?? DEFAULT.gallery6Url,
    gallery7Url:       map["gallery7Url"]       ?? DEFAULT.gallery7Url,
    gallery8Url:       map["gallery8Url"]       ?? DEFAULT.gallery8Url,
    gallery9Url:       map["gallery9Url"]       ?? DEFAULT.gallery9Url,
    gallery10Url:      map["gallery10Url"]      ?? DEFAULT.gallery10Url,
    about1Url:         map["about1Url"]         ?? DEFAULT.about1Url,
    about2Url:         map["about2Url"]         ?? DEFAULT.about2Url,
    visibleTags:       map["visibleTags"]       ?? DEFAULT.visibleTags,
    accentColor:       map["accentColor"]       ?? DEFAULT.accentColor,
    bgColor:           map["bgColor"]           ?? DEFAULT.bgColor,
    sectionBgColor:    map["sectionBgColor"]    ?? DEFAULT.sectionBgColor,
    reservationBgColor:   map["reservationBgColor"]   ?? DEFAULT.reservationBgColor,
    reservationTextColor: map["reservationTextColor"] ?? DEFAULT.reservationTextColor,
    deliveryBgColor:      map["deliveryBgColor"]       ?? DEFAULT.deliveryBgColor,
    deliveryTextColor:    map["deliveryTextColor"]     ?? DEFAULT.deliveryTextColor,
    tgtwBgColor:          map["tgtwBgColor"]           ?? DEFAULT.tgtwBgColor,
    tgtwTextColor:        map["tgtwTextColor"]         ?? DEFAULT.tgtwTextColor,
    aboutBgColor:         map["aboutBgColor"]         ?? DEFAULT.aboutBgColor,
    aboutTextColor:       map["aboutTextColor"]       ?? DEFAULT.aboutTextColor,
    menuBgColor:          map["menuBgColor"]           ?? DEFAULT.menuBgColor,
    menuTextColor:        map["menuTextColor"]         ?? DEFAULT.menuTextColor,
    galleryBgColor:       map["galleryBgColor"]        ?? DEFAULT.galleryBgColor,
    galleryTextColor:     map["galleryTextColor"]      ?? DEFAULT.galleryTextColor,
    reviewsBgColor:       map["reviewsBgColor"]        ?? DEFAULT.reviewsBgColor,
    reviewsTextColor:     map["reviewsTextColor"]      ?? DEFAULT.reviewsTextColor,
    contactBgColor:       map["contactBgColor"]        ?? DEFAULT.contactBgColor,
    contactTextColor:     map["contactTextColor"]      ?? DEFAULT.contactTextColor,
    footerBgColor:        map["footerBgColor"]         ?? DEFAULT.footerBgColor,
    footerTextColor:      map["footerTextColor"]       ?? DEFAULT.footerTextColor,
    blogBgColor:          map["blogBgColor"]           ?? DEFAULT.blogBgColor,
    blogTextColor:        map["blogTextColor"]         ?? DEFAULT.blogTextColor,
    careerBgColor:        map["careerBgColor"]         ?? DEFAULT.careerBgColor,
    careerTextColor:      map["careerTextColor"]       ?? DEFAULT.careerTextColor,
    locationsBgColor:     map["locationsBgColor"]      ?? DEFAULT.locationsBgColor,
    locationsTextColor:   map["locationsTextColor"]    ?? DEFAULT.locationsTextColor,
    testimonialsBgColor:  map["testimonialsBgColor"]   ?? DEFAULT.testimonialsBgColor,
    testimonialsTextColor: map["testimonialsTextColor"] ?? DEFAULT.testimonialsTextColor,
    faqBgColor:           map["faqBgColor"]            ?? DEFAULT.faqBgColor,
    faqTextColor:         map["faqTextColor"]          ?? DEFAULT.faqTextColor,
    impressumBgColor:     map["impressumBgColor"]      ?? DEFAULT.impressumBgColor,
    impressumTextColor:   map["impressumTextColor"]    ?? DEFAULT.impressumTextColor,
    datenschutzBgColor:   map["datenschutzBgColor"]    ?? DEFAULT.datenschutzBgColor,
    datenschutzTextColor: map["datenschutzTextColor"]  ?? DEFAULT.datenschutzTextColor,
    testimonialStyle:     map["testimonialStyle"]      ?? DEFAULT.testimonialStyle,
    buttonStyle:       map["buttonStyle"]       ?? DEFAULT.buttonStyle,
    ornamentStyle:     map["ornamentStyle"]     ?? DEFAULT.ornamentStyle,
    bodyFont:          map["bodyFont"]          ?? DEFAULT.bodyFont,
    headingFont:       map["headingFont"]       ?? DEFAULT.headingFont,
    enabledLanguages:  map["enabledLanguages"]  ?? DEFAULT.enabledLanguages,
    marqueeText:       map["marqueeText"]       ?? DEFAULT.marqueeText,
    marqueeBgColor:    map["marqueeBgColor"]    ?? DEFAULT.marqueeBgColor,
    marqueeTextColor:  map["marqueeTextColor"]  ?? DEFAULT.marqueeTextColor,
    menuSectionTitle:  map["menuSectionTitle"]  ?? DEFAULT.menuSectionTitle,
    menuEyebrow:       map["menuEyebrow"]       ?? DEFAULT.menuEyebrow,
    template:          map["template"]          ?? DEFAULT.template,
    newsPostsJson:     map["newsPostsJson"]     ?? DEFAULT.newsPostsJson,
    showBlogSection:   map["showBlogSection"] !== undefined ? map["showBlogSection"] !== "false" : DEFAULT.showBlogSection,
    notifyAdminOnReservation: map["notifyAdminOnReservation"] ?? DEFAULT.notifyAdminOnReservation,
    seoTitle:              map["seoTitle"]              ?? DEFAULT.seoTitle,
    seoMetaDescription:    map["seoMetaDescription"]    ?? DEFAULT.seoMetaDescription,
    seoMainKeyword:        map["seoMainKeyword"]        ?? DEFAULT.seoMainKeyword,
    seoKeywordsJson:       map["seoKeywordsJson"]       ?? DEFAULT.seoKeywordsJson,
    seoLocalKeywordsJson:  map["seoLocalKeywordsJson"]  ?? DEFAULT.seoLocalKeywordsJson,
    seoAlternateNamesJson: map["seoAlternateNamesJson"] ?? DEFAULT.seoAlternateNamesJson,
    seoCuisineJson:        map["seoCuisineJson"]        ?? DEFAULT.seoCuisineJson,
    seoCategory:           map["seoCategory"]           ?? DEFAULT.seoCategory,
    seoDistrict:           map["seoDistrict"]           ?? DEFAULT.seoDistrict,
    seoCountry:            map["seoCountry"]            ?? DEFAULT.seoCountry,
    seoPriceRange:         map["seoPriceRange"]         ?? DEFAULT.seoPriceRange,
    seoLatitude:           map["seoLatitude"]           ?? DEFAULT.seoLatitude,
    seoLongitude:          map["seoLongitude"]          ?? DEFAULT.seoLongitude,
    seoSearchDescription:  map["seoSearchDescription"]  ?? DEFAULT.seoSearchDescription,
    seoGeoDescription:     map["seoGeoDescription"]     ?? DEFAULT.seoGeoDescription,
  };
}

export { DEFAULT as defaultSettings };

/** Wrap any layout in this provider to force demo/placeholder data everywhere */
// Re-exported from context/DemoModeContext so lazy-loaded pages (Index, CafeLayout…)
// keep their existing import path, while App.tsx imports directly and avoids pulling
// Supabase into the landing-page critical path.
export { DemoModeContext } from "@/context/DemoModeContext";

export function clearSettingsCache(restaurantId: string) {
  settingsCache.delete(restaurantId);
  try { localStorage.removeItem(lsKey(restaurantId)); } catch { /* localStorage unavailable in restricted environments */ }
  // Notify all listeners for this restaurant to reset to DEFAULT
  getListeners(restaurantId).forEach((fn) => fn(DEFAULT));
}

export function parsedHours(hoursJson: string): { day: string; time: string }[] {
  try {
    return JSON.parse(hoursJson);
  } catch {
    return restaurantConfig.hours;
  }
}

// Per-tenant cache: restaurant_id → settings
const settingsCache = new Map<string, RestaurantSettings>();
const settingsListeners = new Map<string, Set<(s: RestaurantSettings) => void>>();

function lsKey(rid: string) { return `rs:${rid}`; }

function readLocalSettings(rid: string): RestaurantSettings | null {
  try {
    const raw = localStorage.getItem(lsKey(rid));
    return raw ? (JSON.parse(raw) as RestaurantSettings) : null;
  } catch { return null; }
}

function writeLocalSettings(rid: string, s: RestaurantSettings) {
  try { localStorage.setItem(lsKey(rid), JSON.stringify(s)); } catch { /* quota */ }
}

function getListeners(restaurantId: string) {
  if (!settingsListeners.has(restaurantId)) {
    settingsListeners.set(restaurantId, new Set());
  }
  return settingsListeners.get(restaurantId)!;
}

export async function loadSettings(restaurantId?: string | null): Promise<RestaurantSettings> {
  if (!hasSupabaseConfig || !supabase) return DEFAULT;

  // Ohne restaurantId: Tenant aus Domain ermitteln
  const rid = restaurantId ?? getTenantId() ?? (await loadTenant())?.id ?? null;
  if (!rid) return DEFAULT;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const { data, error } = await supabase
      .from("restaurant_settings")
      .select("key, value")
      .eq("restaurant_id", rid)
      .abortSignal(controller.signal);

    clearTimeout(timeout);

    if (error) throw error;
    if (!data?.length) {
      // DB responded but no rows — new restaurant, return DEFAULT (don't use stale cache)
      return DEFAULT;
    }

    const settings = rowsToSettings(data);
    settingsCache.set(rid, settings);
    writeLocalSettings(rid, settings);
    getListeners(rid).forEach((fn) => fn(settings));
    return settings;
  } catch {
    clearTimeout(timeout);
    // DB unreachable or timeout — serve cached or localStorage data so the page still renders
    const cached = settingsCache.get(rid) ?? readLocalSettings(rid);
    if (cached) return cached;
    return DEFAULT;
  }
}

export async function saveSettings(settings: RestaurantSettings, restaurantId?: string | null): Promise<string | null> {
  if (!hasSupabaseConfig || !supabase) return "Supabase nicht konfiguriert.";

  const rid = restaurantId ?? getTenantId();
  if (!rid) return "Kein Restaurant-Kontext gefunden.";

  // restaurant_settings stores all values as text. Coerce booleans (e.g. showBlogSection).
  const rows = Object.entries(settings).map(([key, value]) => ({
    key,
    value: typeof value === "string" ? value : String(value),
    restaurant_id: rid,
  }));

  // Upsert basierend auf (restaurant_id, key) — braucht unique constraint
  const { error } = await supabase
    .from("restaurant_settings")
    .upsert(rows, { onConflict: "restaurant_id,key" });

  if (error) {
    // Fallback: einzelne Updates wenn upsert fehlschlägt (alter primary key)
    for (const row of rows) {
      const { error: uErr } = await supabase
        .from("restaurant_settings")
        .upsert([row], { onConflict: "key" });
      if (uErr) return uErr.message;
    }
  }

  settingsCache.set(rid, settings);
  writeLocalSettings(rid, settings);
  getListeners(rid).forEach((fn) => fn(settings));
  return null;
}

export function useRestaurantSettings(restaurantId?: string | null): RestaurantSettings {
  const demoMode = useContext(DemoModeContext);

  const demoTemplate = demoMode
    ? (typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("template") ?? undefined : undefined)
    : undefined;
  // Memoized so the effect below (which depends on it) doesn't refire every
  // render — getDemoSettings() builds a fresh object each call.
  const demoSettings = useMemo(
    () => (demoMode ? getDemoSettings(demoTemplate) : DEFAULT),
    [demoMode, demoTemplate]
  );

  // In demo mode: skip all Supabase loading, always return demo settings
  const effectiveId = demoMode ? null : (restaurantId ?? getTenantId());
  const cached = !demoMode && effectiveId
    ? (settingsCache.get(effectiveId) ?? readLocalSettings(effectiveId))
    : null;
  const [settings, setSettings] = useState<RestaurantSettings>(cached ?? demoSettings);

  useEffect(() => {
    if (demoMode) { setSettings(demoSettings); return; }

    if (!effectiveId) {
      loadTenant().then((t) => {
        if (t) void loadSettings(t.id).then(setSettings);
      });
      return;
    }

    const listeners = getListeners(effectiveId);
    listeners.add(setSettings);

    if (!settingsCache.has(effectiveId)) {
      void loadSettings(effectiveId).then(setSettings);
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === lsKey(effectiveId) && e.newValue) {
        try {
          const s = JSON.parse(e.newValue) as RestaurantSettings;
          settingsCache.set(effectiveId, s);
          setSettings(s);
        } catch { /* ignore malformed storage events */ }
      }
    };
    window.addEventListener("storage", handleStorage);

    return () => {
      listeners.delete(setSettings);
      window.removeEventListener("storage", handleStorage);
    };
  }, [effectiveId, demoMode, demoSettings]);

  return demoMode ? demoSettings : settings;
}
