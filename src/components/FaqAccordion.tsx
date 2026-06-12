import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";

export type FaqTheme = {
  /** Section background */
  sectionBg: string;
  /** Card / item background */
  itemBg: string;
  /** Card border (full CSS border value, e.g. "1px solid #e0d7c6") */
  itemBorder: string;
  /** Card border-radius (e.g. "8px" or "0") */
  radius: string;
  /** Optional box-shadow on each card */
  shadow?: string;
  /** Heading + question text color */
  headingColor: string;
  /** Answer text color */
  answerColor: string;
  /** Accent color for the chevron / active state */
  accent: string;
  /** Heading font-family */
  headingFont: string;
  /** Question font-family (defaults to headingFont) */
  questionFont?: string;
  /** Heading transform/letterSpacing for display-style templates */
  headingStyle?: React.CSSProperties;
  /** Small uppercase eyebrow shown above the heading */
  eyebrow?: string;
  /** Section heading text */
  title?: string;
};

type FaqItem = { question: string; answer: string };

function parseFaq(json: string): FaqItem[] {
  try {
    const parsed = JSON.parse(json || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i): i is FaqItem =>
        i && typeof i.question === "string" && typeof i.answer === "string" && i.question.trim() !== "",
    );
  } catch {
    return [];
  }
}

/**
 * Shared, per-template-themed FAQ accordion.
 * Reads faqJson from settings and renders an accessible expand/collapse list.
 * Each template passes its own `theme` so the FAQ matches its aesthetic.
 * Visibility (faqVisible) is handled by the caller / section ordering.
 */
export function FaqAccordion({ theme: baseTheme }: { theme: FaqTheme }) {
  const s = useRestaurantSettings();
  const items = parseFaq(s.faqJson);
  // Start fully collapsed — answers appear only when the user clicks a question.
  const [open, setOpen] = useState<number | null>(null);

  if (items.length === 0) return null;

  // User-defined colors from the Design tab ("Farben pro Sektion") override the
  // template defaults when set. Text color drives both heading and answer.
  const theme: FaqTheme = {
    ...baseTheme,
    sectionBg: s.faqBgColor || baseTheme.sectionBg,
    headingColor: s.faqTextColor || baseTheme.headingColor,
    answerColor: s.faqTextColor || baseTheme.answerColor,
  };

  // User-set values from the Extra tab take precedence, then the template's own
  // theme, then a sensible default — mirroring how the other sections resolve
  // their eyebrow/title.
  const eyebrow = s.faqEyebrow?.trim() || theme.eyebrow || "FAQ";
  const title = s.faqTitle?.trim() || theme.title || "Häufig gestellte Fragen";

  return (
    <section id="faq" style={{ background: theme.sectionBg, padding: "5rem 2rem" }}>
      <div style={{ maxWidth: 860, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
          {eyebrow && (
            <p
              style={{
                fontSize: "0.8rem",
                fontWeight: 600,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: theme.accent,
                marginBottom: "0.75rem",
              }}
            >
              {eyebrow}
            </p>
          )}
          <h2
            style={{
              fontSize: "clamp(1.75rem, 4vw, 2.5rem)",
              fontWeight: 700,
              margin: 0,
              fontFamily: theme.headingFont,
              color: theme.headingColor,
              ...theme.headingStyle,
            }}
          >
            {title}
          </h2>
        </div>

        <div style={{ display: "grid", gap: "0.85rem" }}>
          {items.map((item, idx) => {
            const isOpen = open === idx;
            return (
              <div
                key={idx}
                style={{
                  border: theme.itemBorder,
                  borderRadius: theme.radius,
                  background: theme.itemBg,
                  boxShadow: theme.shadow,
                  overflow: "hidden",
                  transition: "box-shadow 0.2s ease",
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "1rem",
                    padding: "1.15rem 1.5rem",
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    textAlign: "left",
                    fontFamily: theme.questionFont ?? theme.headingFont,
                    fontSize: "1.02rem",
                    fontWeight: 600,
                    color: theme.headingColor,
                    ...theme.headingStyle,
                  }}
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    size={20}
                    style={{
                      flexShrink: 0,
                      color: theme.accent,
                      transition: "transform 0.25s ease",
                      transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                    }}
                  />
                </button>
                <div
                  style={{
                    display: "grid",
                    gridTemplateRows: isOpen ? "1fr" : "0fr",
                    transition: "grid-template-rows 0.28s ease",
                  }}
                >
                  <div style={{ overflow: "hidden" }}>
                    <p
                      style={{
                        margin: 0,
                        padding: "0 1.5rem 1.3rem",
                        fontSize: "0.95rem",
                        lineHeight: 1.65,
                        color: theme.answerColor,
                      }}
                    >
                      {item.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
