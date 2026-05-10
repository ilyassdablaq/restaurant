import { Link } from "react-router-dom";
import { ChefHat } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export default function PlatformFaq() {
  const { t } = useTranslation();

  const faqs = [
    { q: t("platform_pages.faq_q1"), a: t("platform_pages.faq_a1") },
    { q: t("platform_pages.faq_q2"), a: t("platform_pages.faq_a2") },
    { q: t("platform_pages.faq_q3"), a: t("platform_pages.faq_a3") },
    { q: t("platform_pages.faq_q4"), a: t("platform_pages.faq_a4") },
    { q: t("platform_pages.faq_q5"), a: t("platform_pages.faq_a5") },
    { q: t("platform_pages.faq_q6"), a: t("platform_pages.faq_a6") },
    { q: t("platform_pages.faq_q7"), a: t("platform_pages.faq_a7") },
  ];

  return (
    <div className="min-h-screen bg-warm-cream font-sans">
      <header className="border-b border-border/40 py-4 px-4 sm:px-6">
        <div className="container mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <ChefHat size={20} className="text-accent" />
            <span className="font-serif text-base font-semibold text-foreground">RestaurantOS</span>
          </Link>
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            ← {t("platform_legal.back")}
          </Link>
        </div>
      </header>

      <main className="container mx-auto max-w-3xl px-4 sm:px-6 py-12 sm:py-16">
        <p className="text-accent text-xs uppercase tracking-[0.2em] font-medium mb-3">
          {t("platform_pages.faq_eyebrow")}
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-foreground mb-4">
          {t("platform_pages.faq_title")}
        </h1>
        <p className="text-muted-foreground leading-7 mb-10">{t("platform_pages.faq_intro")}</p>

        <Accordion type="single" collapsible className="space-y-2">
          {faqs.map((faq, i) => (
            <AccordionItem key={i} value={`item-${i}`} className="border border-border/50 rounded-sm px-4">
              <AccordionTrigger className="text-sm sm:text-base font-medium text-foreground py-4 hover:no-underline">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-7 pb-4">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <div className="mt-10 border border-border/50 rounded-sm p-5 sm:p-6 bg-secondary/30 text-sm text-muted-foreground">
          {t("platform_pages.faq_more_text")}{" "}
          <a
            href={`mailto:ilyassdablaq@outlook.de?subject=${encodeURIComponent(t("landing.support_subject"))}`}
            className="text-accent hover:underline"
          >
            ilyassdablaq@outlook.de
          </a>
        </div>

        <div className="mt-12 flex flex-wrap gap-4 text-sm">
          <Link to="/platform/impressum" className="text-accent hover:underline">{t("platform_legal.impressum_link")}</Link>
          <Link to="/platform/datenschutz" className="text-accent hover:underline">{t("platform_legal.privacy_link")}</Link>
          <Link to="/platform/agb" className="text-accent hover:underline">{t("platform_legal.agb_link")}</Link>
          <Link to="/" className="text-muted-foreground hover:text-foreground">{t("platform_legal.back")}</Link>
        </div>
      </main>
    </div>
  );
}
