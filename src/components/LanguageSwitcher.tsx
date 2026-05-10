import { useTranslation } from "react-i18next";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";

const ALL_LANGS = [
  { code: "de", label: "DE" },
  { code: "en", label: "EN" },
  { code: "fr", label: "FR" },
  { code: "ar", label: "ع" },
  { code: "es", label: "ES" },
  { code: "it", label: "IT" },
];

const LanguageSwitcher = () => {
  const { i18n } = useTranslation();
  const s = useRestaurantSettings();
  const current = i18n.language?.slice(0, 2) ?? "de";

  const enabled = s.enabledLanguages
    ? s.enabledLanguages.split(",").map((l) => l.trim()).filter(Boolean)
    : ["de", "en", "fr", "ar"];

  const langs = ALL_LANGS.filter((l) => enabled.includes(l.code));
  if (langs.length <= 1) return null;

  return (
    <div className="flex items-center gap-1 text-sm font-medium">
      {langs.map((lang, idx) => (
        <span key={lang.code} className="flex items-center">
          <button
            onClick={() => i18n.changeLanguage(lang.code)}
            className={`px-1 transition-colors ${
              current === lang.code
                ? "text-amber-600 font-semibold"
                : "text-gray-500 hover:text-amber-600"
            }`}
            aria-label={lang.label}
          >
            {lang.label}
          </button>
          {idx < langs.length - 1 && (
            <span className="text-gray-300 select-none">|</span>
          )}
        </span>
      ))}
    </div>
  );
};

export default LanguageSwitcher;
