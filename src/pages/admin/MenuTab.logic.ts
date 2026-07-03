// Empty-item factory + translation keys for MenuTab — kept in a separate module
// so the page file only exports a component.
import type { MenuItemRow } from "@/integrations/types";

// restaurant_id is added by saveItem from the current tenant; the form state
// itself only carries the user-editable fields.
export const emptyItem = (): Omit<MenuItemRow, "id" | "created_at" | "restaurant_id"> => ({
  category_id: "",
  name: "",
  description: "",
  price: "",
  tags: null,
  variants: null,
  image_url: null,
  sort_order: 0,
  active: true,
});

export const ITEM_TR_KEYS = ["name", "description"] as const;
