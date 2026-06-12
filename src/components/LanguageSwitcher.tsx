import { useTranslation } from "react-i18next";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { resolveEnabledLangs } from "./LanguageSwitcher.logic";

const LanguageSwitcher = ({ variant = "inline" }: { variant?: "inline" | "dropdown" }) => {
  const { i18n } = useTranslation();
  const s = useRestaurantSettings();
  const current = i18n.language?.slice(0, 2) ?? "de";

  const langs = resolveEnabledLangs(s.enabledLanguages);
  if (langs.length <= 1) return null;

  // Dropdown: single compact select on every viewport (used in the SaaS
  // admin topbar). The default "inline" keeps the original pill row.
  if (variant === "dropdown") {
    return (
      <select
        className="h-8 cursor-pointer rounded-md border border-border bg-white px-2 text-xs font-medium text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
        value={current}
        onChange={(e) => i18n.changeLanguage(e.target.value)}
        aria-label="Sprache wählen"
      >
        {langs.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.name}
          </option>
        ))}
      </select>
    );
  }

  return (
    <>
      {/* Mobile: compact select dropdown */}
      <select
        className="sm:hidden rounded-sm border border-border bg-background px-2 py-1.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent cursor-pointer"
        value={current}
        onChange={(e) => i18n.changeLanguage(e.target.value)}
        aria-label="Sprache wählen"
      >
        {langs.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.name}
          </option>
        ))}
      </select>

      {/* Desktop: pill buttons */}
      <div className="hidden sm:flex items-center gap-1 text-sm font-medium">
        {langs.map((lang, idx) => (
          <span key={lang.code} className="flex items-center">
            <button
              onClick={() => i18n.changeLanguage(lang.code)}
              className={`px-1 transition-colors ${
                current === lang.code
                  ? "text-amber-600 font-semibold"
                  : "text-gray-500 hover:text-amber-600"
              }`}
              aria-label={lang.name}
            >
              {lang.label}
            </button>
            {idx < langs.length - 1 && (
              <span className="text-gray-300 select-none">|</span>
            )}
          </span>
        ))}
      </div>
    </>
  );
};

export default LanguageSwitcher;
