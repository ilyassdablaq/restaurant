import { useTranslation } from "react-i18next";

const LANGS = [
  { code: "de", label: "DE" },
  { code: "en", label: "EN" },
  { code: "fr", label: "FR" },
  { code: "ar", label: "ع" },
];

const LanguageSwitcher = () => {
  const { i18n } = useTranslation();
  const current = i18n.language?.slice(0, 2) ?? "de";

  return (
    <div className="flex items-center gap-1 text-sm font-medium">
      {LANGS.map((lang, idx) => (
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
          {idx < LANGS.length - 1 && (
            <span className="text-gray-300 select-none">|</span>
          )}
        </span>
      ))}
    </div>
  );
};

export default LanguageSwitcher;
