// Language resolution for LanguageSwitcher — kept in a separate module so the
// component file only exports a component.

export const ALL_LANGS = [
  { code: "de", label: "DE", name: "Deutsch" },
  { code: "en", label: "EN", name: "English" },
  { code: "fr", label: "FR", name: "Français" },
  { code: "ar", label: "ع",  name: "العربية" },
  { code: "es", label: "ES", name: "Español" },
  { code: "it", label: "IT", name: "Italiano" },
];

// Parse the comma-separated enabledLanguages setting (default de/en/fr/ar) and
// intersect it with the supported languages, preserving ALL_LANGS' order.
export function resolveEnabledLangs(enabledLanguages?: string) {
  const enabled = enabledLanguages
    ? enabledLanguages.split(",").map((l) => l.trim()).filter(Boolean)
    : ["de", "en", "fr", "ar"];
  return ALL_LANGS.filter((l) => enabled.includes(l.code));
}
