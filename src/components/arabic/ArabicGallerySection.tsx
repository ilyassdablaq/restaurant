import { useRef, useState, useEffect, useCallback } from "react";
import { motion, useInView, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import restaurantImgFallback from "@/assets/restaurant.jpg";
import pastaImgFallback from "@/assets/pasta-fresh.jpg";
import pizzaImgFallback from "@/assets/pizza-oven.jpg";
import tiramisuImgFallback from "@/assets/tiramisu.jpg";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";

const ArabicGallerySection = () => {
  const { t } = useTranslation();
  const s = useRestaurantSettings();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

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

  const prev = useCallback(() =>
    setLightboxIndex((i) => (i !== null ? (i - 1 + images.length) % images.length : null)),
    [images.length]);
  const next = useCallback(() =>
    setLightboxIndex((i) => (i !== null ? (i + 1) % images.length : null)),
    [images.length]);
  const close = useCallback(() => setLightboxIndex(null), []);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [lightboxIndex, prev, next, close]);

  return (
    <>
      <section id="gallery" className="ar-section ar-bg-cream" ref={ref}>
        <div className="container mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="text-center max-w-2xl mx-auto mb-12"
          >
            <p className="ar-eyebrow mb-3">{t("gallery.eyebrow")}</p>
            <div className="ar-ornament mb-5">
              <span style={{ color: "var(--ar-gold)" }}>✦</span>
            </div>
            <h2
              className="font-['Abril_Fatface'] text-3xl md:text-5xl"
              style={{ color: "var(--ar-dark)" }}
            >
              {t("gallery.title")}
            </h2>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
            {images.map((img, i) => (
              <motion.button
                key={i}
                type="button"
                onClick={() => setLightboxIndex(i)}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={inView ? { opacity: 1, scale: 1 } : {}}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className="overflow-hidden group aspect-[4/3] w-full focus:outline-none"
                style={{ borderRadius: "3px", border: "1px solid rgba(201,168,76,0.2)" }}
                aria-label={img.alt}
              >
                <img
                  src={img.src}
                  alt={`${img.alt} – ${s.name}`}
                  width="800"
                  height="600"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full min-h-[180px] object-cover transition-transform duration-700 group-hover:scale-110"
                />
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <motion.div
            key="lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ background: "rgba(13,31,21,0.93)" }}
            onClick={close}
          >
            <motion.img
              key={lightboxIndex}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.2 }}
              src={images[lightboxIndex].src}
              alt={images[lightboxIndex].alt}
              className="max-h-[90vh] max-w-[90vw] object-contain shadow-2xl"
              style={{ borderRadius: "3px", border: "1px solid rgba(201,168,76,0.3)" }}
              onClick={(e) => e.stopPropagation()}
            />

            <div
              className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full px-4 py-1.5 text-xs backdrop-blur-sm"
              style={{ background: "rgba(13,31,21,0.6)", color: "var(--ar-gold)" }}
            >
              {lightboxIndex + 1} / {images.length}
            </div>

            <button
              onClick={close}
              className="absolute top-4 right-4 rounded-full p-2 backdrop-blur-sm transition-colors"
              style={{ background: "rgba(13,31,21,0.5)", color: "var(--ar-gold)" }}
              aria-label="Schließen"
            >
              <X size={20} />
            </button>

            {images.length > 1 && (
              <button
                onClick={(e) => { e.stopPropagation(); prev(); }}
                className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full p-2 backdrop-blur-sm transition-colors"
                style={{ background: "rgba(13,31,21,0.5)", color: "var(--ar-gold)" }}
                aria-label="Vorheriges Bild"
              >
                <ChevronLeft size={24} />
              </button>
            )}

            {images.length > 1 && (
              <button
                onClick={(e) => { e.stopPropagation(); next(); }}
                className="absolute right-16 top-1/2 -translate-y-1/2 rounded-full p-2 backdrop-blur-sm transition-colors"
                style={{ background: "rgba(13,31,21,0.5)", color: "var(--ar-gold)" }}
                aria-label="Nächstes Bild"
              >
                <ChevronRight size={24} />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ArabicGallerySection;
