import { useState, useEffect, useContext } from "react";
import { motion, useInView } from "framer-motion";
import { useEffectiveDarkBg } from "@/hooks/useEffectiveDarkBg";
import { Leaf, Vegan, Flame, UtensilsCrossed, Coffee, Snowflake, Coffee as CoffeeHot, Wheat, Droplets, Heart, Sparkles } from "lucide-react";
import { CoffeeBeans } from "@/components/CoffeeBeans";
import { useTranslation } from "react-i18next";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { defaultMenuData, defaultCafeMenuData, type MenuTag, type MenuVariant } from "@/config/restaurant";
import { parseVariants } from "@/lib/menuVariants";
import { useTranslations, getTranslation, type SupportedLang } from "@/hooks/useTranslations";
import { useRestaurantSettings, DemoModeContext } from "@/hooks/useRestaurantSettings";
import { resolveTenantId } from "@/hooks/useTenant";
import { resolveVisibleTags, resolveActiveCategory, resolveLegendTags } from "./MenuSection.logic";

type MenuItem = {
  name: string;
  description: string;
  price: string;
  tags?: MenuTag[];
  variants?: MenuVariant[];
};

type MenuCategory = {
  id: string;
  label: string;
  items: MenuItem[];
};

async function fetchMenuFromSupabase(restaurantId: string | null): Promise<MenuCategory[] | null> {
  if (!hasSupabaseConfig || !supabase || !restaurantId) return null;

  const { data: categories, error: catErr } = await supabase
    .from("menu_categories")
    .select("id, label, sort_order")
    .eq("restaurant_id", restaurantId)
    .order("sort_order", { ascending: true });

  if (catErr || !categories?.length) return null;

  const { data: items, error: itemErr } = await supabase
    .from("menu_items")
    .select("category_id, name, description, price, tags, variants, sort_order")
    .eq("restaurant_id", restaurantId)
    .eq("active", true)
    .order("sort_order", { ascending: true });

  if (itemErr || !items) return null;

  const VALID_TAGS = new Set<MenuTag>(["v", "vg", "spicy"]);
  return categories.map((cat) => ({
    id: cat.id,
    label: cat.label,
    items: items
      .filter((item) => item.category_id === cat.id)
      .map((item) => ({
        name: item.name,
        description: item.description,
        price: item.price,
        tags: item.tags?.filter((tag): tag is MenuTag => VALID_TAGS.has(tag as MenuTag)),
        variants: parseVariants(item.variants),
      })),
  }));
}

const MenuSection = ({ currency = "€" }: { currency?: string }) => {
  const { t, i18n } = useTranslation();
  const s = useRestaurantSettings();
  const demoMode = useContext(DemoModeContext);
  const { menuSectionTitle, menuEyebrow, template } = s;
  const isCafe = template === "cafe";
  const [menuData, setMenuData] = useState<MenuCategory[]>([]);
  const [active, setActive] = useState("");
  const { ref, dark: measuredDark } = useEffectiveDarkBg(`${s.bgColor}|${s.menuBgColor}`);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  // No custom text colour + a measured dark background → scope light text so the
  // section's text-foreground/-muted-foreground children stay readable on dark
  // templates (Café renders the menu straight on the dark page).
  const autoLight = measuredDark && !s.menuTextColor;
  const { translations } = useTranslations();
  const lang = i18n.language.split("-")[0] as SupportedLang;

  const tagIcons: Record<MenuTag, { icon: React.ElementType; label: string; color: string }> = {
    v:            { icon: Leaf,      label: t("menu.tag_v",            { defaultValue: "Vegetarisch" }), color: "text-accent" },
    vg:           { icon: Vegan,     label: t("menu.tag_vg",           { defaultValue: "Vegan" }),       color: "text-accent" },
    halal:        { icon: Droplets,  label: t("menu.tag_halal",        { defaultValue: "Halal" }),       color: "text-accent" },
    gluten_free:  { icon: Wheat,     label: t("menu.tag_gluten_free",  { defaultValue: "Glutenfrei" }), color: "text-amber-600" },
    lactose_free: { icon: Droplets,  label: t("menu.tag_lactose_free", { defaultValue: "Laktosefrei" }),color: "text-blue-500" },
    sugar_free:   { icon: Sparkles,  label: t("menu.tag_sugar_free",   { defaultValue: "Zuckerfrei" }), color: "text-pink-500" },
    spicy:        { icon: Flame,     label: t("menu.tag_spicy",        { defaultValue: "Scharf" }),      color: "text-terracotta" },
    hot:          { icon: CoffeeHot, label: t("menu.tag_hot",          { defaultValue: "Heiß" }),        color: "text-orange-500" },
    cold:         { icon: Snowflake, label: t("menu.tag_cold",         { defaultValue: "Kalt" }),        color: "text-sky-500" },
    iced:         { icon: Snowflake, label: t("menu.tag_iced",         { defaultValue: "Eiskalt" }),     color: "text-sky-400" },
    new:          { icon: Sparkles,  label: t("menu.tag_new",          { defaultValue: "Neu" }),          color: "text-accent" },
    popular:      { icon: Heart,     label: t("menu.tag_popular",      { defaultValue: "Beliebt" }),     color: "text-rose-500" },
  };

  const visibleTagKeys: Set<MenuTag> = resolveVisibleTags(s.visibleTags);

  useEffect(() => {
    setMenuData([]);
    setActive("");
  }, [template]);

  useEffect(() => {
    if (demoMode) {
      const fallback = isCafe ? defaultCafeMenuData : defaultMenuData;
      setMenuData(fallback as MenuCategory[]);
      setActive(fallback[0]?.id ?? "");
      return;
    }
    resolveTenantId().then(fetchMenuFromSupabase).then((data) => {
      if (data && data.length > 0) {
        setMenuData(data);
        setActive(data[0].id);
      }
    });
  }, [demoMode, isCafe]);

  const activeCategory = resolveActiveCategory(menuData, active);
  // Legend covers the whole menu, not just the open category — the icons stay
  // explained while switching between categories.
  const legendTags = resolveLegendTags(menuData, visibleTagKeys);

  return (
    <section id="menu" className="section-padding relative overflow-hidden" data-custom-text={(s.menuTextColor || autoLight) ? "1" : undefined} style={{ ...(s.menuBgColor ? { backgroundColor: s.menuBgColor } : {}), ...(s.menuTextColor ? { color: s.menuTextColor } : autoLight ? { color: "#f5f0e8" } : {}) }} ref={ref}>
      {isCafe && (
        <CoffeeBeans className="absolute top-0 right-0 w-64 h-64 text-accent" count={5} size={20} opacity={0.12} />
      )}
      <div className="container mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-12"
        >
          {(menuEyebrow || t("menu.eyebrow")) && (
            <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">
              {menuEyebrow || t("menu.eyebrow")}
            </p>
          )}
          <div className="ornament-divider"><span className="ornament-symbol">✦</span></div>
          <div className="section-accent-bar" />
          <h2 className="font-serif text-3xl md:text-5xl font-bold text-foreground">
            {menuSectionTitle || t("menu.title")}
          </h2>
        </motion.div>

        {menuData.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="flex flex-col items-center justify-center py-20 gap-4 text-muted-foreground/50"
          >
            {isCafe
              ? <Coffee size={40} className="text-accent/20" />
              : <UtensilsCrossed size={40} className="text-accent/20" />}
            <p className="text-sm">
              {isCafe ? "Noch keine Getränkekarte – im Admin-Dashboard hinzufügen." : "Noch keine Speisekarte – im Admin-Dashboard hinzufügen."}
            </p>
          </motion.div>
        ) : (
          <>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="flex justify-center gap-2 sm:gap-4 mb-12 flex-wrap"
            >
              {menuData.map((cat) => {
                const catLabel = getTranslation(translations, "menu_category", cat.id, "label", lang) || cat.label;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActive(cat.id)}
                    className={`btn-template px-4 sm:px-6 py-2.5 text-sm font-medium tracking-wide uppercase rounded-sm transition-all duration-300 ${
                      active === cat.id
                        ? "bg-accent text-accent-foreground"
                        : "bg-transparent text-muted-foreground hover:text-foreground border border-border"
                    }`}
                  >
                    {catLabel}
                  </button>
                );
              })}
            </motion.div>

            <motion.div
              key={active}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="max-w-3xl mx-auto"
            >
              {activeCategory?.items.map((item, i) => {
                const itemId = `${active}:${item.name}`;
                const itemName = getTranslation(translations, "menu_item", itemId, "name", lang) || item.name;
                const itemDesc = getTranslation(translations, "menu_item", itemId, "description", lang) || item.description;
                return (
                  <div
                    key={item.name}
                    className="menu-item-hover flex items-start justify-between py-5 px-4 border-b border-border/50 rounded-sm"
                    style={{ animationDelay: `${i * 50}ms` }}
                  >
                    <div className="flex-1 pr-4">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-serif text-lg font-semibold text-foreground">{itemName}</h3>
                        {item.tags?.filter(tag => visibleTagKeys.has(tag)).map((tag) => {
                          const tg = tagIcons[tag];
                          if (!tg) return null;
                          return (
                            <span key={tag} title={tg.label}>
                              <tg.icon size={14} className={tg.color} />
                            </span>
                          );
                        })}
                      </div>
                      <p className="text-muted-foreground text-sm font-light">{itemDesc}</p>
                    </div>
                    {item.variants && item.variants.length > 0 ? (
                      <div className="flex flex-col items-end gap-0.5">
                        {item.variants.map((v) => (
                          <span key={v.label} className="flex items-baseline gap-2 whitespace-nowrap">
                            <span className="text-muted-foreground text-xs font-light uppercase tracking-wide">{v.label}</span>
                            <span className="font-serif text-base font-semibold text-accent">{v.price} {currency}</span>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="font-serif text-lg font-semibold text-accent whitespace-nowrap">{item.price} {currency}</span>
                    )}
                  </div>
                );
              })}
            </motion.div>
          </>
        )}

        {legendTags.length > 0 && (
          <div className="flex justify-center gap-6 mt-8 text-xs text-muted-foreground">
            {legendTags.map((tag) => {
              const tg = tagIcons[tag];
              return (
                <span key={tag} className="flex items-center gap-1">
                  <tg.icon size={12} className={tg.color} /> {tg.label}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default MenuSection;
