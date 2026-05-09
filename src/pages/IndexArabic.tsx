import "@/arabic.css";
import { useEffect } from "react";
import ArabicHeader from "@/components/arabic/ArabicHeader";
import ArabicHeroSection from "@/components/arabic/ArabicHeroSection";
import ArabicAboutSection from "@/components/arabic/ArabicAboutSection";
import ArabicMenuSection from "@/components/arabic/ArabicMenuSection";
import ArabicGallerySection from "@/components/arabic/ArabicGallerySection";
import ArabicReservationSection from "@/components/arabic/ArabicReservationSection";
import ArabicContactFooter from "@/components/arabic/ArabicContactFooter";
import CareerSection from "@/components/CareerSection";
import ReviewsSection from "@/components/ReviewsSection";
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

const IndexArabic = ({ demo = false }: { demo?: boolean }) => {
  const s = useRestaurantSettings();
  const { t } = useTranslation();
  const careerVisible = s.careerVisible !== "false";
  const reservationVisible = s.reservationVisible !== "false";
  const reviewsVisible = s.reviewsVisible !== "false";

  // Set body background to Arabic dark so no white flash or bleed-through
  useEffect(() => {
    document.body.style.backgroundColor = "#faf6ee";
    return () => { document.body.style.backgroundColor = ""; };
  }, []);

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
    servesCuisine: ["Arabisch", "Oriental", "Mezze", "Grill"],
  };

  const jsonLd = [
    restaurantJsonLd(restaurantInfo),
    organizationJsonLd(restaurantInfo),
    websiteJsonLd(),
    breadcrumbJsonLd([{ name: t("nav.about"), path: "/" }]),
  ];

  return (
    <div className="arabic-template min-h-screen">
      <Seo
        title={`${s.name} – Arabisches Restaurant | Mezze, Grill & Orientalische Küche`}
        description={`${s.name}: authentische arabische Küche mit Mezze, Grill, Kabsa und orientalischen Spezialitäten. ${t("hero.description")} Jetzt Tisch reservieren.`}
        path="/"
        type="restaurant.menu"
        image={s.heroImageUrl ? absoluteUrl(s.heroImageUrl) : undefined}
        jsonLd={jsonLd}
      />
      <ArabicHeader />
      <main id="main">
        <ArabicHeroSection />
        <ArabicAboutSection />
        <ArabicMenuSection currency={s.currency} />
        <ArabicGallerySection />
        {careerVisible && <CareerSection />}
        {reservationVisible && <ArabicReservationSection demo={demo} />}
        {reviewsVisible && <ReviewsSection />}
      </main>
      <ArabicContactFooter />
      <RatingWidget />
    </div>
  );
};

export default IndexArabic;
