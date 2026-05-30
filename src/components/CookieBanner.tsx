import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";

const STORAGE_KEY = "cookie_consent_v2";

interface ConsentState {
  statistics: boolean;
  marketing: boolean;
}

function loadConsent(): ConsentState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ConsentState) : null;
  } catch {
    return null;
  }
}

function saveConsent(state: ConsentState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch { /* ignore */ }
}

// Shared open-state so the footer link can trigger the modal
let _setOpen: ((v: boolean) => void) | null = null;

export function openCookieSettings() {
  _setOpen?.(true);
}

interface ToggleProps {
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}

function Toggle({ checked, disabled, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
        disabled
          ? "cursor-not-allowed opacity-50 bg-accent"
          : checked
          ? "bg-accent cursor-pointer"
          : "bg-border cursor-pointer"
      }`}
    >
      <span
        className="inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform"
        style={{ transform: checked ? "translateX(18px)" : "translateX(2px)" }}
      />
    </button>
  );
}

export function CookieBanner() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [statistics, setStatistics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  // Register setter so openCookieSettings() works
  useEffect(() => {
    _setOpen = setOpen;
    return () => { _setOpen = null; };
  }, []);

  // Show banner on first visit (no consent stored yet)
  useEffect(() => {
    if (loadConsent() === null) {
      setOpen(true);
    }
  }, []);

  function accept(stats: boolean, mktg: boolean) {
    saveConsent({ statistics: stats, marketing: mktg });
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(2px)" }}
    >
      <div className="w-full max-w-lg rounded-xl border border-border/70 bg-background shadow-2xl shadow-black/20">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-border/60 px-5 py-4">
          <div>
            <p className="text-sm font-semibold text-foreground">
              {t("cookie_consent.title")}
            </p>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              {t("cookie_consent.intro")}{" "}
              <Link
                to="/platform/datenschutz"
                className="underline hover:text-foreground transition-colors"
                onClick={() => setOpen(false)}
              >
                {t("cookie_consent.privacy_link")}
              </Link>
              .
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              // Closing without deciding = accept only necessary
              accept(false, false);
            }}
            className="mt-0.5 shrink-0 text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Schließen"
          >
            <X size={16} />
          </button>
        </div>

        {/* Categories */}
        <div className="divide-y divide-border/50 px-5">
          {/* Notwendig */}
          <div className="flex items-start gap-4 py-4">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-foreground">{t("cookie_consent.necessary_title")}</p>
              <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">
                {t("cookie_consent.necessary_desc")}
              </p>
            </div>
            <Toggle checked disabled onChange={() => {}} />
          </div>

          {/* Statistik */}
          <div className="flex items-start gap-4 py-4">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-foreground">{t("cookie_consent.statistics_title")}</p>
              <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">
                {t("cookie_consent.statistics_desc")}
              </p>
            </div>
            <Toggle checked={statistics} onChange={setStatistics} />
          </div>

          {/* Marketing */}
          <div className="flex items-start gap-4 py-4">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-foreground">{t("cookie_consent.marketing_title")}</p>
              <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">
                {t("cookie_consent.marketing_desc")}
              </p>
            </div>
            <Toggle checked={marketing} onChange={setMarketing} />
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-2 border-t border-border/60 px-5 py-4">
          <button
            type="button"
            onClick={() => accept(statistics, marketing)}
            className="flex-1 rounded-md border border-border/70 bg-secondary/50 px-4 py-2 text-xs font-medium text-foreground hover:bg-secondary transition-colors"
          >
            {t("cookie_consent.save_btn")}
          </button>
          <button
            type="button"
            onClick={() => accept(true, true)}
            className="flex-1 rounded-md bg-foreground px-4 py-2 text-xs font-semibold text-background hover:bg-foreground/90 transition-colors"
          >
            {t("cookie_consent.accept_all_btn")}
          </button>
        </div>
      </div>
    </div>
  );
}
