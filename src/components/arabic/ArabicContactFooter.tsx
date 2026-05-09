import { useRef, useState, useEffect } from "react";
import { motion, useInView } from "framer-motion";
import { MapPin, Phone, Mail, Clock, Instagram, Facebook } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings, parsedHours } from "@/hooks/useRestaurantSettings";

const ArabicContactFooter = () => {
  const { t } = useTranslation();
  const ref = useRef<HTMLElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const s = useRestaurantSettings();
  const hours = parsedHours(s.hoursJson);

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
      <section
        id="contact"
        className="ar-section ar-bg-sand"
        ref={ref}
        aria-labelledby="ar-contact-title"
      >
        <div className="container mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="text-center max-w-2xl mx-auto mb-12"
          >
            <p className="ar-eyebrow mb-3">{t("contact.eyebrow")}</p>
            <div className="ar-ornament mb-5">
              <span style={{ color: "var(--ar-gold)" }}>✦</span>
            </div>
            <h2
              id="ar-contact-title"
              className="font-['Abril_Fatface'] text-3xl md:text-5xl"
              style={{ color: "var(--ar-dark)" }}
            >
              {t("contact.title")}
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-10">
            {/* Map */}
            <motion.div
              ref={mapsRef}
              initial={{ opacity: 0, x: -30 }}
              animate={inView ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="flex flex-col gap-3"
            >
              <div
                className="overflow-hidden h-80 md:h-[360px] min-h-[280px]"
                style={{ borderRadius: "4px", border: "1px solid rgba(201,168,76,0.3)" }}
              >
                {mapsVisible ? (
                  <iframe
                    src={`https://maps.google.com/maps?output=embed&q=${s.mapsQuery}`}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    title={`Standort ${s.name}, ${s.city}`}
                  />
                ) : (
                  <div
                    className="flex h-full w-full items-center justify-center text-sm"
                    style={{ color: "var(--ar-muted)", background: "var(--ar-sand-mid)" }}
                  >
                    Karte wird geladen…
                  </div>
                )}
              </div>
              {s.mapsQuery && (
                <a
                  href={`https://maps.google.com/?q=${s.mapsQuery}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 self-start px-3 py-1.5 text-xs font-semibold rounded transition-colors"
                  style={{
                    border: "1px solid rgba(201,168,76,0.3)",
                    color: "var(--ar-emerald-dark)",
                    fontFamily: "Cabin, system-ui, sans-serif",
                  }}
                >
                  <MapPin size={12} />
                  In Google Maps öffnen
                </a>
              )}
            </motion.div>

            {/* Info */}
            <motion.address
              initial={{ opacity: 0, x: 30 }}
              animate={inView ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="space-y-8 not-italic"
              itemScope
              itemType="https://schema.org/Restaurant"
              style={{ fontFamily: "Cabin, system-ui, sans-serif" }}
            >
              <meta itemProp="name" content={`Restaurant ${s.name}`} />

              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <MapPin size={18} style={{ color: "var(--ar-gold)", marginTop: "2px" }} aria-hidden="true" />
                  <div itemProp="address" itemScope itemType="https://schema.org/PostalAddress">
                    <p className="font-semibold" style={{ color: "var(--ar-dark)" }}>{s.name}</p>
                    <p className="text-sm" style={{ color: "var(--ar-muted)" }}>
                      <span itemProp="streetAddress">{s.street}</span>,{" "}
                      <span itemProp="postalCode">{s.city.split(" ")[0]}</span>{" "}
                      <span itemProp="addressLocality">{s.city.split(" ").slice(1).join(" ")}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Phone size={18} style={{ color: "var(--ar-gold)" }} aria-hidden="true" />
                  <a
                    href={`tel:${s.phone}`}
                    itemProp="telephone"
                    className="text-sm transition-colors hover:underline"
                    style={{ color: "var(--ar-muted)" }}
                  >
                    {s.phoneDisplay}
                  </a>
                </div>
                <div className="flex items-center gap-3">
                  <Mail size={18} style={{ color: "var(--ar-gold)" }} aria-hidden="true" />
                  <a
                    href={`mailto:${s.email}`}
                    itemProp="email"
                    className="text-sm transition-colors hover:underline"
                    style={{ color: "var(--ar-muted)" }}
                  >
                    {s.email}
                  </a>
                </div>
              </div>

              {/* Hours */}
              <div>
                <h3
                  className="font-['Abril_Fatface'] text-lg mb-4 flex items-center gap-2"
                  style={{ color: "var(--ar-dark)" }}
                >
                  <Clock size={18} style={{ color: "var(--ar-gold)" }} aria-hidden="true" />
                  {t("contact.hours_title")}
                </h3>
                <dl className="space-y-2">
                  {hours.map((h, i) => {
                    const isClosed = h.time.toLowerCase().startsWith("ruhetag")
                      || h.time.toLowerCase().startsWith("closed")
                      || h.time.toLowerCase().startsWith("fermé");
                    return (
                      <div
                        key={i}
                        className="flex justify-between text-sm pb-2 border-b"
                        style={{ borderColor: "rgba(201,168,76,0.2)" }}
                      >
                        <dt className="font-medium" style={{ color: "var(--ar-dark)" }}>{h.day}</dt>
                        <dd style={{ color: isClosed ? "#c0392b" : "var(--ar-muted)" }}>{h.time}</dd>
                      </div>
                    );
                  })}
                </dl>
              </div>

              {/* Social */}
              <ul className="flex gap-4" aria-label="Soziale Netzwerke">
                <li>
                  <a
                    href={s.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer me"
                    aria-label={`${s.name} auf Instagram`}
                    className="w-10 h-10 rounded-full flex items-center justify-center transition-colors"
                    style={{ background: "rgba(201,168,76,0.12)" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(201,168,76,0.25)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(201,168,76,0.12)")}
                  >
                    <Instagram size={18} style={{ color: "var(--ar-gold)" }} aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href={s.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer me"
                    aria-label={`${s.name} auf Facebook`}
                    className="w-10 h-10 rounded-full flex items-center justify-center transition-colors"
                    style={{ background: "rgba(201,168,76,0.12)" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(201,168,76,0.25)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(201,168,76,0.12)")}
                  >
                    <Facebook size={18} style={{ color: "var(--ar-gold)" }} aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </motion.address>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        role="contentinfo"
        className="py-10"
        style={{ background: "var(--ar-dark)", color: "rgba(250,246,238,0.55)" }}
      >
        <div className="container mx-auto px-4 sm:px-6">
          {/* Gold top accent */}
          <div
            className="h-px mb-8"
            style={{ background: "linear-gradient(to right, transparent, var(--ar-gold), transparent)" }}
          />

          <div className="grid gap-8 md:grid-cols-4 text-sm" style={{ fontFamily: "Cabin, system-ui, sans-serif" }}>
            <div>
              <p
                className="font-['Abril_Fatface'] text-xl mb-2"
                style={{ color: s.footerNameColor || "var(--ar-gold)" }}
              >
                {s.name}
              </p>
              {s.footerSubtitle && (
                <p style={{ color: "rgba(250,246,238,0.5)" }}>{s.footerSubtitle}</p>
              )}
            </div>

            <nav aria-label="Footer Navigation">
              <h2
                className="font-semibold mb-3 text-xs uppercase tracking-wider"
                style={{ color: "var(--ar-cream)" }}
              >
                {t("nav.about")}
              </h2>
              <ul className="space-y-2">
                {[
                  { href: "/#about",       label: t("nav.about") },
                  { href: "/#menu",        label: t("nav.menu") },
                  { href: "/#gallery",     label: t("nav.gallery") },
                  { href: "/#reservation", label: t("nav.reservation") },
                ].map((l) => (
                  <li key={l.href}>
                    <a
                      href={l.href}
                      className="transition-colors hover:underline"
                      style={{ color: "rgba(250,246,238,0.55)" }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = "var(--ar-gold)")}
                      onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(250,246,238,0.55)")}
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Footer Kontakt">
              <h2
                className="font-semibold mb-3 text-xs uppercase tracking-wider"
                style={{ color: "var(--ar-cream)" }}
              >
                {t("contact.title")}
              </h2>
              <ul className="space-y-2">
                <li>{s.street}</li>
                <li>{s.city}</li>
                <li>
                  <a
                    href={`tel:${s.phone}`}
                    className="transition-colors hover:underline"
                    style={{ color: "rgba(250,246,238,0.55)" }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = "var(--ar-gold)")}
                    onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(250,246,238,0.55)")}
                  >
                    {s.phoneDisplay}
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${s.email}`}
                    className="transition-colors hover:underline"
                    style={{ color: "rgba(250,246,238,0.55)" }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = "var(--ar-gold)")}
                    onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(250,246,238,0.55)")}
                  >
                    {s.email}
                  </a>
                </li>
              </ul>
            </nav>

            <nav aria-label="Footer Rechtliches">
              <h2
                className="font-semibold mb-3 text-xs uppercase tracking-wider"
                style={{ color: "var(--ar-cream)" }}
              >
                {t("legal.label")}
              </h2>
              <ul className="space-y-2">
                <li>
                  <Link
                    to="/impressum"
                    className="transition-colors hover:underline"
                    style={{ color: "rgba(250,246,238,0.55)" }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = "var(--ar-gold)")}
                    onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(250,246,238,0.55)")}
                  >
                    {t("contact.imprint")}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/datenschutz"
                    className="transition-colors hover:underline"
                    style={{ color: "rgba(250,246,238,0.55)" }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = "var(--ar-gold)")}
                    onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(250,246,238,0.55)")}
                  >
                    {t("contact.privacy")}
                  </Link>
                </li>
              </ul>
            </nav>
          </div>

          <div
            className="mt-8 pt-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs border-t"
            style={{ borderColor: "rgba(201,168,76,0.15)", color: "rgba(250,246,238,0.35)" }}
          >
            <p>© {new Date().getFullYear()} {s.name}. {t("contact.rights")}</p>
            <p>{s.city}</p>
          </div>
        </div>
      </footer>
    </>
  );
};

export default ArabicContactFooter;
