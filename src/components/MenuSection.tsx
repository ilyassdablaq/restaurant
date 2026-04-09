import { useState, useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Leaf, Vegan, Flame } from "lucide-react";

type MenuItem = {
  name: string;
  desc: string;
  price: string;
  tags?: ("v" | "vg" | "spicy")[];
};

type MenuCategory = {
  id: string;
  label: string;
  items: MenuItem[];
};

const menuData: MenuCategory[] = [
  {
    id: "pizza",
    label: "Pizza",
    items: [
      { name: "Margherita", desc: "Tomatensauce, Mozzarella, frisches Basilikum", price: "9,90", tags: ["v"] },
      { name: "Diavola", desc: "Scharfe Salami, Peperoni, Mozzarella, Tomatensauce", price: "12,50", tags: ["spicy"] },
      { name: "Quattro Formaggi", desc: "Mozzarella, Gorgonzola, Parmesan, Taleggio", price: "13,90", tags: ["v"] },
      { name: "Prosciutto e Rucola", desc: "Parmaschinken, Rucola, Parmesan, Tomatensauce", price: "14,50" },
      { name: "Verdure", desc: "Gegrilltes Gemüse, Mozzarella, Olivenöl, Kräuter", price: "12,90", tags: ["v", "vg"] },
      { name: "Tonno", desc: "Thunfisch, rote Zwiebeln, Kapern, Mozzarella", price: "13,50" },
    ],
  },
  {
    id: "pasta",
    label: "Pasta",
    items: [
      { name: "Spaghetti Carbonara", desc: "Pancetta, Eigelb, Pecorino, schwarzer Pfeffer", price: "13,90" },
      { name: "Tagliatelle al Ragù", desc: "Hausgemachte Tagliatelle, Bolognese-Ragù, Parmesan", price: "14,50" },
      { name: "Penne all'Arrabbiata", desc: "Scharfe Tomatensauce, Knoblauch, Peperoncino", price: "11,90", tags: ["v", "spicy"] },
      { name: "Risotto ai Funghi", desc: "Steinpilze, Parmesan, Weißwein, frische Kräuter", price: "15,90", tags: ["v"] },
      { name: "Linguine ai Frutti di Mare", desc: "Meeresfrüchte, Kirschtomaten, Weißwein, Petersilie", price: "17,90" },
      { name: "Gnocchi al Pesto", desc: "Hausgemachte Gnocchi, Basilikum-Pesto, Pinienkerne", price: "13,50", tags: ["v"] },
    ],
  },
  {
    id: "insalate",
    label: "Insalate & Antipasti",
    items: [
      { name: "Insalata Caprese", desc: "Büffelmozzarella, Tomaten, Basilikum, Olivenöl", price: "10,90", tags: ["v"] },
      { name: "Bruschetta Classica", desc: "Geröstetes Brot, Tomaten, Knoblauch, Basilikum", price: "7,90", tags: ["v", "vg"] },
      { name: "Carpaccio di Manzo", desc: "Hauchdünnes Rinderfilet, Rucola, Parmesan, Zitrone", price: "14,50" },
      { name: "Antipasto Misto", desc: "Gemischte Vorspeisen: Prosciutto, Mozzarella, Oliven, Bruschetta", price: "16,90" },
      { name: "Insalata Cesare", desc: "Romana, Hähnchen, Croutons, Parmesan, Caesar-Dressing", price: "12,90" },
    ],
  },
  {
    id: "bevande",
    label: "Bevande",
    items: [
      { name: "Aperol Spritz", desc: "Aperol, Prosecco, Soda, Orange", price: "8,50" },
      { name: "Hauswein Rot / Weiß", desc: "Italienischer Hauswein, 0.2l", price: "5,50" },
      { name: "Birra Moretti", desc: "Italienisches Lagerbier vom Fass, 0.3l", price: "4,50" },
      { name: "Espresso", desc: "Doppelt gerösteter italienischer Espresso", price: "2,50" },
      { name: "Limonata della Casa", desc: "Hausgemachte Limonade mit frischen Zitronen", price: "4,90", tags: ["v", "vg"] },
    ],
  },
];

const tagIcons = {
  v: { icon: Leaf, label: "Vegetarisch", color: "text-accent" },
  vg: { icon: Vegan, label: "Vegan", color: "text-accent" },
  spicy: { icon: Flame, label: "Scharf", color: "text-terracotta" },
};

const MenuSection = () => {
  const [active, setActive] = useState("pizza");
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const activeCategory = menuData.find((c) => c.id === active)!;

  return (
    <section id="menu" className="section-padding bg-secondary/30" ref={ref}>
      <div className="container mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-12"
        >
          <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">La Nostra Cucina</p>
          <h2 className="font-serif text-3xl md:text-5xl font-bold text-foreground">Speisekarte</h2>
        </motion.div>

        {/* Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="flex justify-center gap-2 sm:gap-4 mb-12 flex-wrap"
        >
          {menuData.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActive(cat.id)}
              className={`px-4 sm:px-6 py-2.5 text-sm font-medium tracking-wide uppercase rounded-sm transition-all duration-300 ${
                active === cat.id
                  ? "bg-accent text-accent-foreground"
                  : "bg-transparent text-muted-foreground hover:text-foreground border border-border"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </motion.div>

        {/* Menu items */}
        <motion.div
          key={active}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="max-w-3xl mx-auto"
        >
          {activeCategory.items.map((item, i) => (
            <div
              key={item.name}
              className="menu-item-hover flex items-start justify-between py-5 px-4 border-b border-border/50 rounded-sm"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className="flex-1 pr-4">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-serif text-lg font-semibold text-foreground">{item.name}</h3>
                  {item.tags?.map((tag) => {
                    const t = tagIcons[tag];
                    return (
                      <span key={tag} title={t.label}>
                        <t.icon size={14} className={t.color} />
                      </span>
                    );
                  })}
                </div>
                <p className="text-muted-foreground text-sm font-light">{item.desc}</p>
              </div>
              <span className="font-serif text-lg font-semibold text-accent whitespace-nowrap">{item.price} €</span>
            </div>
          ))}
        </motion.div>

        {/* Legend */}
        <div className="flex justify-center gap-6 mt-8 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Leaf size={12} className="text-accent" /> Vegetarisch</span>
          <span className="flex items-center gap-1"><Vegan size={12} className="text-accent" /> Vegan</span>
          <span className="flex items-center gap-1"><Flame size={12} className="text-terracotta" /> Scharf</span>
        </div>
      </div>
    </section>
  );
};

export default MenuSection;
