import { useEffect } from "react";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { hexToHsl } from "./AccentColorProvider.logic";

const ADMIN_BG = "#f5efe6";
const ADMIN_BG_HSL = "30 43% 93%";
// Admin chrome (save buttons, active tabs, badges) keeps the default sage
// accent so it doesn't repaint every time the user picks a different
// template color in the design tab.
const ADMIN_ACCENT_HSL = "150 15% 40%";

export function AccentColorProvider({ adminMode = false }: { adminMode?: boolean }) {
  const s = useRestaurantSettings();

  // Im Admin: body-Hintergrund immer auf Sand fixieren und beim Unmount wiederherstellen
  useEffect(() => {
    if (!adminMode) return;
    document.documentElement.style.setProperty("--background", ADMIN_BG_HSL);
    document.documentElement.style.setProperty("--card", ADMIN_BG_HSL);
    document.documentElement.style.setProperty("--warm-cream", ADMIN_BG_HSL);
    document.documentElement.style.setProperty("--accent", ADMIN_ACCENT_HSL);
    document.documentElement.style.setProperty("--ring", ADMIN_ACCENT_HSL);
    document.body.style.backgroundColor = ADMIN_BG;
    return () => {
      document.documentElement.style.removeProperty("--background");
      document.documentElement.style.removeProperty("--card");
      document.documentElement.style.removeProperty("--warm-cream");
      document.documentElement.style.removeProperty("--accent");
      document.documentElement.style.removeProperty("--ring");
      document.body.style.backgroundColor = "";
    };
  }, [adminMode]);

  useEffect(() => {
    if (adminMode) return;
    const color = s.accentColor?.trim() || s.footerNameColor?.trim();
    if (color) {
      const hsl = hexToHsl(color);
      if (hsl) {
        document.documentElement.style.setProperty("--accent", hsl);
        document.documentElement.style.setProperty("--ring", hsl);
      }
    } else {
      // No stored color — clear so CSS default kicks in
      document.documentElement.style.removeProperty("--accent");
      document.documentElement.style.removeProperty("--ring");
    }
  }, [s.accentColor, s.footerNameColor, adminMode]);

  useEffect(() => {
    if (adminMode) return; // Admin-Hintergrund bleibt fix
    const bg = s.bgColor?.trim();
    if (bg) {
      const hsl = hexToHsl(bg);
      if (hsl) {
        document.documentElement.style.setProperty("--background", hsl);
        document.documentElement.style.setProperty("--card", hsl);
        document.documentElement.style.setProperty("--warm-cream", hsl);
      }
      document.documentElement.style.setProperty("--page-bg", bg);
      document.body.style.backgroundColor = bg;
    } else {
      document.documentElement.style.removeProperty("--background");
      document.documentElement.style.removeProperty("--card");
      document.documentElement.style.removeProperty("--warm-cream");
      document.documentElement.style.removeProperty("--page-bg");
      document.body.style.backgroundColor = "";
    }
  }, [s.bgColor, adminMode]);


  useEffect(() => {
    // Button style: set data attribute on <html> for CSS targeting
    const style = s.buttonStyle || "square";
    document.documentElement.setAttribute("data-btn-style", style);
    return () => document.documentElement.removeAttribute("data-btn-style");
  }, [s.buttonStyle]);

  useEffect(() => {
    // Ornament style: set data attribute on <html>
    const ornament = s.ornamentStyle || "none";
    document.documentElement.setAttribute("data-ornament", ornament);
    return () => document.documentElement.removeAttribute("data-ornament");
  }, [s.ornamentStyle]);

  useEffect(() => {
    // Template: set data attribute on <html> for CSS targeting
    const tpl = s.template || "restaurant";
    document.documentElement.setAttribute("data-template", tpl);
    return () => document.documentElement.removeAttribute("data-template");
  }, [s.template]);

  useEffect(() => {
    const body = s.bodyFont?.trim();
    if (body) {
      document.documentElement.style.setProperty("--font-sans", body);
    } else {
      document.documentElement.style.removeProperty("--font-sans");
    }
  }, [s.bodyFont]);

  useEffect(() => {
    const heading = s.headingFont?.trim();
    if (heading) {
      document.documentElement.style.setProperty("--font-serif", heading);
    } else {
      document.documentElement.style.removeProperty("--font-serif");
    }
  }, [s.headingFont]);

  return null;
}
