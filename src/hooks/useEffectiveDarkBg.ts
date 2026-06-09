import { useEffect, useRef, useState } from "react";

function brightnessOf(rgb: string): number | null {
  const m = rgb.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const p = m[1].split(",").map((x) => parseFloat(x));
  const a = p[3] === undefined ? 1 : p[3];
  if (a < 0.5) return null; // effectively transparent → keep walking up
  return (p[0] * 299 + p[1] * 587 + p[2] * 114) / 1000;
}

/**
 * Returns whether an element actually sits on a dark background by walking up to
 * the first opaque ancestor background colour.
 *
 * Shared section components (reservation, news) can be dropped onto the page
 * background OR wrapped in a differently-coloured container by a layout — e.g.
 * PizzaLayout wraps them in a cream box on an otherwise dark page. A settings
 * value alone (s.bgColor) can't tell these apart, so we measure the rendered DOM.
 *
 * `signal` should change whenever theming might change (e.g. s.bgColor) so the
 * measurement re-runs. Measured in rAF so it reads styles applied by
 * AccentColorProvider (which sets the body background in a passive effect).
 */
export function useEffectiveDarkBg(signal?: string) {
  const ref = useRef<HTMLElement | null>(null);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      let el: HTMLElement | null = ref.current;
      while (el) {
        const b = brightnessOf(getComputedStyle(el).backgroundColor);
        if (b !== null) { setDark(b < 128); return; }
        el = el.parentElement;
      }
      setDark(false);
    });
    return () => cancelAnimationFrame(id);
  }, [signal]);

  return { ref, dark };
}
