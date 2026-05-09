import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const ArabicHeader = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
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
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const close = () => setMobileOpen(false);
    window.addEventListener("scroll", close, { passive: true });
    return () => window.removeEventListener("scroll", close);
  }, [mobileOpen]);

  const scrollToSection = (href: string) => {
    const el = document.querySelector(href);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 80;
    window.scrollTo({ top: y, behavior: "smooth" });
  };

  const handleClick = (href: string) => {
    setMobileOpen(false);
    const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
    if (location.pathname === "/") {
      scrollToSection(href);
    } else {
      navigate(`/${query}${href}`);
    }
  };

  const logoClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setMobileOpen(false);
    const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
    if (location.pathname !== "/") { navigate(`/${query}`); return; }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded"
        style={{ backgroundColor: "var(--ar-gold)", color: "var(--ar-dark)" }}
      >
        {t("nav.about")}
      </a>

      <header
        role="banner"
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled ? "ar-glass-header py-3" : "py-5 bg-transparent"
        }`}
      >
        <div className="container mx-auto px-4 sm:px-6 flex items-center justify-between">
          {/* Logo */}
          <a
            href="/"
            onClick={logoClick}
            aria-label={`${s.name} – Startseite`}
            className="font-['Abril_Fatface'] text-2xl md:text-3xl tracking-wide"
            style={{ color: "var(--ar-gold)" }}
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
          <nav aria-label="Hauptnavigation" className="hidden md:flex items-center gap-7">
            {navLinks.map((l) => (
              <button
                key={l.href}
                type="button"
                onClick={() => handleClick(l.href)}
                className="text-xs font-semibold tracking-[0.18em] uppercase transition-colors duration-300"
                style={{ color: "rgba(250,246,238,0.75)", fontFamily: "Cabin, system-ui, sans-serif" }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "var(--ar-gold)")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(250,246,238,0.75)")}
              >
                {l.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleClick("#reservation")}
              className="ar-btn-gold"
            >
              {t("nav.reserve_btn")}
            </button>
            <LanguageSwitcher />
          </nav>

          {/* Mobile toggle */}
          <button
            type="button"
            className="md:hidden p-2"
            style={{ color: "var(--ar-gold)" }}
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
              className="md:hidden ar-glass-header border-t overflow-hidden"
              style={{ borderColor: "rgba(201,168,76,0.2)" }}
            >
              <nav aria-label="Mobile Navigation" className="flex flex-col py-4 px-6">
                {navLinks.map((l) => (
                  <button
                    key={l.href}
                    type="button"
                    onClick={() => handleClick(l.href)}
                    className="py-3 text-left text-sm font-semibold tracking-wide uppercase border-b transition-colors"
                    style={{
                      color: "rgba(250,246,238,0.8)",
                      borderColor: "rgba(201,168,76,0.15)",
                      fontFamily: "Cabin, system-ui, sans-serif",
                    }}
                  >
                    {l.label}
                  </button>
                ))}
                <div className="pt-4 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleClick("#reservation")}
                    className="ar-btn-gold flex-1 text-center"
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

export default ArabicHeader;
