// Tag-visibility + active-category resolution for MenuSection — kept in a
// separate module so the component file only exports a component.
import { ALL_MENU_TAGS, type MenuTag } from "@/config/restaurant";

// visibleTags is a persisted JSON array; an empty/invalid value means "show all
// tags".
export function resolveVisibleTags(visibleTags: string | undefined): Set<MenuTag> {
  try {
    const p = JSON.parse(visibleTags || "[]");
    return new Set(Array.isArray(p) && p.length > 0 ? (p as MenuTag[]) : ALL_MENU_TAGS.map((td) => td.key));
  } catch {
    return new Set(ALL_MENU_TAGS.map((td) => td.key));
  }
}

// The active category resolves to the matching id, or the first as a fallback.
export function resolveActiveCategory<T extends { id: string }>(menuData: T[], active: string): T | undefined {
  return menuData.find((c) => c.id === active) ?? menuData[0];
}
