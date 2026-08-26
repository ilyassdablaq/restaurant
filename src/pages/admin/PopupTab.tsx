import { useState, useEffect, useRef } from "react";
import { Save, Loader2, Instagram, Facebook, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { loadSettings, saveSettings, type RestaurantSettings } from "@/hooks/useRestaurantSettings";
import { toast } from "@/components/ui/sonner";
import { POPUP_ICON_KEYS, getPopupIcon, type PopupIconKey } from "@/lib/popupIcons";
import { getPopupPalette, hexBrightness, hexToRgba } from "@/lib/popupColors";
import { shouldBlockEnable } from "./PopupTab.logic";

// The admin shell locks --accent/--background to a neutral admin theme
// (AccentColorProvider adminMode=true), so this preview computes colors from
// the restaurant's actual saved accentColor/bgColor directly via the same
// getPopupPalette() the public PopupAnnouncement uses, instead of relying on
// those CSS variables.
function PopupPreview({
  title,
  message,
  icon,
  buttonLabel,
  popupAccentColor,
  popupBgColor,
  popupTextColor,
  siteAccentColor,
  siteBgColor,
  showSocial,
  hasInstagram,
  hasFacebook,
  hasWhatsapp,
}: {
  title: string;
  message: string;
  icon: string;
  buttonLabel: string;
  popupAccentColor: string;
  popupBgColor: string;
  popupTextColor: string;
  siteAccentColor: string;
  siteBgColor: string;
  showSocial: boolean;
  hasInstagram: boolean;
  hasFacebook: boolean;
  hasWhatsapp: boolean;
}) {
  const { cardBg, cardBorder, titleColor, bodyColor, closeColor, accent, accentFg } = getPopupPalette({
    popupBgColor,
    popupTextColor,
    popupAccentColor,
    siteBgColor,
    siteAccentColor,
  });
  const Icon = getPopupIcon(icon);

  return (
    <div
      className="relative mx-auto w-full max-w-sm overflow-hidden rounded-xl p-7 text-center shadow-lg"
      style={{ background: cardBg, border: `1px solid ${cardBorder}` }}
    >
      <div className="absolute inset-x-0 top-0 h-1" style={{ background: accent }} />
      <div className="absolute right-3 top-3 text-lg leading-none" style={{ color: closeColor }} aria-hidden>
        ✕
      </div>
      <div
        className="mx-auto flex h-12 w-12 items-center justify-center rounded-full"
        style={{ background: accent }}
      >
        <Icon size={22} style={{ color: accentFg }} />
      </div>
      <h2 className="mt-4 font-serif text-xl font-semibold" style={{ color: titleColor }}>
        {title || "—"}
      </h2>
      {message && (
        <p className="mt-2.5 text-sm leading-relaxed whitespace-pre-line" style={{ color: bodyColor }}>
          {message}
        </p>
      )}
      {showSocial && (hasInstagram || hasFacebook || hasWhatsapp) && (
        <div className="mt-4 flex items-center justify-center gap-2.5">
          {hasInstagram && (
            <div className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: hexToRgba(accent, 0.12) }}>
              <Instagram size={16} style={{ color: accent }} />
            </div>
          )}
          {hasFacebook && (
            <div className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: hexToRgba(accent, 0.12) }}>
              <Facebook size={16} style={{ color: accent }} />
            </div>
          )}
          {hasWhatsapp && (
            <div className="flex h-9 w-9 items-center justify-center rounded-full" style={{ backgroundColor: "#25D366" }}>
              <svg viewBox="0 0 32 32" width="16" height="16" fill="white" xmlns="http://www.w3.org/2000/svg">
                <path d="M16 3C8.82 3 3 8.82 3 16c0 2.33.63 4.53 1.73 6.43L3 29l6.72-1.7A13 13 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3zm0 23.6a10.6 10.6 0 0 1-5.4-1.48l-.38-.23-3.99 1.01 1.04-3.88-.25-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.92c-.32-.16-1.88-.93-2.17-1.03-.29-.11-.5-.16-.71.16-.21.32-.81 1.03-1 1.24-.18.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.77-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.55.16-.18.21-.32.32-.53.11-.21.05-.4-.03-.55-.08-.16-.71-1.71-.97-2.34-.26-.61-.52-.53-.71-.54h-.6c-.21 0-.55.08-.84.4-.29.32-1.1 1.07-1.1 2.62 0 1.54 1.12 3.03 1.28 3.24.16.21 2.2 3.36 5.33 4.72.75.32 1.33.51 1.78.65.75.24 1.43.21 1.97.13.6-.09 1.88-.77 2.14-1.51.27-.74.27-1.38.19-1.51-.08-.13-.29-.21-.61-.37z"/>
              </svg>
            </div>
          )}
        </div>
      )}
      <div
        className="mt-6 w-full rounded-sm px-5 py-2.5 text-sm font-medium"
        style={{ background: accent, color: accentFg }}
      >
        {buttonLabel}
      </div>
    </div>
  );
}

function ColorField({
  label,
  value,
  fallback,
  onChange,
  resetLabel,
}: {
  label: string;
  value: string;
  fallback: string;
  onChange: (v: string) => void;
  resetLabel: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-warm-dark/70">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value || fallback}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-12 cursor-pointer rounded border border-warm-dark/20 bg-white p-0.5"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={fallback}
          maxLength={20}
          className="w-28 rounded-sm border border-warm-dark/20 bg-white px-2.5 py-2 text-sm font-mono focus:border-accent focus:outline-none"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="flex items-center gap-1 text-xs text-warm-dark/40 transition-colors hover:text-warm-dark"
            title={resetLabel}
          >
            <RotateCcw size={12} />
          </button>
        )}
      </div>
    </div>
  );
}

export function PopupTab({ restaurantId }: { restaurantId: string }) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [buttonLabel, setButtonLabel] = useState("");
  const [icon, setIcon] = useState<string>("megaphone");
  const [popupBgColor, setPopupBgColor] = useState("");
  const [popupTextColor, setPopupTextColor] = useState("");
  const [popupAccentColor, setPopupAccentColor] = useState("");
  const [showSocial, setShowSocial] = useState(false);
  const [accentColor, setAccentColor] = useState("");
  const [bgColor, setBgColor] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [facebookUrl, setFacebookUrl] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  // Which restaurant the fields above were loaded for — see SettingsTab.tsx
  // for why this matters: this tab autosaves on a debounce, so a stray edit
  // between a restaurant switch and this load resolving would otherwise save
  // the previous restaurant's values into the new restaurant's row.
  const [fieldsRestaurantId, setFieldsRestaurantId] = useState<string | null>(null);
  const autoSaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipNextAutoSave = useRef(true);

  useEffect(() => {
    setIsLoading(true);
    loadSettings(restaurantId).then((s) => {
      setVisible(s.popupVisible === "true");
      setTitle(s.popupTitle);
      setMessage(s.popupMessage);
      setButtonLabel(s.popupButtonLabel);
      setIcon(s.popupIcon || "megaphone");
      setPopupBgColor(s.popupBgColor);
      setPopupTextColor(s.popupTextColor);
      setPopupAccentColor(s.popupAccentColor);
      setShowSocial(s.popupShowSocial === "true");
      setAccentColor(s.accentColor);
      setBgColor(s.bgColor);
      setInstagramUrl(s.instagramUrl);
      setFacebookUrl(s.facebookUrl);
      setWhatsappUrl(s.whatsappUrl);
      skipNextAutoSave.current = true;
      setFieldsRestaurantId(restaurantId);
      setIsLoading(false);
    });
  }, [restaurantId]);

  const buildSettings = (updatedVisible: boolean, current: RestaurantSettings): RestaurantSettings => ({
    ...current,
    popupVisible: updatedVisible ? "true" : "false",
    popupTitle: title,
    popupMessage: message,
    popupButtonLabel: buttonLabel,
    popupIcon: icon,
    popupBgColor,
    popupTextColor,
    popupAccentColor,
    popupShowSocial: showSocial ? "true" : "false",
  });

  const saveAll = async (updatedVisible: boolean) => {
    setIsSaving(true);
    const current = await loadSettings(restaurantId);
    const toSave = buildSettings(updatedVisible, current);
    const err = await saveSettings(toSave, restaurantId);
    setIsSaving(false);
    return err;
  };

  // Debounced auto-save — a "Speichern" click is easy to miss (e.g. after
  // flipping the toggle first), so this mirrors DesignTab's autosave and
  // avoids ending up with popupVisible=true but stale/empty content.
  useEffect(() => {
    if (isLoading || fieldsRestaurantId !== restaurantId) return;
    if (skipNextAutoSave.current) {
      skipNextAutoSave.current = false;
      return;
    }
    if (autoSaveTimeoutRef.current) clearTimeout(autoSaveTimeoutRef.current);
    autoSaveTimeoutRef.current = setTimeout(() => {
      void saveAll(visible);
    }, 1200);
    return () => {
      if (autoSaveTimeoutRef.current) clearTimeout(autoSaveTimeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, message, buttonLabel, icon, popupBgColor, popupTextColor, popupAccentColor, showSocial]);

  const toggleVisible = async () => {
    const next = !visible;
    if (next && shouldBlockEnable(title, message)) {
      toast.error(t("admin.popup_empty_warning", { defaultValue: "Bitte zuerst einen Titel oder eine Nachricht eingeben." }));
      return;
    }
    setVisible(next);
    const err = await saveAll(next);
    if (err) {
      toast.error(`Fehler: ${err}`);
      setVisible(!next);
    }
  };

  const handleSave = async () => {
    const err = await saveAll(visible);
    if (err) {
      toast.error(`Fehler: ${err}`);
    } else {
      toast.success(t("admin.popup_save_ok"));
    }
  };

  if (isLoading || fieldsRestaurantId !== restaurantId) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin text-accent" />
      </div>
    );
  }

  const hasAnySocial = !!(instagramUrl || facebookUrl || whatsappUrl);

  return (
    <div className="space-y-6">
      {/* Ein-/ausblenden */}
      <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-xl font-semibold">{t("admin.popup_section_title")}</h3>
            <p className="mt-1 text-sm text-warm-dark/55">{t("admin.popup_section_desc")}</p>
          </div>
          <button
            type="button"
            onClick={() => void toggleVisible()}
            disabled={isSaving}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none disabled:opacity-50 ${
              visible ? "bg-accent" : "bg-warm-dark/20"
            }`}
          >
            <span className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ${
              visible ? "translate-x-5" : "translate-x-0"
            }`} />
          </button>
        </div>
        <p className="mt-3 text-xs text-warm-dark/40">
          Status:{" "}
          <span className={visible ? "text-green-600 font-medium" : "text-red-500 font-medium"}>
            {visible ? t("admin.popup_visible") : t("admin.popup_hidden")}
          </span>
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          {/* Inhalt */}
          <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.popup_field_title")}</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t("admin.popup_title_placeholder")}
                maxLength={100}
                className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.popup_field_message")}</label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t("admin.popup_message_placeholder")}
                maxLength={500}
                className="w-full resize-none rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
              />
              <p className="mt-1 text-right text-xs text-warm-dark/30">{message.length}/500</p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-warm-dark/70">{t("admin.popup_field_button_label")}</label>
              <input
                type="text"
                value={buttonLabel}
                onChange={(e) => setButtonLabel(e.target.value)}
                placeholder={t("popup.close_btn")}
                maxLength={40}
                className="w-full rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={isSaving}
                className="flex items-center gap-2 rounded-sm bg-accent px-5 py-2 text-sm font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
              >
                {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                {t("admin.save") || "Speichern"}
              </button>
            </div>
          </section>

          {/* Icon */}
          <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
            <label className="mb-3 block text-xs font-medium text-warm-dark/70">{t("admin.popup_field_icon")}</label>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {POPUP_ICON_KEYS.map((key: PopupIconKey) => {
                const IconComp = getPopupIcon(key);
                const active = icon === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setIcon(key)}
                    title={t(`admin.popup_icon_${key}`)}
                    className={`flex flex-col items-center gap-1 rounded-sm border px-2 py-2.5 transition-colors ${
                      active ? "border-accent bg-accent/10" : "border-warm-dark/15 hover:bg-warm-cream"
                    }`}
                  >
                    <IconComp size={18} className={active ? "text-accent" : "text-warm-dark/60"} />
                    <span className={`text-[10px] leading-none ${active ? "text-accent font-medium" : "text-warm-dark/50"}`}>
                      {t(`admin.popup_icon_${key}`)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Farben */}
          <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
            <label className="mb-3 block text-xs font-medium text-warm-dark/70">{t("admin.design_colors_title")}</label>
            <div className="grid gap-4 sm:grid-cols-3">
              <ColorField
                label={t("admin.settings_accent_color")}
                value={popupAccentColor}
                fallback={accentColor || "#5f7d66"}
                onChange={setPopupAccentColor}
                resetLabel={t("admin.design_colors_reset")}
              />
              <ColorField
                label={t("admin.design_col_bg")}
                value={popupBgColor}
                fallback={hexBrightness(bgColor || "#ffffff") < 128 ? "#211f1a" : "#fffdfb"}
                onChange={setPopupBgColor}
                resetLabel={t("admin.design_colors_reset")}
              />
              <ColorField
                label={t("admin.design_col_text")}
                value={popupTextColor}
                fallback={hexBrightness(bgColor || "#ffffff") < 128 ? "#f5f0e8" : "#1a1a1a"}
                onChange={setPopupTextColor}
                resetLabel={t("admin.design_colors_reset")}
              />
            </div>
          </section>

          {/* Social Media */}
          <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-semibold text-warm-dark">{t("admin.popup_social_title")}</h4>
                <p className="mt-0.5 text-xs text-warm-dark/55">{t("admin.popup_social_desc")}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowSocial((v) => !v)}
                disabled={!hasAnySocial}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none disabled:cursor-not-allowed disabled:opacity-40 ${
                  showSocial ? "bg-accent" : "bg-warm-dark/20"
                }`}
              >
                <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ${
                  showSocial ? "translate-x-5" : "translate-x-0"
                }`} />
              </button>
            </div>
            <p className="mt-3 text-xs text-warm-dark/40">
              {t("admin.popup_social_hint")}
              {!hasAnySocial && (
                <span className="mt-1 block text-amber-600">
                  {t("admin.popup_social_none_configured", { defaultValue: "Noch keine Links im Tab „Einstellungen“ hinterlegt." })}
                </span>
              )}
            </p>
          </section>
        </div>

        {/* Live-Vorschau — passt sich Farben & Template des Restaurants an */}
        <section className="h-fit rounded-lg border border-warm-dark/15 bg-muted/40 p-5 lg:sticky lg:top-4">
          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-warm-dark/40">
            {t("admin.popup_preview_title", { defaultValue: "Vorschau" })}
          </p>
          <PopupPreview
            title={title}
            message={message}
            icon={icon}
            buttonLabel={buttonLabel.trim() || t("popup.close_btn")}
            popupAccentColor={popupAccentColor}
            popupBgColor={popupBgColor}
            popupTextColor={popupTextColor}
            siteAccentColor={accentColor}
            siteBgColor={bgColor}
            showSocial={showSocial}
            hasInstagram={!!instagramUrl}
            hasFacebook={!!facebookUrl}
            hasWhatsapp={!!whatsappUrl}
          />
        </section>
      </div>
    </div>
  );
}
