import { useState, useEffect } from "react";
import { motion, useInView } from "framer-motion";
import { Truck, Phone, Send, Plus, Minus, ExternalLink, BadgeEuro, Info, ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { useDemoMode } from "@/context/DemoModeContext";
import { getTenantId, resolveTenantId } from "@/hooks/useTenant";
import { deliveryOrderSchema } from "@/lib/schemas";
import { parseVariants } from "@/lib/menuVariants";
import type { ZodIssue } from "zod";
import { useEffectiveDarkBg } from "@/hooks/useEffectiveDarkBg";
import {
  getError,
  deliveryHasDarkBg,
  parseProviders,
  cartTotal,
  formatPrice,
  priceToNumber,
  type FieldErrors,
  type CartLine,
} from "./DeliverySection.logic";

const DELIVER_FUNCTION_URL = import.meta.env.VITE_SUPABASE_URL
  ? `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/deliver`
  : null;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY;

// One orderable line. A dish with size variants (Klein/Groß …) expands into
// one entry per size — `key` is unique for the quantity map and `name` is the
// order/display label (dish name incl. size, e.g. "Margherita (Groß)").
type DeliveryMenuItem = { key: string; name: string; price: string };

// Flat list of orderable items for the "system" ordering mode. Scoped to the
// current tenant so a guest only ever orders this restaurant's dishes (the
// public read policy on menu_items is otherwise cross-tenant).
async function fetchDeliveryMenu(restaurantId: string | null): Promise<DeliveryMenuItem[]> {
  if (!hasSupabaseConfig || !supabase || !restaurantId) return [];
  const { data, error } = await supabase
    .from("menu_items")
    .select("name, price, variants, sort_order")
    .eq("active", true)
    .eq("restaurant_id", restaurantId)
    .order("sort_order", { ascending: true });
  if (error || !data) return [];
  const out: DeliveryMenuItem[] = [];
  for (const i of data) {
    if (!i.name) continue;
    const variants = parseVariants(i.variants);
    if (variants.length > 0) {
      // Each size becomes its own orderable line at its own price.
      for (const v of variants) {
        out.push({ key: `${i.name}::${v.label}`, name: `${i.name} (${v.label})`, price: v.price });
      }
    } else if (i.price) {
      out.push({ key: i.name as string, name: i.name as string, price: String(i.price) });
    }
  }
  return out;
}

const DeliverySection = ({ demo: demoProp = false }: { demo?: boolean }) => {
  const demoContext = useDemoMode();
  const demo = demoProp || demoContext;
  const { t } = useTranslation();
  const s = useRestaurantSettings();
  const { ref, dark: measuredDark } = useEffectiveDarkBg(`${s.bgColor}|${s.deliveryBgColor}`);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  const [menu, setMenu] = useState<DeliveryMenuItem[]>([]);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const visible = s.deliveryVisible === "true";
  const method = s.deliveryMethod === "thirdparty" ? "thirdparty" : "own";
  const ownMode = s.deliveryOwnMode === "system" ? "system" : "phone";
  const feeEnabled = s.deliveryFeeEnabled === "true";
  const fee = feeEnabled ? priceToNumber(s.deliveryFee) : 0;
  const providers = parseProviders(s.deliveryProvidersJson);

  const isSystem = method === "own" && ownMode === "system";

  useEffect(() => {
    if (!visible || !isSystem) return;
    if (demo) {
      // In demo mode show a couple of placeholder dishes so the flow is visible,
      // including a pizza with sizes to demonstrate variant ordering.
      setMenu([
        { key: "Pizza Margherita::Klein", name: "Pizza Margherita (Klein)", price: "8,90" },
        { key: "Pizza Margherita::Groß", name: "Pizza Margherita (Groß)", price: "13,90" },
        { key: "Salatteller", name: "Salatteller", price: "7,50" },
        { key: "Tiramisu", name: "Tiramisu", price: "4,90" },
      ]);
      return;
    }
    resolveTenantId().then(fetchDeliveryMenu).then(setMenu);
  }, [visible, isSystem, demo]);

  if (!visible) return null;

  const deliveryBg = s.deliveryBgColor?.trim() || "";
  const deliveryText = s.deliveryTextColor?.trim() || "";
  const hasDarkBg = deliveryBg ? deliveryHasDarkBg(deliveryBg) : measuredDark;

  const cart: CartLine[] = menu
    .filter((m) => (qty[m.key] ?? 0) > 0)
    .map((m) => ({ name: m.name, price: m.price, qty: qty[m.key] }));
  const total = cartTotal(cart, fee);

  // Collapse the (potentially long) dish list by default so it doesn't dominate
  // the section. Force it open when there's a "no item selected" validation error.
  const totalItems = cart.reduce((n, l) => n + l.qty, 0);
  const showMenu = menuOpen || Boolean(getError(fieldErrors, "items"));

  const setItemQty = (itemKey: string, next: number) =>
    setQty((p) => ({ ...p, [itemKey]: Math.max(0, Math.min(50, next)) }));

  const inputCls = (field: string) =>
    hasDarkBg
      ? `w-full px-4 py-3 bg-warm-cream/5 border rounded-sm text-warm-cream placeholder:text-warm-cream/30 focus:outline-none transition-colors ${
          getError(fieldErrors, field) ? "border-red-400 focus:border-red-400" : "border-warm-cream/15 focus:border-accent"
        }`
      : `w-full px-4 py-3 bg-secondary/40 border rounded-sm text-foreground placeholder:text-foreground/30 focus:outline-none transition-colors ${
          getError(fieldErrors, field) ? "border-red-400 focus:border-red-400" : "border-border focus:border-accent"
        }`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (demo) return;

    const parsed = deliveryOrderSchema.safeParse({
      name, email, phone, address, items: cart, notes: notes || undefined,
    });

    if (!parsed.success) {
      const errors: FieldErrors = {};
      parsed.error.issues.forEach((issue: ZodIssue) => {
        const key = (issue.path[0] as string) ?? "items";
        if (!errors[key]) errors[key] = issue.message;
      });
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    if (!hasSupabaseConfig || !supabase || !DELIVER_FUNCTION_URL) {
      setSubmitError(t("delivery.error_no_supabase", { defaultValue: "Bestellung derzeit nicht möglich." }));
      return;
    }

    const restaurantId = getTenantId();
    if (!restaurantId) {
      setSubmitError(t("delivery.error_save", { defaultValue: "Bestellung konnte nicht gespeichert werden." }));
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    const { data: session } = await supabase.auth.getSession();
    const token = session.session?.access_token ?? SUPABASE_ANON_KEY;
    const payload = {
      ...parsed.data,
      fee,
      total,
      restaurantId,
    };

    let res: Response | null = null;
    try {
      res = await fetch(DELIVER_FUNCTION_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "apikey": SUPABASE_ANON_KEY ?? "",
        },
        body: JSON.stringify(payload),
      });
    } catch {
      setIsSubmitting(false);
      setSubmitError(t("delivery.error_save", { defaultValue: "Bestellung konnte nicht gespeichert werden." }));
      return;
    }

    setIsSubmitting(false);

    if (res.status === 429) {
      setSubmitError(t("delivery.error_rate", { defaultValue: "Zu viele Anfragen. Bitte versuchen Sie es später erneut." }));
      return;
    }
    if (!res.ok) {
      setSubmitError(t("delivery.error_save", { defaultValue: "Bestellung konnte nicht gespeichert werden." }));
      return;
    }

    setSubmitted(true);
    setName(""); setEmail(""); setPhone(""); setAddress(""); setNotes(""); setQty({});
    setTimeout(() => setSubmitted(false), 4000);
  };

  const eyebrow = s.deliveryEyebrow?.trim() || t("delivery.eyebrow", { defaultValue: "Bestellservice" });
  const title = s.deliveryTitle?.trim() || t("delivery.title", { defaultValue: "Lieferung nach Hause" });
  const noteLines = (s.deliveryNotes || "").split("\n").map((l) => l.trim()).filter(Boolean);

  return (
    <section
      id="delivery"
      className={`section-padding ${hasDarkBg ? "text-warm-cream" : "text-foreground"}`}
      data-custom-text={deliveryText ? "1" : undefined}
      style={{
        ...(deliveryBg ? { backgroundColor: deliveryBg } : {}),
        ...(deliveryText ? { color: deliveryText } : {}),
        ...(hasDarkBg ? ({ "--warm-cream": "40 33% 95%" } as React.CSSProperties) : {}),
      }}
      ref={ref}
    >
      <div className="container mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-10"
        >
          <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">{eyebrow}</p>
          <div className="ornament-divider"><span className="ornament-symbol">✦</span></div>
          <div className="section-accent-bar" />
          <h2 className="font-serif text-3xl md:text-5xl font-bold flex items-center justify-center gap-3">
            <Truck className="text-accent" size={34} /> {title}
          </h2>

          {/* Liefergebühr / kostenlos */}
          <p className={`mt-4 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium ${
            hasDarkBg ? "border-warm-cream/20 text-warm-cream/80" : "border-border text-foreground/70"
          }`}>
            <BadgeEuro size={15} className="text-accent" />
            {feeEnabled && fee > 0
              ? t("delivery.fee_label", { fee: formatPrice(fee), defaultValue: `Liefergebühr: ${formatPrice(fee)} ${s.currency}` })
              : t("delivery.fee_free", { defaultValue: "Kostenlose Lieferung" })}
          </p>
        </motion.div>

        {/* ── Liefer-Hinweise (admin-editierbar, gast-sichtbar) ── */}
        {noteLines.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.1 }}
            className={`mx-auto mb-10 max-w-2xl rounded-sm border px-5 py-4 ${
              hasDarkBg ? "border-warm-cream/15 bg-warm-cream/5" : "border-border bg-secondary/30"
            }`}
          >
            <p className={`mb-2 flex items-center gap-2 text-sm font-medium ${hasDarkBg ? "text-warm-cream/80" : "text-foreground/80"}`}>
              <Info size={15} className="text-accent" /> {t("delivery.notes_title", { defaultValue: "Hinweise zur Lieferung" })}
            </p>
            <ul className="space-y-1.5">
              {noteLines.map((line, i) => (
                <li key={i} className={`flex items-start gap-2 text-sm ${hasDarkBg ? "text-warm-cream/65" : "text-foreground/65"}`}>
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                  {line}
                </li>
              ))}
            </ul>
          </motion.div>
        )}

        {/* ── Drittanbieter ── */}
        {method === "thirdparty" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="flex flex-col items-center gap-4"
          >
            <p className={`text-center font-light ${hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}`}>
              {t("delivery.thirdparty_intro", { defaultValue: "Bestellen Sie bequem über unsere Lieferpartner:" })}
            </p>
            {providers.length === 0 ? (
              <p className={`text-sm ${hasDarkBg ? "text-warm-cream/50" : "text-foreground/50"}`}>
                {t("delivery.thirdparty_none", { defaultValue: "Aktuell sind keine Lieferpartner hinterlegt." })}
              </p>
            ) : (
              <div className="flex flex-wrap justify-center gap-3">
                {providers.map((p) => (
                  <a
                    key={p.url}
                    href={demo ? undefined : p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-template inline-flex items-center gap-2 bg-accent text-accent-foreground px-6 py-3 font-medium tracking-wide text-sm uppercase rounded-sm hover:bg-accent/90 transition-all duration-300"
                  >
                    {p.name} <ExternalLink size={15} />
                  </a>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* ── Eigene Lieferung: Telefonische Bestellung ── */}
        {method === "own" && ownMode === "phone" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="flex flex-col items-center gap-5 text-center"
          >
            <p className={`font-light ${hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}`}>
              {t("delivery.phone_intro", { defaultValue: "Rufen Sie uns an und geben Sie Ihre Bestellung direkt telefonisch auf:" })}
            </p>
            <a
              href={`tel:${s.phone}`}
              className="btn-template inline-flex items-center gap-2 bg-accent text-accent-foreground px-8 py-4 font-medium tracking-wide text-base rounded-sm hover:bg-accent/90 transition-all duration-300"
            >
              <Phone size={18} /> {s.phoneDisplay || s.phone}
            </a>
          </motion.div>
        )}

        {/* ── Eigene Lieferung: Bestellung über das System (Cash on Delivery) ── */}
        {isSystem && (
          <motion.form
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.15 }}
            onSubmit={handleSubmit}
            noValidate
            className="space-y-8"
          >
            {/* Gerichte-Auswahl (aufklappbar) */}
            <div>
              {menu.length === 0 ? (
                <>
                  <h3 className="font-serif text-xl font-semibold mb-4">{t("delivery.choose_items", { defaultValue: "Gerichte auswählen" })}</h3>
                  <p className={`text-sm ${hasDarkBg ? "text-warm-cream/50" : "text-foreground/50"}`}>
                    {t("delivery.no_items", { defaultValue: "Noch keine Gerichte hinterlegt." })}
                  </p>
                </>
              ) : (
                <div className={`rounded-sm border ${hasDarkBg ? "border-warm-cream/15" : "border-border"}`}>
                  <button
                    type="button"
                    onClick={() => setMenuOpen((o) => !o)}
                    aria-expanded={showMenu}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                  >
                    <span className="flex items-center gap-2 font-serif text-xl font-semibold">
                      {t("delivery.choose_items", { defaultValue: "Gerichte auswählen" })}
                      {totalItems > 0 && (
                        <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground tabular-nums">{totalItems}</span>
                      )}
                    </span>
                    <ChevronDown size={20} className={`shrink-0 text-accent transition-transform duration-200 ${showMenu ? "rotate-180" : ""}`} />
                  </button>
                  {showMenu && (
                    <div className={`divide-y border-t ${hasDarkBg ? "divide-warm-cream/10 border-warm-cream/15" : "divide-border/60 border-border"}`}>
                      {menu.map((item) => {
                        const q = qty[item.key] ?? 0;
                        return (
                          <div key={item.key} className="flex items-center justify-between gap-3 px-4 py-3">
                            <div className="min-w-0">
                              <p className="font-medium truncate">{item.name}</p>
                              <p className="text-sm text-accent font-semibold">{item.price} {s.currency}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setItemQty(item.key, q - 1)}
                                disabled={q === 0}
                                aria-label={t("delivery.decrease", { defaultValue: "Weniger" })}
                                className={`flex h-8 w-8 items-center justify-center rounded-sm border transition-colors disabled:opacity-30 ${
                                  hasDarkBg ? "border-warm-cream/25 hover:bg-warm-cream/10" : "border-border hover:bg-secondary"
                                }`}
                              >
                                <Minus size={15} />
                              </button>
                              <span className="w-6 text-center font-semibold tabular-nums">{q}</span>
                              <button
                                type="button"
                                onClick={() => setItemQty(item.key, q + 1)}
                                aria-label={t("delivery.increase", { defaultValue: "Mehr" })}
                                className={`flex h-8 w-8 items-center justify-center rounded-sm border transition-colors ${
                                  hasDarkBg ? "border-warm-cream/25 hover:bg-warm-cream/10" : "border-border hover:bg-secondary"
                                }`}
                              >
                                <Plus size={15} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
              {getError(fieldErrors, "items") && <p className="mt-2 text-xs text-red-400">{getError(fieldErrors, "items")}</p>}
            </div>

            {/* Kontakt + Lieferadresse */}
            <div className="grid md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className={`text-sm font-medium ${hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}`}>{t("delivery.name", { defaultValue: "Name" })}</label>
                <input type="text" value={name} onChange={(e) => { setName(e.target.value); setFieldErrors((p) => ({ ...p, name: undefined })); }} className={inputCls("name")} autoComplete="name" />
                {getError(fieldErrors, "name") && <p className="text-xs text-red-300">{getError(fieldErrors, "name")}</p>}
              </div>
              <div className="space-y-1.5">
                <label className={`text-sm font-medium ${hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}`}>{t("delivery.phone", { defaultValue: "Telefon" })}</label>
                <input type="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setFieldErrors((p) => ({ ...p, phone: undefined })); }} className={inputCls("phone")} autoComplete="tel" />
                {getError(fieldErrors, "phone") && <p className="text-xs text-red-300">{getError(fieldErrors, "phone")}</p>}
              </div>
              <div className="space-y-1.5">
                <label className={`text-sm font-medium ${hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}`}>{t("delivery.email", { defaultValue: "E-Mail" })}</label>
                <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setFieldErrors((p) => ({ ...p, email: undefined })); }} className={inputCls("email")} autoComplete="email" />
                {getError(fieldErrors, "email") && <p className="text-xs text-red-300">{getError(fieldErrors, "email")}</p>}
              </div>
              <div className="space-y-1.5">
                <label className={`text-sm font-medium ${hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}`}>{t("delivery.address", { defaultValue: "Lieferadresse" })}</label>
                <input type="text" value={address} onChange={(e) => { setAddress(e.target.value); setFieldErrors((p) => ({ ...p, address: undefined })); }} className={inputCls("address")} autoComplete="street-address" />
                {getError(fieldErrors, "address") && <p className="text-xs text-red-300">{getError(fieldErrors, "address")}</p>}
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className={`text-sm font-medium ${hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}`}>{t("delivery.notes", { defaultValue: "Anmerkungen (optional)" })}</label>
                <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls("notes")} maxLength={500} />
              </div>
            </div>

            {/* Zusammenfassung + Cash on Delivery */}
            <div className={`rounded-sm border p-4 ${hasDarkBg ? "border-warm-cream/15 bg-warm-cream/5" : "border-border bg-secondary/30"}`}>
              <div className="flex items-center justify-between text-sm">
                <span className={hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}>{t("delivery.subtotal", { defaultValue: "Zwischensumme" })}</span>
                <span className="font-medium">{formatPrice(cartTotal(cart, 0))} {s.currency}</span>
              </div>
              {feeEnabled && fee > 0 && (
                <div className="mt-1 flex items-center justify-between text-sm">
                  <span className={hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}>{t("delivery.fee", { defaultValue: "Liefergebühr" })}</span>
                  <span className="font-medium">{formatPrice(fee)} {s.currency}</span>
                </div>
              )}
              <div className="mt-2 flex items-center justify-between border-t border-border/40 pt-2 text-base font-bold">
                <span>{t("delivery.total", { defaultValue: "Gesamt" })}</span>
                <span className="text-accent">{formatPrice(total)} {s.currency}</span>
              </div>
              <p className={`mt-3 flex items-center gap-2 text-xs ${hasDarkBg ? "text-warm-cream/60" : "text-foreground/60"}`}>
                <BadgeEuro size={14} className="text-accent" />
                {t("delivery.cod_note", { defaultValue: "Bezahlung ausschließlich per Barzahlung bei Lieferung (Cash on Delivery)." })}
              </p>
            </div>

            {demo && (
              <p className="rounded-sm border border-accent/30 bg-accent/10 px-3 py-2 text-sm text-accent text-center">
                {t("delivery.demo_notice", { defaultValue: "Demo-Modus — Bestellungen sind deaktiviert" })}
              </p>
            )}
            {submitError && (
              <p className="rounded-sm border border-red-300/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{submitError}</p>
            )}
            <button
              type="submit"
              disabled={demo || submitted || isSubmitting || cart.length === 0}
              className="btn-template w-full py-3.5 bg-accent text-accent-foreground font-medium tracking-wide text-sm uppercase rounded-sm hover:bg-accent/90 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isSubmitting
                ? t("delivery.submitting", { defaultValue: "Wird gesendet…" })
                : submitted
                  ? t("delivery.submitted", { defaultValue: "Bestellung erhalten! ✓" })
                  : <><Send size={16} /> {t("delivery.submit", { defaultValue: "Bestellung absenden" })}</>}
            </button>
          </motion.form>
        )}
      </div>
    </section>
  );
};

export default DeliverySection;
