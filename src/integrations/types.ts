// Public barrel for Supabase integration types.
//
// The generated Database type and its helpers live in ./types.generated.ts
// and are refreshed via `npm run gen:types`. Keep custom aliases and
// re-exports in THIS file — types.generated.ts is overwritten on every
// regeneration and hand-edits there will be lost.

export type {
  Database,
  Json,
  Tables,
  TablesInsert,
  TablesUpdate,
  Enums,
  CompositeTypes,
} from "./types.generated";

export { Constants } from "./types.generated";

import type { Tables } from "./types.generated";

// Legacy aliases — older modules import these names directly.
export type MenuItemRow = Tables<"menu_items">;
export type MenuCategoryRow = Tables<"menu_categories">;

// Surface RestaurantSettings on the barrel so consumers (e.g. integration
// tests) can import all shared types from "@/integrations/types".
export type { RestaurantSettings } from "@/hooks/useRestaurantSettings";
