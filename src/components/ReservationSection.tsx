import { useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { Calendar, Clock, Users, Send, ChevronDown } from "lucide-react";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";

const ReservationSection = () => {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!hasSupabaseConfig || !supabase) {
      setSubmitError("Supabase ist nicht konfiguriert. Bitte Deployment-Umgebungsvariablen pruefen.");
      return;
    }

    // Debug environment setup
    console.log("=== SUPABASE CONNECTION DEBUG ===");
    console.log("VITE_SUPABASE_URL:", import.meta.env.VITE_SUPABASE_URL);
    console.log("VITE_SUPABASE_PUBLISHABLE_KEY exists:", !!import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
    console.log("Supabase client URL:", (supabase as any)?.supabaseUrl ?? "n/a");
    console.log("====================================");


    setSubmitError(null);
    setIsSubmitting(true);

    // Keep payload schema simple to match a broad range of table setups.
    const payload = {
      name,
      email,
      date,
      time,
      guests,
      notes: notes || null,
    };

    console.log("Supabase URL:", import.meta.env.VITE_SUPABASE_URL);
    console.log("Payload:", payload);

    let result = await (supabase as any).from("Reservierung").insert([payload]);
    let { error, data } = result;

    console.log("Supabase response:", { error, data });

    // Fallback for lowercase table names in Postgres/Supabase.
    if (error?.message?.toLowerCase().includes("does not exist")) {
      console.log("Trying lowercase table name...");
      const retry = await (supabase as any).from("reservierung").insert([payload]);
      error = retry.error;
      data = retry.data;
      console.log("Supabase retry response:", { error, data });
    }

    setIsSubmitting(false);

    if (error) {
      const details = [error.message, error.details, error.hint].filter(Boolean).join(" | ");
      setSubmitError(
        `Reservierung konnte nicht gespeichert werden: ${details || "Unbekannter Fehler"}`,
      );
      console.error("Supabase insert error:", error);
      return;
    }

    setSubmitted(true);
    setName("");
    setEmail("");
    setDate("");
    setTime("");
    setGuests("2");
    setNotes("");
    setTimeout(() => setSubmitted(false), 3000);
  };

  return (
    <section id="reservation" className="section-padding bg-warm-dark text-warm-cream" ref={ref}>
      <div className="container mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">Reservierung</p>
          <h2 className="font-serif text-3xl md:text-5xl font-bold">Reservieren Sie Ihren Tisch</h2>
          <p className="text-warm-cream/60 mt-4 font-light">
            Oder rufen Sie uns an: <a href={`tel:${s.phone}`} className="text-accent hover:underline">{s.phoneDisplay}</a>
          </p>
        </motion.div>

        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.2 }}
          onSubmit={handleSubmit}
          className="grid md:grid-cols-2 gap-5"
        >
          <div className="space-y-1.5">
            <label className="text-sm text-warm-cream/70 font-medium">Name</label>
            <input
              type="text"
              required
              placeholder="Ihr Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 bg-warm-cream/5 border border-warm-cream/15 rounded-sm text-warm-cream placeholder:text-warm-cream/30 focus:outline-none focus:border-accent transition-colors"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm text-warm-cream/70 font-medium">E-Mail</label>
            <input
              type="email"
              required
              placeholder="ihre@email.de"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-warm-cream/5 border border-warm-cream/15 rounded-sm text-warm-cream placeholder:text-warm-cream/30 focus:outline-none focus:border-accent transition-colors"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm text-warm-cream/70 font-medium flex items-center gap-2"><Calendar size={14} /> Datum</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-3 bg-warm-cream/5 border border-warm-cream/15 rounded-sm text-warm-cream focus:outline-none focus:border-accent transition-colors"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm text-warm-cream/70 font-medium flex items-center gap-2"><Clock size={14} /> Uhrzeit</label>
            <div className="relative">
              <select
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full appearance-none px-4 pr-10 py-3 bg-warm-dark/70 border border-warm-cream/30 rounded-sm text-warm-cream focus:outline-none focus:border-accent transition-colors"
              >
                <option className="bg-warm-dark text-warm-cream" value="">Bitte wählen</option>
                {["12:00", "12:30", "13:00", "13:30", "14:00", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00", "21:30"].map((t) => (
                  <option className="bg-warm-dark text-warm-cream" key={t} value={t}>{t} Uhr</option>
                ))}
              </select>
              <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-warm-cream/80" />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm text-warm-cream/70 font-medium flex items-center gap-2"><Users size={14} /> Personenanzahl</label>
            <div className="relative">
              <select
                required
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                className="w-full appearance-none px-4 pr-10 py-3 bg-warm-dark/70 border border-warm-cream/30 rounded-sm text-warm-cream focus:outline-none focus:border-accent transition-colors"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option className="bg-warm-dark text-warm-cream" key={n} value={n}>{n} {n === 1 ? "Person" : "Personen"}</option>
                ))}
                <option className="bg-warm-dark text-warm-cream" value="more">Mehr als 8</option>
              </select>
              <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-warm-cream/80" />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm text-warm-cream/70 font-medium">Besondere Wünsche</label>
            <input
              type="text"
              placeholder="z.B. Terrasse, Kinderstuhl..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-3 bg-warm-cream/5 border border-warm-cream/15 rounded-sm text-warm-cream placeholder:text-warm-cream/30 focus:outline-none focus:border-accent transition-colors"
            />
          </div>
          <div className="md:col-span-2">
            {submitError && (
              <p className="mb-3 rounded-sm border border-red-300/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                {submitError}
              </p>
            )}
            <button
              type="submit"
              disabled={submitted || isSubmitting}
              className="w-full py-3.5 bg-accent text-accent-foreground font-medium tracking-wide text-sm uppercase rounded-sm hover:bg-accent/90 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isSubmitting ? "Wird gesendet..." : submitted ? "Anfrage gesendet ✓" : <><Send size={16} /> Reservierung anfragen</>}
            </button>
          </div>
        </motion.form>
      </div>
    </section>
  );
};

export default ReservationSection;
