import { useState } from "react";
import { motion, useInView } from "framer-motion";
import { Calendar, Clock, Users, Send, ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { useDemoMode } from "@/context/DemoModeContext";
import { getTenantId } from "@/hooks/useTenant";
import { reservationSchema } from "@/lib/schemas";
import type { ZodIssue } from "zod";
import { getError, reservationHasDarkBg, guestsToInt, type FieldErrors } from "./ReservationSection.logic";
import { useEffectiveDarkBg } from "@/hooks/useEffectiveDarkBg";

const RESERVE_FUNCTION_URL = import.meta.env.VITE_SUPABASE_URL
  ? `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/reserve`
  : null;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY;

const ReservationSection = ({ demo: demoProp = false }: { demo?: boolean }) => {
  // Fall back to DemoModeContext when the prop isn't passed, so demo mode is
  // honoured even by layouts that render <ReservationSection/> without it
  // (e.g. the default RestaurantLayout). Prevents real submits in demo previews.
  const demoContext = useDemoMode();
  const demo = demoProp || demoContext;
  const { t } = useTranslation();
  const s = useRestaurantSettings();
  const { ref, dark: measuredDark } = useEffectiveDarkBg(`${s.bgColor}|${s.reservationBgColor}`);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [guests, setGuests] = useState("2");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (demo) return;

    const parsed = reservationSchema.safeParse({ name, email, date, time, guests, notes: notes || undefined });

    if (!parsed.success) {
      const errors: FieldErrors = {};
      parsed.error.issues.forEach((issue: ZodIssue) => {
        const key = issue.path[0] as string;
        if (!errors[key]) errors[key] = issue.message;
      });
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    if (!hasSupabaseConfig || !supabase) {
      setSubmitError(t("reservation.error_no_supabase"));
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    const restaurantId = getTenantId();
    if (!restaurantId) {
      setSubmitError(t("reservation.error_save"));
      setIsSubmitting(false);
      return;
    }

    const { name: vName, email: vEmail, date: vDate, time: vTime, guests: vGuests, notes: vNotes } = parsed.data;
    const payload = { name: vName, email: vEmail, date: vDate, time: vTime, guests: vGuests, notes: vNotes ?? null, restaurantId };

    let submitOk = false;

    if (RESERVE_FUNCTION_URL) {
      // Edge Function mit Rate Limiting
      const { data: session } = await supabase.auth.getSession();
      const token = session.session?.access_token ?? SUPABASE_ANON_KEY;
      const res = await fetch(RESERVE_FUNCTION_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "apikey": SUPABASE_ANON_KEY ?? "",
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 429) {
        setIsSubmitting(false);
        setSubmitError("Zu viele Anfragen. Bitte versuchen Sie es später erneut.");
        return;
      }

      submitOk = res.ok;
    } else {
      // Fallback: direkt Supabase (kein Rate Limiting). Edge function payload uses
      // restaurantId; the DB column is restaurant_id, so reshape it here.
      // guests is an enum on the client ("1"..."8"|"more"); the DB column is integer.
      // "more" represents "more than 8" — map it to 9 so the integer cast succeeds.
      const guestsNum = guestsToInt(vGuests);
      const dbRow = {
        name: vName,
        email: vEmail,
        date: vDate,
        time: vTime,
        guests: guestsNum,
        notes: vNotes ?? null,
        restaurant_id: restaurantId,
      };
      const result = await supabase.from("Reservierung").insert([dbRow]);
      let dbError = result.error;
      if (dbError?.message?.toLowerCase().includes("does not exist")) {
        // Legacy databases used a lowercase variant of the table name. We talk
        // to it through a schema-untyped view of the same client.
        const legacy = supabase as unknown as {
          from(table: string): {
            insert(rows: typeof dbRow[]): Promise<{ error: { message?: string } | null }>;
          };
        };
        const retry = await legacy.from("reservierung").insert([dbRow]);
        dbError = retry.error as typeof dbError;
      }
      submitOk = !dbError;
    }

    setIsSubmitting(false);

    if (!submitOk) {
      setSubmitError(t("reservation.error_save"));
      return;
    }

    setSubmitted(true);
    setName(""); setEmail(""); setDate(""); setTime(""); setGuests("2"); setNotes("");
    setTimeout(() => setSubmitted(false), 3000);
  };

  const today = new Date().toISOString().split("T")[0];

  const reservationBg = s.reservationBgColor?.trim() || "";
  const reservationText = s.reservationTextColor?.trim() || "";
  // An explicit section colour decides synchronously (no flash); otherwise the
  // section is transparent and we use the measured background it renders on
  // (page bg on most templates, a cream wrapper on Pizza).
  const hasDarkBg = reservationBg ? reservationHasDarkBg(reservationBg) : measuredDark;

  const inputCls = (field: string) =>
    hasDarkBg
      ? `w-full px-4 py-3 bg-warm-cream/5 border rounded-sm text-warm-cream placeholder:text-warm-cream/30 focus:outline-none transition-colors ${
          getError(fieldErrors, field) ? "border-red-400 focus:border-red-400" : "border-warm-cream/15 focus:border-accent"
        }`
      : `w-full px-4 py-3 bg-secondary/40 border rounded-sm text-foreground placeholder:text-foreground/30 focus:outline-none transition-colors ${
          getError(fieldErrors, field) ? "border-red-400 focus:border-red-400" : "border-border focus:border-accent"
        }`;

  return (
    <section id="reservation" className={`section-padding ${hasDarkBg ? "text-warm-cream" : "text-foreground"}`} data-custom-text={reservationText ? "1" : undefined} style={{ ...(reservationBg ? { backgroundColor: reservationBg } : {}), ...(reservationText ? { color: reservationText } : {}), // On a dark page the global --warm-cream is overridden to the (dark) bg
      // colour, so scope it back to a real light cream for the dark scheme.
      ...(hasDarkBg ? ({ "--warm-cream": "40 33% 95%" } as React.CSSProperties) : {}) }} ref={ref}>
      <div className="container mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">{s.reservationEyebrow?.trim() || t("reservation.eyebrow")}</p>
          <div className="ornament-divider"><span className="ornament-symbol">✦</span></div>
          <div className="section-accent-bar" />
          <h2 className="font-serif text-3xl md:text-5xl font-bold">{t("reservation.title")}</h2>
          <p className={`mt-4 font-light ${hasDarkBg ? "text-warm-cream/60" : "text-foreground/60"}`}>
            {t("reservation.call")}: <a href={`tel:${s.phone}`} className="hover:underline text-accent">{s.phoneDisplay}</a>
          </p>
        </motion.div>

        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.2 }}
          onSubmit={handleSubmit}
          noValidate
          className="grid md:grid-cols-2 gap-5"
        >
          <div className="space-y-1.5">
            <label className={`text-sm font-medium ${hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}`}>{t("reservation.name")}</label>
            <input
              type="text"
              placeholder={t("reservation.name_placeholder")}
              value={name}
              onChange={(e) => { setName(e.target.value); setFieldErrors((p) => ({ ...p, name: undefined })); }}
              className={inputCls("name")}
              autoComplete="name"
            />
            {getError(fieldErrors, "name") && <p className="text-xs text-red-300">{getError(fieldErrors, "name")}</p>}
          </div>

          <div className="space-y-1.5">
            <label className={`text-sm font-medium ${hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}`}>{t("reservation.email")}</label>
            <input
              type="email"
              placeholder={t("reservation.email_placeholder")}
              value={email}
              onChange={(e) => { setEmail(e.target.value); setFieldErrors((p) => ({ ...p, email: undefined })); }}
              className={inputCls("email")}
              autoComplete="email"
            />
            {getError(fieldErrors, "email") && <p className="text-xs text-red-300">{getError(fieldErrors, "email")}</p>}
          </div>

          <div className="space-y-1.5">
            <label className={`text-sm font-medium flex items-center gap-2 ${hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}`}><Calendar size={14} /> {t("reservation.date")}</label>
            <input
              type="date"
              value={date}
              min={today}
              onChange={(e) => { setDate(e.target.value); setFieldErrors((p) => ({ ...p, date: undefined })); }}
              className={inputCls("date")}
            />
            {getError(fieldErrors, "date") && <p className="text-xs text-red-300">{getError(fieldErrors, "date")}</p>}
          </div>

          <div className="space-y-1.5">
            <label className={`text-sm font-medium flex items-center gap-2 ${hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}`}><Clock size={14} /> {t("reservation.time")}</label>
            <div className="relative">
              <select
                value={time}
                onChange={(e) => { setTime(e.target.value); setFieldErrors((p) => ({ ...p, time: undefined })); }}
                dir="ltr"
                className={`w-full appearance-none px-4 pr-10 py-3 border rounded-sm focus:outline-none transition-colors ${
                  hasDarkBg
                    ? `bg-warm-dark/70 text-warm-cream ${getError(fieldErrors, "time") ? "border-red-400" : "border-warm-cream/30 focus:border-accent"}`
                    : `bg-secondary/40 text-foreground ${getError(fieldErrors, "time") ? "border-red-400" : "border-border focus:border-accent"}`
                }`}
              >
                <option value="">{t("reservation.time_placeholder")}</option>
                {["12:00","12:30","13:00","13:30","14:00","18:00","18:30","19:00","19:30","20:00","20:30","21:00","21:30"].map((tm) => (
                  <option key={tm} value={tm}>
                    {tm}{t("reservation.time_suffix") ? ` ${t("reservation.time_suffix")}` : ""}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${hasDarkBg ? "text-warm-cream/80" : "text-foreground/50"}`} />
            </div>
            {getError(fieldErrors, "time") && <p className="text-xs text-red-400">{getError(fieldErrors, "time")}</p>}
          </div>

          <div className="space-y-1.5">
            <label className={`text-sm font-medium flex items-center gap-2 ${hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}`}><Users size={14} /> {t("reservation.guests")}</label>
            <div className="relative">
              <select
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                dir="ltr"
                className={`w-full appearance-none px-4 pr-10 py-3 border rounded-sm focus:outline-none focus:border-accent transition-colors ${
                  hasDarkBg
                    ? "bg-warm-dark/70 border-warm-cream/30 text-warm-cream"
                    : "bg-secondary/40 border-border text-foreground"
                }`}
              >
                {[1,2,3,4,5,6,7,8].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? t("reservation.guest_singular") : t("reservation.guest_plural")}
                  </option>
                ))}
                <option value="more">{t("reservation.guest_more")}</option>
              </select>
              <ChevronDown size={16} className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${hasDarkBg ? "text-warm-cream/80" : "text-foreground/50"}`} />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className={`text-sm font-medium ${hasDarkBg ? "text-warm-cream/70" : "text-foreground/70"}`}>{t("reservation.notes")}</label>
            <input
              type="text"
              placeholder={t("reservation.notes_placeholder")}
              value={notes}
              onChange={(e) => { setNotes(e.target.value); setFieldErrors((p) => ({ ...p, notes: undefined })); }}
              className={inputCls("notes")}
              maxLength={500}
            />
            {getError(fieldErrors, "notes") && <p className="text-xs text-red-300">{getError(fieldErrors, "notes")}</p>}
          </div>

          <div className="md:col-span-2">
            {demo && (
              <p className="mb-3 rounded-sm border border-accent/30 bg-accent/10 px-3 py-2 text-sm text-accent text-center">
                Demo-Modus — Reservierungen sind deaktiviert
              </p>
            )}
            {submitError && (
              <p className="mb-3 rounded-sm border border-red-300/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                {submitError}
              </p>
            )}
            <button
              type="submit"
              disabled={demo || submitted || isSubmitting}
              className="btn-template w-full py-3.5 bg-accent text-accent-foreground font-medium tracking-wide text-sm uppercase rounded-sm hover:bg-accent/90 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isSubmitting
                ? t("reservation.submitting")
                : submitted
                  ? t("reservation.submitted")
                  : <><Send size={16} /> {t("reservation.submit")}</>}
            </button>
          </div>
        </motion.form>
      </div>
    </section>
  );
};

export default ReservationSection;
