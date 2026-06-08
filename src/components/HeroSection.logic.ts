// Slide-building + navigation logic for HeroSection — kept in a separate module
// so the component file only exports a component.

export const DEMO_HERO_IMAGES: Record<string, string> = {
  restaurant: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1600&q=80&auto=format&fit=crop",
  cafe:       "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1600&q=80&auto=format&fit=crop",
  elegant:    "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1600&q=80&auto=format&fit=crop",
  modern:     "https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=1600&q=80&auto=format&fit=crop",
};

// Slide priority: uploaded hero images → single heroImageUrl → per-template demo
// image (demo mode only) → empty.
export function buildHeroSlides(
  heroImages: { url: string }[],
  heroImageUrl: string | undefined,
  demo: boolean,
  template: string,
): string[] {
  return heroImages.length > 0
    ? heroImages.map((i) => i.url)
    : heroImageUrl
      ? [heroImageUrl]
      : demo && DEMO_HERO_IMAGES[template]
        ? [DEMO_HERO_IMAGES[template]]
        : [];
}

// Wraps a target slide index into range with modular arithmetic.
export const heroGoToIndex = (idx: number, len: number): number => (idx + len) % len;
