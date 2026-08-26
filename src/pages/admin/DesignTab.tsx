import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Save, UtensilsCrossed, Coffee, Sparkles, Check, Loader2, RotateCcw, Minimize2, Gem, Utensils, Pizza, Flame } from "lucide-react";
import { loadSettings, saveSettings, type RestaurantSettings } from "@/hooks/useRestaurantSettings";
import { toast } from "@/components/ui/sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { ACCENT_SWATCHES, BG_SWATCHES, SECTION_BG_SWATCHES } from "./DesignTab.logic";

type TemplateKey = "restaurant" | "cafe" | "elegant" | "modern" | "bazaar" | "asia" | "pizza" | "doener";

const TEMPLATE_PRESETS: Record<TemplateKey, Partial<RestaurantSettings>> = {
  restaurant: {
    template: "restaurant",
    accentColor: "#7a9e7e",
    bgColor: "#f5f7f5",
    buttonStyle: "square",
    ornamentStyle: "none",
  },
  cafe: {
    template: "cafe",
    accentColor: "#c9a227",
    bgColor: "#162b1e",
    buttonStyle: "rounded",
    ornamentStyle: "none",
  },
  elegant: {
    template: "elegant",
    accentColor: "#8b5e3c",
    bgColor: "#f5efe6",
    buttonStyle: "square",
    ornamentStyle: "lines",
  },
  modern: {
    template: "modern",
    accentColor: "#111111",
    bgColor: "#ffffff",
    buttonStyle: "square",
    ornamentStyle: "none",
  },
  bazaar: {
    template: "bazaar",
    accentColor: "#c9843a",
    bgColor: "#1a0e00",
    buttonStyle: "square",
    ornamentStyle: "none",
  },
  asia: {
    template: "asia",
    accentColor: "#c0392b",
    bgColor: "#0d0d0d",
    buttonStyle: "square",
    ornamentStyle: "none",
  },
  pizza: {
    template: "pizza",
    accentColor: "#E8260A",
    bgColor: "#1A1A1A",
    buttonStyle: "square",
    ornamentStyle: "none",
  },
  doener: {
    template: "doener",
    accentColor: "#e8590c",
    bgColor: "#14100c",
    buttonStyle: "pill",
    ornamentStyle: "none",
  },
};

export function DesignTab({ restaurantId }: { restaurantId: string }) {
  const { t } = useTranslation();
  const [form, setForm] = useState<RestaurantSettings | null>(null);
  const [savedSettings, setSavedSettings] = useState<RestaurantSettings | null>(null);
  // Which restaurant `form` was loaded for — see SettingsTab.tsx for why this
  // matters: this tab autosaves 1.5s after any edit, so a stray edit between
  // a restaurant switch and this load resolving would otherwise save the
  // previous restaurant's design settings into the new restaurant's row.
  const [formRestaurantId, setFormRestaurantId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const autoSaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setIsLoading(true);
    loadSettings(restaurantId).then(async (s) => {
      // Auto-fix: if accent color belongs to pizza preset but template is not pizza,
      // silently restore the correct preset colors for the active template.
      const pizzaAccents = ["#E8260A", "#e8260a", "#BF1F08", "#bf1f08"];
      const tpl = (s.template || "restaurant") as TemplateKey;
      if (tpl !== "pizza" && pizzaAccents.includes(s.accentColor?.trim())) {
        const preset = TEMPLATE_PRESETS[tpl];
        const fixed: RestaurantSettings = { ...s, ...preset };
        const toSave = fixed.accentColor
          ? { ...fixed, footerNameColor: fixed.accentColor }
          : fixed;
        await saveSettings(toSave, restaurantId);
        setForm(toSave);
        setSavedSettings(toSave);
      } else {
        setForm(s);
        setSavedSettings(s);
      }
      setFormRestaurantId(restaurantId);
      setIsLoading(false);
    });
  }, [restaurantId]);

  // Auto-save: debounce 1.5s after form changes to save without user clicking
  // "Speichern". This prevents data loss if the user navigates away.
  useEffect(() => {
    if (!form || !savedSettings || form === savedSettings || formRestaurantId !== restaurantId) return;

    if (autoSaveTimeoutRef.current) clearTimeout(autoSaveTimeoutRef.current);

    autoSaveTimeoutRef.current = setTimeout(async () => {
      const toSave = form.accentColor ? { ...form, footerNameColor: form.accentColor } : form;
      const err = await saveSettings(toSave, restaurantId);
      if (!err) {
        setSavedSettings(toSave);
      }
    }, 1500);

    return () => {
      if (autoSaveTimeoutRef.current) clearTimeout(autoSaveTimeoutRef.current);
    };
  }, [form, savedSettings, restaurantId]);

  const set = (key: keyof RestaurantSettings, value: string) =>
    setForm((prev) => prev ? { ...prev, [key]: value } : prev);

  const applyTemplate = async (tpl: TemplateKey) => {
    if (!form) return;
    const preset = TEMPLATE_PRESETS[tpl];
    const label = { restaurant: "Restaurant", cafe: "Café", elegant: "Elegant", modern: "Modern", bazaar: "Bazaar", asia: "Asia / Sushi", pizza: "Pizza", doener: "Döner / Shawarma" }[tpl];

    // Build the new form state directly — no closure trick needed
    const next: RestaurantSettings = (savedSettings && tpl === savedSettings.template)
      ? {
          ...form,
          template: tpl,
          accentColor: savedSettings.accentColor,
          bgColor: savedSettings.bgColor,
          sectionBgColor: savedSettings.sectionBgColor,
          buttonStyle: savedSettings.buttonStyle,
          ornamentStyle: savedSettings.ornamentStyle,
        }
      : { ...form, ...preset };

    setForm(next);

    // Auto-save immediately with the correct preset colors
    setIsSaving(true);
    const toSave = next.accentColor
      ? { ...next, footerNameColor: next.accentColor }
      : next;
    const err = await saveSettings(toSave, restaurantId);
    setIsSaving(false);
    if (err) {
      toast.error(`Fehler: ${err}`);
    } else {
      setSavedSettings(toSave);
      toast.success(t("admin.design_template_applied", { name: label }));
    }
  };

  const saveField = async (key: keyof RestaurantSettings, value: string) => {
    if (!form) return;
    const next = { ...form, [key]: value };
    setForm(next);
    const toSave = next.accentColor ? { ...next, footerNameColor: next.accentColor } : next;
    await saveSettings(toSave, restaurantId);
    setSavedSettings(toSave);
  };

  const handleSave = async () => {
    if (!form) return;
    setIsSaving(true);
    // Keep footerNameColor in sync with accentColor
    const toSave = form.accentColor ? { ...form, footerNameColor: form.accentColor } : form;
    const err = await saveSettings(toSave, restaurantId);
    setIsSaving(false);
    if (err) {
      toast.error(`Fehler: ${err}`);
    } else {
      setSavedSettings(toSave);
      toast.success(t("admin.settings_saved"));
    }
  };

  if (isLoading || !form || formRestaurantId !== restaurantId) {
    return (
      <div className="space-y-6">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="rounded-lg border border-warm-dark/10 bg-white p-6 space-y-4">
            <Skeleton className="h-5 w-40" />
            <div className="grid gap-3 sm:grid-cols-3">
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-28 w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const activeTemplate = (form.template || "restaurant") as TemplateKey;
  const enabledLangs = (form.enabledLanguages || "de,en,fr,ar").split(",").map((l) => l.trim());

  const TEMPLATES: { key: TemplateKey; label: string; desc: string; swatches: string[]; badge: string; icon: React.ReactNode }[] = [
    {
      key: "restaurant",
      label: "Restaurant",
      desc: "Speisekarte · Reservierung · Galerie · Karriere",
      swatches: ["#7a9e7e", "#f5f7f5"],
      badge: "Eckig",
      icon: <UtensilsCrossed size={22} className={activeTemplate === "restaurant" ? "text-accent" : "text-warm-dark/50"} />,
    },
    {
      key: "cafe",
      label: "Café",
      desc: "Getränkekarte · Öffnungszeiten · Kuchen · Atmosphäre",
      swatches: ["#6b4226", "#faf3eb"],
      badge: "Rund",
      icon: <Coffee size={22} className={activeTemplate === "cafe" ? "text-accent" : "text-warm-dark/50"} />,
    },
    {
      key: "elegant",
      label: "Elegant",
      desc: "Dark · Sophisticated · Fine Dining",
      swatches: ["#c9973a", "#111111"],
      badge: "Lines",
      icon: <Sparkles size={22} className={activeTemplate === "elegant" ? "text-accent" : "text-warm-dark/50"} />,
    },
    {
      key: "modern",
      label: "Modern",
      desc: "Minimalist · Clean · Editorial",
      swatches: ["#111111", "#ffffff"],
      badge: "Minimal",
      icon: <Minimize2 size={22} className={activeTemplate === "modern" ? "text-accent" : "text-warm-dark/50"} />,
    },
    {
      key: "bazaar",
      label: "Bazaar",
      desc: "Orientalisch · Gold · E-Commerce Menü",
      swatches: ["#c9843a", "#1a0e00"],
      badge: "Luxe",
      icon: <Gem size={22} className={activeTemplate === "bazaar" ? "text-accent" : "text-warm-dark/50"} />,
    },
    {
      key: "asia",
      label: "Asia / Sushi",
      desc: "Japanisch · Chinesisch · Rot & Dunkel",
      swatches: ["#c0392b", "#0d0d0d"],
      badge: "Sakura",
      icon: <Utensils size={22} className={activeTemplate === "asia" ? "text-accent" : "text-warm-dark/50"} />,
    },
    {
      key: "pizza",
      label: "Pizza",
      desc: "Street Style · Retro Pop-Art · Karussell-Menü",
      swatches: ["#E8260A", "#1A1A1A"],
      badge: "Street",
      icon: <Pizza size={22} className={activeTemplate === "pizza" ? "text-accent" : "text-warm-dark/50"} />,
    },
    {
      key: "doener",
      label: "Döner / Shawarma",
      desc: "Street Grill · Drehspieß · Bestell-Fokus",
      swatches: ["#e8590c", "#14100c"],
      badge: "Grill",
      icon: <Flame size={22} className={activeTemplate === "doener" ? "text-accent" : "text-warm-dark/50"} />,
    },
  ];

  const sectionCls = "rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm";
  const labelCls = "mb-2 block text-xs font-semibold text-warm-dark/70 uppercase tracking-wide";

  const resetToPreset = () => {
    const preset = TEMPLATE_PRESETS[activeTemplate];
    setForm((prev) => prev ? {
      ...prev,
      accentColor: preset.accentColor ?? "",
      bgColor: preset.bgColor ?? "",
      buttonStyle: preset.buttonStyle ?? "square",
      ornamentStyle: preset.ornamentStyle ?? "none",
      sectionBgColor: "",
      reservationBgColor: "", reservationTextColor: "",
      deliveryBgColor: "", deliveryTextColor: "",
      tgtwBgColor: "", tgtwTextColor: "",
      aboutBgColor: "", aboutTextColor: "",
      menuBgColor: "", menuTextColor: "",
      galleryBgColor: "", galleryTextColor: "",
      reviewsBgColor: "", reviewsTextColor: "",
      contactBgColor: "", contactTextColor: "",
      blogBgColor: "", blogTextColor: "",
      careerBgColor: "", careerTextColor: "",
      footerBgColor: "", footerTextColor: "",
      testimonialsBgColor: "", testimonialsTextColor: "",
      faqBgColor: "", faqTextColor: "",
      impressumBgColor: "", impressumTextColor: "",
      datenschutzBgColor: "", datenschutzTextColor: "",
    } : prev);
    toast.success(t("admin.design_colors_reset_ok"));
  };

  const SaveButton = () => (
    <button
      type="button"
      onClick={() => void handleSave()}
      disabled={isSaving}
      className="flex items-center gap-2 rounded-sm bg-accent px-6 py-3 text-sm font-medium text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
    >
      {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
      {isSaving ? t("admin.settings_saving") : t("admin.settings_save")}
    </button>
  );

  return (
    <div className="space-y-6">

      {/* Save – oben */}
      <div className="flex justify-end">
        <SaveButton />
      </div>

      {/* ── Design-Vorlage ── */}
      <section className={sectionCls}>
        <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.design_template_title")}</h3>
        <p className="mb-5 text-xs text-warm-dark/50">{t("admin.design_template_desc")}</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {TEMPLATES.map((tpl) => {
            const active = activeTemplate === tpl.key;
            return (
              <button
                key={tpl.key}
                type="button"
                onClick={() => applyTemplate(tpl.key)}
                className={`relative flex flex-col items-start gap-3 rounded-lg border-2 p-4 text-left transition-all ${
                  active
                    ? "border-accent bg-accent/5"
                    : "border-warm-dark/15 hover:border-warm-dark/30 hover:bg-warm-cream/30"
                }`}
              >
                {active && (
                  <span className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-foreground">
                    <Check size={11} strokeWidth={3} />
                  </span>
                )}
                <div className={`flex h-10 w-10 items-center justify-center rounded-full ${active ? "bg-accent/15" : "bg-warm-dark/8"}`}>
                  {tpl.icon}
                </div>
                <div>
                  <p className={`font-semibold text-sm ${active ? "text-accent" : "text-warm-dark"}`}>
                    {tpl.label}
                  </p>
                  <p className="mt-0.5 text-xs text-warm-dark/55 leading-relaxed">{tpl.desc}</p>
                </div>
                <div className="flex gap-1.5 flex-wrap mt-1 items-center">
                  {tpl.swatches.map((color) => (
                    <span
                      key={color}
                      className="inline-block h-4 w-4 rounded-full border border-warm-dark/20"
                      style={{ background: color }}
                      title={color}
                    />
                  ))}
                  <span className="text-xs text-warm-dark/40 border border-warm-dark/15 rounded px-1.5 py-0.5">
                    {tpl.badge}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ── Farben ── */}
      <section className={sectionCls}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-serif text-xl font-semibold">{t("admin.design_colors_title")}</h3>
          <button
            type="button"
            onClick={resetToPreset}
            className="flex items-center gap-2 rounded-sm border border-red-300 bg-white px-3 py-2 text-xs font-medium text-red-500 hover:bg-red-50 transition-colors"
          >
            <RotateCcw size={13} />
            {t("admin.design_colors_reset")}
          </button>
        </div>
        <div className="space-y-6">

          {/* Akzentfarbe */}
          <div>
            <label className={labelCls}>{t("admin.settings_accent_color")}</label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={form.accentColor || "#4d7060"}
                onChange={(e) => set("accentColor", e.target.value)}
                className="h-10 w-14 cursor-pointer rounded border border-warm-dark/20 p-0.5 bg-white"
              />
              <input
                type="text"
                value={form.accentColor}
                onChange={(e) => set("accentColor", e.target.value)}
                placeholder="#4d7060"
                maxLength={20}
                className="w-32 rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm font-mono focus:border-accent focus:outline-none"
              />
            </div>
            <div className="mt-3 flex gap-2 flex-wrap">
              {ACCENT_SWATCHES.map(({ label, color }) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => set("accentColor", color)}
                  title={label}
                  className={`flex items-center gap-1.5 rounded-sm border px-2.5 py-1.5 text-xs transition-colors hover:bg-warm-cream ${
                    form.accentColor === color ? "border-warm-dark/50 font-semibold" : "border-warm-dark/15"
                  }`}
                >
                  <span className="inline-block h-3 w-3 rounded-full border border-warm-dark/20 flex-shrink-0" style={{ background: color }} />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Seitenhintergrund */}
          <div>
            <label className={labelCls}>{t("admin.settings_bg_color")} – Seite</label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={form.bgColor || "#fdf8f3"}
                onChange={(e) => set("bgColor", e.target.value)}
                className="h-10 w-14 cursor-pointer rounded border border-warm-dark/20 p-0.5 bg-white"
              />
              <input
                type="text"
                value={form.bgColor}
                onChange={(e) => set("bgColor", e.target.value)}
                placeholder="#fdf8f3"
                maxLength={20}
                className="w-32 rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm font-mono focus:border-accent focus:outline-none"
              />
              {form.bgColor && (
                <button
                  type="button"
                  onClick={() => set("bgColor", "")}
                  className="text-xs text-warm-dark/40 hover:text-warm-dark transition-colors"
                >
                  {t("admin.settings_bg_reset")}
                </button>
              )}
            </div>
            <div className="mt-3 flex gap-2 flex-wrap">
              {BG_SWATCHES.map(({ label, color }) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => set("bgColor", color)}
                  title={label}
                  className={`flex items-center gap-1.5 rounded-sm border px-2.5 py-1.5 text-xs transition-colors hover:bg-warm-cream ${
                    form.bgColor === color ? "border-warm-dark/50 font-semibold" : "border-warm-dark/15"
                  }`}
                >
                  <span className="inline-block h-3 w-3 rounded-full border border-warm-dark/20" style={{ background: color }} />
                  {label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-warm-dark/40">{t("admin.settings_bg_hint")}</p>
          </div>

          {/* Sektionsfarben */}
          <div>
            <label className={labelCls}>{t("admin.design_colors_per_section")}</label>
            <p className="mb-4 text-xs text-warm-dark/50">{t("admin.design_colors_per_section_desc")}</p>

            {/* Kopfzeile */}
            <div className="mb-2 grid grid-cols-[1fr_auto_auto] gap-x-3 items-center pr-1">
              <span className="text-xs text-warm-dark/40 font-medium">{t("admin.design_col_section")}</span>
              <span className="text-xs text-warm-dark/40 text-center w-16">{t("admin.design_col_bg")}</span>
              <span className="text-xs text-warm-dark/40 text-center w-16">{t("admin.design_col_text")}</span>
            </div>

            <div className="divide-y divide-warm-dark/8 border border-warm-dark/10 rounded-lg overflow-hidden">
              {(
                [
                  { labelKey: "design_section_about",       bgKey: "aboutBgColor",       textKey: "aboutTextColor",       defaultBg: "#ffffff" },
                  { labelKey: "design_section_menu",        bgKey: "menuBgColor",         textKey: "menuTextColor",         defaultBg: "#ffffff" },
                  { labelKey: "design_section_gallery",     bgKey: "galleryBgColor",      textKey: "galleryTextColor",      defaultBg: "#ffffff" },
                  { labelKey: "design_section_reservation", bgKey: "reservationBgColor",  textKey: "reservationTextColor",  defaultBg: "#000000" },
                  { labelKey: "design_section_delivery",    bgKey: "deliveryBgColor",     textKey: "deliveryTextColor",     defaultBg: "#ffffff" },
                  { labelKey: "design_section_tgtw",        bgKey: "tgtwBgColor",         textKey: "tgtwTextColor",         defaultBg: "#ffffff" },
                  { labelKey: "design_section_contact",     bgKey: "contactBgColor",      textKey: "contactTextColor",      defaultBg: "#ffffff" },
                  { labelKey: "design_section_footer",      bgKey: "footerBgColor",       textKey: "footerTextColor",       defaultBg: "#1a1a1a" },
                  { labelKey: "design_section_news",        bgKey: "blogBgColor",         textKey: "blogTextColor",         defaultBg: "#ffffff" },
                  { labelKey: "design_section_career",      bgKey: "careerBgColor",       textKey: "careerTextColor",       defaultBg: "#ffffff" },
                  { labelKey: "design_section_locations",   bgKey: "locationsBgColor",    textKey: "locationsTextColor",    defaultBg: "#ffffff" },
                  { labelKey: "design_section_marquee",     bgKey: "marqueeBgColor",      textKey: "marqueeTextColor",      defaultBg: "#000000" },
                  { labelKey: "design_section_testimonials", bgKey: "testimonialsBgColor", textKey: "testimonialsTextColor", defaultBg: "#f9f6f1" },
                  { labelKey: "design_section_faq",         bgKey: "faqBgColor",          textKey: "faqTextColor",          defaultBg: "#f5f1e8" },
                  { labelKey: "design_section_impressum",   bgKey: "impressumBgColor",    textKey: "impressumTextColor",    defaultBg: "#ffffff" },
                  { labelKey: "design_section_datenschutz", bgKey: "datenschutzBgColor",  textKey: "datenschutzTextColor",  defaultBg: "#ffffff" },
                ] as { labelKey: string; bgKey: keyof RestaurantSettings; textKey: keyof RestaurantSettings; defaultBg: string }[]
              ).map(({ labelKey, bgKey, textKey, defaultBg }) => {
                const label = t(`admin.${labelKey}`);
                return (
                <div key={bgKey} className="grid grid-cols-[1fr_auto_auto] gap-x-3 items-center px-3 py-2.5 bg-white hover:bg-warm-cream/30 transition-colors">
                  <span className="text-sm text-warm-dark">{label}</span>
                  {/* Hintergrundfarbe */}
                  <div className="flex items-center gap-1.5 w-16">
                    <input
                      type="color"
                      value={(form[bgKey] as string) || defaultBg}
                      onChange={(e) => set(bgKey, e.target.value)}
                      className="h-7 w-7 cursor-pointer rounded border border-warm-dark/20 p-0.5 bg-white flex-shrink-0"
                      title={`Hintergrund: ${label}`}
                    />
                    {(form[bgKey] as string) && (
                      <button type="button" onClick={() => set(bgKey, "")} className="text-warm-dark/30 hover:text-warm-dark text-xs" title="Zurücksetzen">✕</button>
                    )}
                  </div>
                  {/* Schriftfarbe */}
                  <div className="flex items-center gap-1.5 w-16">
                    <input
                      type="color"
                      value={(form[textKey] as string) || "#1a1a1a"}
                      onChange={(e) => set(textKey, e.target.value)}
                      className="h-7 w-7 cursor-pointer rounded border border-warm-dark/20 p-0.5 bg-white flex-shrink-0"
                      title={`Schrift: ${label}`}
                    />
                    {(form[textKey] as string) && (
                      <button type="button" onClick={() => set(textKey, "")} className="text-warm-dark/30 hover:text-warm-dark text-xs" title="Zurücksetzen">✕</button>
                    )}
                  </div>
                </div>
              );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── Testimonial-Stil ── */}
      <section className={sectionCls}>
        <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.design_testimonial_style_title")}</h3>
        <p className="mb-5 text-xs text-warm-dark/50">{t("admin.design_testimonial_style_desc")}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {(
            [
              { key: "tape",   label: t("admin.design_testimonial_tape"),   icon: "🩹" },
              { key: "pin",    label: t("admin.design_testimonial_pin"),    icon: "📌" },
              { key: "staple", label: t("admin.design_testimonial_staple"), icon: "📎" },
              { key: "clip",   label: t("admin.design_testimonial_clip"),   icon: "🗂️" },
              { key: "tied",   label: t("admin.design_testimonial_tied"),   icon: "◻️" },
              { key: "magnet", label: t("admin.design_testimonial_magnet"), icon: "🧲" },
            ] as { key: string; label: string; icon: string }[]
          ).map(({ key, label, icon }) => {
            const active = (form.testimonialStyle || "tape") === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => void saveField("testimonialStyle", key)}
                className={`flex items-center gap-2.5 rounded-lg border-2 px-4 py-3 text-sm text-left transition-all ${
                  active
                    ? "border-accent bg-accent/5 font-semibold text-accent"
                    : "border-warm-dark/15 text-warm-dark/60 hover:border-warm-dark/30"
                }`}
              >
                <span className="text-xl">{icon}</span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ── Stil ── */}
      <section className={sectionCls}>
        <h3 className="font-serif text-xl font-semibold mb-5">{t("admin.design_style_title")}</h3>
        <div className="space-y-6">

          {/* Schriftarten */}
          <div className="space-y-5">

            {/* Fließtext */}
            <div>
              <label className={labelCls}>{t("admin.design_font_body")}</label>
              <p className="mb-3 text-xs text-warm-dark/40">{t("admin.design_font_body_desc")}</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {([
                  { value: "",                                        label: "Inter (Standard)",  stack: "Inter, system-ui, sans-serif" },
                  { value: "Arial, 'Helvetica Neue', sans-serif",    label: "Arial",             stack: "Arial, sans-serif" },
                  { value: "Verdana, Geneva, sans-serif",            label: "Verdana",           stack: "Verdana, sans-serif" },
                  { value: "'Trebuchet MS', sans-serif",             label: "Trebuchet MS",      stack: "Trebuchet MS, sans-serif" },
                  { value: "Georgia, 'Times New Roman', serif",      label: "Georgia",           stack: "Georgia, serif" },
                  { value: "'Courier New', Courier, monospace",      label: "Courier New",       stack: "Courier New, monospace" },
                ] as const).map((opt) => {
                  const active = (form.bodyFont || "") === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => set("bodyFont", opt.value)}
                      className={`flex flex-col items-start gap-1.5 rounded border px-3 pt-3 pb-2.5 text-left transition-colors ${
                        active ? "border-accent bg-accent/5" : "border-warm-dark/15 hover:border-warm-dark/30"
                      }`}
                    >
                      <span className="text-lg leading-snug text-warm-dark" style={{ fontFamily: opt.stack }}>
                        Die Schrift
                      </span>
                      <span className="text-xs text-warm-dark/40" style={{ fontFamily: opt.stack }}>
                        0–9 Aa Bb Zz
                      </span>
                      <span className={`mt-0.5 text-xs font-medium ${active ? "text-accent" : "text-warm-dark/40"}`}>
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Überschriften */}
            <div>
              <label className={labelCls}>{t("admin.design_font_heading")}</label>
              <p className="mb-3 text-xs text-warm-dark/40">{t("admin.design_font_heading_desc")}</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {([
                  { value: "",                                                       label: "Playfair (Standard)",  stack: "Georgia, 'Times New Roman', serif" },
                  { value: "Arial, 'Helvetica Neue', sans-serif",                   label: "Arial",               stack: "Arial, sans-serif" },
                  { value: "Verdana, Geneva, sans-serif",                           label: "Verdana",             stack: "Verdana, sans-serif" },
                  { value: "'Trebuchet MS', sans-serif",                            label: "Trebuchet MS",        stack: "Trebuchet MS, sans-serif" },
                  { value: "Georgia, 'Times New Roman', serif",                     label: "Georgia",             stack: "Georgia, serif" },
                  { value: "'Palatino Linotype', Palatino, 'Book Antiqua', serif",  label: "Palatino",            stack: "Palatino, 'Book Antiqua', serif" },
                ] as const).map((opt) => {
                  const active = (form.headingFont || "") === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => set("headingFont", opt.value)}
                      className={`flex flex-col items-start gap-1.5 rounded border px-3 pt-3 pb-2.5 text-left transition-colors ${
                        active ? "border-accent bg-accent/5" : "border-warm-dark/15 hover:border-warm-dark/30"
                      }`}
                    >
                      <span className="text-lg font-bold leading-snug text-warm-dark" style={{ fontFamily: opt.stack }}>
                        Die Schrift
                      </span>
                      <span className="text-xs text-warm-dark/40" style={{ fontFamily: opt.stack }}>
                        0–9 Aa Bb Zz
                      </span>
                      <span className={`mt-0.5 text-xs font-medium ${active ? "text-accent" : "text-warm-dark/40"}`}>
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Button-Form */}
          <div>
            <label className={labelCls}>{t("admin.settings_button_style")}</label>
            <div className="flex gap-3 flex-wrap">
              {([
                { value: "square",  label: t("admin.settings_btn_square"),  preview: "rounded-sm" },
                { value: "rounded", label: t("admin.settings_btn_rounded"), preview: "rounded-lg" },
                { value: "pill",    label: t("admin.settings_btn_pill"),    preview: "rounded-full" },
              ] as const).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => set("buttonStyle", opt.value)}
                  className={`flex flex-col items-center gap-2 rounded border px-4 py-3 text-xs transition-colors ${
                    form.buttonStyle === opt.value
                      ? "border-accent bg-accent/5 font-semibold text-accent"
                      : "border-warm-dark/15 text-warm-dark/60 hover:border-warm-dark/30"
                  }`}
                >
                  <span
                    className={`inline-flex items-center px-4 py-1.5 text-xs font-medium bg-accent text-accent-foreground ${opt.preview}`}
                    style={{ minWidth: "5rem", justifyContent: "center" }}
                  >
                    {opt.label}
                  </span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Ornament */}
          <div>
            <label className={labelCls}>{t("admin.settings_ornament_style")}</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {([
                {
                  value: "none",
                  label: t("admin.design_ornament_none"),
                  preview: (
                    <svg width="80" height="20" viewBox="0 0 80 20"><line x1="0" y1="10" x2="80" y2="10" stroke="#9ca3af" strokeWidth="1" strokeDasharray="4 3"/></svg>
                  ),
                },
                {
                  value: "lines",
                  label: t("admin.design_ornament_lines"),
                  preview: (
                    <svg width="80" height="20" viewBox="0 0 80 20">
                      <line x1="0" y1="6" x2="80" y2="6" stroke="currentColor" strokeWidth="1.2" opacity="0.5"/>
                      <line x1="0" y1="14" x2="80" y2="14" stroke="currentColor" strokeWidth="0.5" opacity="0.3"/>
                    </svg>
                  ),
                },
                {
                  value: "oriental",
                  label: t("admin.design_ornament_oriental"),
                  preview: (
                    <svg width="80" height="20" viewBox="0 0 80 20">
                      <line x1="0" y1="10" x2="28" y2="10" stroke="currentColor" strokeWidth="0.8" opacity="0.5"/>
                      <polygon points="40,3 43,10 40,17 37,10" fill="currentColor" opacity="0.7"/>
                      <line x1="52" y1="10" x2="80" y2="10" stroke="currentColor" strokeWidth="0.8" opacity="0.5"/>
                      <circle cx="40" cy="10" r="1.5" fill="currentColor" opacity="0.8"/>
                    </svg>
                  ),
                },
                {
                  value: "dots",
                  label: t("admin.design_ornament_dots"),
                  preview: (
                    <svg width="80" height="20" viewBox="0 0 80 20">
                      {[8,20,32,40,48,60,72].map((x, i) => (
                        <circle key={i} cx={x} cy="10" r={i === 3 ? 2.5 : 1.5} fill="currentColor" opacity={i === 3 ? 0.8 : 0.4}/>
                      ))}
                    </svg>
                  ),
                },
                {
                  value: "floral",
                  label: t("admin.design_ornament_floral"),
                  preview: (
                    <svg width="80" height="20" viewBox="0 0 80 20">
                      <line x1="0" y1="10" x2="22" y2="10" stroke="currentColor" strokeWidth="0.7" opacity="0.4"/>
                      <g transform="translate(40,10)" fill="currentColor" opacity="0.75">
                        <circle cx="0" cy="-5" r="2"/><circle cx="5" cy="0" r="2"/><circle cx="0" cy="5" r="2"/><circle cx="-5" cy="0" r="2"/>
                        <circle cx="0" cy="0" r="1.5"/>
                      </g>
                      <line x1="58" y1="10" x2="80" y2="10" stroke="currentColor" strokeWidth="0.7" opacity="0.4"/>
                    </svg>
                  ),
                },
                {
                  value: "geometric",
                  label: t("admin.design_ornament_geometric"),
                  preview: (
                    <svg width="80" height="20" viewBox="0 0 80 20">
                      {[0,1,2,3].map(i => (
                        <polygon key={i} points={`${10+i*20},4 ${18+i*20},10 ${10+i*20},16 ${2+i*20},10`}
                          fill="none" stroke="currentColor" strokeWidth="0.8" opacity={0.5}/>
                      ))}
                    </svg>
                  ),
                },
                {
                  value: "wave",
                  label: t("admin.design_ornament_wave"),
                  preview: (
                    <svg width="80" height="20" viewBox="0 0 80 20">
                      <path d="M0,10 C10,4 20,16 30,10 C40,4 50,16 60,10 C70,4 80,16 80,10"
                        fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.6"/>
                    </svg>
                  ),
                },
                {
                  value: "stars",
                  label: t("admin.design_ornament_stars"),
                  preview: (
                    <svg width="80" height="20" viewBox="0 0 80 20">
                      <line x1="0" y1="10" x2="14" y2="10" stroke="currentColor" strokeWidth="0.7" opacity="0.35"/>
                      {[20,40,60].map((cx, i) => (
                        <g key={i} transform={`translate(${cx},10)`} fill="currentColor" opacity={i===1?0.8:0.45}>
                          <polygon points="0,-5 1.3,-1.3 5,0 1.3,1.3 0,5 -1.3,1.3 -5,0 -1.3,-1.3"/>
                        </g>
                      ))}
                      <line x1="66" y1="10" x2="80" y2="10" stroke="currentColor" strokeWidth="0.7" opacity="0.35"/>
                    </svg>
                  ),
                },
              ] as const).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => set("ornamentStyle", opt.value)}
                  className={`flex flex-col items-center gap-2 rounded-md border p-3 text-xs transition-all hover:border-accent/40 ${
                    form.ornamentStyle === opt.value
                      ? "border-accent bg-accent/5 font-semibold text-accent"
                      : "border-warm-dark/15 text-warm-dark/60"
                  }`}
                >
                  <span className={form.ornamentStyle === opt.value ? "text-accent" : "text-warm-dark/50"}>
                    {opt.preview}
                  </span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-warm-dark/40">{t("admin.settings_ornament_hint")}</p>
          </div>
        </div>
      </section>

      {/* ── Statistik-Karte ── */}
      <section className={sectionCls}>
          <h3 className="font-serif text-xl font-semibold mb-1">{t("admin.statcard_title", { defaultValue: "Statistik-Karte" })}</h3>
          <p className="mb-5 text-xs text-warm-dark/50">
            {activeTemplate === "asia"
              ? t("admin.statcard_desc_asia", { defaultValue: "Form und Farbe der Statistik-Karten im Hero und Über-uns-Bereich." })
              : t("admin.statcard_desc", { defaultValue: "Form und Farbe der Statistik-Karten im Über-uns-Bereich. Karten erscheinen nur wenn unter Einstellungen → Statistiken ein Wert eingetragen ist." })}
          </p>
          <div className="space-y-5">
            <div>
              <label className={labelCls}>{t("admin.statcard_shape", { defaultValue: "Form" })}</label>
              <div className="flex gap-3 flex-wrap">
                {([
                  { value: "none",    label: t("admin.statshape_none",    { defaultValue: "Keiner" }),  preview: null },
                  { value: "square",  label: t("admin.statshape_square",  { defaultValue: "Würfel" }),  preview: "rounded-sm" },
                  { value: "circle",  label: t("admin.statshape_circle",  { defaultValue: "Kreis" }),   preview: "rounded-full" },
                  { value: "diamond", label: t("admin.statshape_diamond", { defaultValue: "Raute" }),   preview: null },
                  { value: "hexagon", label: t("admin.statshape_hexagon", { defaultValue: "Hexagon" }), preview: null },
                ] as { value: string; label: string; preview: string | null }[]).map(({ value, label, preview }) => {
                  const active = (form.statShape || "none") === value;
                  const shapeColor = form.statColor || "#c0392b";
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => set("statShape", value)}
                      className={`flex flex-col items-center gap-2 rounded border px-4 py-3 text-xs transition-colors ${active ? "border-accent bg-accent/5 font-semibold text-accent" : "border-warm-dark/15 text-warm-dark/60 hover:border-warm-dark/30"}`}
                    >
                      {value === "none" ? (
                        <span className="h-8 w-8 flex items-center justify-center text-warm-dark/30 text-xl font-bold">—</span>
                      ) : value === "diamond" ? (
                        <span className="h-8 w-8 flex items-center justify-center">
                          <span style={{ width: 22, height: 22, background: active ? shapeColor : "#aaa", transform: "rotate(45deg)", display: "inline-block", borderRadius: 2, opacity: active ? 1 : 0.4 }} />
                        </span>
                      ) : value === "hexagon" ? (
                        <span className="h-8 w-8 flex items-center justify-center">
                          <svg width="26" height="24" viewBox="0 0 26 24">
                            <polygon points="13,1 24,6.5 24,17.5 13,23 2,17.5 2,6.5" fill={active ? shapeColor : "#aaa"} opacity={active ? 1 : 0.4} />
                          </svg>
                        </span>
                      ) : (
                        <span className={`h-8 w-8 ${preview ?? ""}`} style={{ background: active ? shapeColor : "#aaa", opacity: active ? 1 : 0.4 }} />
                      )}
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {(form.statShape || "none") !== "none" && (
              <div>
                <label className={labelCls}>{t("admin.statcard_color", { defaultValue: "Kartenfarbe" })}</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={form.statColor || "#c0392b"}
                    onChange={(e) => set("statColor", e.target.value)}
                    className="h-10 w-14 cursor-pointer rounded border border-warm-dark/20 p-0.5 bg-white"
                  />
                  <input
                    type="text"
                    value={form.statColor}
                    onChange={(e) => set("statColor", e.target.value)}
                    placeholder="#c0392b"
                    maxLength={20}
                    className="w-32 rounded-sm border border-warm-dark/20 bg-white px-3 py-2 text-sm font-mono focus:border-accent focus:outline-none"
                  />
                  {form.statColor && (
                    <button type="button" onClick={() => set("statColor", "")} className="text-xs text-warm-dark/40 hover:text-warm-dark transition-colors">
                      {t("admin.design_colors_reset")}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

      {/* ── Sprachen ── */}
      <section className={sectionCls}>
        <h3 className="font-serif text-xl font-semibold mb-5">{t("admin.settings_enabled_languages")}</h3>
        <div className="flex gap-3 flex-wrap">
          {([
            { code: "de", label: t("admin.lang_de") },
            { code: "en", label: t("admin.lang_en") },
            { code: "fr", label: t("admin.lang_fr") },
            { code: "ar", label: t("admin.lang_ar") },
            { code: "es", label: t("admin.lang_es") },
            { code: "it", label: t("admin.lang_it") },
          ]).map(({ code, label }) => {
            const isOn = enabledLangs.includes(code);
            const toggle = () => {
              const next = isOn
                ? enabledLangs.filter((l) => l !== code)
                : [...enabledLangs, code];
              if (next.length === 0) return;
              set("enabledLanguages", next.join(","));
            };
            return (
              <button
                key={code}
                type="button"
                onClick={toggle}
                className={`flex items-center gap-2 rounded border px-4 py-2.5 text-xs transition-colors ${
                  isOn
                    ? "border-accent bg-accent/5 font-semibold text-accent"
                    : "border-warm-dark/15 text-warm-dark/40 hover:border-warm-dark/30"
                }`}
              >
                <span className={`inline-block h-2 w-2 rounded-full ${isOn ? "bg-accent" : "bg-warm-dark/20"}`} />
                {label}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-warm-dark/40">{t("admin.settings_enabled_languages_hint")}</p>
      </section>

      {/* Save – unten */}
      <div className="flex justify-end">
        <SaveButton />
      </div>
    </div>
  );
}
