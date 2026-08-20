// ============================================================
// SEO CORE — Site-wide constants & structured-data builders
// Adjust SITE_URL to your production domain (no trailing slash).
// ============================================================

// Only a type-only import — no runtime dependency, so this stays safe from
// the useRestaurantSettings module (which never imports lib/seo.ts back).
import type { RestaurantSettings } from "@/hooks/useRestaurantSettings";

export const SITE_URL =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_SITE_URL) ||
  "https://restaurant-six-gules.vercel.app";

export const SITE_NAME = "Restaurant";
export const DEFAULT_LOCALE = "de_DE";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.svg`;
export const TWITTER_HANDLE = "@restaurant";

export const SUPPORTED_LANGS = ["de", "en", "fr"] as const;
export type Lang = (typeof SUPPORTED_LANGS)[number];

const OG_LOCALE_MAP: Record<Lang, string> = {
  de: "de_DE",
  en: "en_US",
  fr: "fr_FR",
};

export function ogLocale(lang: string): string {
  return OG_LOCALE_MAP[(lang as Lang)] ?? DEFAULT_LOCALE;
}

export function absoluteUrl(path: string): string {
  if (!path) return SITE_URL;
  if (path.startsWith("http")) return path;
  return `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

// ─── JSON-LD builders ────────────────────────────────────────

export type RestaurantInfo = {
  name: string;
  street: string;
  city: string;          // "45879 Gelsenkirchen"
  phone: string;         // E.164 e.g. +492091234567
  email: string;
  hoursJson: string;     // [{day, time}]
  instagramUrl: string;
  facebookUrl: string;
  description?: string;
  image?: string;        // absolute URL preferred
  priceRange?: string;   // e.g. "€€"
  servesCuisine?: string[];
  // ── SEO & GEO extensions ──────────────────────────────────
  schemaType?: string;                  // schema.org @type override, e.g. "CafeOrCoffeeShop"
  district?: string;                    // Stadtteil / Gegend → areaServed
  country?: string;                     // Land → addressCountry (name or ISO 3166-1 alpha-2)
  latitude?: string;
  longitude?: string;
  alternateName?: string[];             // alternative Bezeichnungen / Suchbegriffe
  disambiguatingDescription?: string;   // Beschreibung für KI-/GEO-Systeme
};

// Best-effort mapping to ISO 3166-1 alpha-2 for the common cases this platform
// serves; unrecognized input is passed through as-is rather than dropped, so
// a restaurant outside DACH still gets *some* addressCountry value.
export function countryToIso2(country: string): string {
  const c = country.trim().toLowerCase();
  if (!c) return "DE";
  if (["de", "deutschland", "germany"].includes(c)) return "DE";
  if (["at", "österreich", "oesterreich", "austria"].includes(c)) return "AT";
  if (["ch", "schweiz", "switzerland", "suisse", "svizzera"].includes(c)) return "CH";
  if (c.length === 2) return country.trim().toUpperCase();
  return country.trim();
}

// Restaurant-Kategorie (admin, free choice) → schema.org @type. Falls back to
// the generic "Restaurant" type for anything unmapped, which stays valid for
// every food establishment even when the category is unset or unrecognized.
export const SEO_CATEGORY_OPTIONS = [
  "Restaurant", "Café", "Bar", "Bäckerei", "Imbiss / Fast Food",
  "Bistro", "Pizzeria", "Food Truck", "Catering", "Sonstiges",
] as const;

const CATEGORY_SCHEMA_TYPE: Record<string, string> = {
  "Restaurant": "Restaurant",
  "Café": "CafeOrCoffeeShop",
  "Bar": "BarOrPub",
  "Bäckerei": "Bakery",
  "Imbiss / Fast Food": "FastFoodRestaurant",
  "Bistro": "Restaurant",
  "Pizzeria": "Restaurant",
  "Food Truck": "FastFoodRestaurant",
  "Catering": "FoodEstablishment",
  "Sonstiges": "FoodEstablishment",
};

export function categoryToSchemaType(category: string): string {
  return CATEGORY_SCHEMA_TYPE[category] || "Restaurant";
}

export const SEO_PRICE_RANGE_OPTIONS = ["€", "€€", "€€€", "€€€€"] as const;

// JSON string[] helpers for the tag-style SEO fields (keywords, local
// keywords, alternate names, cuisine). Mirrors the *Json settings convention
// already used for deliveryProvidersJson, faqJson, etc.
export function parseSeoList(json: string): string[] {
  try {
    const arr = JSON.parse(json || "[]");
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === "string" && x.trim().length > 0) : [];
  } catch {
    return [];
  }
}

export function stringifySeoList(list: string[]): string {
  return JSON.stringify(list);
}

// Map locale day strings to schema.org dayOfWeek where possible.
function parseHoursForSchema(hoursJson: string) {
  type OpeningHoursSpec = {
    "@type": "OpeningHoursSpecification";
    dayOfWeek: string[];
    opens?: string;
    closes?: string;
  };
  const dayMap: Record<string, string> = {
    montag: "Monday", mo: "Monday", monday: "Monday", lundi: "Monday",
    dienstag: "Tuesday", di: "Tuesday", tuesday: "Tuesday", mardi: "Tuesday",
    mittwoch: "Wednesday", mi: "Wednesday", wednesday: "Wednesday", mercredi: "Wednesday",
    donnerstag: "Thursday", do: "Thursday", thursday: "Thursday", jeudi: "Thursday",
    freitag: "Friday", fr: "Friday", friday: "Friday", vendredi: "Friday",
    samstag: "Saturday", sa: "Saturday", saturday: "Saturday", samedi: "Saturday",
    sonntag: "Sunday", so: "Sunday", sunday: "Sunday", dimanche: "Sunday",
  };
  let entries: { day: string; time: string }[] = [];
  try {
    entries = JSON.parse(hoursJson);
  } catch {
    return [];
  }
  const result: OpeningHoursSpec[] = [];
  for (const e of entries) {
    const closed = /ruhetag|closed|fermé/i.test(e.time);
    if (closed) continue;
    // Range "12:00 – 23:00" or "12:00 - 23:00"
    const m = e.time.match(/(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})/);
    if (!m) continue;
    // Days can be a list "Mittwoch – Sonntag" or single "Montag"
    const dayPart = e.day.toLowerCase();
    const rangeMatch = dayPart.match(/([a-zà-ÿ]+)\s*[–-]\s*([a-zà-ÿ]+)/);
    let days: string[] = [];
    const order = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
    if (rangeMatch) {
      const start = dayMap[rangeMatch[1].trim()];
      const end = dayMap[rangeMatch[2].trim()];
      if (start && end) {
        const i1 = order.indexOf(start), i2 = order.indexOf(end);
        if (i1 !== -1 && i2 !== -1) {
          days = i1 <= i2 ? order.slice(i1, i2 + 1) : [...order.slice(i1), ...order.slice(0, i2 + 1)];
        }
      }
    } else {
      const cleaned = dayPart.replace(/\./g, "").trim();
      const single = dayMap[cleaned];
      if (single) days = [single];
    }
    if (!days.length) continue;
    result.push({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: days.map((d) => `https://schema.org/${d}`),
      opens: m[1].length === 4 ? `0${m[1]}` : m[1],
      closes: m[2].length === 4 ? `0${m[2]}` : m[2],
    });
  }
  return result;
}

function splitCity(city: string): { postalCode: string; addressLocality: string } {
  // "45879 Gelsenkirchen" → { postalCode: "45879", addressLocality: "Gelsenkirchen" }
  const m = city.match(/^(\d{4,5})\s+(.+)$/);
  if (m) return { postalCode: m[1], addressLocality: m[2] };
  return { postalCode: "", addressLocality: city };
}

export function restaurantJsonLd(info: RestaurantInfo) {
  const { postalCode, addressLocality } = splitCity(info.city);
  const sameAs = [info.instagramUrl, info.facebookUrl].filter((u) => u && !u.endsWith(".com") && !u.endsWith(".com/"));
  const lat = info.latitude ? Number(info.latitude) : undefined;
  const lng = info.longitude ? Number(info.longitude) : undefined;
  const hasGeo = lat !== undefined && !Number.isNaN(lat) && lng !== undefined && !Number.isNaN(lng);
  return {
    "@context": "https://schema.org",
    "@type": info.schemaType || "Restaurant",
    "@id": `${SITE_URL}/#restaurant`,
    name: info.name,
    alternateName: info.alternateName?.length ? info.alternateName : undefined,
    url: SITE_URL,
    image: info.image,
    telephone: info.phone,
    email: info.email,
    description: info.description,
    disambiguatingDescription: info.disambiguatingDescription || undefined,
    priceRange: info.priceRange || "€€",
    servesCuisine: info.servesCuisine || ["Italienisch", "Pizza", "Pasta"],
    address: {
      "@type": "PostalAddress",
      streetAddress: info.street,
      postalCode,
      addressLocality,
      addressCountry: countryToIso2(info.country || "DE"),
    },
    areaServed: info.district || undefined,
    geo: hasGeo ? { "@type": "GeoCoordinates", latitude: lat, longitude: lng } : undefined,
    openingHoursSpecification: parseHoursForSchema(info.hoursJson),
    sameAs: sameAs.length ? sameAs : undefined,
    acceptsReservations: true,
  };
}

export function organizationJsonLd(info: RestaurantInfo) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: info.name,
    url: SITE_URL,
    logo: info.image || DEFAULT_OG_IMAGE,
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: info.phone,
        email: info.email,
        contactType: "reservations",
        areaServed: "DE",
        availableLanguage: ["de", "en", "fr"],
      },
    ],
    sameAs: [info.instagramUrl, info.facebookUrl].filter(Boolean),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    inLanguage: ["de-DE", "en-US", "fr-FR"],
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function menuJsonLd(categories: { label: string; items: { name: string; description: string; price: string }[] }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "Menu",
    "@id": `${SITE_URL}/#menu`,
    hasMenuSection: categories.map((cat) => ({
      "@type": "MenuSection",
      name: cat.label,
      hasMenuItem: cat.items.map((item) => ({
        "@type": "MenuItem",
        name: item.name,
        description: item.description,
        offers: {
          "@type": "Offer",
          price: item.price.replace(",", "."),
          priceCurrency: "EUR",
        },
      })),
    })),
  };
}

// ─── Public-page SEO orchestrator ──────────────────────────────
// Turns the flat RestaurantSettings (incl. the admin-editable SEO & GEO
// fields) into everything <RestaurantSeo /> needs to render on every
// template layout — one place so all 8 design-vorlagen stay in sync.

// Per-template fallback cuisine, used only while the owner hasn't filled in
// "Küche / Spezialisierung" yet — keeps structured data non-empty out of the box.
const TEMPLATE_CUISINE_FALLBACK: Record<string, string[]> = {
  restaurant: ["Italienisch", "Pizza", "Pasta"],
  elegant:    ["Fine Dining", "Saisonale Küche"],
  modern:     ["Burger", "Bowls", "Cocktails"],
  bazaar:     ["Arabisch", "Orientalisch", "Grill"],
  cafe:       ["Café", "Frühstück", "Kuchen"],
  asia:       ["Asiatisch", "Sushi", "Ramen"],
  pizza:      ["Pizza", "Italienisch"],
  doener:     ["Döner", "Grill", "Orientalisch"],
};

export type PublicSeoData = {
  title: string;
  description: string;
  keywords: string;
  image?: string;
  jsonLd: Record<string, unknown>[];
};

// Shared between the public builder below and the admin SEO tab (as the
// placeholder shown while seoTitle/seoMetaDescription are still empty) —
// one formula, one place.
export function defaultSeoTitle(name: string, category: string, city: string, template: string): string {
  const categoryLabel = category || (template === "cafe" ? "Café" : "Restaurant");
  const cityLabel = splitCity(city).addressLocality || city;
  return `${name} – ${categoryLabel}${cityLabel ? ` in ${cityLabel}` : ""}`;
}

// Note: this deliberately does not fall back to an i18next key (e.g.
// t("hero.description")) — that key ships empty in every locale file in this
// project, so relying on it silently produced blank meta descriptions.
export function defaultSeoDescription(name: string, category: string, city: string, template: string): string {
  const categoryLabel = category || (template === "cafe" ? "Café" : "Restaurant");
  const cityLabel = splitCity(city).addressLocality || city;
  const place = cityLabel ? `${categoryLabel} in ${cityLabel}` : categoryLabel;
  return `${name} – ${place}. Entdecke die Speisekarte, Öffnungszeiten und reserviere direkt online.`;
}

/**
 * Builds title/description/keywords/JSON-LD from restaurant_settings.
 * Custom seoTitle/seoMetaDescription win when set; otherwise falls back to
 * the restaurant's own hero text, then a generated local-SEO default — so
 * the public page never ships blank meta.
 */
export function buildRestaurantSeoData(s: RestaurantSettings): PublicSeoData {
  const keywords = parseSeoList(s.seoKeywordsJson);
  const localKeywords = parseSeoList(s.seoLocalKeywordsJson);
  const alternateNames = parseSeoList(s.seoAlternateNamesJson);
  const cuisine = parseSeoList(s.seoCuisineJson);
  const effectiveCuisine = cuisine.length ? cuisine : (TEMPLATE_CUISINE_FALLBACK[s.template] || TEMPLATE_CUISINE_FALLBACK.restaurant);

  const categoryLabel = s.seoCategory || (s.template === "cafe" ? "Café" : "Restaurant");
  const title = s.seoTitle.trim() || defaultSeoTitle(s.name, s.seoCategory, s.city, s.template);
  const description = s.seoMetaDescription.trim() || s.heroDescription.trim()
    || defaultSeoDescription(s.name, s.seoCategory, s.city, s.template);

  const keywordsMeta = Array.from(
    new Set([s.seoMainKeyword, ...keywords, ...localKeywords].map((k) => k.trim()).filter(Boolean)),
  ).join(", ");

  const image = s.heroImageUrl ? absoluteUrl(s.heroImageUrl) : undefined;

  const restaurantInfo: RestaurantInfo = {
    name: s.name,
    street: s.street,
    city: s.city,
    phone: s.phone,
    email: s.email,
    hoursJson: s.hoursJson,
    instagramUrl: s.instagramUrl,
    facebookUrl: s.facebookUrl,
    description: s.seoSearchDescription.trim() || description,
    disambiguatingDescription: s.seoGeoDescription.trim() || undefined,
    image,
    priceRange: s.seoPriceRange || undefined,
    servesCuisine: effectiveCuisine,
    schemaType: categoryToSchemaType(s.seoCategory || categoryLabel),
    district: s.seoDistrict || undefined,
    country: s.seoCountry || undefined,
    latitude: s.seoLatitude || undefined,
    longitude: s.seoLongitude || undefined,
    alternateName: alternateNames.length ? alternateNames : undefined,
  };

  const jsonLd = [
    restaurantJsonLd(restaurantInfo),
    organizationJsonLd(restaurantInfo),
    websiteJsonLd(),
  ];

  return { title, description, keywords: keywordsMeta, image, jsonLd };
}
