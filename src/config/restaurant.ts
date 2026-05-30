// ============================================================
// RESTAURANT TEMPLATE CONFIG
// Alle restaurant-spezifischen Daten hier anpassen.
// ============================================================

export const restaurantConfig = {
  name: "Mein Restaurant",
  tagline: "La Dolce Vita",
  description: "Authentische italienische Küche",

  contact: {
    phone: "+49 000 000000",
    phoneDisplay: "+49 000 000000",
    email: "info@mein-restaurant.de",
    address: {
      street: "Musterstraße 1",
      city: "12345 Musterstadt",
    },
  },

  hours: [
    { day: "Montag",          time: "12:00 – 23:00" },
    { day: "Dienstag",        time: "Ruhetag" },
    { day: "Mittwoch – So",   time: "12:00 – 23:00" },
  ],

  social: {
    instagram: "https://instagram.com",
    facebook:  "https://facebook.com",
  },

  maps: {
    query: "Musterstraße+1,+12345+Musterstadt",
  },

  reservation: {
    timeSlots: [
      "12:00","12:30","13:00","13:30","14:00",
      "18:00","18:30","19:00","19:30","20:00","20:30","21:00","21:30",
    ],
    maxGuests: 8,
  },

  legal: {
    companyName: "Muster GmbH",
    geschaeftsfuehrer: "Max Mustermann",
    street: "Musterstraße 1",
    city: "12345 Musterstadt",
    phone: "+49 000 000000",
    email: "info@mein-restaurant.de",
    hrNummer: "HRB 00000",
    steuernummer: "000/0000/0000",
    ustId: "DE000000000",
  },

  admin: {
    title: "Restaurant Admin",
  },
};

// ─── Menü-Typen ──────────────────────────────────────────────

export type MenuTag =
  | "v"           // Vegetarisch
  | "vg"          // Vegan
  | "halal"       // Halal
  | "gluten_free" // Glutenfrei
  | "lactose_free"// Laktosefrei
  | "sugar_free"  // Zuckerfrei
  | "spicy"       // Scharf
  | "hot"         // Heiß
  | "cold"        // Kalt
  | "iced"        // Eiskalt
  | "new"         // Neu
  | "popular";    // Beliebt

export type MenuTagDef = {
  key: MenuTag;
  emoji: string;
  labelKey: string; // i18n-Schlüssel
};

export const ALL_MENU_TAGS: MenuTagDef[] = [
  { key: "v",            emoji: "🌿", labelKey: "menu.tag_v" },
  { key: "vg",           emoji: "🌱", labelKey: "menu.tag_vg" },
  { key: "halal",        emoji: "☪",  labelKey: "menu.tag_halal" },
  { key: "gluten_free",  emoji: "🌾", labelKey: "menu.tag_gluten_free" },
  { key: "lactose_free", emoji: "🥛", labelKey: "menu.tag_lactose_free" },
  { key: "sugar_free",   emoji: "🍬", labelKey: "menu.tag_sugar_free" },
  { key: "spicy",        emoji: "🌶", labelKey: "menu.tag_spicy" },
  { key: "hot",          emoji: "☕", labelKey: "menu.tag_hot" },
  { key: "cold",         emoji: "❄",  labelKey: "menu.tag_cold" },
  { key: "iced",         emoji: "🧊", labelKey: "menu.tag_iced" },
  { key: "new",          emoji: "✨", labelKey: "menu.tag_new" },
  { key: "popular",      emoji: "❤",  labelKey: "menu.tag_popular" },
];

export type MenuItemConfig = {
  name: string;
  description: string;
  price: string;
  tags?: MenuTag[];
};

export type MenuCategoryConfig = {
  id: string;
  label: string;
  items: MenuItemConfig[];
};

// Fallback-Menü (wird angezeigt, wenn Supabase nicht konfiguriert ist)
export const defaultMenuData: MenuCategoryConfig[] = [
  {
    id: "pizza",
    label: "Pizza",
    items: [
      { name: "Margherita",          description: "Tomatensauce, Mozzarella, frisches Basilikum",              price: "9,90",  tags: ["v"] },
      { name: "Diavola",             description: "Scharfe Salami, Peperoni, Mozzarella, Tomatensauce",        price: "12,50", tags: ["spicy"] },
      { name: "Quattro Formaggi",    description: "Mozzarella, Gorgonzola, Parmesan, Taleggio",                price: "13,90", tags: ["v"] },
      { name: "Prosciutto e Rucola", description: "Parmaschinken, Rucola, Parmesan, Tomatensauce",             price: "14,50" },
      { name: "Verdure",             description: "Gegrilltes Gemüse, Mozzarella, Olivenöl, Kräuter",          price: "12,90", tags: ["v", "vg"] },
      { name: "Tonno",               description: "Thunfisch, rote Zwiebeln, Kapern, Mozzarella",              price: "13,50" },
    ],
  },
  {
    id: "pasta",
    label: "Pasta",
    items: [
      { name: "Spaghetti Carbonara",        description: "Pancetta, Eigelb, Pecorino, schwarzer Pfeffer",          price: "13,90" },
      { name: "Tagliatelle al Ragù",        description: "Hausgemachte Tagliatelle, Bolognese-Ragù, Parmesan",      price: "14,50" },
      { name: "Penne all'Arrabbiata",       description: "Scharfe Tomatensauce, Knoblauch, Peperoncino",            price: "11,90", tags: ["v", "spicy"] },
      { name: "Risotto ai Funghi",          description: "Steinpilze, Parmesan, Weißwein, frische Kräuter",         price: "15,90", tags: ["v"] },
      { name: "Linguine ai Frutti di Mare", description: "Meeresfrüchte, Kirschtomaten, Weißwein, Petersilie",      price: "17,90" },
      { name: "Gnocchi al Pesto",           description: "Hausgemachte Gnocchi, Basilikum-Pesto, Pinienkerne",      price: "13,50", tags: ["v"] },
    ],
  },
  {
    id: "insalate",
    label: "Insalate & Antipasti",
    items: [
      { name: "Insalata Caprese",   description: "Büffelmozzarella, Tomaten, Basilikum, Olivenöl",              price: "10,90", tags: ["v"] },
      { name: "Bruschetta Classica",description: "Geröstetes Brot, Tomaten, Knoblauch, Basilikum",              price: "7,90",  tags: ["v", "vg"] },
      { name: "Carpaccio di Manzo", description: "Hauchdünnes Rinderfilet, Rucola, Parmesan, Zitrone",          price: "14,50" },
      { name: "Antipasto Misto",    description: "Gemischte Vorspeisen: Prosciutto, Mozzarella, Oliven",        price: "16,90" },
      { name: "Insalata Cesare",    description: "Romana, Hähnchen, Croutons, Parmesan, Caesar-Dressing",       price: "12,90" },
    ],
  },
  {
    id: "bevande",
    label: "Bevande",
    items: [
      { name: "Aperol Spritz",        description: "Aperol, Prosecco, Soda, Orange",                            price: "8,50" },
      { name: "Hauswein Rot / Weiß",  description: "Italienischer Hauswein, 0.2l",                              price: "5,50" },
      { name: "Birra Moretti",        description: "Italienisches Lagerbier vom Fass, 0.3l",                    price: "4,50" },
      { name: "Espresso",             description: "Doppelt gerösteter italienischer Espresso",                 price: "2,50" },
      { name: "Limonata della Casa",  description: "Hausgemachte Limonade mit frischen Zitronen",               price: "4,90",  tags: ["v", "vg"] },
    ],
  },
];

export const defaultCafeMenuData: MenuCategoryConfig[] = [
  {
    id: "kaffee",
    label: "Kaffee & Espresso",
    items: [
      { name: "Espresso",           description: "Kräftiger Einzelshot, hausgeröstet",                         price: "2,20",  tags: ["v", "vg"] },
      { name: "Doppelter Espresso", description: "Zwei Shots für den extra Kick",                              price: "3,00",  tags: ["v", "vg"] },
      { name: "Cappuccino",         description: "Espresso mit aufgeschäumter Vollmilch, cremig & fein",       price: "3,50",  tags: ["v"] },
      { name: "Latte Macchiato",    description: "Warme Milch mit Espresso-Shot, leicht & mild",               price: "4,00",  tags: ["v"] },
      { name: "Flat White",         description: "Doppelter Ristretto mit Mikroschaum-Milch",                  price: "3,90",  tags: ["v"] },
      { name: "Cold Brew",          description: "12 Stunden kalt gebrühter Kaffee, pur oder mit Milch",       price: "4,50",  tags: ["v", "vg"] },
    ],
  },
  {
    id: "tee",
    label: "Tee & Heiße Getränke",
    items: [
      { name: "Schwarztee",         description: "Bio-Schwarztee, Kanne 0,4l",                                 price: "3,50",  tags: ["v", "vg"] },
      { name: "Kräutertee",         description: "Saisonale Kräutermischung, Kanne 0,4l",                      price: "3,50",  tags: ["v", "vg"] },
      { name: "Chai Latte",         description: "Indischer Gewürztee mit aufgeschäumter Hafermilch",           price: "4,20",  tags: ["v"] },
      { name: "Heiße Schokolade",   description: "Hausgemachte Trinkschokolade mit Vollmilch",                 price: "3,80",  tags: ["v"] },
      { name: "Matcha Latte",       description: "Japanischer Ceremonial-Matcha mit Hafermilch",               price: "4,50",  tags: ["v"] },
    ],
  },
  {
    id: "kuchen",
    label: "Kuchen & Backwaren",
    items: [
      { name: "Croissant",          description: "Butteriges Croissant, frisch gebacken – pur oder mit Aufschnitt",  price: "2,80",  tags: ["v"] },
      { name: "Zimtschnecke",       description: "Hausgemachte Schnecke mit Zimt & Zuckerguss",               price: "3,20",  tags: ["v"] },
      { name: "Käsekuchen",         description: "Cremiger New-York-Style Cheesecake mit Beeren-Topping",      price: "4,50",  tags: ["v"] },
      { name: "Schokoladenmuffin",  description: "Saftig & vollmundig, mit Schokoladenstückchen",              price: "2,90",  tags: ["v"] },
      { name: "Banana Bread",       description: "Hausgemachtes Bananenbrot mit Walnüssen, vegan",             price: "3,50",  tags: ["v", "vg"] },
      { name: "Carrot Cake",        description: "Karottenkuchen mit Frischkäse-Frosting",                     price: "4,20",  tags: ["v"] },
    ],
  },
  {
    id: "fruehstueck",
    label: "Frühstück",
    items: [
      { name: "Avocado Toast",      description: "Sauerteigbrot, Avocado, Limette, Chili-Flocken",             price: "8,50",  tags: ["v", "vg"] },
      { name: "Granola Bowl",       description: "Hausgemachtes Granola, Joghurt, Saisonfrüchte, Honig",       price: "7,90",  tags: ["v"] },
      { name: "Frühstücksbrettl",   description: "Käse, Aufschnitt, Ei, Butter, Marmelade, Brot",             price: "10,50" },
      { name: "Pancakes",           description: "Drei fluffige Pancakes mit Ahornsirup & frischen Früchten",  price: "8,90",  tags: ["v"] },
    ],
  },
];
