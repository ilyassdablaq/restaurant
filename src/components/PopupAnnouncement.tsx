import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { Instagram, Facebook, X } from "lucide-react";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { useTenant } from "@/hooks/useTenant";
import { loadConsent } from "@/components/CookieBanner.logic";
import { getPopupIcon } from "@/lib/popupIcons";
import { getPopupPalette, hexToRgba } from "@/lib/popupColors";

function sessionKey(tenantId: string | null) {
  return `popup_seen_${tenantId ?? "default"}`;
}

// Shown once per browser tab session — reopens on the next visit/tab, but
// won't nag a guest who already dismissed it while browsing the same site.
export function PopupAnnouncement() {
  const { t } = useTranslation();
  const s = useRestaurantSettings();
  const tenant = useTenant();
  const [open, setOpen] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (s.popupVisible !== "true") return;
    if (!s.popupTitle.trim() && !s.popupMessage.trim()) return;
    try {
      if (sessionStorage.getItem(sessionKey(tenant?.id ?? null)) === "1") return;
    } catch {
      // sessionStorage unavailable (private mode) — fall through and show anyway
    }

    // Never stack on top of the cookie-consent modal on a first visit —
    // wait until the guest has decided before showing our own overlay.
    function tryOpen() {
      if (loadConsent() === null) {
        timerRef.current = window.setTimeout(tryOpen, 300);
        return;
      }
      setOpen(true);
    }
    tryOpen();
    return () => window.clearTimeout(timerRef.current);
  }, [s.popupVisible, s.popupTitle, s.popupMessage, tenant?.id]);

  function close() {
    setOpen(false);
    try {
      sessionStorage.setItem(sessionKey(tenant?.id ?? null), "1");
    } catch {
      // ignore — nothing to persist without sessionStorage
    }
  }

  const { cardBg, cardBorder, titleColor, bodyColor, closeColor, accent, accentFg } = getPopupPalette({
    popupBgColor: s.popupBgColor,
    popupTextColor: s.popupTextColor,
    popupAccentColor: s.popupAccentColor,
    siteBgColor: s.bgColor,
    siteAccentColor: s.accentColor,
  });
  const Icon = getPopupIcon(s.popupIcon);
  const buttonLabel = s.popupButtonLabel.trim() || t("popup.close_btn");
  const showSocial = s.popupShowSocial === "true" && (s.instagramUrl || s.facebookUrl || s.whatsappUrl);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(3px)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={close}
        >
          <motion.div
            className="relative w-full max-w-sm overflow-hidden rounded-xl p-7 text-center shadow-2xl shadow-black/30"
            style={{ background: cardBg, border: `1px solid ${cardBorder}` }}
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute inset-x-0 top-0 h-1" style={{ background: accent }} />

            <button
              type="button"
              onClick={close}
              className="absolute right-3 top-3 rounded-full p-1.5 transition-colors hover:bg-black/5"
              style={{ color: closeColor }}
              aria-label="Schließen"
            >
              <X size={16} />
            </button>

            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full shadow-md" style={{ background: accent }}>
              <Icon size={22} style={{ color: accentFg }} />
            </div>

            {s.popupTitle && (
              <h2 className="mt-4 font-serif text-xl font-semibold" style={{ color: titleColor }}>
                {s.popupTitle}
              </h2>
            )}

            {s.popupMessage && (
              <p className="mt-2.5 text-sm leading-relaxed whitespace-pre-line" style={{ color: bodyColor }}>
                {s.popupMessage}
              </p>
            )}

            {showSocial && (
              <div className="mt-4 flex items-center justify-center gap-2.5">
                {s.instagramUrl && (
                  <a
                    href={s.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer me"
                    aria-label="Instagram"
                    className="flex h-9 w-9 items-center justify-center rounded-full transition-opacity hover:opacity-80"
                    style={{ background: hexToRgba(accent, 0.12) }}
                  >
                    <Instagram size={16} style={{ color: accent }} />
                  </a>
                )}
                {s.facebookUrl && (
                  <a
                    href={s.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer me"
                    aria-label="Facebook"
                    className="flex h-9 w-9 items-center justify-center rounded-full transition-opacity hover:opacity-80"
                    style={{ background: hexToRgba(accent, 0.12) }}
                  >
                    <Facebook size={16} style={{ color: accent }} />
                  </a>
                )}
                {s.whatsappUrl && (
                  <a
                    href={s.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp"
                    className="flex h-9 w-9 items-center justify-center rounded-full transition-opacity hover:opacity-80"
                    style={{ backgroundColor: "#25D366" }}
                  >
                    <svg viewBox="0 0 32 32" width="16" height="16" fill="white" xmlns="http://www.w3.org/2000/svg">
                      <path d="M16 3C8.82 3 3 8.82 3 16c0 2.33.63 4.53 1.73 6.43L3 29l6.72-1.7A13 13 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3zm0 23.6a10.6 10.6 0 0 1-5.4-1.48l-.38-.23-3.99 1.01 1.04-3.88-.25-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.92c-.32-.16-1.88-.93-2.17-1.03-.29-.11-.5-.16-.71.16-.21.32-.81 1.03-1 1.24-.18.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.77-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.55.16-.18.21-.32.32-.53.11-.21.05-.4-.03-.55-.08-.16-.71-1.71-.97-2.34-.26-.61-.52-.53-.71-.54h-.6c-.21 0-.55.08-.84.4-.29.32-1.1 1.07-1.1 2.62 0 1.54 1.12 3.03 1.28 3.24.16.21 2.2 3.36 5.33 4.72.75.32 1.33.51 1.78.65.75.24 1.43.21 1.97.13.6-.09 1.88-.77 2.14-1.51.27-.74.27-1.38.19-1.51-.08-.13-.29-.21-.61-.37z"/>
                    </svg>
                  </a>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={close}
              className="btn-template mt-6 w-full rounded-sm px-5 py-2.5 text-sm font-medium transition-colors hover:opacity-90"
              style={{ background: accent, color: accentFg }}
            >
              {buttonLabel}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
