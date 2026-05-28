import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

// de always bundled — it's the fallback, must be available synchronously
import de from "./locales/de.json";

// de/en/ar: available on landing page; fr/es/it: restaurant pages + admin only
const supportedLngs = ["de", "en", "fr", "ar", "es", "it"] as const;
type SupportedLng = typeof supportedLngs[number];

const localeMap: Record<SupportedLng, () => Promise<{ default: Record<string, unknown> }>> = {
  de: async () => ({ default: de as Record<string, unknown> }),
  en: () => import("./locales/en.json"),
  fr: () => import("./locales/fr.json"),
  ar: () => import("./locales/ar.json"),
  es: () => import("./locales/es.json"),
  it: () => import("./locales/it.json"),
};

function getSafeLng(): SupportedLng {
  try {
    const stored = localStorage.getItem("i18nextLng")?.slice(0, 2);
    const nav = navigator.language?.slice(0, 2);
    const candidate = stored ?? nav ?? "de";
    return supportedLngs.includes(candidate as SupportedLng) ? (candidate as SupportedLng) : "de";
  } catch {
    return "de";
  }
}

const safeLng = getSafeLng();

// Init synchronously with German (always available)
// If user needs another language, load it and re-init
i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { de: { translation: de as Record<string, unknown> } },
    lng: "de",
    fallbackLng: "de",
    supportedLngs: [...supportedLngs],
    detection: { order: ["localStorage", "navigator"], caches: ["localStorage"] },
    interpolation: { escapeValue: false },
  });

// Load the actual user language async (if not German)
if (safeLng !== "de") {
  localeMap[safeLng]().then(({ default: translations }) => {
    i18n.addResourceBundle(safeLng, "translation", translations);
    i18n.changeLanguage(safeLng);
  }).catch(() => {
    // fallback: stay on German
  });
}

// Lazy-load additional locales when user switches language
i18n.on("languageChanged", async (lng) => {
  const safe: SupportedLng = supportedLngs.includes(lng as SupportedLng) ? (lng as SupportedLng) : "de";
  if (!i18n.hasResourceBundle(safe, "translation")) {
    try {
      const { default: t } = await localeMap[safe]();
      i18n.addResourceBundle(safe, "translation", t);
    } catch {
      // stay on current language
    }
  }
  document.documentElement.lang = safe === "ar" ? "ar-u-nu-latn" : safe;
  document.documentElement.dir = safe === "ar" ? "rtl" : "ltr";
});

document.documentElement.lang = safeLng === "ar" ? "ar-u-nu-latn" : safeLng;
document.documentElement.dir = safeLng === "ar" ? "rtl" : "ltr";

export default i18n;
