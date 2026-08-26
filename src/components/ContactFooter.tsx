import { useRef, useState, useEffect } from "react";
import { motion, useInView } from "framer-motion";
import { MapPin, Phone, Mail, Clock, Instagram, Facebook } from "lucide-react";
import { Link } from "react-router-dom";
import { useTenantSearch } from "@/lib/tenantLinks";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings, parsedHours } from "@/hooks/useRestaurantSettings";
import { loadLocations, type RestaurantLocation } from "@/hooks/useRestaurantLocations";
import { resolveTenantId } from "@/hooks/useTenant";
import { isClosedHours, splitCity, showExtraLocations, footerCopyright } from "./ContactFooter.logic";

function LocationMapCard({ loc, restaurantName }: { loc: RestaurantLocation; restaurantName: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!ref.current || visible) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setVisible(true)),
      { rootMargin: "200px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div className="rounded-sm border border-warm-dark/10 overflow-hidden">
      <div ref={ref} className="h-48 bg-muted">
        {visible && loc.maps_query ? (
          <iframe
            src={`https://maps.google.com/maps?output=embed&q=${loc.maps_query}`}
            width="100%"
            height="100%"
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title={`Standort ${loc.name || restaurantName}, ${loc.city}`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
            Karte wird geladen…
          </div>
        )}
      </div>
      <div className="p-3 space-y-1.5">
        {loc.name && <p className="font-medium text-sm text-foreground">{loc.name}</p>}
        <div className="flex items-start gap-2 text-xs text-muted-foreground">
          <MapPin size={12} className="text-accent mt-0.5 shrink-0" />
          <span>
            {loc.street}{loc.city ? `, ${loc.city}` : ""}
          </span>
        </div>
        {loc.phone && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Phone size={12} className="text-accent shrink-0" />
            <a href={`tel:${loc.phone}`} className="hover:text-accent transition-colors">
              {loc.phone_display || loc.phone}
            </a>
          </div>
        )}
        {loc.maps_query && (
          <a
            href={`https://maps.google.com/?q=${loc.maps_query}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 mt-1 text-xs font-medium text-warm-dark/60 hover:text-accent transition-colors"
          >
            <MapPin size={11} /> In Google Maps öffnen
          </a>
        )}
      </div>
    </div>
  );
}

const ContactFooter = () => {
  const { t } = useTranslation();
  const q = useTenantSearch();
  const ref = useRef<HTMLElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const s = useRestaurantSettings();
  const hours = parsedHours(s.hoursJson);
  const city = splitCity(s.city);
  const [extraLocations, setExtraLocations] = useState<RestaurantLocation[]>([]);

  useEffect(() => {
    void resolveTenantId().then((rid) => {
      if (!rid) return;
      void loadLocations(rid).then(setExtraLocations);
    });
  }, []);

  // Defer Maps iframe until the contact section is in viewport (saves initial JS/CSS).
  const mapsRef = useRef<HTMLDivElement | null>(null);
  const [mapsVisible, setMapsVisible] = useState(false);
  useEffect(() => {
    if (!mapsRef.current || mapsVisible) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setMapsVisible(true)),
      { rootMargin: "200px" },
    );
    observer.observe(mapsRef.current);
    return () => observer.disconnect();
  }, [mapsVisible]);

  return (
    <>
      <section id="contact" className="section-padding" data-custom-text={s.contactTextColor ? "1" : undefined} style={{ ...(s.contactBgColor ? { backgroundColor: s.contactBgColor } : {}), ...(s.contactTextColor ? { color: s.contactTextColor } : {}) }} ref={ref} aria-labelledby="contact-title">
        <div className="container mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="text-center max-w-2xl mx-auto mb-12"
          >
            <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">{s.contactEyebrow?.trim() || t("contact.eyebrow")}</p>
            <div className="ornament-divider"><span className="ornament-symbol">✦</span></div>
            <div className="section-accent-bar" />
            <h2 id="contact-title" className="font-serif text-3xl md:text-5xl font-bold text-foreground">{t("contact.title")}</h2>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-10">
            {/* Map */}
            <motion.div
              ref={mapsRef}
              initial={{ opacity: 0, x: -30 }}
              animate={inView ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="flex flex-col gap-2"
            >
              <div className="rounded-sm overflow-hidden h-80 md:h-[360px] min-h-[280px] bg-muted">
                {mapsVisible ? (
                  <iframe
                    src={`https://maps.google.com/maps?output=embed&q=${s.mapsQuery}`}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    title={`Standort Restaurant ${s.name}, ${s.city}`}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
                    Karte wird geladen…
                  </div>
                )}
              </div>
              {s.mapsQuery && (
                <a
                  href={`https://maps.google.com/?q=${s.mapsQuery}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 self-start rounded-sm border border-warm-dark/20 px-3 py-1.5 text-xs font-medium text-warm-dark/70 hover:bg-warm-dark hover:text-warm-cream transition-colors"
                >
                  <MapPin size={12} />
                  In Google Maps öffnen
                </a>
              )}
            </motion.div>

            {/* Info — semantic schema-friendly markup */}
            <motion.address
              initial={{ opacity: 0, x: 30 }}
              animate={inView ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="space-y-8 not-italic"
              itemScope
              itemType="https://schema.org/Restaurant"
            >
              <meta itemProp="name" content={`Restaurant ${s.name}`} />

              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <MapPin className="text-accent mt-1 shrink-0" size={18} aria-hidden="true" />
                  <div itemProp="address" itemScope itemType="https://schema.org/PostalAddress">
                    <p className="font-medium text-foreground">Restaurant {s.name}</p>
                    <p className="text-muted-foreground text-sm">
                      <span itemProp="streetAddress">{s.street}</span>,{" "}
                      <span itemProp="postalCode">{city.postalCode}</span>{" "}
                      <span itemProp="addressLocality">{city.locality}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="text-accent shrink-0" size={18} aria-hidden="true" />
                  <a
                    href={`tel:${s.phone}`}
                    itemProp="telephone"
                    className="text-muted-foreground text-sm hover:text-accent transition-colors"
                  >
                    {s.phoneDisplay}
                  </a>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="text-accent shrink-0" size={18} aria-hidden="true" />
                  <a
                    href={`mailto:${s.email}`}
                    itemProp="email"
                    className="text-muted-foreground text-sm hover:text-accent transition-colors"
                  >
                    {s.email}
                  </a>
                </div>
              </div>

              <div>
                <h3 className="font-serif text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Clock size={18} className="text-accent" aria-hidden="true" /> {t("contact.hours_title")}
                </h3>
                <dl className="space-y-2">
                  {hours.map((h, i) => (
                    <div key={i} className="flex justify-between text-sm border-b border-border/30 pb-2">
                      <dt className="text-foreground font-medium">{h.day}</dt>
                      <dd className={isClosedHours(h.time) ? "text-terracotta" : "text-muted-foreground"}>
                        {h.time}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <ul className="flex gap-4" aria-label="Soziale Netzwerke">
                <li>
                  <a
                    href={s.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer me"
                    aria-label={`${s.name} auf Instagram`}
                    className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center hover:bg-accent/20 transition-colors"
                  >
                    <Instagram size={18} className="text-accent" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href={s.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer me"
                    aria-label={`${s.name} auf Facebook`}
                    className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center hover:bg-accent/20 transition-colors"
                  >
                    <Facebook size={18} className="text-accent" aria-hidden="true" />
                  </a>
                </li>
                {s.whatsappUrl && (
                  <li>
                    <a
                      href={s.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${s.name} auf WhatsApp`}
                      className="w-10 h-10 rounded-full flex items-center justify-center hover:opacity-90 transition-opacity"
                      style={{ backgroundColor: "#25D366" }}
                    >
                      <svg viewBox="0 0 32 32" width="22" height="22" fill="white" xmlns="http://www.w3.org/2000/svg">
                        <path d="M16 3C8.82 3 3 8.82 3 16c0 2.33.63 4.53 1.73 6.43L3 29l6.72-1.7A13 13 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3zm0 23.6a10.6 10.6 0 0 1-5.4-1.48l-.38-.23-3.99 1.01 1.04-3.88-.25-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.92c-.32-.16-1.88-.93-2.17-1.03-.29-.11-.5-.16-.71.16-.21.32-.81 1.03-1 1.24-.18.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.77-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.55.16-.18.21-.32.32-.53.11-.21.05-.4-.03-.55-.08-.16-.71-1.71-.97-2.34-.26-.61-.52-.53-.71-.54h-.6c-.21 0-.55.08-.84.4-.29.32-1.1 1.07-1.1 2.62 0 1.54 1.12 3.03 1.28 3.24.16.21 2.2 3.36 5.33 4.72.75.32 1.33.51 1.78.65.75.24 1.43.21 1.97.13.6-.09 1.88-.77 2.14-1.51.27-.74.27-1.38.19-1.51-.08-.13-.29-.21-.61-.37z"/>
                      </svg>
                    </a>
                  </li>
                )}
              </ul>
            </motion.address>
          </div>
        </div>

        {showExtraLocations(extraLocations.length, s.locationsVisible) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="mt-12"
          >
            <h3 className="font-serif text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
              <MapPin size={18} className="text-accent" /> Weitere Standorte
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {extraLocations.map((loc) => (
                <LocationMapCard key={loc.id} loc={loc} restaurantName={s.name} />
              ))}
            </div>
          </motion.div>
        )}
      </section>

      {/* Footer */}
      <footer role="contentinfo" className="bg-warm-dark text-warm-cream/60 py-10" data-custom-text={s.footerTextColor ? "1" : undefined} style={{ ...(s.footerBgColor ? { backgroundColor: s.footerBgColor } : {}), ...(s.footerTextColor ? { color: s.footerTextColor } : {}) }}>
        <div className="container mx-auto px-4 sm:px-6">
          <div className="grid gap-8 md:grid-cols-4 text-sm">
            <div>
              <p
                className="font-serif text-xl font-bold mb-2"
                style={{ color: s.footerNameColor || "#4d7060" }}
              >
                {s.name}
              </p>
              {s.footerSubtitle && (
                <p className="text-warm-cream/60">{s.footerSubtitle}</p>
              )}
            </div>

            <nav aria-label="Footer Navigation">
              <h2 className="text-warm-cream font-semibold mb-3 text-sm uppercase tracking-wider">{t("nav.about")}</h2>
              <ul className="space-y-2">
                <li><a href="/#about"       className="hover:text-warm-cream transition-colors">{t("nav.about")}</a></li>
                <li><a href="/#menu"        className="hover:text-warm-cream transition-colors">{t("nav.menu")}</a></li>
                <li><a href="/#gallery"     className="hover:text-warm-cream transition-colors">{t("nav.gallery")}</a></li>
                <li><a href="/#reservation" className="hover:text-warm-cream transition-colors">{t("nav.reservation")}</a></li>
              </ul>
            </nav>

            <nav aria-label="Footer Kontakt">
              <h2 className="text-warm-cream font-semibold mb-3 text-sm uppercase tracking-wider">{t("contact.title")}</h2>
              <ul className="space-y-2">
                <li>{s.street}</li>
                <li>{s.city}</li>
                <li><a href={`tel:${s.phone}`}    className="hover:text-warm-cream transition-colors">{s.phoneDisplay}</a></li>
                <li><a href={`mailto:${s.email}`} className="hover:text-warm-cream transition-colors">{s.email}</a></li>
              </ul>
            </nav>

            <nav aria-label="Footer Rechtliches">
              <h2 className="text-warm-cream font-semibold mb-3 text-sm uppercase tracking-wider">{t("legal.label")}</h2>
              <ul className="space-y-2">
                <li><Link to={`/impressum${q}`}  className="hover:text-warm-cream transition-colors">{t("contact.imprint")}</Link></li>
                <li><Link to={`/datenschutz${q}`} className="hover:text-warm-cream transition-colors">{t("contact.privacy")}</Link></li>
              </ul>
            </nav>
          </div>

          <div className="mt-8 pt-6 border-t border-warm-cream/10 flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
            <p>{footerCopyright(s.footerCopyright, new Date().getFullYear(), s.name, t("contact.rights"))}</p>
            <div className="flex gap-4 text-warm-cream/40">
              <Link to={`/impressum${q}`} className="hover:text-warm-cream transition-colors">{t("contact.imprint") || "Impressum"}</Link>
              <Link to={`/datenschutz${q}`} className="hover:text-warm-cream transition-colors">{t("contact.privacy") || "Datenschutz"}</Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
};

export default ContactFooter;
