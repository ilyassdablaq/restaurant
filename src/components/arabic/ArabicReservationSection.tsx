import { useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { Calendar, Clock, Users, Send, ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { reservationSchema } from "@/lib/schemas";
import type { ZodIssue } from "zod";

const RESERVE_FUNCTION_URL = import.meta.env.VITE_SUPABASE_URL
  ? `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/reserve`
  : null;

type FieldErrors = Partial<Record<string, string>>;
const getError = (errors: FieldErrors, field: string) => errors[field];

const ArabicReservationSection = ({ demo = false }: { demo?: boolean }) => {
  const { t } = useTranslation();
  const s = useRestaurantSettings();
  const ref = useRef(null);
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

    const { name: vName, email: vEmail, date: vDate, time: vTime, guests: vGuests, notes: vNotes } = parsed.data;
    const payload = { name: vName, email: vEmail, date: vDate, time: vTime, guests: vGuests, notes: vNotes ?? null };

    let submitOk = false;

    if (RESERVE_FUNCTION_URL) {
      const { data: session } = await supabase.auth.getSession();
      const token = session.session?.access_token ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      const res = await fetch(RESERVE_FUNCTION_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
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
      let result = await (supabase as any).from("Reservierung").insert([payload]);
      let { error } = result;
      if (error?.message?.toLowerCase().includes("does not exist")) {
        const retry = await (supabase as any).from("reservierung").insert([payload]);
        error = retry.error;
      }
      submitOk = !error;
    }

    setIsSubmitting(false);
    if (!submitOk) { setSubmitError(t("reservation.error_save")); return; }

    setSubmitted(true);
    setName(""); setEmail(""); setDate(""); setTime(""); setGuests("2"); setNotes("");
    setTimeout(() => setSubmitted(false), 3000);
  };

  const inputCls = (field: string) =>
    `w-full px-4 py-3 rounded border text-sm transition-colors outline-none` +
    (getError(fieldErrors, field)
      ? " border-red-400 focus:border-red-400"
      : " border-[rgba(201,168,76,0.25)] focus:border-[rgba(201,168,76,0.7)]") +
    " bg-[rgba(250,246,238,0.05)] text-[var(--ar-cream)] placeholder:text-[rgba(250,246,238,0.3)]";

  const today = new Date().toISOString().split("T")[0];

  return (
    <section
      id="reservation"
      className="ar-section"
      style={{ background: "var(--ar-dark)" }}
      ref={ref}
    >
      <div className="container mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <p className="ar-eyebrow mb-3">{t("reservation.eyebrow")}</p>
          <div className="ar-ornament mb-5">
            <span style={{ color: "var(--ar-gold)" }}>✦</span>
          </div>
          <h2
            className="font-['Abril_Fatface'] text-3xl md:text-5xl mb-4"
            style={{ color: "var(--ar-cream)" }}
          >
            {t("reservation.title")}
          </h2>
          <p style={{ color: "rgba(250,246,238,0.55)", fontFamily: "Cabin, system-ui, sans-serif" }}>
            {t("reservation.call")}:{" "}
            <a
              href={`tel:${s.phone}`}
              style={{ color: "var(--ar-gold)" }}
              className="hover:underline"
            >
              {s.phoneDisplay}
            </a>
          </p>
        </motion.div>

        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.2 }}
          onSubmit={handleSubmit}
          noValidate
          className="grid md:grid-cols-2 gap-5"
          style={{ fontFamily: "Cabin, system-ui, sans-serif" }}
        >
          {/* Name */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium" style={{ color: "rgba(250,246,238,0.65)" }}>
              {t("reservation.name")}
            </label>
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

          {/* Email */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium" style={{ color: "rgba(250,246,238,0.65)" }}>
              {t("reservation.email")}
            </label>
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

          {/* Date */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium flex items-center gap-2" style={{ color: "rgba(250,246,238,0.65)" }}>
              <Calendar size={14} style={{ color: "var(--ar-gold)" }} /> {t("reservation.date")}
            </label>
            <input
              type="date"
              value={date}
              min={today}
              onChange={(e) => { setDate(e.target.value); setFieldErrors((p) => ({ ...p, date: undefined })); }}
              className={inputCls("date")}
            />
            {getError(fieldErrors, "date") && <p className="text-xs text-red-300">{getError(fieldErrors, "date")}</p>}
          </div>

          {/* Time */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium flex items-center gap-2" style={{ color: "rgba(250,246,238,0.65)" }}>
              <Clock size={14} style={{ color: "var(--ar-gold)" }} /> {t("reservation.time")}
            </label>
            <div className="relative">
              <select
                value={time}
                onChange={(e) => { setTime(e.target.value); setFieldErrors((p) => ({ ...p, time: undefined })); }}
                dir="ltr"
                className={`w-full appearance-none px-4 pr-10 py-3 rounded border text-sm outline-none transition-colors ${
                  getError(fieldErrors, "time") ? "border-red-400" : "border-[rgba(201,168,76,0.25)] focus:border-[rgba(201,168,76,0.7)]"
                }`}
                style={{ background: "var(--ar-dark-mid)", color: "var(--ar-cream)" }}
              >
                <option style={{ background: "var(--ar-dark)" }} value="">{t("reservation.time_placeholder")}</option>
                {["12:00","12:30","13:00","13:30","14:00","18:00","18:30","19:00","19:30","20:00","20:30","21:00","21:30"].map((tm) => (
                  <option style={{ background: "var(--ar-dark)" }} key={tm} value={tm}>
                    {tm}{t("reservation.time_suffix") ? ` ${t("reservation.time_suffix")}` : ""}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" style={{ color: "var(--ar-gold)" }} />
            </div>
            {getError(fieldErrors, "time") && <p className="text-xs text-red-300">{getError(fieldErrors, "time")}</p>}
          </div>

          {/* Guests */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium flex items-center gap-2" style={{ color: "rgba(250,246,238,0.65)" }}>
              <Users size={14} style={{ color: "var(--ar-gold)" }} /> {t("reservation.guests")}
            </label>
            <div className="relative">
              <select
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                dir="ltr"
                className="w-full appearance-none px-4 pr-10 py-3 rounded border border-[rgba(201,168,76,0.25)] text-sm outline-none focus:border-[rgba(201,168,76,0.7)] transition-colors"
                style={{ background: "var(--ar-dark-mid)", color: "var(--ar-cream)" }}
              >
                {[1,2,3,4,5,6,7,8].map((n) => (
                  <option style={{ background: "var(--ar-dark)" }} key={n} value={n}>
                    {n} {n === 1 ? t("reservation.guest_singular") : t("reservation.guest_plural")}
                  </option>
                ))}
                <option style={{ background: "var(--ar-dark)" }} value="more">{t("reservation.guest_more")}</option>
              </select>
              <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" style={{ color: "var(--ar-gold)" }} />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium" style={{ color: "rgba(250,246,238,0.65)" }}>
              {t("reservation.notes")}
            </label>
            <input
              type="text"
              placeholder={t("reservation.notes_placeholder")}
              value={notes}
              onChange={(e) => { setNotes(e.target.value); setFieldErrors((p) => ({ ...p, notes: undefined })); }}
              className={inputCls("notes")}
              maxLength={500}
            />
          </div>

          {/* Submit */}
          <div className="md:col-span-2">
            {demo && (
              <p
                className="mb-3 rounded px-3 py-2 text-sm text-center border"
                style={{ borderColor: "rgba(201,168,76,0.3)", background: "rgba(201,168,76,0.08)", color: "var(--ar-gold)" }}
              >
                Demo-Modus — Reservierungen sind deaktiviert
              </p>
            )}
            {submitError && (
              <p className="mb-3 rounded border border-red-300/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                {submitError}
              </p>
            )}
            <button
              type="submit"
              disabled={demo || submitted || isSubmitting}
              className="ar-btn-gold w-full flex items-center justify-center gap-2 disabled:opacity-60"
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

export default ArabicReservationSection;
