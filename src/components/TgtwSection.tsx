import { useState, useEffect } from "react";
import { motion, useInView } from "framer-motion";
import { Sprout, ShoppingBag, Package, Send, ExternalLink, Clock, Tag, CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { useDemoMode } from "@/context/DemoModeContext";
import { getTenantId, resolveTenantId } from "@/hooks/useTenant";
import { loadTgtwOffers, type TgtwOffer } from "@/hooks/useTgtwOffers";
import { tgtwReservationSchema } from "@/lib/schemas";
import type { ZodIssue } from "zod";
import { useEffectiveDarkBg } from "@/hooks/useEffectiveDarkBg";
import {
  getError,
  tgtwHasDarkBg,
  parseProviders,
  formatPrice,
  pickupWindow,
  type FieldErrors,
} from "./TgtwSection.logic";

const TGTW_FUNCTION_URL = import.meta.env.VITE_SUPABASE_URL
  ? `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/tgtw-reserve`
  : null;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY;

// A couple of placeholder offers so the flow is visible in demo previews.
const DEMO_OFFERS: TgtwOffer[] = [
  { id: "demo-1", restaurant_id: "demo", type: "surprise", title: "Überraschungstüte", description: "Eine bunte Tüte mit unseren übrig gebliebenen Tagesgerichten – immer eine Überraschung!", price: 4.99, original_price: 15, quantity: 5, pickup_start: "18:00", pickup_end: "20:00", active: true, sort_order: 0, created_at: "" },
  { id: "demo-2", restaurant_id: "demo", type: "products", title: "Frische Backwaren (6 Stück)", description: "Gemischte Brötchen & Gebäck vom Tag.", price: 2.5, original_price: 8, quantity: 3, pickup_start: "19:00", pickup_end: "20:30", active: true, sort_order: 1, created_at: "" },
];

const TgtwSection = ({ demo: demoProp = false }: { demo?: boolean }) => {
  const demoContext = useDemoMode();
  const demo = demoProp || demoContext;
  const { t } = useTranslation();
  const s = useRestaurantSettings();
  const { ref, dark: measuredDark } = useEffectiveDarkBg(`${s.bgColor}|${s.tgtwBgColor}`);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  const [offers, setOffers] = useState<TgtwOffer[]>([]);
  const [openOfferId, setOpenOfferId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);

  const visible = s.tgtwVisible === "true";
  const method = s.tgtwMethod === "thirdparty" ? "thirdparty" : "own";
  const providers = parseProviders(s.tgtwProvidersJson);
  const isOwn = method === "own";

  useEffect(() => {
    if (!visible || !isOwn) return;
    if (demo) { setOffers(DEMO_OFFERS); return; }
    resolveTenantId().then(loadTgtwOffers).then(setOffers);
  }, [visible, isOwn, demo]);

  if (!visible) return null;

  const tgtwBg = s.tgtwBgColor?.trim() || "";
  const tgtwText = s.tgtwTextColor?.trim() || "";
  const hasDarkBg = tgtwBg ? tgtwHasDarkBg(tgtwBg) : measuredDark;

  const eyebrow = s.tgtwEyebrow?.trim() || t("tgtw.eyebrow", { defaultValue: "Too Good To Waste" });
  const title = s.tgtwTitle?.trim() || t("tgtw.title", { defaultValue: "Lebensmittel retten" });

  const resetForm = () => {
    setName(""); setEmail(""); setPhone(""); setQuantity(1); setFieldErrors({}); setSubmitError(null);
  };

  const openForm = (offerId: string) => {
    setConfirmedCode(null);
    setOpenOfferId((prev) => (prev === offerId ? null : offerId));
    resetForm();
  };

  const inputCls = (field: string) =>
    hasDarkBg
      ? `w-full px-4 py-3 bg-warm-cream/5 border rounded-sm text-warm-cream placeholder:text-warm-cream/30 focus:outline-none transition-colors ${
          getError(fieldErrors, field) ? "border-red-400 focus:border-red-400" : "border-warm-cream/15 focus:border-accent"
        }`
      : `w-full px-4 py-3 bg-secondary/40 border rounded-sm text-foreground placeholder:text-foreground/30 focus:outline-none transition-colors ${
          getError(fieldErrors, field) ? "border-red-400 focus:border-red-400" : "border-border focus:border-accent"
        }`;

  const handleSubmit = async (e: React.FormEvent, offer: TgtwOffer) => {
    e.preventDefault();
    if (demo) return;

    const parsed = tgtwReservationSchema.safeParse({ name, email, phone, quantity });
    if (!parsed.success) {
      const errors: FieldErrors = {};
      parsed.error.issues.forEach((issue: ZodIssue) => {
        const key = (issue.path[0] as string) ?? "quantity";
        if (!errors[key]) errors[key] = issue.message;
      });
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    if (!hasSupabaseConfig || !supabase || !TGTW_FUNCTION_URL) {
      setSubmitError(t("tgtw.error_no_supabase", { defaultValue: "Reservierung derzeit nicht möglich." }));
      return;
    }
    const restaurantId = getTenantId();
    if (!restaurantId) {
      setSubmitError(t("tgtw.error_save", { defaultValue: "Reservierung konnte nicht gespeichert werden." }));
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    const { data: session } = await supabase.auth.getSession();
    const token = session.session?.access_token ?? SUPABASE_ANON_KEY;

    let res: Response | null = null;
    try {
      res = await fetch(TGTW_FUNCTION_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "apikey": SUPABASE_ANON_KEY ?? "",
        },
        body: JSON.stringify({ ...parsed.data, offerId: offer.id, restaurantId }),
      });
    } catch {
      setIsSubmitting(false);
      setSubmitError(t("tgtw.error_save", { defaultValue: "Reservierung konnte nicht gespeichert werden." }));
      return;
    }

    setIsSubmitting(false);

    if (res.status === 429) {
      setSubmitError(t("tgtw.error_rate", { defaultValue: "Zu viele Anfragen. Bitte versuchen Sie es später erneut." }));
      return;
    }
    if (res.status === 409) {
      setSubmitError(t("tgtw.error_unavailable", { defaultValue: "Dieses Angebot ist leider nicht mehr verfügbar." }));
      loadTgtwOffers(getTenantId()).then(setOffers);
      return;
    }
    if (!res.ok) {
      setSubmitError(t("tgtw.error_save", { defaultValue: "Reservierung konnte nicht gespeichert werden." }));
      return;
    }

    const json = await res.json().catch(() => ({}));
    setConfirmedCode(typeof json.pickupCode === "string" ? json.pickupCode : "");
    setOpenOfferId(null);
    resetForm();
    // Refresh stock counts after a successful reservation.
    loadTgtwOffers(getTenantId()).then(setOffers);
  };

  return (
    <section
      id="tgtw"
      className={`section-padding ${hasDarkBg ? "text-warm-cream" : "text-foreground"}`}
      data-custom-text={tgtwText ? "1" : undefined}
      style={{
        ...(tgtwBg ? { backgroundColor: tgtwBg } : {}),
        ...(tgtwText ? { color: tgtwText } : {}),
        ...(hasDarkBg ? ({ "--warm-cream": "40 33% 95%" } as React.CSSProperties) : {}),
      }}
      ref={ref}
    >
      <div className="container mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="mb-10 text-center"
        >
          <p className="mb-3 font-sans text-sm font-medium uppercase tracking-[0.2em] text-accent">{eyebrow}</p>
          <div className="ornament-divider"><span className="ornament-symbol">✦</span></div>
          <div className="section-accent-bar" />
          <h2 className="flex items-center justify-center gap-3 font-serif text-3xl font-bold md:text-5xl">
            <Sprout className="text-accent" size={34} /> {title}
          </h2>
          <p className={`mx-auto mt-4 max-w-2xl font-light ${hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}`}>
            {t("tgtw.intro", { defaultValue: "Retten Sie überschüssige Lebensmittel zu einem stark reduzierten Preis – gut für Sie und gegen Verschwendung." })}
          </p>
        </motion.div>

        {/* ── Confirmation banner ── */}
        {confirmedCode !== null && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto mb-8 max-w-2xl rounded-sm border border-green-400/40 bg-green-500/10 px-5 py-4 text-center"
          >
            <p className="flex items-center justify-center gap-2 font-medium text-green-500">
              <CheckCircle2 size={18} /> {t("tgtw.reserved_title", { defaultValue: "Reservierung bestätigt!" })}
            </p>
            <p className={`mt-1 text-sm ${hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}`}>
              {t("tgtw.reserved_desc", { defaultValue: "Zahlung erfolgt bei Abholung vor Ort." })}
              {confirmedCode && <> {t("tgtw.reserved_code", { defaultValue: "Ihr Abholcode" })}: <span className="font-mono font-bold text-accent">{confirmedCode}</span></>}
            </p>
          </motion.div>
        )}

        {/* ── Third-party providers ── */}
        {method === "thirdparty" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="flex flex-col items-center gap-4"
          >
            <p className={`text-center font-light ${hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}`}>
              {t("tgtw.thirdparty_intro", { defaultValue: "Retten Sie unsere überschüssigen Lebensmittel über unsere Partner:" })}
            </p>
            {providers.length === 0 ? (
              <p className={`text-sm ${hasDarkBg ? "text-warm-cream/50" : "text-foreground/50"}`}>
                {t("tgtw.thirdparty_none", { defaultValue: "Aktuell sind keine Anbieter hinterlegt." })}
              </p>
            ) : (
              <div className="flex flex-wrap justify-center gap-3">
                {providers.map((p) => (
                  <a
                    key={p.url}
                    href={demo ? undefined : p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-template inline-flex items-center gap-2 rounded-sm bg-accent px-6 py-3 text-sm font-medium uppercase tracking-wide text-accent-foreground transition-all duration-300 hover:bg-accent/90"
                  >
                    {p.name} <ExternalLink size={15} />
                  </a>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* ── Own offers ── */}
        {isOwn && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.15 }}
          >
            {offers.length === 0 ? (
              <p className={`text-center text-sm ${hasDarkBg ? "text-warm-cream/50" : "text-foreground/50"}`}>
                {t("tgtw.no_offers", { defaultValue: "Aktuell sind keine Angebote verfügbar. Schauen Sie bald wieder vorbei!" })}
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {offers.map((offer) => {
                  const TypeIcon = offer.type === "products" ? Package : ShoppingBag;
                  const win = pickupWindow(offer.pickup_start, offer.pickup_end);
                  const hasDiscount = offer.original_price != null && offer.original_price > offer.price;
                  const isFormOpen = openOfferId === offer.id;
                  return (
                    <div
                      key={offer.id}
                      className={`flex flex-col rounded-lg border p-5 ${hasDarkBg ? "border-warm-cream/15 bg-warm-cream/5" : "border-border bg-secondary/30"}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className={`mb-1 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${hasDarkBg ? "bg-warm-cream/10 text-warm-cream/70" : "bg-accent/10 text-accent"}`}>
                            <TypeIcon size={12} />
                            {offer.type === "products"
                              ? t("tgtw.type_products", { defaultValue: "Reduziertes Produkt" })
                              : t("tgtw.type_surprise", { defaultValue: "Überraschungstüte" })}
                          </p>
                          <h3 className="font-serif text-xl font-semibold">{offer.title}</h3>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-2xl font-bold text-accent">{formatPrice(offer.price)} {s.currency}</p>
                          {hasDiscount && (
                            <p className={`text-sm line-through ${hasDarkBg ? "text-warm-cream/40" : "text-foreground/40"}`}>
                              {formatPrice(offer.original_price!)} {s.currency}
                            </p>
                          )}
                        </div>
                      </div>

                      {offer.description && (
                        <p className={`mt-2 text-sm ${hasDarkBg ? "text-warm-cream/65" : "text-foreground/65"}`}>{offer.description}</p>
                      )}

                      <div className={`mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs ${hasDarkBg ? "text-warm-cream/55" : "text-foreground/55"}`}>
                        {win && <span className="inline-flex items-center gap-1"><Clock size={13} className="text-accent" /> {t("tgtw.pickup", { defaultValue: "Abholung" })}: {win}</span>}
                        <span className="inline-flex items-center gap-1"><Tag size={13} className="text-accent" /> {t("tgtw.left", { count: offer.quantity, defaultValue: `Noch ${offer.quantity} verfügbar` })}</span>
                      </div>

                      {!isFormOpen ? (
                        <button
                          type="button"
                          onClick={() => openForm(offer.id)}
                          disabled={demo}
                          className="btn-template mt-4 w-full rounded-sm bg-accent py-3 text-sm font-medium uppercase tracking-wide text-accent-foreground transition-all duration-300 hover:bg-accent/90 disabled:opacity-60"
                        >
                          {t("tgtw.reserve", { defaultValue: "Reservieren" })}
                        </button>
                      ) : (
                        <form onSubmit={(e) => handleSubmit(e, offer)} noValidate className="mt-4 space-y-3 border-t border-border/40 pt-4">
                          <div className="space-y-1.5">
                            <input type="text" value={name} onChange={(e) => { setName(e.target.value); setFieldErrors((p) => ({ ...p, name: undefined })); }} placeholder={t("tgtw.name", { defaultValue: "Name" })} className={inputCls("name")} autoComplete="name" />
                            {getError(fieldErrors, "name") && <p className="text-xs text-red-400">{getError(fieldErrors, "name")}</p>}
                          </div>
                          <div className="space-y-1.5">
                            <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setFieldErrors((p) => ({ ...p, email: undefined })); }} placeholder={t("tgtw.email", { defaultValue: "E-Mail" })} className={inputCls("email")} autoComplete="email" />
                            {getError(fieldErrors, "email") && <p className="text-xs text-red-400">{getError(fieldErrors, "email")}</p>}
                          </div>
                          <div className="space-y-1.5">
                            <input type="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setFieldErrors((p) => ({ ...p, phone: undefined })); }} placeholder={t("tgtw.phone", { defaultValue: "Telefon" })} className={inputCls("phone")} autoComplete="tel" />
                            {getError(fieldErrors, "phone") && <p className="text-xs text-red-400">{getError(fieldErrors, "phone")}</p>}
                          </div>
                          <div className="flex items-center gap-3">
                            <label className={`text-sm ${hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}`}>{t("tgtw.quantity", { defaultValue: "Anzahl" })}</label>
                            <select
                              value={quantity}
                              onChange={(e) => setQuantity(Number(e.target.value))}
                              className={inputCls("quantity") + " w-24"}
                            >
                              {Array.from({ length: Math.min(offer.quantity, 10) }, (_, i) => i + 1).map((n) => (
                                <option key={n} value={n}>{n}</option>
                              ))}
                            </select>
                            <span className={`ml-auto text-sm font-semibold ${hasDarkBg ? "text-warm-cream" : "text-foreground"}`}>
                              {formatPrice(offer.price * quantity)} {s.currency}
                            </span>
                          </div>
                          <p className={`flex items-center gap-2 text-xs ${hasDarkBg ? "text-warm-cream/60" : "text-foreground/60"}`}>
                            {t("tgtw.pay_on_pickup", { defaultValue: "Bezahlung erfolgt vor Ort bei der Abholung." })}
                          </p>
                          {submitError && <p className="rounded-sm border border-red-300/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{submitError}</p>}
                          <div className="flex gap-2">
                            <button type="button" onClick={() => setOpenOfferId(null)} className={`rounded-sm border px-4 py-2.5 text-sm ${hasDarkBg ? "border-warm-cream/20 text-warm-cream/70" : "border-border text-foreground/70"}`}>
                              {t("tgtw.cancel", { defaultValue: "Abbrechen" })}
                            </button>
                            <button
                              type="submit"
                              disabled={isSubmitting}
                              className="btn-template flex flex-1 items-center justify-center gap-2 rounded-sm bg-accent py-2.5 text-sm font-medium uppercase tracking-wide text-accent-foreground transition-all duration-300 hover:bg-accent/90 disabled:opacity-60"
                            >
                              {isSubmitting
                                ? t("tgtw.submitting", { defaultValue: "Wird gesendet…" })
                                : <><Send size={15} /> {t("tgtw.confirm", { defaultValue: "Reservierung bestätigen" })}</>}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {demo && (
              <p className="mx-auto mt-6 max-w-md rounded-sm border border-accent/30 bg-accent/10 px-3 py-2 text-center text-sm text-accent">
                {t("tgtw.demo_notice", { defaultValue: "Demo-Modus — Reservierungen sind deaktiviert" })}
              </p>
            )}
          </motion.div>
        )}
      </div>
    </section>
  );
};

export default TgtwSection;
