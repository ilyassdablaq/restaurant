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
import Seo from "@/components/Seo";
import { useRestaurantSettings, DemoModeContext } from "@/hooks/useRestaurantSettings";
import TestimonialsSection, { type TestimonialVariant } from "@/components/TestimonialsSection";
import { useTranslation } from "react-i18next";
import { loadLocations, type RestaurantLocation } from "@/hooks/useRestaurantLocations";
import { getTenantId } from "@/hooks/useTenant";
import { StatCards } from "@/components/StatCards";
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
  { key: "stats" },
  { key: "locations" },
  { key: "blog" },
  { key: "career" },
  { key: "reservation" },
  { key: "faq" },
];

function getSectionOrder(json: string, defaults: { key: string }[]): string[] {
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as string[];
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
  const statsVisible = s.statsVisible !== "false";
  const locationsVisible = s.locationsVisible !== "false";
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

  const sectionOrder = getSectionOrder(s.sectionOrder || "", RESTAURANT_SECTIONS);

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
          {sectionOrder.map((key) => {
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
              case "stats":
                return statsVisible ? (
                  <section key="stats" style={{ background: s.sectionBgColor || "#f5f1e8", padding: "4rem 2rem" }}>
                    <div style={{ maxWidth: 1280, margin: "0 auto" }}>
                      <StatCards s={s} accentColor="hsl(var(--accent))" gap="2rem" />
                    </div>
                  </section>
                ) : null;
              case "locations":
                return locationsVisible && locations.length > 0 ? (
                  <section key="locations" style={{ background: s.sectionBgColor || "#f5f1e8", padding: "4rem 2rem" }}>
                    <div style={{ maxWidth: 1280, margin: "0 auto" }}>
                      <h2 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "2rem", fontFamily: "var(--font-serif)" }}>Unsere Standorte</h2>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "2rem" }}>
                        {locations.map(loc => (
                          <div key={loc.id} style={{ border: "1px solid #e0d7c6", borderRadius: "8px", padding: "1.5rem", background: "#fff" }}>
                            {loc.name && <h3 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: "0.5rem", fontFamily: "var(--font-serif)" }}>{loc.name}</h3>}
                            {loc.street && <p style={{ fontSize: "0.9rem", color: "#666" }}>{loc.street}</p>}
                            {loc.city && <p style={{ fontSize: "0.9rem", color: "#666" }}>{loc.city}</p>}
                            {loc.phone && <p style={{ fontSize: "0.9rem", marginTop: "0.5rem" }}><a href={`tel:${loc.phone}`} style={{ color: "hsl(var(--accent))", textDecoration: "none" }}>{loc.phone_display || loc.phone}</a></p>}
                            {loc.maps_query && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.maps_query)}`} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: "1rem", color: "hsl(var(--accent))", textDecoration: "none", fontSize: "0.85rem", fontWeight: 600 }}>Auf Google Maps öffnen</a>}
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>
                ) : null;
              case "blog":
                return s.showBlogSection ? <BlogSection key="blog" /> : null;
              case "career":
                return careerVisible ? <CareerSection key="career" /> : null;
              case "reservation":
                return reservationVisible ? <ReservationSection key="reservation" demo={demo} /> : null;
              case "faq":
                return faqVisible ? (
                  <section key="faq" style={{ background: s.sectionBgColor || "#f5f1e8", padding: "4rem 2rem" }}>
                    <div style={{ maxWidth: 1280, margin: "0 auto" }}>
                      <h2 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "2rem", fontFamily: "var(--font-serif)" }}>Häufig gestellte Fragen</h2>
                      <div style={{ display: "grid", gap: "1rem" }}>
                        {(() => {
                          try {
                            const faq = JSON.parse(s.faqJson || "[]");
                            return Array.isArray(faq) ? faq.map((item: { question: string; answer: string }, idx: number) => (
                              <div key={idx} style={{ border: "1px solid #e0d7c6", borderRadius: "8px", padding: "1.5rem", background: "#fff" }}>
                                <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.75rem", fontFamily: "var(--font-serif)" }}>{item.question}</h3>
                                <p style={{ fontSize: "0.9rem", color: "#666", lineHeight: 1.6 }}>{item.answer}</p>
                              </div>
                            )) : null;
                          } catch {
                            return null;
                          }
                        })()}
                      </div>
                    </div>
                  </section>
                ) : null;
              default:
                return null;
            }
          })}
        </main>
        <ContactFooter />
        {s.whatsappUrl && (
          <a
            href={s.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp"
            className="fixed right-6 z-50 w-14 h-14 rounded-full shadow-lg hover:scale-105 transition-transform flex items-center justify-center"
            style={{ bottom: "5.5rem", backgroundColor: "#25D366" }}
          >
            <svg viewBox="0 0 32 32" width="30" height="30" fill="white" xmlns="http://www.w3.org/2000/svg">
              <path d="M16 3C8.82 3 3 8.82 3 16c0 2.33.63 4.53 1.73 6.43L3 29l6.72-1.7A13 13 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3zm0 23.6a10.6 10.6 0 0 1-5.4-1.48l-.38-.23-3.99 1.01 1.04-3.88-.25-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.92c-.32-.16-1.88-.93-2.17-1.03-.29-.11-.5-.16-.71.16-.21.32-.81 1.03-1 1.24-.18.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.77-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.55.16-.18.21-.32.32-.53.11-.21.05-.4-.03-.55-.08-.16-.71-1.71-.97-2.34-.26-.61-.52-.53-.71-.54h-.6c-.21 0-.55.08-.84.4-.29.32-1.1 1.07-1.1 2.62 0 1.54 1.12 3.03 1.28 3.24.16.21 2.2 3.36 5.33 4.72.75.32 1.33.51 1.78.65.75.24 1.43.21 1.97.13.6-.09 1.88-.77 2.14-1.51.27-.74.27-1.38.19-1.51-.08-.13-.29-.21-.61-.37z"/>
            </svg>
          </a>
        )}
        <RatingWidget />
      </div>
    </DemoModeContext.Provider>
  );
}
