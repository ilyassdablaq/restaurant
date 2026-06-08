// Visibility, variant and copy-resolution helpers for AboutSection — kept in a
// separate module so the component file only exports a component.

// Stats are shown unless explicitly disabled.
export const aboutStatsVisible = (v: string | undefined): boolean => v !== "false";

// The café template swaps in a different feature set.
export const isCafeTemplate = (template: string | undefined): boolean => template === "cafe";

// Copy resolution priority: DB translation → settings → i18n default.
export const resolveAboutCopy = (dbTranslation: string, setting: string | undefined, i18nDefault: string): string =>
  dbTranslation || setting || i18nDefault;
