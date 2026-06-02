import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { Calendar, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { useDemoMode } from "@/context/DemoModeContext";
import { useTranslations, type SupportedLang } from "@/hooks/useTranslations";

function hexBrightness(hex: string): number {
  const h = (hex || "").replace("#", "");
  if (h.length < 6) return 200;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

const FadeIn = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay }}
    >
      {children}
    </motion.div>
  );
};

type Post = {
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

const LABELS: Record<string, { eyebrow: string; title: string; cta: string }> = {
  de: { eyebrow: "Aktuelles", title: "Neuigkeiten & Aktionen", cta: "Tisch reservieren" },
  en: { eyebrow: "What's New", title: "News & Promotions", cta: "Reserve a table" },
  fr: { eyebrow: "Actualités", title: "Nouvelles & Promotions", cta: "Réserver une table" },
};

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

const CAFE_LABELS: Record<string, { eyebrow: string; title: string; cta: string }> = {
  de: { eyebrow: "Aus dem Café", title: "Neuigkeiten & Angebote", cta: "Mehr erfahren" },
  en: { eyebrow: "From the Café", title: "News & Offers", cta: "Learn more" },
  fr: { eyebrow: "Du Café", title: "Actualités & Offres", cta: "En savoir plus" },
};

const BlogSection = () => {
  const { i18n } = useTranslation();
  const s = useRestaurantSettings();
  const isDemo = useDemoMode();
  const { translations } = useTranslations();
  const { template, newsPostsJson, showBlogSection } = s;
  if (!showBlogSection) return null;
  const isCafe = template === "cafe";
  const lang = (i18n.language?.slice(0, 2) || "de") as SupportedLang;
  const labels = isCafe ? (CAFE_LABELS[lang] ?? CAFE_LABELS.de) : (LABELS[lang] ?? LABELS.de);

  let basePosts: Post[];
  try {
    const parsed = newsPostsJson ? JSON.parse(newsPostsJson) : null;
    if (Array.isArray(parsed) && parsed.length > 0) {
      basePosts = parsed;
    } else if (isDemo) {
      basePosts = isCafe ? (CAFE_POSTS[lang] ?? CAFE_POSTS_DE) : (POSTS[lang] ?? POSTS_DE);
    } else {
      return null;
    }
  } catch {
    if (isDemo) {
      basePosts = isCafe ? (CAFE_POSTS[lang] ?? CAFE_POSTS_DE) : (POSTS[lang] ?? POSTS_DE);
    } else {
      return null;
    }
  }

  if (basePosts.length === 0) return null;

  // Merge saved translations (only for real posts, not demo fallback)
  const posts: Post[] = basePosts.map((p, i) => {
    const tr = translations[lang];
    if (!tr) return p;
    const base = `news:post_${i}:`;
    return {
      title:    tr[`${base}title`]    || p.title,
      excerpt:  tr[`${base}excerpt`]  || p.excerpt,
      category: tr[`${base}category`] || p.category,
      date:     tr[`${base}date`]     || p.date,
    };
  });

  const customBg = s.blogBgColor || "";
  const customText = s.blogTextColor || "";
  const isDarkBg = customBg ? hexBrightness(customBg) < 128 : false;
  const cardBg = customBg ? "rgba(255,255,255,0.05)" : undefined;
  const cardBorder = customBg ? "rgba(255,255,255,0.1)" : undefined;
  const titleColor = customText || undefined;
  const mutedColor = customText ? `${customText}99` : undefined;
  const tagTextColor = isDarkBg ? "#ffffff" : undefined;
  const tagBorderColor = isDarkBg ? "rgba(255,255,255,0.3)" : undefined;

  return (
    <section
      id="blog"
      className="section-padding"
      data-custom-text={customText ? "1" : undefined}
      style={{
        ...(customBg ? { backgroundColor: customBg } : {}),
        ...(customText ? { color: customText } : {}),
      }}
    >
      <div className="container mx-auto">
        <FadeIn>
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">
              {labels.eyebrow}
            </p>
            <div className="ornament-divider"><span className="ornament-symbol">✦</span></div>
            <div className="section-accent-bar" />
            <h2
              className="font-serif text-3xl md:text-5xl font-bold"
              style={{ color: titleColor ?? undefined }}
            >
              {labels.title}
            </h2>
          </div>
        </FadeIn>

        <div className="grid md:grid-cols-3 gap-8">
          {posts.map((post, i) => (
            <FadeIn key={post.title} delay={i * 0.12}>
              <article
                className="rounded-sm overflow-hidden group transition-all duration-300 flex flex-col h-full"
                style={{
                  background: cardBg ?? undefined,
                  border: `1px solid ${cardBorder ?? "hsl(var(--border) / 0.5)"}`,
                }}
                aria-label={post.title}
              >
                <div className="p-6 flex flex-col flex-1">
                  <div className="flex items-center gap-3 mb-4">
                    <span
                      className="text-xs font-medium uppercase tracking-widest px-2 py-0.5 rounded-sm"
                      style={{
                        color: tagTextColor ?? "hsl(var(--accent))",
                        border: `1px solid ${tagBorderColor ?? "hsl(var(--accent) / 0.3)"}`,
                      }}
                    >
                      {post.category}
                    </span>
                    <span
                      className="flex items-center gap-1 text-xs"
                      style={{ color: mutedColor ?? undefined }}
                    >
                      <Calendar size={12} />
                      {post.date}
                    </span>
                  </div>

                  <h3
                    className="font-serif text-xl font-semibold mb-3 group-hover:text-accent transition-colors"
                    style={{ color: titleColor ?? undefined }}
                  >
                    {post.title}
                  </h3>
                  <p
                    className="text-sm font-light leading-relaxed flex-1"
                    style={{ color: mutedColor ?? undefined }}
                  >
                    {post.excerpt}
                  </p>

                  <div
                    className="mt-6 pt-4"
                    style={{ borderTop: `1px solid ${cardBorder ?? "hsl(var(--border) / 0.4)"}` }}
                  >
                    <a
                      href="#reservation"
                      className="inline-flex items-center gap-2 text-sm text-accent hover:gap-3 transition-all duration-200 font-medium"
                    >
                      {labels.cta}
                      <ArrowRight size={14} />
                    </a>
                  </div>
                </div>
              </article>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
};

export default BlogSection;
