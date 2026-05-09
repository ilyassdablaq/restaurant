import { useState, useRef, useEffect } from "react";
import { motion, useInView } from "framer-motion";
import { Leaf, Vegan, Flame } from "lucide-react";
import { useTranslation } from "react-i18next";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { arabicDefaultMenuData } from "@/config/arabicRestaurant";
import type { MenuCategoryConfig, MenuTag } from "@/config/restaurant";
import { useTranslations, getTranslation, type SupportedLang } from "@/hooks/useTranslations";

type MenuItem = { name: string; description: string; price: string; tags?: MenuTag[] };
type MenuCategory = { id: string; label: string; items: MenuItem[] };

async function fetchMenuFromSupabase(): Promise<MenuCategory[] | null> {
  if (!hasSupabaseConfig || !supabase) return null;
  const { data: categories, error: catErr } = await (supabase as any)
    .from("menu_categories")
    .select("id, label, sort_order")
    .order("sort_order", { ascending: true });
  if (catErr || !categories?.length) return null;
  const { data: items, error: itemErr } = await (supabase as any)
    .from("menu_items")
    .select("category_id, name, description, price, tags, sort_order")
    .eq("active", true)
    .order("sort_order", { ascending: true });
  if (itemErr) return null;
  return (categories as any[]).map((cat) => ({
    id: cat.id,
    label: cat.label,
    items: (items as any[])
      .filter((item) => item.category_id === cat.id)
      .map((item) => ({ name: item.name, description: item.description, price: item.price, tags: item.tags ?? undefined })),
  }));
}

const ArabicMenuSection = ({ currency = "€" }: { currency?: string }) => {
  const { t, i18n } = useTranslation();
  const [menuData, setMenuData] = useState<MenuCategoryConfig[]>(arabicDefaultMenuData);
  const [active, setActive] = useState(arabicDefaultMenuData[0].id);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const { translations } = useTranslations();
  const lang = i18n.language.split("-")[0] as SupportedLang;

  const tagIcons = {
    v:     { icon: Leaf,  label: t("menu.vegetarian"), color: "var(--ar-emerald)" },
    vg:    { icon: Vegan, label: t("menu.vegan"),       color: "var(--ar-emerald)" },
    spicy: { icon: Flame, label: t("menu.spicy"),       color: "#c0392b" },
  };

  useEffect(() => {
    fetchMenuFromSupabase().then((data) => {
      if (data && data.length > 0) {
        setMenuData(data);
        setActive(data[0].id);
      }
    });
  }, []);

  const activeCategory = menuData.find((c) => c.id === active) ?? menuData[0];

  return (
    <section id="menu" className="ar-section ar-bg-sand" ref={ref}>
      <div className="container mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-12"
        >
          <p className="ar-eyebrow mb-3">{t("menu.eyebrow")}</p>
          <div className="ar-ornament mb-5">
            <span style={{ color: "var(--ar-gold)" }}>✦</span>
          </div>
          <h2
            className="font-['Abril_Fatface'] text-3xl md:text-5xl"
            style={{ color: "var(--ar-dark)" }}
          >
            {t("menu.title")}
          </h2>
        </motion.div>

        {/* Category tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="flex justify-center gap-2 sm:gap-3 mb-12 flex-wrap"
        >
          {menuData.map((cat) => {
            const catLabel = getTranslation(translations, "menu_category", cat.id, "label", lang) || cat.label;
            const isActive = active === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActive(cat.id)}
                className="px-5 py-2.5 text-xs font-semibold tracking-[0.15em] uppercase rounded transition-all duration-300"
                style={{
                  fontFamily: "Cabin, system-ui, sans-serif",
                  background: isActive ? "var(--ar-emerald)" : "transparent",
                  color: isActive ? "var(--ar-cream)" : "var(--ar-muted)",
                  border: isActive ? "1px solid var(--ar-emerald)" : "1px solid rgba(201,168,76,0.3)",
                }}
                onMouseEnter={(e) => { if (!isActive) (e.currentTarget.style.borderColor = "rgba(201,168,76,0.7)"); }}
                onMouseLeave={(e) => { if (!isActive) (e.currentTarget.style.borderColor = "rgba(201,168,76,0.3)"); }}
              >
                {catLabel}
              </button>
            );
          })}
        </motion.div>

        {/* Menu items */}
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
                className="ar-menu-item flex items-start justify-between py-5 px-4"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="flex-1 pr-4">
                  <div className="flex items-center gap-2 mb-1">
                    <h3
                      className="font-['Abril_Fatface'] text-lg"
                      style={{ color: "var(--ar-dark)" }}
                    >
                      {itemName}
                    </h3>
                    {item.tags?.map((tag) => {
                      const tg = tagIcons[tag];
                      if (!tg) return null;
                      return (
                        <span key={tag} title={tg.label}>
                          <tg.icon size={13} style={{ color: tg.color }} />
                        </span>
                      );
                    })}
                  </div>
                  <p className="text-sm font-light" style={{ color: "var(--ar-muted)", fontFamily: "Cabin, system-ui, sans-serif" }}>
                    {itemDesc}
                  </p>
                </div>
                <span
                  className="font-['Abril_Fatface'] text-lg whitespace-nowrap"
                  style={{ color: "var(--ar-gold-dark)" }}
                >
                  {item.price} {currency}
                </span>
              </div>
            );
          })}
        </motion.div>

        {/* Legend */}
        <div className="flex justify-center gap-6 mt-8 text-xs" style={{ color: "var(--ar-muted)", fontFamily: "Cabin, system-ui, sans-serif" }}>
          <span className="flex items-center gap-1"><Leaf size={12} style={{ color: "var(--ar-emerald)" }} /> {t("menu.vegetarian")}</span>
          <span className="flex items-center gap-1"><Vegan size={12} style={{ color: "var(--ar-emerald)" }} /> {t("menu.vegan")}</span>
          <span className="flex items-center gap-1"><Flame size={12} style={{ color: "#c0392b" }} /> {t("menu.spicy")}</span>
        </div>
      </div>
    </section>
  );
};

export default ArabicMenuSection;
