import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

const supportedLngs = ["de", "en", "fr", "ar", "es", "it"] as const;
type SupportedLng = typeof supportedLngs[number];

function getSafeLng(): SupportedLng {
  const stored = localStorage.getItem("i18nextLng");
  const nav = navigator.language?.slice(0, 2);
  const candidate = stored?.slice(0, 2) ?? nav ?? "de";
  return supportedLngs.includes(candidate as SupportedLng) ? (candidate as SupportedLng) : "de";
}

const localeMap: Record<SupportedLng, () => Promise<{ default: Record<string, unknown> }>> = {
  de: () => import("./locales/de.json"),
  en: () => import("./locales/en.json"),
  fr: () => import("./locales/fr.json"),
  ar: () => import("./locales/ar.json"),
  es: () => import("./locales/es.json"),
  it: () => import("./locales/it.json"),
};

async function initI18n() {
  const safeLng = getSafeLng();
  const { default: translations } = await localeMap[safeLng]();

  await i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      resources: { [safeLng]: { translation: translations } },
      lng: safeLng,
      fallbackLng: "de",
      supportedLngs: [...supportedLngs],
      detection: { order: ["localStorage", "navigator"], caches: ["localStorage"] },
      interpolation: { escapeValue: false },
    });

  i18n.on("languageChanged", async (lng) => {
    const safe: SupportedLng = supportedLngs.includes(lng as SupportedLng) ? (lng as SupportedLng) : "de";
    if (!i18n.hasResourceBundle(safe, "translation")) {
      const { default: t } = await localeMap[safe]();
      i18n.addResourceBundle(safe, "translation", t);
    }
    document.documentElement.lang = safe === "ar" ? "ar-u-nu-latn" : safe;
    document.documentElement.dir = safe === "ar" ? "rtl" : "ltr";
  });

  document.documentElement.lang = safeLng === "ar" ? "ar-u-nu-latn" : safeLng;
  document.documentElement.dir = safeLng === "ar" ? "rtl" : "ltr";
}

export { initI18n };
export default i18n;
