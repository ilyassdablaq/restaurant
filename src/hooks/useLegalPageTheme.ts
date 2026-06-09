import { useEffect } from "react";
import { hexBrightness } from "@/components/CareerSection.logic";
import { hexToHsl } from "@/components/AccentColorProvider.logic";

/**
 * Legal/document pages (Impressum, Datenschutz) render plain text and must stay
 * readable regardless of the restaurant's (possibly dark) background.
 *
 * AccentColorProvider sets --background from the restaurant bgColor but never
 * sets --foreground, and it has no unmount cleanup. So navigating to a legal
 * page from a dark template (e.g. the Pizza demo, bg #1A1A1A) leaves a dark
 * --background paired with the default dark --foreground → dark text on dark.
 *
 * This hook derives a self-consistent, contrast-safe theme from the page's own
 * settings and restores the previous inline values on unmount.
 */
export function useLegalPageTheme(bgColor?: string, accentColor?: string, textColor?: string) {
  useEffect(() => {
    const root = document.documentElement;
    const bg = bgColor?.trim() || "#ffffff";
    const dark = hexBrightness(bg) < 128;
    const bgHsl = hexToHsl(bg);
    const accentHsl = accentColor?.trim() ? hexToHsl(accentColor) : null;
    // Explicit text-colour override (from the design tab) wins over the
    // luminance-derived default for both headings and body copy.
    const textHsl = textColor?.trim() ? hexToHsl(textColor) : null;

    const prev = {
      background: root.style.getPropertyValue("--background"),
      card: root.style.getPropertyValue("--card"),
      foreground: root.style.getPropertyValue("--foreground"),
      muted: root.style.getPropertyValue("--muted-foreground"),
      accent: root.style.getPropertyValue("--accent"),
      bodyBg: document.body.style.backgroundColor,
    };

    if (bgHsl) {
      root.style.setProperty("--background", bgHsl);
      root.style.setProperty("--card", bgHsl);
    }
    root.style.setProperty("--foreground", textHsl ?? (dark ? "40 33% 97%" : "0 0% 10%"));
    root.style.setProperty("--muted-foreground", textHsl ?? (dark ? "40 10% 70%" : "0 0% 40%"));
    if (accentHsl) root.style.setProperty("--accent", accentHsl);
    document.body.style.backgroundColor = bg;

    return () => {
      // Empty string clears the inline override so the prior theme reapplies.
      root.style.setProperty("--background", prev.background);
      root.style.setProperty("--card", prev.card);
      root.style.setProperty("--foreground", prev.foreground);
      root.style.setProperty("--muted-foreground", prev.muted);
      root.style.setProperty("--accent", prev.accent);
      document.body.style.backgroundColor = prev.bodyBg;
    };
  }, [bgColor, accentColor, textColor]);
}
