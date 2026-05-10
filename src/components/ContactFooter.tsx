import { useRef, useState, useEffect } from "react";
import { motion, useInView } from "framer-motion";
import { MapPin, Phone, Mail, Clock, Instagram, Facebook } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings, parsedHours } from "@/hooks/useRestaurantSettings";

const ContactFooter = () => {
  const { t } = useTranslation();
  const ref = useRef<HTMLElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const s = useRestaurantSettings();
  const hours = parsedHours(s.hoursJson);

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
      <section id="contact" className="section-padding bg-secondary/30" ref={ref} aria-labelledby="contact-title">
        <div className="container mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="text-center max-w-2xl mx-auto mb-12"
          >
            <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">{t("contact.eyebrow")}</p>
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
                      <span itemProp="postalCode">{s.city.split(" ")[0]}</span>{" "}
                      <span itemProp="addressLocality">{s.city.split(" ").slice(1).join(" ")}</span>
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
                      <dd className={h.time.toLowerCase().startsWith("ruhetag") || h.time.toLowerCase().startsWith("closed") || h.time.toLowerCase().startsWith("fermé") ? "text-terracotta" : "text-muted-foreground"}>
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
                      className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center hover:bg-accent/20 transition-colors overflow-hidden"
                    >
                      <img src="/whatsappicon.avif" alt="WhatsApp" className="w-6 h-6 object-cover rounded-full" />
                    </a>
                  </li>
                )}
              </ul>
            </motion.address>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer role="contentinfo" className="bg-warm-dark text-warm-cream/60 py-10">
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
                <li><Link to="/impressum"  className="hover:text-warm-cream transition-colors">{t("contact.imprint")}</Link></li>
                <li><Link to="/datenschutz" className="hover:text-warm-cream transition-colors">{t("contact.privacy")}</Link></li>
              </ul>
            </nav>
          </div>

          <div className="mt-8 pt-6 border-t border-warm-cream/10 flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
            <p>© {new Date().getFullYear()} {s.name}. {t("contact.rights")}</p>
            <p className="text-warm-cream/40">{s.city}</p>
          </div>
        </div>
      </footer>
    </>
  );
};

export default ContactFooter;
