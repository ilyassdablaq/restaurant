import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import LanguageSwitcher from "./LanguageSwitcher";

const Header = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const s = useRestaurantSettings();
  const { t } = useTranslation();

  const navLinks = [
    { label: t("nav.about"),       href: "#about" },
    { label: t("nav.menu"),        href: "#menu" },
    { label: t("nav.gallery"),     href: "#gallery" },
    { label: t("nav.career"),      href: "#karriere" },
    { label: t("nav.reservation"), href: "#reservation" },
    { label: t("nav.contact"),     href: "#contact" },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const closeMenu = () => setMobileOpen(false);
    window.addEventListener("scroll", closeMenu, { passive: true });
    window.addEventListener("touchmove", closeMenu, { passive: true });
    return () => {
      window.removeEventListener("scroll", closeMenu);
      window.removeEventListener("touchmove", closeMenu);
    };
  }, [mobileOpen]);

  const scrollToSection = (href: string) => {
    const element = document.querySelector(href);
    if (!element) return;
    const y = element.getBoundingClientRect().top + window.scrollY - 96;
    window.scrollTo({ top: y, behavior: "smooth" });
  };

  useEffect(() => {
    if (location.pathname !== "/" || !location.hash) return;
    const timer = window.setTimeout(() => scrollToSection(location.hash), 140);
    return () => window.clearTimeout(timer);
  }, [location.pathname, location.hash]);

  const handleClick = (href: string) => {
    setMobileOpen(false);
    navigate(`/${href}`);
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? "glass-header py-3" : "py-5 bg-transparent"
      }`}
    >
      <div className="container mx-auto px-4 sm:px-6 flex items-center justify-between">
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setMobileOpen(false);
            if (location.pathname !== "/") { navigate("/"); return; }
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="font-serif text-2xl md:text-3xl font-bold tracking-wide text-orange-500"
        >
          {s.logoUrl ? (
            <img src={s.logoUrl} alt={s.name} className="h-10 w-auto object-contain" />
          ) : (
            s.name
          )}
        </a>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((l) => (
            <button
              key={l.href}
              type="button"
              onClick={() => handleClick(l.href)}
              className="text-sm font-medium tracking-wide text-foreground/80 hover:text-accent transition-colors duration-300 uppercase"
            >
              {l.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleClick("#reservation")}
            className="px-5 py-2.5 bg-accent text-accent-foreground text-sm font-medium tracking-wide rounded-sm hover:bg-accent/90 transition-colors"
          >
            {t("nav.reserve_btn")}
          </button>
          <LanguageSwitcher />
        </nav>

        {/* Mobile toggle */}
        <button
          type="button"
          className="md:hidden text-foreground"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-expanded={mobileOpen}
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
                  type="button"
                  onClick={() => handleClick(l.href)}
                  className="text-sm font-medium tracking-wide text-foreground/80 hover:text-accent transition-colors uppercase"
                >
                  {l.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleClick("#reservation")}
                className="mt-2 px-6 py-2.5 bg-accent text-accent-foreground text-sm font-medium tracking-wide rounded-sm"
              >
                {t("nav.reserve_btn")}
              </button>
              <LanguageSwitcher />
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Header;
