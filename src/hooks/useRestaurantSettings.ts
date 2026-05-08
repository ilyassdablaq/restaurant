import { useState, useEffect } from "react";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { restaurantConfig } from "@/config/restaurant";

export type RestaurantSettings = {
  name: string;
  tagline: string;
  phone: string;
  phoneDisplay: string;
  email: string;
  street: string;
  city: string;
  hoursJson: string; // JSON-String: [{day, time}]
  instagramUrl: string;
  facebookUrl: string;
  mapsQuery: string;
  companyName: string;
  geschaeftsfuehrer: string;
  hrNummer: string;
  steuernummer: string;
  ustId: string;
  legalStreet: string;
  legalCity: string;
  legalPhone: string;
  legalEmail: string;
  careerVisible: string; // "true" | "false"
  reservationVisible: string; // "true" | "false"
  reviewsVisible: string; // "true" | "false"
  currency: string; // e.g. "€", "MAD", "DH"
  footerSubtitle: string; // e.g. "Pizza · Pasta · Grill · Bar", leer = versteckt
  footerNameColor: string; // CSS color value, e.g. "#f97316", "white", ""
  heroSubtitle: string; // e.g. "Pizza · Pasta · Grill · Bar"
  heroDescription: string; // short description text under the h1
  // Philosophie / About-Section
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
  // Medien / Bilder
  heroImageUrl: string;
  logoUrl: string;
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
  about1Url: string;
  about2Url: string;
};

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
  currency: "€",
  footerSubtitle:    "Pizza · Pasta · Grill · Bar",
  footerNameColor:   "#4d7060",
  heroSubtitle:      "Pizza · Pasta · Grill · Bar",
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
  heroImageUrl:      "",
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
};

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
    currency: map["currency"] ?? DEFAULT.currency,
    footerSubtitle:    map["footerSubtitle"]    ?? DEFAULT.footerSubtitle,
    footerNameColor:   map["footerNameColor"]   ?? DEFAULT.footerNameColor,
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
    heroImageUrl:      map["heroImageUrl"]      ?? DEFAULT.heroImageUrl,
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
  };
}

export function parsedHours(hoursJson: string): { day: string; time: string }[] {
  try {
    return JSON.parse(hoursJson);
  } catch {
    return restaurantConfig.hours;
  }
}

let cachedSettings: RestaurantSettings | null = null;
const listeners: Set<(s: RestaurantSettings) => void> = new Set();

export async function loadSettings(): Promise<RestaurantSettings> {
  if (!hasSupabaseConfig || !supabase) return DEFAULT;

  const { data, error } = await (supabase as any)
    .from("restaurant_settings")
    .select("key, value");

  if (error || !data?.length) return DEFAULT;

  const settings = rowsToSettings(data);
  cachedSettings = settings;
  listeners.forEach((fn) => fn(settings));
  return settings;
}

export async function saveSettings(settings: RestaurantSettings): Promise<string | null> {
  if (!hasSupabaseConfig || !supabase) return "Supabase nicht konfiguriert.";

  const rows = Object.entries(settings).map(([key, value]) => ({ key, value }));

  const { error } = await (supabase as any)
    .from("restaurant_settings")
    .upsert(rows, { onConflict: "key" });

  if (error) return error.message;

  cachedSettings = settings;
  listeners.forEach((fn) => fn(settings));
  return null;
}

export function useRestaurantSettings(): RestaurantSettings {
  const [settings, setSettings] = useState<RestaurantSettings>(cachedSettings ?? DEFAULT);

  useEffect(() => {
    listeners.add(setSettings);
    if (!cachedSettings) {
      void loadSettings().then((s) => setSettings(s));
    }
    return () => { listeners.delete(setSettings); };
  }, []);

  return settings;
}
