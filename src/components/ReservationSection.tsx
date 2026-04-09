import { useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { Calendar, Clock, Users, Send, ChevronDown } from "lucide-react";

const ReservationSection = () => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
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
            Oder rufen Sie uns an: <a href="tel:+4920993896400" className="text-accent hover:underline">020993896400</a>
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
              className="w-full px-4 py-3 bg-warm-cream/5 border border-warm-cream/15 rounded-sm text-warm-cream placeholder:text-warm-cream/30 focus:outline-none focus:border-accent transition-colors"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm text-warm-cream/70 font-medium">E-Mail</label>
            <input
              type="email"
              required
              placeholder="ihre@email.de"
              className="w-full px-4 py-3 bg-warm-cream/5 border border-warm-cream/15 rounded-sm text-warm-cream placeholder:text-warm-cream/30 focus:outline-none focus:border-accent transition-colors"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm text-warm-cream/70 font-medium flex items-center gap-2"><Calendar size={14} /> Datum</label>
            <input
              type="date"
              required
              className="w-full px-4 py-3 bg-warm-cream/5 border border-warm-cream/15 rounded-sm text-warm-cream focus:outline-none focus:border-accent transition-colors"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm text-warm-cream/70 font-medium flex items-center gap-2"><Clock size={14} /> Uhrzeit</label>
            <div className="relative">
              <select
                required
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
              className="w-full px-4 py-3 bg-warm-cream/5 border border-warm-cream/15 rounded-sm text-warm-cream placeholder:text-warm-cream/30 focus:outline-none focus:border-accent transition-colors"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={submitted}
              className="w-full py-3.5 bg-accent text-accent-foreground font-medium tracking-wide text-sm uppercase rounded-sm hover:bg-accent/90 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitted ? "Anfrage gesendet ✓" : <><Send size={16} /> Reservierung anfragen</>}
            </button>
          </div>
        </motion.form>
      </div>
    </section>
  );
};

export default ReservationSection;
