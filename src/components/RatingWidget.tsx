import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Star, MessageCircle, X, Send, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { z } from "zod";

const ratingSchema = z.object({
  stars_overall: z.number().int().min(1).max(5),
  stars_food: z.number().int().min(1).max(5),
  stars_service: z.number().int().min(1).max(5),
  stars_atmosphere: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

type RatingData = z.infer<typeof ratingSchema>;

function StarRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  const [hovered, setHovered] = useState(0);

  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-warm-dark/70 w-24 shrink-0">{label}</span>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            className="p-0.5 transition-transform hover:scale-110 focus:outline-none"
            aria-label={`${star} Sterne`}
          >
            <Star
              size={18}
              className={`transition-colors ${
                star <= (hovered || value)
                  ? "fill-accent text-accent"
                  : "fill-none text-warm-dark/20"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function RatingWidget() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"form" | "done">("form");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [overall, setOverall] = useState(0);
  const [food, setFood] = useState(0);
  const [service, setService] = useState(0);
  const [atmosphere, setAtmosphere] = useState(0);
  const [comment, setComment] = useState("");

  const resetForm = () => {
    setStep("form");
    setOverall(0);
    setFood(0);
    setService(0);
    setAtmosphere(0);
    setComment("");
    setError(null);
  };

  const handleClose = () => {
    setOpen(false);
    setTimeout(resetForm, 300);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = ratingSchema.safeParse({
      stars_overall: overall,
      stars_food: food,
      stars_service: service,
      stars_atmosphere: atmosphere,
      comment: comment.trim() || undefined,
    });

    if (!parsed.success) {
      setError(t("rating.error_stars"));
      return;
    }

    if (!hasSupabaseConfig || !supabase) {
      setError(t("rating.error_save"));
      return;
    }

    setError(null);
    setIsSubmitting(true);

    // DB column comment is text NULL; zod schema produces string | undefined.
    // Build the insert row explicitly so the type matches column-for-column.
    const { error: dbError } = await supabase
      .from("ratings")
      .insert([{
        stars_overall: parsed.data.stars_overall,
        stars_food: parsed.data.stars_food,
        stars_service: parsed.data.stars_service,
        stars_atmosphere: parsed.data.stars_atmosphere,
        comment: parsed.data.comment ?? null,
      }]);

    setIsSubmitting(false);

    if (dbError) {
      if (dbError.message?.toLowerCase().includes("does not exist")) {
        setError("Tabelle fehlt – bitte SQL-Setup in Supabase ausführen.");
      } else {
        setError(`${t("rating.error_save")} (${dbError.message})`);
      }
      return;
    }

    setStep("done");
  };

  const canSubmit = overall > 0 && food > 0 && service > 0 && atmosphere > 0;

  return (
    <>
      {/* Floating button */}
      <motion.button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-accent px-4 py-3 text-sm font-medium text-accent-foreground shadow-lg hover:bg-accent/90 transition-colors"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.97 }}
        aria-label={t("rating.btn")}
      >
        <MessageCircle size={18} />
        <span className="hidden sm:inline">{t("rating.btn")}</span>
      </motion.button>

      {/* Widget panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-20 right-6 z-50 w-[320px] rounded-2xl border border-warm-dark/10 bg-white shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-warm-dark px-4 py-3">
              <div className="flex items-center gap-2">
                <Star size={16} className="fill-accent text-accent" />
                <span className="text-sm font-medium text-warm-cream">{t("rating.title")}</span>
              </div>
              <button
                onClick={handleClose}
                className="text-warm-cream/60 hover:text-warm-cream transition-colors"
                aria-label="Schließen"
              >
                <X size={16} />
              </button>
            </div>

            <AnimatePresence mode="wait">
              {step === "form" ? (
                <motion.div
                  key="form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <form onSubmit={handleSubmit} className="p-4 space-y-4">
                    <p className="text-xs text-warm-dark/60">{t("rating.subtitle")}</p>

                    <div className="space-y-3">
                      <StarRow label={t("rating.overall")} value={overall} onChange={setOverall} />
                      <StarRow label={t("rating.food")} value={food} onChange={setFood} />
                      <StarRow label={t("rating.service")} value={service} onChange={setService} />
                      <StarRow label={t("rating.atmosphere")} value={atmosphere} onChange={setAtmosphere} />
                    </div>

                    <div>
                      <textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder={t("rating.comment_placeholder")}
                        maxLength={1000}
                        rows={3}
                        className="w-full rounded-lg border border-warm-dark/15 bg-warm-cream/40 px-3 py-2 text-sm placeholder:text-warm-dark/30 focus:border-accent focus:outline-none resize-none"
                      />
                    </div>

                    {error && (
                      <p className="text-xs text-red-600 bg-red-50 rounded-md px-3 py-2">{error}</p>
                    )}

                    <button
                      type="submit"
                      disabled={!canSubmit || isSubmitting}
                      className="w-full flex items-center justify-center gap-2 rounded-lg bg-warm-dark py-2.5 text-sm font-medium text-warm-cream hover:bg-warm-dark/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      {isSubmitting ? (
                        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-warm-cream border-t-transparent" />
                      ) : (
                        <><Send size={14} /> {t("rating.submit")}</>
                      )}
                    </button>
                  </form>
                </motion.div>
              ) : (
                <motion.div
                  key="done"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center gap-3 p-8 text-center"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                    <Check size={24} className="text-green-600" />
                  </div>
                  <p className="font-medium text-warm-dark">{t("rating.thanks_title")}</p>
                  <p className="text-xs text-warm-dark/60">{t("rating.thanks_body")}</p>
                  <button
                    onClick={handleClose}
                    className="mt-2 text-xs text-accent hover:underline"
                  >
                    {t("rating.close")}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
