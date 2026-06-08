// Demo post data + post-resolution logic for BlogSection — kept in a separate
// module so the component file only exports a component.
import type { SupportedLang } from "@/hooks/useTranslations";

export type Post = {
  date: string;
  category: string;
  title: string;
  excerpt: string;
};

const POSTS_DE: Post[] = [
  {
    date: "Mai 2025",
    category: "Saison",
    title: "Unser Sommermenü 2025 ist da",
    excerpt:
      "Frische mediterrane Highlights direkt vom Markt – leichte Antipasti, gegrillter Fisch und hausgemachte Gelati warten auf Sie.",
  },
  {
    date: "April 2025",
    category: "Angebot",
    title: "Familiensonntag: Kinder essen gratis",
    excerpt:
      "Jeden Sonntag essen Kinder bis 12 Jahre bei uns kostenlos – ein Kinderteller aus unserer Speisekarte nach Wahl.",
  },
  {
    date: "März 2025",
    category: "Neuigkeiten",
    title: "Verlängerte Öffnungszeiten ab April",
    excerpt:
      "Ab April öffnen wir freitags und samstags bis 24:00 Uhr. Reservierungen sind telefonisch oder direkt hier möglich.",
  },
];

const POSTS_EN: Post[] = [
  {
    date: "May 2025",
    category: "Season",
    title: "Our Summer Menu 2025 Is Here",
    excerpt:
      "Fresh Mediterranean highlights straight from the market – light antipasti, grilled fish and homemade gelato await you.",
  },
  {
    date: "April 2025",
    category: "Offer",
    title: "Family Sunday: Kids Eat Free",
    excerpt:
      "Every Sunday, children up to 12 eat for free – one children's dish of their choice from our menu.",
  },
  {
    date: "March 2025",
    category: "News",
    title: "Extended Hours From April",
    excerpt:
      "From April we are open until midnight on Fridays and Saturdays. Reservations available by phone or online.",
  },
];

const POSTS_FR: Post[] = [
  {
    date: "Mai 2025",
    category: "Saison",
    title: "Notre Menu d'Été 2025 est Arrivé",
    excerpt:
      "Des saveurs méditerranéennes fraîches du marché – antipasti légers, poisson grillé et gelato maison vous attendent.",
  },
  {
    date: "Avril 2025",
    category: "Offre",
    title: "Dimanche en Famille : Enfants Gratuits",
    excerpt:
      "Chaque dimanche, les enfants jusqu'à 12 ans mangent gratuitement – un plat enfant au choix dans notre carte.",
  },
  {
    date: "Mars 2025",
    category: "Actualités",
    title: "Horaires Élargis Dès Avril",
    excerpt:
      "À partir d'avril, nous sommes ouverts jusqu'à minuit les vendredis et samedis. Réservations par téléphone ou en ligne.",
  },
];

const POSTS: Record<string, Post[]> = { de: POSTS_DE, en: POSTS_EN, fr: POSTS_FR };

const CAFE_POSTS_DE: Post[] = [
  {
    date: "Mai 2025",
    category: "Saison",
    title: "Unser Sommer-Kaltgetränk: Cold Brew Tonic",
    excerpt:
      "Frisch gezapfter Cold Brew über Tonic Water – erfrischend, leicht bitter und perfekt für heiße Tage. Jetzt im Ausschank.",
  },
  {
    date: "April 2025",
    category: "Neuigkeiten",
    title: "Neue Backwaren: Zimt-Cardamom-Rolle",
    excerpt:
      "Unsere neue hausgemachte Zimtschnecke mit Cardamom-Zuckerguss ist da – morgens frisch gebacken, solange der Vorrat reicht.",
  },
  {
    date: "März 2025",
    category: "Frühstück",
    title: "Frühstück jetzt bis 13 Uhr",
    excerpt:
      "Ab sofort servieren wir unser Frühstücksangebot bis 13 Uhr – für alle Langschläfer und entspannten Wochenend-Brunch-Genießer.",
  },
];

const CAFE_POSTS_EN: Post[] = [
  {
    date: "May 2025",
    category: "Season",
    title: "Summer Special: Cold Brew Tonic",
    excerpt:
      "Freshly brewed cold brew over tonic water – refreshing, slightly bitter, and perfect for hot days. Now available.",
  },
  {
    date: "April 2025",
    category: "New",
    title: "New Pastry: Cinnamon Cardamom Roll",
    excerpt:
      "Our new homemade cinnamon roll with cardamom icing is here – freshly baked every morning while supplies last.",
  },
  {
    date: "March 2025",
    category: "Breakfast",
    title: "Breakfast Now Until 1 PM",
    excerpt:
      "We now serve breakfast until 1 PM – perfect for late risers and relaxed weekend brunchers.",
  },
];

const CAFE_POSTS_FR: Post[] = [
  {
    date: "Mai 2025",
    category: "Saison",
    title: "Spécial Été : Cold Brew Tonic",
    excerpt:
      "Notre cold brew versé sur du tonic – rafraîchissant, légèrement amer, parfait pour les journées chaudes. Disponible maintenant.",
  },
  {
    date: "Avril 2025",
    category: "Nouveauté",
    title: "Nouvelle Viennoiserie : Roulé Cannelle-Cardamome",
    excerpt:
      "Notre nouveau roulé maison au glaçage cardamome est arrivé – cuit frais chaque matin dans la limite des stocks.",
  },
  {
    date: "Mars 2025",
    category: "Petit-Déjeuner",
    title: "Petit-Déjeuner Jusqu'à 13h",
    excerpt:
      "Nous servons désormais le petit-déjeuner jusqu'à 13h – idéal pour les lève-tard et les brunchs du week-end.",
  },
];

const CAFE_POSTS: Record<string, Post[]> = { de: CAFE_POSTS_DE, en: CAFE_POSTS_EN, fr: CAFE_POSTS_FR };

// Resolve the posts to display. Saved posts (a non-empty JSON array) always win;
// otherwise the per-language demo fallback is used in demo mode only. Outside
// demo mode with no saved posts — or an empty result — the section is hidden
// (returns null). Invalid JSON behaves like "no saved posts".
export function resolveBasePosts(
  newsPostsJson: string | undefined,
  isDemo: boolean,
  isCafe: boolean,
  lang: SupportedLang,
): Post[] | null {
  const demoFallback = isCafe ? (CAFE_POSTS[lang] ?? CAFE_POSTS_DE) : (POSTS[lang] ?? POSTS_DE);
  let basePosts: Post[];
  try {
    const parsed = newsPostsJson ? JSON.parse(newsPostsJson) : null;
    if (Array.isArray(parsed) && parsed.length > 0) {
      basePosts = parsed;
    } else if (isDemo) {
      basePosts = demoFallback;
    } else {
      return null;
    }
  } catch {
    if (isDemo) {
      basePosts = demoFallback;
    } else {
      return null;
    }
  }
  return basePosts.length === 0 ? null : basePosts;
}
