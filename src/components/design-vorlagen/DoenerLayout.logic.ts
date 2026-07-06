// Pure colour helper, menu types and demo data for DoenerLayout — kept in a
// separate module so the component file only exports a component.
import { type MenuTag, type MenuVariant } from "@/config/restaurant";

export function useDoenerColors(bgHex: string, accentHex: string) {
  const bg = bgHex || "#14100c";
  const flame = accentHex || "#e8590c";
  const dark = bg === "#14100c" || parseInt(bg.replace("#", "").slice(0, 2), 16) < 80;
  return {
    bg,
    flame,
    text:       dark ? "#f8ead8"               : "#1c130b",
    textMuted:  dark ? "rgba(248,234,216,.62)" : "rgba(28,19,11,.6)",
    textFaint:  dark ? "rgba(248,234,216,.32)" : "rgba(28,19,11,.32)",
    border:     dark ? "rgba(232,89,12,.22)"   : "rgba(232,89,12,.3)",
    cardBg:     dark ? "rgba(255,255,255,.045)": "#fff6ec",
    sectionAlt: dark ? "#0e0a07"               : "#fdeede",
    footerBg:   "#0e0a07",
  };
}

export type MenuItem = { name: string; description: string; price: string; tags?: MenuTag[]; image_url?: string; variants?: MenuVariant[] };
export type MenuCategory = { id: string; label: string; items: MenuItem[] };

// Demo menu with placeholder food images (Unsplash)
const IMG = {
  wrapPaper:  "https://images.unsplash.com/photo-1633321702518-7feccafb94d5?w=400&q=70&auto=format&fit=crop",
  wrapFries:  "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=400&q=70&auto=format&fit=crop",
  platter:    "https://images.unsplash.com/photo-1561651823-34feb02250e4?w=400&q=70&auto=format&fit=crop",
  skewers:    "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=400&q=70&auto=format&fit=crop",
  grill:      "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=70&auto=format&fit=crop",
  hummus:     "https://images.unsplash.com/photo-1697126248475-a537cc5cce28?w=400&q=70&auto=format&fit=crop",
  mezze:      "https://images.unsplash.com/photo-1767114915974-3481fa23cbb0?w=400&q=70&auto=format&fit=crop",
  falafel:    "https://images.unsplash.com/photo-1593001872095-7d5b3868fb1d?w=400&q=70&auto=format&fit=crop",
  baklava:    "https://images.unsplash.com/photo-1598110750624-207050c4f28c?w=400&q=70&auto=format&fit=crop",
  ayran:      "https://images.unsplash.com/photo-1555791902-2bd22de5cd9c?w=400&q=70&auto=format&fit=crop",
  tee:        "https://images.unsplash.com/photo-1613987108430-b4bb3863e595?w=400&q=70&auto=format&fit=crop",
  granatapfel:"https://images.unsplash.com/photo-1603028769333-009800f4e059?w=400&q=70&auto=format&fit=crop",
};

export const DEMO_MENU: MenuCategory[] = [
  {
    id: "doener",
    label: "Döner & Dürüm",
    items: [
      {
        name: "Döner Kebab", description: "Saftiges Kalbfleisch vom Drehspieß im frischen Fladenbrot — mit Salat, Tomaten, Zwiebeln & hausgemachter Soße",
        price: "8,00", tags: ["halal", "popular"], image_url: IMG.wrapPaper,
        variants: [{ label: "Klein", price: "6,50" }, { label: "Normal", price: "8,00" }, { label: "XXL", price: "10,50" }],
      },
      { name: "Dürüm Döner",         description: "Hauchdünnes Yufka-Brot, gefüllt mit Dönerfleisch, Salat und Kräutersoße — perfekt für unterwegs", price: "9,00",  tags: ["halal"], image_url: IMG.wrapFries },
      { name: "Hähnchen Döner",      description: "Zartes Hähnchenfleisch vom Spieß, mariniert in Paprika & Joghurt, dazu frisches Gemüse",           price: "7,50",  tags: ["halal"], image_url: IMG.wrapPaper },
      { name: "Döner Teller",        description: "Dönerfleisch satt auf Pommes oder Reis, mit Salat, Fladenbrot und zwei Soßen nach Wahl",           price: "12,50", tags: ["halal", "popular"], image_url: IMG.platter },
      { name: "Iskender Kebab",      description: "Dönerfleisch auf Fladenbrotwürfeln, mit heißer Tomatensoße, Joghurt und brauner Butter",           price: "14,00", tags: ["halal"], image_url: IMG.grill },
      { name: "Scharfer Döner",      description: "Für Mutige: extra Pul Biber, eingelegte Peperoni und unsere feurige Chilisoße",                    price: "8,50",  tags: ["halal", "spicy"], image_url: IMG.wrapFries },
    ],
  },
  {
    id: "shawarma",
    label: "Shawarma",
    items: [
      { name: "Shawarma Teller",     description: "Zartes Hähnchen-Shawarma mit Reis, Salat, Hummus und frischem Fladenbrot",                        price: "13,50", tags: ["halal", "popular"], image_url: IMG.platter },
      { name: "Shawarma Rolle",      description: "Im dünnen Saj-Brot gerollt, mit Knoblauchcreme, Pickles und Pommes — libanesische Art",           price: "8,50",  tags: ["halal"], image_url: IMG.wrapPaper },
      { name: "Shawarma Box",        description: "Shawarma-Streifen auf Pommes, überbacken mit Käse und Knoblauch-Chili-Soße",                      price: "9,50",  tags: ["halal", "spicy"], image_url: IMG.wrapFries },
      { name: "Adana Spieß",         description: "Würziger Hackfleischspieß vom Holzkohlegrill, mit Bulgur, gegrilltem Gemüse und Sumach-Zwiebeln", price: "14,50", tags: ["halal", "spicy"], image_url: IMG.skewers },
      { name: "Gemischte Grillplatte", description: "Adana, Hähnchenspieß und Dönerfleisch — für den großen Hunger oder zum Teilen",                 price: "19,90", tags: ["halal"], image_url: IMG.grill },
    ],
  },
  {
    id: "falafel",
    label: "Falafel & Veggie",
    items: [
      { name: "Falafel Dürüm",       description: "Knusprige Kichererbsenbällchen mit Hummus, Salat und Tahini-Soße im Yufka",                       price: "7,50",  tags: ["v", "vg", "popular"], image_url: IMG.falafel },
      { name: "Falafel Teller",      description: "Sechs Falafel auf Hummus-Bett, mit Tabouleh, Pickles und warmem Fladenbrot",                      price: "11,50", tags: ["v", "vg"], image_url: IMG.platter },
      { name: "Halloumi Dürüm",      description: "Gegrillter Halloumi-Käse mit frischem Gemüse und Minz-Joghurt-Soße",                              price: "8,50",  tags: ["v"], image_url: IMG.wrapPaper },
      { name: "Hummus mit Fladenbrot", description: "Cremiges Hummus mit Olivenöl, Sumach und frisch gebackenem Brot",                               price: "6,50",  tags: ["v", "vg"], image_url: IMG.hummus },
      { name: "Mezze-Teller",        description: "Hummus, Baba Ghanoush, Tabouleh, Falafel und Oliven — die ganze Vielfalt auf einem Teller",       price: "13,90", tags: ["v"], image_url: IMG.mezze },
    ],
  },
  {
    id: "beilagen",
    label: "Beilagen & Getränke",
    items: [
      { name: "Pommes Frites",       description: "Goldgelb und knusprig, mit Ketchup oder Mayo",                                                     price: "3,50",  tags: ["v", "vg"], image_url: IMG.wrapFries },
      { name: "Ayran",               description: "Erfrischendes türkisches Joghurtgetränk, hausgemacht",                                             price: "2,00",  tags: ["v", "cold"], image_url: IMG.ayran },
      { name: "Baklava",             description: "Süßes Blätterteiggebäck mit Pistazien und Sirup — hausgemacht nach Familienrezept",                price: "4,50",  tags: ["v", "popular"], image_url: IMG.baklava },
      { name: "Türkischer Tee",      description: "Schwarzer Çay im traditionellen Tulpenglas",                                                       price: "1,50",  tags: ["v", "vg", "hot"], image_url: IMG.tee },
      { name: "Frisch gepresster Granatapfelsaft", description: "Vitaminreich und säuerlich-frisch, direkt vor Ihren Augen gepresst",                 price: "4,00",  tags: ["v", "vg", "cold"], image_url: IMG.granatapfel },
    ],
  },
];
