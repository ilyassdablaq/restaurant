import { useState, useEffect, useContext } from "react";
import { MapPin, Phone, ArrowRight } from "lucide-react";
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
import Seo from "@/components/Seo";
import { useRestaurantSettings, DemoModeContext } from "@/hooks/useRestaurantSettings";
import { useTranslation } from "react-i18next";
import { getTenantId } from "@/hooks/useTenant";
import { loadLocations, type RestaurantLocation } from "@/hooks/useRestaurantLocations";
import {
  restaurantJsonLd,
  organizationJsonLd,
  websiteJsonLd,
  menuJsonLd,
  breadcrumbJsonLd,
  absoluteUrl,
} from "@/lib/seo";

// ── Locations (only shown when 2+ branches exist) ─────────────────────────────
const RestaurantLocations = () => {
  const demo = useContext(DemoModeContext);
  const [locations, setLocations] = useState<RestaurantLocation[]>([]);
  const ACCENT = "hsl(var(--accent))";

  useEffect(() => {
    if (demo) return;
    loadLocations(getTenantId()).then(setLocations);
  }, [demo]);

  if (locations.length < 2) return null;

  return (
    <section id="locations" style={{ background: "#f9f6f2", padding: "5rem 2rem", borderTop: "1px solid rgba(0,0,0,0.06)" }}>
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ marginBottom: "2.5rem" }}>
          <p style={{
            fontSize: "0.65rem", fontWeight: 600, letterSpacing: "0.28em",
            textTransform: "uppercase", color: ACCENT, marginBottom: "0.5rem",
          }}>
            Unsere Standorte
          </p>
          <h2 style={{
            fontFamily: "var(--font-serif)",
            fontSize: "clamp(1.75rem, 3.5vw, 2.5rem)",
            fontWeight: 700, color: "#1a1a1a", lineHeight: 1.15, margin: 0,
          }}>
            Immer in Ihrer Nähe
          </h2>
        </div>

        {/* Cards grid */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
          gap: "1.5rem",
        }}>
          {locations.map((loc, i) => (
            <div
              key={loc.id}
              style={{
                background: "#fff",
                border: "1px solid rgba(0,0,0,0.08)",
                borderRadius: "0.5rem",
                padding: "1.75rem",
                boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
              }}
            >
              {/* Number badge */}
              <div style={{
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                width: 28, height: 28, borderRadius: "50%",
                background: ACCENT, marginBottom: "1rem",
              }}>
                <span style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "0.75rem", color: "#fff", fontWeight: 700, lineHeight: 1,
                }}>{i + 1}</span>
              </div>

              {loc.name && (
                <h3 style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "1.05rem", fontWeight: 700,
                  color: "#1a1a1a", marginBottom: "0.75rem", lineHeight: 1.2,
                }}>
                  {loc.name}
                </h3>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "1.25rem" }}>
                {(loc.street || loc.city) && (
                  <div style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}>
                    <MapPin size={12} style={{ color: ACCENT, flexShrink: 0, marginTop: 2 }} />
                    <span style={{ fontSize: "0.82rem", color: "rgba(26,26,26,0.6)", lineHeight: 1.5 }}>
                      {loc.street}{loc.city ? `, ${loc.city}` : ""}
                    </span>
                  </div>
                )}
                {loc.phone && (
                  <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
                    <Phone size={12} style={{ color: ACCENT }} />
                    <a href={`tel:${loc.phone}`} style={{
                      fontSize: "0.82rem", color: "rgba(26,26,26,0.6)",
                      textDecoration: "none", transition: "opacity 0.2s",
                    }}>
                      {loc.phone_display || loc.phone}
                    </a>
                  </div>
                )}
              </div>

              {loc.maps_query && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.maps_query)}`}
                  target="_blank" rel="noopener noreferrer"
                  style={{
                    display: "inline-flex", alignItems: "center", gap: "0.4rem",
                    fontSize: "0.68rem", fontWeight: 600,
                    letterSpacing: "0.1em", textTransform: "uppercase",
                    color: ACCENT, textDecoration: "none",
                    borderBottom: `1px solid ${ACCENT}`, paddingBottom: "1px",
                    transition: "opacity 0.2s",
                  }}
                  onMouseEnter={e => (e.currentTarget.style.opacity = "0.7")}
                  onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
                >
                  Route planen <ArrowRight size={11} />
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export function RestaurantLayout({ demo = false }: { demo?: boolean }) {
  const s = useRestaurantSettings();
  const { t } = useTranslation();

  const careerVisible = s.careerVisible !== "false";
  const reservationVisible = s.reservationVisible !== "false";
  const menuVisible = s.menuVisible !== "false";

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
          <AboutSection />
          {menuVisible && <MenuSection currency={s.currency} />}
          <GallerySection />
          {s.showBlogSection && <BlogSection />}
          {careerVisible && <CareerSection />}
          {reservationVisible && <ReservationSection demo={demo} />}
        </main>
        <RestaurantLocations />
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
