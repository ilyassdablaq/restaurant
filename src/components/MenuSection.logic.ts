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

// Tags for the legend below the menu: only the ones dishes actually carry, and
// only those the restaurant chose to show. The legend used to be a hardcoded
// Vegetarisch/Vegan/Scharf row that appeared even when no dish had those tags —
// and even on an empty menu. Ordered by ALL_MENU_TAGS so the row stays stable
// regardless of the order dishes happen to be in.
export function resolveLegendTags(
  menuData: { items: { tags?: MenuTag[] }[] }[],
  visibleTags: Set<MenuTag>,
): MenuTag[] {
  const used = new Set<MenuTag>();
  for (const cat of menuData) {
    for (const item of cat.items) {
      for (const tag of item.tags ?? []) {
        if (visibleTags.has(tag)) used.add(tag);
      }
    }
  }
  return ALL_MENU_TAGS.map((td) => td.key).filter((key) => used.has(key));
}
