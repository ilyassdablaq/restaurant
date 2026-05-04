import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import AboutSection from "@/components/AboutSection";
import MenuSection from "@/components/MenuSection";
import GallerySection from "@/components/GallerySection";
import CareerSection from "@/components/CareerSection";
import ReservationSection from "@/components/ReservationSection";
import ContactFooter from "@/components/ContactFooter";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";

const Index = () => {
  const s = useRestaurantSettings();
  const careerVisible = s.careerVisible !== "false";

  return (
    <div className="min-h-screen">
      <Header />
      <HeroSection />
      <AboutSection />
      <MenuSection />
      <GallerySection />
      {careerVisible && <CareerSection />}
      <ReservationSection />
      <ContactFooter />
    </div>
  );
};

export default Index;
