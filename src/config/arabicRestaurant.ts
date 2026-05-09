import type { MenuCategoryConfig } from "./restaurant";

export const arabicDefaultMenuData: MenuCategoryConfig[] = [
  {
    id: "mezze",
    label: "Mezze & Vorspeisen",
    items: [
      { name: "Hummus bi Tahini",    description: "Cremige Kichererbsenpaste mit Tahini, Zitrone und Olivenöl",        price: "7,90",  tags: ["v", "vg"] },
      { name: "Mutabbal",            description: "Geräuchertes Auberginenpüree mit Granatapfelkernen",                 price: "8,50",  tags: ["v", "vg"] },
      { name: "Fattoush",            description: "Frischer Salat mit gerösteten Fladenbrotchips und Sumach-Dressing", price: "9,90",  tags: ["v", "vg"] },
      { name: "Kibbeh Maklieh",      description: "Frittierte Bulgur-Hackfleisch-Bällchen mit Pinienkernen",           price: "11,50" },
      { name: "Sambousek",           description: "Knusprige Teigtaschen gefüllt mit Käse oder Hackfleisch",           price: "9,90" },
      { name: "Mezze-Teller",        description: "Auswahl: Hummus, Mutabbal, Fattoush, Oliven, Fladenbrot",           price: "18,90", tags: ["v"] },
    ],
  },
  {
    id: "hauptgerichte",
    label: "Hauptgerichte",
    items: [
      { name: "Kabsa",              description: "Traditioneller Reisteig mit Lamm, Gewürzen und Rosinen",             price: "21,90" },
      { name: "Maqluba",            description: "\"Auf den Kopf gestelltes\" Gericht: Reis, Aubergine, Lamm",         price: "19,90" },
      { name: "Mansaf",             description: "Lamm in Jameed-Sauce auf Reis mit gerösteten Mandeln",               price: "24,90" },
      { name: "Grilled Shawarma",   description: "Langsam gegarter Hähnchen-Shawarma mit Knoblauchsauce",             price: "17,50" },
      { name: "Mujaddara",          description: "Linsen und Reis mit karamellisierten Zwiebeln (vegan)",              price: "14,90", tags: ["v", "vg"] },
      { name: "Kofta bi Tahini",    description: "Lammhackbällchen in Tahini-Sauce mit Kiefernkernen",                 price: "18,90", tags: ["spicy"] },
    ],
  },
  {
    id: "grill",
    label: "Grill & Fleisch",
    items: [
      { name: "Lammkoteletts",      description: "Zarte Lammkoteletts mariniert mit Ras el Hanout, Minze",            price: "26,90" },
      { name: "Gemischter Grill",   description: "Kofta, Hähnchen, Lammspieß mit Saffran-Reis",                       price: "28,90" },
      { name: "Hähnchen Meshwi",    description: "Ganzes Hähnchen mariniert mit Knoblauch, Zitrone, Kräutern",        price: "22,90" },
      { name: "Kebab Halabi",       description: "Lammhack-Kebab nach Art von Aleppo, Granatapfel-Melasse",           price: "19,90", tags: ["spicy"] },
    ],
  },
  {
    id: "desserts",
    label: "Desserts & Tee",
    items: [
      { name: "Kunafa",             description: "Kadaif-Teig mit Frischkäse und Rosenwassersirup",                   price: "8,90",  tags: ["v"] },
      { name: "Baklava-Auswahl",    description: "Fünf Stück gemischte Baklava mit Pistazien und Walnüssen",          price: "9,50",  tags: ["v"] },
      { name: "Umm Ali",            description: "Warmer Blätterteig-Pudding mit Pistazien und Sahne",                price: "8,50",  tags: ["v"] },
      { name: "Arabischer Mokka",   description: "Traditioneller Kaffee mit Kardamom und Datteln",                    price: "4,90",  tags: ["v", "vg"] },
      { name: "Minztee",            description: "Frischer marokkanischer Minztee, 2 Gläser",                         price: "5,50",  tags: ["v", "vg"] },
    ],
  },
];
