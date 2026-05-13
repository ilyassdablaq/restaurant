import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

const STORAGE_KEY = "cookie_notice_v1";

export function CookieBanner() {
  const { t } = useTranslation();
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEY) === "dismissed"; } catch { return true; }
  });

  if (dismissed) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/60 bg-background/95 backdrop-blur-sm px-4 py-3 shadow-lg">
      <div className="container mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 max-w-5xl">
        <p className="text-xs text-muted-foreground leading-relaxed">
          {t("cookie_banner.text")}{" "}
          <Link to="/platform/datenschutz" className="underline hover:text-foreground transition-colors">
            {t("cookie_banner.link")}
          </Link>
          .
        </p>
        <button
          type="button"
          onClick={() => {
            try { localStorage.setItem(STORAGE_KEY, "dismissed"); } catch { /* ignore */ }
            setDismissed(true);
          }}
          className="shrink-0 rounded-sm border border-border px-4 py-1.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors"
        >
          {t("cookie_banner.btn")}
        </button>
      </div>
    </div>
  );
}
