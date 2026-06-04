import { describe, it, expect } from "vitest";

// ── hexBrightness / useCafeColors logic ───────────────────────────────────────
// CafeLayout uses hexBrightness to decide foreground text colour.
// Brightness formula: (R*299 + G*587 + B*114) / 1000
// Values > 128 → light background; ≤ 128 → dark background.

function hexBrightness(hex: string): number {
  const h = (hex || "").replace("#", "");
  if (h.length < 6) return 200;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

describe("hexBrightness", () => {
  it("returns 200 (light-bias fallback) for an empty string", () => {
    expect(hexBrightness("")).toBe(200);
  });

  it("returns 200 for a string shorter than 6 hex digits", () => {
    expect(hexBrightness("#abc")).toBe(200);
  });

  it("returns 255 for pure white #ffffff", () => {
    expect(hexBrightness("#ffffff")).toBe(255);
  });

  it("returns 0 for pure black #000000", () => {
    expect(hexBrightness("#000000")).toBe(0);
  });

  it("pure white is above the 128 threshold (light background)", () => {
    expect(hexBrightness("#ffffff")).toBeGreaterThan(128);
  });

  it("pure black is below the 128 threshold (dark background)", () => {
    expect(hexBrightness("#000000")).toBeLessThanOrEqual(128);
  });

  it("CafeLayout default dark green #162b1e is a dark background", () => {
    // default bgColor used by CafeLayout when no setting is provided
    expect(hexBrightness("#162b1e")).toBeLessThanOrEqual(128);
  });

  it("a light beige colour is detected as a light background", () => {
    expect(hexBrightness("#f5f0e8")).toBeGreaterThan(128);
  });

  it("strips the leading '#' before parsing", () => {
    expect(hexBrightness("ffffff")).toBe(hexBrightness("#ffffff"));
  });

  it("brightness is always a non-negative number", () => {
    const samples = ["#000000", "#ffffff", "#162b1e", "#ff0000", "#00ff00", "#0000ff"];
    samples.forEach((hex) => {
      expect(hexBrightness(hex)).toBeGreaterThanOrEqual(0);
    });
  });
});

// ── useCafeColors derived values ──────────────────────────────────────────────
// useCafeColors returns text/bg tokens based on hexBrightness(bgHex).

function useCafeColors(bgHex: string) {
  const bg = bgHex || "#162b1e";
  const light = hexBrightness(bg) > 128;
  return {
    bg,
    light,
    text:       light ? "#1a1208"             : "#f0ece4",
    textMuted:  light ? "rgba(26,18,8,.55)"   : "rgba(240,236,228,.55)",
    textFaint:  light ? "rgba(26,18,8,.32)"   : "rgba(240,236,228,.32)",
    border:     light ? "rgba(0,0,0,.1)"      : "rgba(255,255,255,.08)",
    bgAlt:      light ? "rgba(0,0,0,.04)"     : "rgba(255,255,255,.04)",
    footerBg:   light ? "#1a1208"             : "#070d09",
    footerText: "#f0ece4",
  };
}

describe("useCafeColors", () => {
  it("falls back to #162b1e when bgHex is empty string", () => {
    expect(useCafeColors("").bg).toBe("#162b1e");
  });

  it("dark background produces light text color", () => {
    const C = useCafeColors("#162b1e");
    expect(C.text).toBe("#f0ece4");
    expect(C.light).toBe(false);
  });

  it("light background produces dark text color", () => {
    const C = useCafeColors("#ffffff");
    expect(C.text).toBe("#1a1208");
    expect(C.light).toBe(true);
  });

  it("footerText is always the light cream color regardless of bg", () => {
    expect(useCafeColors("#000000").footerText).toBe("#f0ece4");
    expect(useCafeColors("#ffffff").footerText).toBe("#f0ece4");
  });

  it("dark bg → dark footerBg (#070d09)", () => {
    expect(useCafeColors("#000000").footerBg).toBe("#070d09");
  });

  it("light bg → dark footerBg (#1a1208)", () => {
    expect(useCafeColors("#ffffff").footerBg).toBe("#1a1208");
  });

  it("bg field echoes the input hex", () => {
    expect(useCafeColors("#aabbcc").bg).toBe("#aabbcc");
  });

  it("returns an object with all required color keys", () => {
    const C = useCafeColors("#162b1e");
    const keys = ["bg", "light", "text", "textMuted", "textFaint", "border", "bgAlt", "footerBg", "footerText"];
    keys.forEach((key) => expect(C).toHaveProperty(key));
  });
});

// ── CafeNav link split ────────────────────────────────────────────────────────
// CafeNav splits navigation links into leftLinks (Menu, About, News) and
// rightLinks (Career?, Reservation, Contact).  The "Career" entry is
// conditional on s.careerVisible !== "false".

function buildCafeNavLinks(opts: {
  careerVisible: string;
  showBlogSection: boolean;
}) {
  const careerVisible = opts.careerVisible !== "false";
  const leftLinks = [
    { id: "#menu",  label: "Menu" },
    { id: "#about", label: "About Us" },
    ...(opts.showBlogSection ? [{ id: "#blog", label: "News" }] : []),
  ];
  const rightLinks = [
    ...(careerVisible ? [{ id: "#karriere", label: "Career" }] : []),
    { id: "#reservation", label: "Reservation" },
    { id: "#contact",     label: "Contact" },
  ];
  return { leftLinks, rightLinks, allLinks: [...leftLinks, ...rightLinks] };
}

describe("CafeNav link split", () => {
  it("leftLinks always contains Menu and About", () => {
    const { leftLinks } = buildCafeNavLinks({ careerVisible: "true", showBlogSection: false });
    const ids = leftLinks.map((l) => l.id);
    expect(ids).toContain("#menu");
    expect(ids).toContain("#about");
  });

  it("adds blog link to leftLinks when showBlogSection is true", () => {
    const { leftLinks } = buildCafeNavLinks({ careerVisible: "true", showBlogSection: true });
    expect(leftLinks.map((l) => l.id)).toContain("#blog");
  });

  it("does not add blog link when showBlogSection is false", () => {
    const { leftLinks } = buildCafeNavLinks({ careerVisible: "true", showBlogSection: false });
    expect(leftLinks.map((l) => l.id)).not.toContain("#blog");
  });

  it("rightLinks always contains #reservation and #contact", () => {
    const { rightLinks } = buildCafeNavLinks({ careerVisible: "false", showBlogSection: false });
    const ids = rightLinks.map((l) => l.id);
    expect(ids).toContain("#reservation");
    expect(ids).toContain("#contact");
  });

  it("adds Career to rightLinks when careerVisible is not 'false'", () => {
    const { rightLinks } = buildCafeNavLinks({ careerVisible: "true", showBlogSection: false });
    expect(rightLinks.map((l) => l.id)).toContain("#karriere");
  });

  it("omits Career from rightLinks when careerVisible is 'false'", () => {
    const { rightLinks } = buildCafeNavLinks({ careerVisible: "false", showBlogSection: false });
    expect(rightLinks.map((l) => l.id)).not.toContain("#karriere");
  });

  it("allLinks is the concatenation of leftLinks and rightLinks", () => {
    const { leftLinks, rightLinks, allLinks } = buildCafeNavLinks({ careerVisible: "true", showBlogSection: true });
    expect(allLinks).toHaveLength(leftLinks.length + rightLinks.length);
    expect(allLinks[0]).toEqual(leftLinks[0]);
    expect(allLinks[leftLinks.length]).toEqual(rightLinks[0]);
  });
});

// ── CafeHero cup image selection ──────────────────────────────────────────────
// CafeHero picks coffee cup images: if 3+ hero images uploaded → use them,
// if 1-2 → blend with fallbacks, if 0 → use CAFE_CUP_IMGS fallbacks.

const CAFE_CUP_IMGS = [
  "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&q=80&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=400&q=80&auto=format&fit=crop",
];

function selectCafeHeroCups(heroImages: { url: string }[]): string[] {
  if (heroImages.length >= 3) return heroImages.slice(0, 3).map((i) => i.url);
  if (heroImages.length > 0) return [heroImages[0].url, CAFE_CUP_IMGS[1], CAFE_CUP_IMGS[2]];
  return CAFE_CUP_IMGS;
}

describe("CafeHero cup image selection", () => {
  it("returns all 3 fallback images when heroImages is empty", () => {
    expect(selectCafeHeroCups([])).toEqual(CAFE_CUP_IMGS);
  });

  it("returns exactly 3 images", () => {
    expect(selectCafeHeroCups([])).toHaveLength(3);
    expect(selectCafeHeroCups([{ url: "a.jpg" }])).toHaveLength(3);
    expect(selectCafeHeroCups([{ url: "a.jpg" }, { url: "b.jpg" }, { url: "c.jpg" }])).toHaveLength(3);
  });

  it("blends 1 uploaded image with 2 fallbacks", () => {
    const result = selectCafeHeroCups([{ url: "custom.jpg" }]);
    expect(result[0]).toBe("custom.jpg");
    expect(result[1]).toBe(CAFE_CUP_IMGS[1]);
    expect(result[2]).toBe(CAFE_CUP_IMGS[2]);
  });

  it("blends 2 uploaded images but uses first uploaded as first cup", () => {
    const result = selectCafeHeroCups([{ url: "a.jpg" }, { url: "b.jpg" }]);
    expect(result[0]).toBe("a.jpg");
  });

  it("uses all 3 uploaded images when 3+ are provided", () => {
    const imgs = [{ url: "a.jpg" }, { url: "b.jpg" }, { url: "c.jpg" }];
    expect(selectCafeHeroCups(imgs)).toEqual(["a.jpg", "b.jpg", "c.jpg"]);
  });

  it("uses only the first 3 of 5 uploaded images", () => {
    const imgs = [{ url: "a.jpg" }, { url: "b.jpg" }, { url: "c.jpg" }, { url: "d.jpg" }, { url: "e.jpg" }];
    expect(selectCafeHeroCups(imgs)).toEqual(["a.jpg", "b.jpg", "c.jpg"]);
  });
});

// ── CafeLayout component ──────────────────────────────────────────────────────

describe("CafeLayout", () => {
  it.todo("renders without crashing in demo mode");
  it.todo("CafeNav has centered logo circle showing first letter of restaurant name");
  it.todo("CafeNav left side shows Menu and About links");
  it.todo("CafeNav right side shows Reservation and Contact links");
  it.todo("CafeNav omits Career link when careerVisible is 'false'");
  it.todo("CafeNav adds News link when showBlogSection is true");
  it.todo("CafeHero shows restaurant name as heading");
  it.todo("CafeHero shows three coffee cup images rising from bottom");
  it.todo("CafeHero pill buttons use fully rounded border-radius");
  it.todo("CafeHero uses uploaded hero images when 3 are available");
  it.todo("CafeHero falls back to Unsplash cups when no hero images");
});
