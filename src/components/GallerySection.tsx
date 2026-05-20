import { useRef, useState, useEffect, useCallback } from "react";
import { motion, useInView, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { X, ChevronLeft, ChevronRight, UtensilsCrossed, Coffee } from "lucide-react";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { useGalleryImages } from "@/hooks/useGalleryImages";
import { buildSrcSet, defaultSizes, transformUrl } from "@/lib/imageUrl";

const GallerySection = () => {
  const { t } = useTranslation();
  const s = useRestaurantSettings();
  const { images: galleryRows } = useGalleryImages();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const isCafe = s.template === "cafe";
  const images = galleryRows.map((row, i) => ({ src: row.url, alt: `${t("gallery.title")} ${i + 1}` }));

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
      <section id="gallery" className="section-padding" data-custom-text={s.galleryTextColor ? "1" : undefined} style={{ ...(s.galleryBgColor ? { backgroundColor: s.galleryBgColor } : {}), ...(s.galleryTextColor ? { color: s.galleryTextColor } : {}) }} ref={ref}>
        <div className="container mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="text-center max-w-2xl mx-auto mb-12"
          >
            <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">{t("gallery.eyebrow")}</p>
            <div className="ornament-divider"><span className="ornament-symbol">✦</span></div>
            <div className="section-accent-bar" />
            <h2 className="font-serif text-3xl md:text-5xl font-bold text-foreground">{t("gallery.title")}</h2>
          </motion.div>

          {images.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
              {images.map((img, i) => (
                <motion.button
                  key={i}
                  type="button"
                  onClick={() => setLightboxIndex(i)}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={inView ? { opacity: 1, scale: 1 } : {}}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className="overflow-hidden rounded-sm group aspect-[4/3] w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  aria-label={img.alt}
                >
                  <img
                    src={transformUrl(img.src, { width: 800, quality: 80, format: "webp" })}
                    srcSet={buildSrcSet(img.src)}
                    sizes={defaultSizes(800)}
                    alt={`${img.alt} – ${s.name} ${s.city}`}
                    width="800"
                    height="600"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full min-h-[200px] object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                </motion.button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={inView ? { opacity: 1, scale: 1 } : {}}
                  transition={{ duration: 0.5, delay: i * 0.08 }}
                  className={`aspect-[4/3] rounded-sm flex flex-col items-center justify-center gap-2 border-2 border-dashed border-accent/20 ${
                    isCafe
                      ? "bg-gradient-to-br from-amber-50 to-stone-100"
                      : "bg-gradient-to-br from-stone-100 to-zinc-100"
                  }`}
                >
                  {isCafe
                    ? <Coffee size={28} className="text-accent/30" />
                    : <UtensilsCrossed size={28} className="text-accent/30" />}
                  <span className="text-xs text-muted-foreground/50">Foto {i + 1}</span>
                </motion.div>
              ))}
            </div>
          )}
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90"
            onClick={close}
          >
            {/* Image */}
            <motion.img
              key={lightboxIndex}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.2 }}
              src={transformUrl(images[lightboxIndex].src, { width: 1600, quality: 85, format: "webp" })}
              alt={images[lightboxIndex].alt}
              className="max-h-[90vh] max-w-[90vw] rounded-sm object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />

            {/* Counter */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-4 py-1.5 text-xs text-white/80 backdrop-blur-sm">
              {lightboxIndex + 1} / {images.length}
            </div>

            {/* Close */}
            <button
              onClick={close}
              className="absolute top-4 right-4 rounded-full bg-black/40 p-2 text-white hover:bg-black/70 transition-colors backdrop-blur-sm"
              aria-label="Schließen"
            >
              <X size={20} />
            </button>

            {/* Prev */}
            {images.length > 1 && (
              <button
                onClick={(e) => { e.stopPropagation(); prev(); }}
                className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-black/40 p-2 text-white hover:bg-black/70 transition-colors backdrop-blur-sm"
                aria-label="Vorheriges Bild"
              >
                <ChevronLeft size={24} />
              </button>
            )}

            {/* Next */}
            {images.length > 1 && (
              <button
                onClick={(e) => { e.stopPropagation(); next(); }}
                className="absolute right-16 top-1/2 -translate-y-1/2 rounded-full bg-black/40 p-2 text-white hover:bg-black/70 transition-colors backdrop-blur-sm"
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

export default GallerySection;
