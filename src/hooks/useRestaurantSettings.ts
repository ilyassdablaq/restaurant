import { useState, useEffect, useContext } from "react";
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
  menuVisible: string;
  showBlogSection: boolean;
  newsPostsJson: string;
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
  DesignSettings;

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
  menuVisible:     "true",
  currency: "€",
  footerSubtitle:    "Pizza · Pasta · Grill · Bar",
  footerNameColor:   "#4d7060",
  footerCopyright:   "",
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
  buttonStyle:       "square",
  ornamentStyle:     "none",
  bodyFont:          "",
  headingFont:       "",
  enabledLanguages:  "de,en,fr,ar",
  menuSectionTitle:  "",
  menuEyebrow:       "",
  template:          "restaurant",
  newsPostsJson:     "",
  showBlogSection:   true,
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
    menuVisible:    map["menuVisible"]    ?? DEFAULT.menuVisible,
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
    buttonStyle:       map["buttonStyle"]       ?? DEFAULT.buttonStyle,
    ornamentStyle:     map["ornamentStyle"]     ?? DEFAULT.ornamentStyle,
    bodyFont:          map["bodyFont"]          ?? DEFAULT.bodyFont,
    headingFont:       map["headingFont"]       ?? DEFAULT.headingFont,
    enabledLanguages:  map["enabledLanguages"]  ?? DEFAULT.enabledLanguages,
    menuSectionTitle:  map["menuSectionTitle"]  ?? DEFAULT.menuSectionTitle,
    menuEyebrow:       map["menuEyebrow"]       ?? DEFAULT.menuEyebrow,
    template:          map["template"]          ?? DEFAULT.template,
    newsPostsJson:     map["newsPostsJson"]     ?? DEFAULT.newsPostsJson,
    showBlogSection:   map["showBlogSection"] !== undefined ? map["showBlogSection"] !== "false" : DEFAULT.showBlogSection,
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

  // In demo mode: skip all Supabase loading, always return defaults
  const effectiveId = demoMode ? null : (restaurantId ?? getTenantId());
  const cached = !demoMode && effectiveId
    ? (settingsCache.get(effectiveId) ?? readLocalSettings(effectiveId))
    : null;
  const [settings, setSettings] = useState<RestaurantSettings>(cached ?? DEFAULT);

  useEffect(() => {
    if (demoMode) { setSettings(DEFAULT); return; }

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
  }, [effectiveId, demoMode]);

  return demoMode ? DEFAULT : settings;
}
