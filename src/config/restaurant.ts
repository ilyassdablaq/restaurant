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

export type MenuTag = "v" | "vg" | "spicy";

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
