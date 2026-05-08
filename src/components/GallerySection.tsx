import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useTranslation } from "react-i18next";
import restaurantImgFallback from "@/assets/restaurant.jpg";
import pastaImgFallback from "@/assets/pasta-fresh.jpg";
import pizzaImgFallback from "@/assets/pizza-oven.jpg";
import tiramisuImgFallback from "@/assets/tiramisu.jpg";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";

const GallerySection = () => {
  const { t } = useTranslation();
  const s = useRestaurantSettings();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  const galleryUrls = [
    s.gallery1Url, s.gallery2Url, s.gallery3Url, s.gallery4Url,
    s.gallery5Url, s.gallery6Url, s.gallery7Url, s.gallery8Url,
    s.gallery9Url, s.gallery10Url,
  ].filter(Boolean);

  const fallbackImages = [
    { src: restaurantImgFallback, alt: t("gallery.alt_restaurant") },
    { src: pizzaImgFallback,      alt: t("gallery.alt_pizza") },
    { src: pastaImgFallback,      alt: t("gallery.alt_pasta") },
    { src: tiramisuImgFallback,   alt: t("gallery.alt_tiramisu") },
  ];

  const images = galleryUrls.length > 0
    ? galleryUrls.map((src, i) => ({ src, alt: `${t("gallery.title")} ${i + 1}` }))
    : fallbackImages;

  return (
    <section id="gallery" className="section-padding bg-background" ref={ref}>
      <div className="container mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-12"
        >
          <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">{t("gallery.eyebrow")}</p>
          <h2 className="font-serif text-3xl md:text-5xl font-bold text-foreground">{t("gallery.title")}</h2>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          {images.map((img, i) => (
            <motion.div
              key={img.alt}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={inView ? { opacity: 1, scale: 1 } : {}}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="overflow-hidden rounded-sm group aspect-[4/3]"
            >
              <img
                src={img.src}
                alt={`${img.alt} – Restaurant ${s.name} ${s.city}`}
                width="800"
                height="600"
                loading="lazy"
                decoding="async"
                className="w-full h-full min-h-[200px] object-cover transition-transform duration-700 group-hover:scale-110"
              />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default GallerySection;
