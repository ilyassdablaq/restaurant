import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { MapPin, Phone, Mail, Clock, Instagram, Facebook } from "lucide-react";
import { Link } from "react-router-dom";
import { restaurantConfig } from "@/config/restaurant";

const { name, contact, hours, social, maps } = restaurantConfig;

const ContactFooter = () => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  return (
    <>
      <section id="contact" className="section-padding bg-secondary/30" ref={ref}>
        <div className="container mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="text-center max-w-2xl mx-auto mb-12"
          >
            <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">Besuchen Sie uns</p>
            <h2 className="font-serif text-3xl md:text-5xl font-bold text-foreground">Kontakt & Anfahrt</h2>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-10">
            {/* Map */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={inView ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="rounded-sm overflow-hidden h-80 md:h-full min-h-[320px]"
            >
              <iframe
                src={`https://www.google.com/maps?output=embed&q=${maps.query}`}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title={`Restaurant ${name} Standort`}
              />
            </motion.div>

            {/* Info */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={inView ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="space-y-8"
            >
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <MapPin className="text-accent mt-1 shrink-0" size={18} />
                  <div>
                    <p className="font-medium text-foreground">Restaurant {name}</p>
                    <p className="text-muted-foreground text-sm">{contact.address.street}, {contact.address.city}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="text-accent shrink-0" size={18} />
                  <a href={`tel:${contact.phone}`} className="text-muted-foreground text-sm hover:text-accent transition-colors">
                    {contact.phoneDisplay}
                  </a>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="text-accent shrink-0" size={18} />
                  <a href={`mailto:${contact.email}`} className="text-muted-foreground text-sm hover:text-accent transition-colors">
                    {contact.email}
                  </a>
                </div>
              </div>

              <div>
                <h3 className="font-serif text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Clock size={18} className="text-accent" /> Öffnungszeiten
                </h3>
                <div className="space-y-2">
                  {hours.map((h) => (
                    <div key={h.day} className="flex justify-between text-sm border-b border-border/30 pb-2">
                      <span className="text-foreground font-medium">{h.day}</span>
                      <span className={h.time.startsWith("Ruhetag") ? "text-terracotta" : "text-muted-foreground"}>{h.time}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-4">
                <a href={social.instagram} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center hover:bg-accent/20 transition-colors">
                  <Instagram size={18} className="text-accent" />
                </a>
                <a href={social.facebook} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center hover:bg-accent/20 transition-colors">
                  <Facebook size={18} className="text-accent" />
                </a>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-warm-dark text-warm-cream/60 py-8">
        <div className="container mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
          <p className="font-serif text-orange-500 text-lg font-bold">{name}</p>
          <p>© {new Date().getFullYear()} Restaurant {name}. Alle Rechte vorbehalten.</p>
          <div className="flex gap-4">
            <Link to="/impressum" className="hover:text-warm-cream transition-colors">Impressum</Link>
            <Link to="/datenschutz" className="hover:text-warm-cream transition-colors">Datenschutz</Link>
          </div>
        </div>
      </footer>
    </>
  );
};

export default ContactFooter;
