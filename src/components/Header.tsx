import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import LanguageSwitcher from "./LanguageSwitcher";

const Header = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const s = useRestaurantSettings();
  const { t } = useTranslation();

  // Stays in sync with which sections actually render on the page —
  // see Index.tsx and the layout components.
  const navLinks = [
    { label: t("nav.about"),                          href: "#about" },
    { label: s.menuSectionTitle || t("nav.menu"),     href: "#menu" },
    { label: t("nav.gallery"),                        href: "#gallery" },
    ...(s.showBlogSection ? [{ label: t("nav.news"), href: "#blog" }] : []),
    { label: t("nav.career"),                         href: "#karriere" },
    { label: t("nav.reservation"),                    href: "#reservation" },
    { label: t("nav.contact"),                        href: "#contact" },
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
    const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
    if (location.pathname === "/") {
      scrollToSection(href);
    } else {
      navigate(`/${query}${href}`);
    }
  };

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-accent focus:text-accent-foreground focus:px-4 focus:py-2 focus:rounded-sm"
      >
        {t("nav.about")}
      </a>
    <header
      role="banner"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? "glass-header py-3" : "py-5 bg-transparent"
      }`}
    >
      <div className="container mx-auto px-4 sm:px-6 flex items-center justify-between">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            setMobileOpen(false);
            const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
            if (location.pathname !== "/") { navigate(`/${query}`); return; }
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          aria-label={`${s.name} – Startseite`}
          className="font-serif text-2xl md:text-3xl font-bold tracking-wide text-accent"
        >
          {s.logoUrl ? (
            <img
              src={s.logoUrl}
              alt={`Logo ${s.name}`}
              width="160"
              height="40"
              decoding="async"
              fetchPriority="high"
              className="h-10 w-auto object-contain"
            />
          ) : (
            s.name
          )}
        </a>

        {/* Desktop nav */}
        <nav aria-label="Hauptnavigation" className="hidden md:flex items-center gap-8">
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
            className="btn-template px-5 py-2.5 bg-accent text-accent-foreground text-sm font-medium tracking-wide rounded-sm hover:bg-accent/90 transition-colors"
          >
            {t("nav.reserve_btn")}
          </button>
          <LanguageSwitcher />
        </nav>

        {/* Mobile toggle */}
        <button
          type="button"
          className="md:hidden p-2 text-foreground"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-expanded={mobileOpen}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="md:hidden glass-header border-t border-border/20 overflow-hidden"
          >
            <nav aria-label="Mobile Navigation" className="flex flex-col py-4 px-6">
              {navLinks.map((l) => (
                <button
                  key={l.href}
                  type="button"
                  onClick={() => handleClick(l.href)}
                  className="py-3 text-left text-base font-medium tracking-wide text-foreground/80 hover:text-accent transition-colors border-b border-border/10 last:border-0"
                >
                  {l.label}
                </button>
              ))}
              <div className="pt-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleClick("#reservation")}
                  className="btn-template flex-1 py-2.5 bg-accent text-accent-foreground text-sm font-medium tracking-wide rounded-sm text-center"
                >
                  {t("nav.reserve_btn")}
                </button>
                <LanguageSwitcher />
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
    </>
  );
};

export default Header;
