// Pure colour helper, menu types and demo data for BazaarLayout — kept in a
// separate module so the component file only exports a component.
import { defaultMenuData, type MenuTag, type MenuVariant } from "@/config/restaurant";

export function useBazaarColors(bgHex: string, accentHex: string) {
  const bg = bgHex || "#1a0e00";
  const accent = accentHex || "#c9843a";
  const dark = bg === "#1a0e00" || parseInt(bg.replace("#", "").slice(0, 2), 16) < 80;
  return {
    bg,
    accent,
    text:      dark ? "#f5e6c8"             : "#1a0e00",
    textMuted: dark ? "rgba(245,230,200,.6)" : "rgba(26,14,0,.55)",
    textFaint: dark ? "rgba(245,230,200,.3)" : "rgba(26,14,0,.3)",
    border:    dark ? "rgba(201,132,58,.18)" : "rgba(201,132,58,.25)",
    cardBg:    dark ? "rgba(255,255,255,.04)": "#fff8f0",
    sectionAlt:dark ? "#0f0800"             : "#fff0db",
    footerBg:  "#0f0800",
    gold:      "#c9843a",
  };
}

export type MenuItem = { name: string; description: string; price: string; tags?: MenuTag[]; image_url?: string; variants?: MenuVariant[] };
export type MenuCategory = { id: string; label: string; items: MenuItem[] };

// Demo menu with placeholder food images
const DEMO_FOOD_IMAGES = [
  // Mezze & Arabische Vorspeisen
  "https://images.unsplash.com/photo-1542528180-1c2803fa048c?w=400&q=70&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&q=70&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&q=70&auto=format&fit=crop",
  // Tajine & Grill
  "https://images.unsplash.com/photo-1547592180-85f173990554?w=400&q=70&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1574484284002-952d92456975?w=400&q=70&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&q=70&auto=format&fit=crop",
  // Desserts & Getränke
  "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400&q=70&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=70&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&q=70&auto=format&fit=crop",
];

export const DEMO_MENU: MenuCategory[] = defaultMenuData.slice(0, 3).map((cat, ci) => ({
  id: cat.id, label: cat.label,
  items: cat.items.slice(0, 6).map((item, ii) => ({
    ...item,
    image_url: DEMO_FOOD_IMAGES[(ci * 3 + ii) % DEMO_FOOD_IMAGES.length],
  })),
}));
