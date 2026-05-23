import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Monitor, Tablet, Smartphone, RotateCw, ExternalLink, Loader2 } from "lucide-react";

// Width presets in CSS pixels. An iframe with these explicit widths
// gets its own viewport, so the page's @media queries fire correctly.
const VIEWPORTS = {
  mobile:  { width: 375,  height: 812, label: "Mobile",  icon: Smartphone },
  tablet:  { width: 820,  height: 1180, label: "Tablet",  icon: Tablet },
  desktop: { width: 1440, height: 900, label: "Desktop", icon: Monitor },
} as const;

type Viewport = keyof typeof VIEWPORTS;

export function PreviewTab({ restaurantSlug }: { restaurantSlug: string | null }) {
  const { t } = useTranslation();
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);

  if (!restaurantSlug) {
    return (
      <div className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
        {t("admin.preview_no_slug", { defaultValue: "Kein Restaurant-Slug verfügbar. Vorschau benötigt ein gespeichertes Restaurant." })}
      </div>
    );
  }

  const src = `/?r=${encodeURIComponent(restaurantSlug)}`;
  const { width, height, label } = VIEWPORTS[viewport];
  const Icon = VIEWPORTS[viewport].icon;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="rounded-lg border border-warm-dark/15 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          {/* Viewport switcher */}
          <div className="flex items-center gap-1 rounded-md border border-warm-dark/15 p-1">
            {(Object.keys(VIEWPORTS) as Viewport[]).map((vp) => {
              const VpIcon = VIEWPORTS[vp].icon;
              const active = viewport === vp;
              return (
                <button
                  key={vp}
                  type="button"
                  onClick={() => setViewport(vp)}
                  aria-pressed={active}
                  className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-warm-dark text-warm-cream"
                      : "text-warm-dark/60 hover:text-warm-dark hover:bg-warm-cream/50"
                  }`}
                >
                  <VpIcon size={14} />
                  <span className="hidden sm:inline">{t(`admin.preview_${vp}`, { defaultValue: VIEWPORTS[vp].label })}</span>
                </button>
              );
            })}
          </div>

          {/* Resolution indicator */}
          <span className="text-xs text-warm-dark/40 tabular-nums">
            <Icon size={12} className="inline mr-1 -mt-0.5" />
            {width} × {height}
          </span>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => { setReloadKey((k) => k + 1); setLoading(true); }}
              className="flex items-center gap-1.5 rounded-sm border border-warm-dark/20 px-3 py-1.5 text-xs font-medium text-warm-dark/70 hover:bg-warm-dark hover:text-warm-cream transition-colors"
              aria-label={t("admin.preview_reload", { defaultValue: "Neu laden" })}
            >
              <RotateCw size={13} />
              <span className="hidden sm:inline">{t("admin.preview_reload", { defaultValue: "Neu laden" })}</span>
            </button>
            <a
              href={src}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-sm border border-warm-dark/20 px-3 py-1.5 text-xs font-medium text-warm-dark/70 hover:bg-warm-dark hover:text-warm-cream transition-colors"
            >
              <ExternalLink size={13} />
              <span className="hidden sm:inline">{t("admin.preview_open_new", { defaultValue: "In neuem Tab" })}</span>
            </a>
          </div>
        </div>
        <p className="border-t border-warm-dark/10 px-4 py-2 text-xs text-warm-dark/45">
          {t("admin.preview_hint", { defaultValue: "Aenderungen in anderen Tabs werden nach Klick auf 'Neu laden' sichtbar." })}
        </p>
      </div>

      {/* Iframe stage */}
      <div className="rounded-lg border border-warm-dark/15 bg-warm-cream/40 p-4 sm:p-6 overflow-x-auto">
        <div
          className="relative mx-auto rounded-lg overflow-hidden bg-white shadow-lg"
          style={{ width: Math.min(width, typeof window !== "undefined" ? window.innerWidth - 96 : width), maxWidth: width }}
        >
          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-warm-cream/80 backdrop-blur-sm">
              <Loader2 className="animate-spin text-accent" size={28} />
            </div>
          )}
          <iframe
            key={reloadKey}
            src={src}
            title={`${label} preview`}
            onLoad={() => setLoading(false)}
            className="block border-0"
            style={{ width: "100%", height, background: "white" }}
            // sandbox left off intentionally — same-origin iframe needs full
            // access so Supabase auth/state and Service Worker behave normally
          />
        </div>
      </div>
    </div>
  );
}
