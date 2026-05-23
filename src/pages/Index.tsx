import { lazy, Suspense } from "react";
import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import AboutSection from "@/components/AboutSection";
import MenuSection from "@/components/MenuSection";
import GallerySection from "@/components/GallerySection";
import CareerSection from "@/components/CareerSection";
import ReservationSection from "@/components/ReservationSection";
import ReviewsSection from "@/components/ReviewsSection";
import BlogSection from "@/components/BlogSection";
import ContactFooter from "@/components/ContactFooter";
import RatingWidget from "@/components/RatingWidget";
import Seo from "@/components/Seo";
import { useRestaurantSettings, DemoModeContext } from "@/hooks/useRestaurantSettings";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

// Heavy template layouts — only one is loaded per restaurant
const ElegantLayout = lazy(() => import("@/components/ElegantLayout").then(m => ({ default: m.ElegantLayout })));
const CafeLayout    = lazy(() => import("@/components/CafeLayout").then(m => ({ default: m.CafeLayout })));

function TemplateLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
    </div>
  );
}
import {
  restaurantJsonLd,
  organizationJsonLd,
  websiteJsonLd,
  menuJsonLd,
  breadcrumbJsonLd,
  absoluteUrl,
} from "@/lib/seo";

const Index = ({ demo = false }: { demo?: boolean }) => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const [params] = useSearchParams();

  // Allow URL param to override template in demo mode (e.g. /?demo=true&template=cafe)
  const effectiveTemplate = (demo && params.get("template")) || s.template;

  // Dedicated layouts for specific templates — lazy loaded
  if (effectiveTemplate === "elegant") return <Suspense fallback={<TemplateLoader />}><ElegantLayout demo={demo} /></Suspense>;
  if (effectiveTemplate === "cafe")    return <Suspense fallback={<TemplateLoader />}><CafeLayout demo={demo} /></Suspense>;

  const careerVisible = s.careerVisible !== "false";
  const reservationVisible = s.reservationVisible !== "false";
  const reviewsVisible = s.reviewsVisible !== "false";
  const menuVisible = s.menuVisible !== "false";

  const isCafe = s.template === "cafe";
  const restaurantInfo = {
    name: `${isCafe ? "Café" : "Restaurant"} ${s.name}`,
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
    servesCuisine: isCafe
      ? ["Kaffee", "Kuchen", "Frühstück", "Café"]
      : ["Italienisch", "Pizza", "Pasta", "Grill"],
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
        {reviewsVisible && <ReviewsSection />}
      </main>
      <ContactFooter />
      {s.whatsappUrl && (
        <a
          href={s.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp"
          className="fixed right-6 z-50 w-14 h-14 rounded-full shadow-lg hover:scale-105 transition-transform flex items-center justify-center"
          style={{ bottom: reviewsVisible ? "6rem" : "1.5rem", backgroundColor: "#25D366" }}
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
};

export default Index;
