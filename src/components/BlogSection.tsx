import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { Calendar, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { useEffectiveDarkBg } from "@/hooks/useEffectiveDarkBg";
import { useDemoMode } from "@/context/DemoModeContext";
import { useTranslations, type SupportedLang } from "@/hooks/useTranslations";
import { resolveBasePosts, type Post } from "./BlogSection.logic";

function hexBrightness(hex: string): number {
  const h = (hex || "").replace("#", "");
  if (h.length < 6) return 200;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

const FadeIn = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay }}
    >
      {children}
    </motion.div>
  );
};

const LABELS: Record<string, { eyebrow: string; title: string; cta: string }> = {
  de: { eyebrow: "Aktuelles", title: "Neuigkeiten & Aktionen", cta: "Tisch reservieren" },
  en: { eyebrow: "What's New", title: "News & Promotions", cta: "Reserve a table" },
  fr: { eyebrow: "Actualités", title: "Nouvelles & Promotions", cta: "Réserver une table" },
};

const CAFE_LABELS: Record<string, { eyebrow: string; title: string; cta: string }> = {
  de: { eyebrow: "Aus dem Café", title: "Neuigkeiten & Angebote", cta: "Mehr erfahren" },
  en: { eyebrow: "From the Café", title: "News & Offers", cta: "Learn more" },
  fr: { eyebrow: "Du Café", title: "Actualités & Offres", cta: "En savoir plus" },
};

const BlogSection = () => {
  const { i18n } = useTranslation();
  const s = useRestaurantSettings();
  const isDemo = useDemoMode();
  const { translations } = useTranslations();
  const { template, newsPostsJson, showBlogSection } = s;
  const customBg = s.blogBgColor || "";
  const customText = s.blogTextColor || "";
  // With no per-section background the section is transparent. We measure the
  // actual rendered background it sits on (the page bg on dark templates, or a
  // cream wrapper on Pizza) rather than guessing from s.bgColor.
  const { ref: bgRef, dark: measuredDark } = useEffectiveDarkBg(`${s.bgColor}|${customBg}`);

  if (!showBlogSection) return null;
  const isCafe = template === "cafe";
  const lang = (i18n.language?.slice(0, 2) || "de") as SupportedLang;
  const labels = isCafe ? (CAFE_LABELS[lang] ?? CAFE_LABELS.de) : (LABELS[lang] ?? LABELS.de);

  const basePosts = resolveBasePosts(newsPostsJson, isDemo, isCafe, lang);
  if (!basePosts) return null;

  // Merge saved translations (only for real posts, not demo fallback)
  const posts: Post[] = basePosts.map((p, i) => {
    const tr = translations[lang];
    if (!tr) return p;
    const base = `news:post_${i}:`;
    return {
      title:    tr[`${base}title`]    || p.title,
      excerpt:  tr[`${base}excerpt`]  || p.excerpt,
      category: tr[`${base}category`] || p.category,
      date:     tr[`${base}date`]     || p.date,
    };
  });

  const isDarkBg = customBg ? hexBrightness(customBg) < 128 : measuredDark;
  const cardBg = isDarkBg ? "rgba(255,255,255,0.05)" : undefined;
  const cardBorder = isDarkBg ? "rgba(255,255,255,0.1)" : undefined;
  const lightDefault = isDarkBg ? "#f5f0e8" : undefined;
  const titleColor = customText || lightDefault;
  const mutedColor = customText ? `${customText}99` : (isDarkBg ? "rgba(245,240,232,0.66)" : undefined);
  const tagTextColor = isDarkBg ? "#ffffff" : undefined;
  const tagBorderColor = isDarkBg ? "rgba(255,255,255,0.3)" : undefined;

  return (
    <section
      ref={bgRef as React.RefObject<HTMLElement>}
      id="blog"
      className="section-padding"
      data-custom-text={customText ? "1" : undefined}
      style={{
        ...(customBg ? { backgroundColor: customBg } : {}),
        ...(customText ? { color: customText } : {}),
      }}
    >
      <div className="container mx-auto">
        <FadeIn>
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">
              {s.newsEyebrow?.trim() || labels.eyebrow}
            </p>
            <div className="ornament-divider"><span className="ornament-symbol">✦</span></div>
            <div className="section-accent-bar" />
            <h2
              className="font-serif text-3xl md:text-5xl font-bold"
              style={{ color: titleColor ?? undefined }}
            >
              {labels.title}
            </h2>
          </div>
        </FadeIn>

        <div className="grid md:grid-cols-3 gap-8">
          {posts.map((post, i) => (
            <FadeIn key={post.title} delay={i * 0.12}>
              <article
                className="rounded-sm overflow-hidden group transition-all duration-300 flex flex-col h-full"
                style={{
                  background: cardBg ?? undefined,
                  border: `1px solid ${cardBorder ?? "hsl(var(--border) / 0.5)"}`,
                }}
                aria-label={post.title}
              >
                <div className="p-6 flex flex-col flex-1">
                  <div className="flex items-center gap-3 mb-4">
                    <span
                      className="text-xs font-medium uppercase tracking-widest px-2 py-0.5 rounded-sm"
                      style={{
                        color: tagTextColor ?? "hsl(var(--accent))",
                        border: `1px solid ${tagBorderColor ?? "hsl(var(--accent) / 0.3)"}`,
                      }}
                    >
                      {post.category}
                    </span>
                    <span
                      className="flex items-center gap-1 text-xs"
                      style={{ color: mutedColor ?? undefined }}
                    >
                      <Calendar size={12} />
                      {post.date}
                    </span>
                  </div>

                  <h3
                    className="font-serif text-xl font-semibold mb-3 group-hover:text-accent transition-colors"
                    style={{ color: titleColor ?? undefined }}
                  >
                    {post.title}
                  </h3>
                  <p
                    className="text-sm font-light leading-relaxed flex-1"
                    style={{ color: mutedColor ?? undefined }}
                  >
                    {post.excerpt}
                  </p>

                  <div
                    className="mt-6 pt-4"
                    style={{ borderTop: `1px solid ${cardBorder ?? "hsl(var(--border) / 0.4)"}` }}
                  >
                    <a
                      href="#reservation"
                      className="inline-flex items-center gap-2 text-sm text-accent hover:gap-3 transition-all duration-200 font-medium"
                    >
                      {labels.cta}
                      <ArrowRight size={14} />
                    </a>
                  </div>
                </div>
              </article>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
};

export default BlogSection;
