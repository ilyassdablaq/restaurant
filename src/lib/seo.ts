// ============================================================
// SEO CORE — Site-wide constants & structured-data builders
// Adjust SITE_URL to your production domain (no trailing slash).
// ============================================================

export const SITE_URL =
  (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_SITE_URL) ||
  "https://restaurant-six-gules.vercel.app";

export const SITE_NAME = "Farina Gelsenkirchen";
export const DEFAULT_LOCALE = "de_DE";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.jpg`;
export const TWITTER_HANDLE = "@farina_restaurant";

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
};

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
  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    "@id": `${SITE_URL}/#restaurant`,
    name: info.name,
    url: SITE_URL,
    image: info.image || DEFAULT_OG_IMAGE,
    telephone: info.phone,
    email: info.email,
    description: info.description,
    priceRange: info.priceRange || "€€",
    servesCuisine: info.servesCuisine || ["Italienisch", "Pizza", "Pasta"],
    address: {
      "@type": "PostalAddress",
      streetAddress: info.street,
      postalCode,
      addressLocality,
      addressCountry: "DE",
    },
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
