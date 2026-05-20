/**
 * Supabase Storage Image Transformation helpers.
 *
 * Supabase Pro projects support on-the-fly image resizing via:
 *   /storage/v1/render/image/public/<bucket>/<path>?width=W&quality=Q
 *
 * Free projects return the original image (the URL is still valid, just unresized).
 * Either way, the same helper works — Pro gets optimized images, Free gets originals.
 */

type TransformOptions = {
  width?: number;
  quality?: number;
  format?: "origin" | "webp" | "avif";
};

/**
 * Convert a Supabase Storage public URL to an optimized transform URL.
 * Non-Supabase URLs are returned unchanged.
 */
export function transformUrl(src: string, opts: TransformOptions = {}): string {
  if (!src) return src;

  // Only transform Supabase storage URLs
  const storageMarker = "/storage/v1/object/public/";
  const idx = src.indexOf(storageMarker);
  if (idx === -1) return src;

  const base = src.slice(0, idx);
  const bucketAndPath = src.slice(idx + storageMarker.length).split("?")[0];

  const params = new URLSearchParams();
  if (opts.width)   params.set("width",   String(opts.width));
  if (opts.quality) params.set("quality", String(opts.quality));
  if (opts.format)  params.set("format",  opts.format);

  const query = params.toString();
  return `${base}/storage/v1/render/image/public/${bucketAndPath}${query ? `?${query}` : ""}`;
}

/**
 * Build a `srcset` string for responsive images.
 * Generates widths: 400, 800, 1200 (or custom widths).
 */
export function buildSrcSet(
  src: string,
  widths = [400, 800, 1200],
  quality = 80,
): string {
  if (!src || !src.includes("/storage/v1/object/public/")) return "";
  return widths
    .map((w) => `${transformUrl(src, { width: w, quality, format: "webp" })} ${w}w`)
    .join(", ");
}

/**
 * Returns sizes attribute string for common responsive breakpoints.
 */
export function defaultSizes(maxWidthPx = 1200): string {
  return `(max-width: 640px) 100vw, (max-width: 1024px) 50vw, ${maxWidthPx}px`;
}
