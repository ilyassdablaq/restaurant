// Template resolution for Index — kept in a separate module so the page file
// only exports a component.

export const KNOWN_TEMPLATES = ["cafe", "elegant", "modern", "bazaar", "asia", "pizza", "doener"];

// In demo mode a ?template= query param overrides the stored setting.
export function resolveEffectiveTemplate(demo: boolean, paramTemplate: string | null, settingTemplate: string): string {
  return (demo && paramTemplate) || settingTemplate;
}

// Map a template key to a known layout, defaulting to "restaurant".
export function templateLayoutKey(template: string): string {
  return KNOWN_TEMPLATES.includes(template) ? template : "restaurant";
}
