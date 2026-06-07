import { useContext, useEffect, useState } from "react";
import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import AboutSection from "@/components/AboutSection";
import MenuSection from "@/components/MenuSection";
import GallerySection from "@/components/GallerySection";
import CareerSection from "@/components/CareerSection";
import ReservationSection from "@/components/ReservationSection";
import BlogSection from "@/components/BlogSection";
import ContactFooter from "@/components/ContactFooter";
import RatingWidget from "@/components/RatingWidget";
import { MarqueeBand } from "@/components/MarqueeBand";
import { FaqAccordion } from "@/components/FaqAccordion";
import Seo from "@/components/Seo";
import { useRestaurantSettings, DemoModeContext } from "@/hooks/useRestaurantSettings";
import TestimonialsSection, { type TestimonialVariant } from "@/components/TestimonialsSection";
import { useTranslation } from "react-i18next";
import { loadLocations, type RestaurantLocation } from "@/hooks/useRestaurantLocations";
import { getTenantId } from "@/hooks/useTenant";
import {
  restaurantJsonLd,
  organizationJsonLd,
  websiteJsonLd,
  menuJsonLd,
  breadcrumbJsonLd,
  absoluteUrl,
} from "@/lib/seo";

const RESTAURANT_SECTIONS = [
  { key: "about" },
  { key: "marquee" },
  { key: "menu" },
  { key: "testimonials" },
  { key: "gallery" },
  { key: "blog" },
  { key: "career" },
  { key: "reservation" },
  { key: "faq" },
];

const VALID_SECTION_KEYS = new Set(RESTAURANT_SECTIONS.map((s) => s.key));

function getSectionOrder(json: string, defaults: { key: string }[]): string[] {
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const filtered = (parsed as string[]).filter((k) => VALID_SECTION_KEYS.has(k));
      if (filtered.length > 0) return filtered;
    }
  } catch { /* fall through */ }
  return defaults.map((d) => d.key);
}

export function RestaurantLayout({ demo = false }: { demo?: boolean }) {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const [locations, setLocations] = useState<RestaurantLocation[]>([]);

  const careerVisible = s.careerVisible !== "false";
  const reservationVisible = s.reservationVisible !== "false";
  const menuVisible = s.menuVisible !== "false";
  const marqueeVisible = s.marqueeVisible !== "false";
  const faqVisible = s.faqVisible !== "false";

  useEffect(() => {
    if (demo) return;
    loadLocations(getTenantId()).then(setLocations);
  }, [demo]);

  const restaurantInfo = {
    name: `Restaurant ${s.name}`,
    street: s.street,
    city: s.city,
    phone: s.phone,
    email: s.email,
    hoursJson: s.hoursJson,
    instagramUrl: s.instagramUrl,
    facebookUrl: s.facebookUrl,
    description: t("hero.description"),
    image: s.heroImageUrl ? absoluteUrl(s.heroImageUrl) : undefined,
    priceRange: "€€",
    servesCuisine: ["Italienisch", "Pizza", "Pasta", "Grill"],
  };

  const jsonLd = [
    restaurantJsonLd(restaurantInfo),
    organizationJsonLd(restaurantInfo),
    websiteJsonLd(),
    menuJsonLd([]),
    breadcrumbJsonLd([{ name: t("nav.about"), path: "/" }]),
  ];

  return (
    <DemoModeContext.Provider value={demo}>
      <div className="min-h-screen">
        <Seo
          title={`${s.name} – Deine professionelle Website | Schnell & einfach erstellt`}
          description={`${s.name}: Professionelle Website mit modernem Design und vollständiger Funktionalität. Erstellt mit unserer Website-Builder-Plattform. ${t("hero.description")} Jetzt kennenlernen.`}
          path="/"
          type="restaurant.menu"
          image={s.heroImageUrl ? absoluteUrl(s.heroImageUrl) : undefined}
          jsonLd={jsonLd}
        />
        <Header />
        <main id="main">
          <HeroSection />
          {getSectionOrder(s.sectionOrder, RESTAURANT_SECTIONS).map((key) => {
            switch (key) {
              case "about":
                return <AboutSection key="about" />;
              case "marquee":
                return marqueeVisible ? (
                  <MarqueeBand
                    key="marquee"
                    defaultBg="hsl(var(--accent))"
                    defaultText="#fff"
                    itemStyle={{ fontSize: "0.8rem" }}
                  />
                ) : null;
              case "menu":
                return menuVisible ? <MenuSection key="menu" currency={s.currency} /> : null;
              case "testimonials":
                return (
                  <TestimonialsSection
                    key="testimonials"
                    variant={(s.testimonialStyle || "tape") as TestimonialVariant}
                    bg={s.testimonialsBgColor || undefined}
                    text={s.testimonialsTextColor || undefined}
                    accent="hsl(var(--accent))"
                  />
                );
              case "gallery":
                return <GallerySection key="gallery" />;
              case "blog":
                return s.showBlogSection ? <BlogSection key="blog" /> : null;
              case "career":
                return careerVisible ? <CareerSection key="career" /> : null;
              case "reservation":
                return reservationVisible ? <ReservationSection key="reservation" /> : null;
              case "faq":
                return faqVisible ? (
                  <FaqAccordion
                    key="faq"
                    theme={{
                      sectionBg: s.sectionBgColor || "hsl(var(--background))",
                      itemBg: "hsl(var(--card))",
                      itemBorder: "1px solid hsl(var(--border))",
                      radius: "8px",
                      headingColor: "hsl(var(--foreground))",
                      answerColor: "hsl(var(--muted-foreground))",
                      accent: "hsl(var(--accent))",
                      headingFont: "var(--font-serif)",
                    }}
                  />
                ) : null;
              default:
                return null;
            }
          })}
          <ContactFooter />
        </main>
        <RatingWidget />
      </div>
    </DemoModeContext.Provider>
  );
}
