import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const navLinks = [
  { label: "Über uns", href: "#about" },
  { label: "Speisekarte", href: "#menu" },
  { label: "Galerie", href: "#gallery" },
  { label: "Reservierung", href: "#reservation" },
  { label: "Kontakt", href: "#contact" },
];

const Header = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleClick = (href: string) => {
    setMobileOpen(false);
    document.querySelector(href)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? "glass-header py-3" : "py-5 bg-transparent"
      }`}
    >
      <div className="container mx-auto px-4 sm:px-6 flex items-center justify-between">
        <a href="#" className="font-serif text-2xl md:text-3xl font-bold tracking-wide text-orange-500">
          Farina
        </a>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((l) => (
            <button
              key={l.href}
              onClick={() => handleClick(l.href)}
              className="text-sm font-medium tracking-wide text-foreground/80 hover:text-accent transition-colors duration-300 uppercase"
            >
              {l.label}
            </button>
          ))}
          <button
            onClick={() => handleClick("#reservation")}
            className="px-5 py-2.5 bg-accent text-accent-foreground text-sm font-medium tracking-wide rounded-sm hover:bg-accent/90 transition-colors"
          >
            Tisch reservieren
          </button>
        </nav>

        {/* Mobile toggle */}
        <button
          className="md:hidden text-foreground"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden glass-header overflow-hidden"
          >
            <nav className="flex flex-col items-center gap-4 py-6">
              {navLinks.map((l) => (
                <button
                  key={l.href}
                  onClick={() => handleClick(l.href)}
                  className="text-sm font-medium tracking-wide text-foreground/80 hover:text-accent transition-colors uppercase"
                >
                  {l.label}
                </button>
              ))}
              <button
                onClick={() => handleClick("#reservation")}
                className="mt-2 px-6 py-2.5 bg-accent text-accent-foreground text-sm font-medium tracking-wide rounded-sm"
              >
                Tisch reservieren
              </button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Header;
