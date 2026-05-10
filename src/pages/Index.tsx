import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import AboutSection from "@/components/AboutSection";
import MenuSection from "@/components/MenuSection";
import GallerySection from "@/components/GallerySection";
import CareerSection from "@/components/CareerSection";
import ReservationSection from "@/components/ReservationSection";
import ReviewsSection from "@/components/ReviewsSection";
import ContactFooter from "@/components/ContactFooter";
import RatingWidget from "@/components/RatingWidget";
import Seo from "@/components/Seo";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { useTranslation } from "react-i18next";
import {
  restaurantJsonLd,
  organizationJsonLd,
  websiteJsonLd,
  breadcrumbJsonLd,
  absoluteUrl,
} from "@/lib/seo";

const Index = ({ demo = false }: { demo?: boolean }) => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const careerVisible = s.careerVisible !== "false";
  const reservationVisible = s.reservationVisible !== "false";
  const reviewsVisible = s.reviewsVisible !== "false";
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
    breadcrumbJsonLd([{ name: t("nav.about"), path: "/" }]),
  ];

  return (
    <div className="min-h-screen">
      <Seo
        title={`${s.name} Gelsenkirchen – Italienisches Restaurant | Pizza, Pasta, Grill & Bar`}
        description={`Restaurant ${s.name} in Gelsenkirchen: authentische italienische Küche mit Steinofen-Pizza, frischer Pasta, Grill und Bar. ${t("hero.description")} Jetzt Tisch reservieren.`}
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
          className="fixed right-6 z-50 w-14 h-14 rounded-full shadow-lg hover:scale-105 transition-transform overflow-hidden"
          style={{ bottom: reviewsVisible ? "6rem" : "1.5rem" }}
        >
          <img src="/whatsappicon.avif" alt="WhatsApp" className="w-full h-full object-cover" />
        </a>
      )}
      <RatingWidget />
    </div>
  );
};

export default Index;
