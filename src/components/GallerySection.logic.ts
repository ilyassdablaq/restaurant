// Image selection + lightbox navigation for GallerySection — kept in a separate
// module so the component file only exports a component.

export type GalleryImageView = { src: string; alt: string };

// Uploaded gallery rows take priority over the per-template demo fallback.
export function selectGalleryImages(
  galleryRows: { url: string }[],
  demoFallback: GalleryImageView[],
  title: string,
): GalleryImageView[] {
  return galleryRows.length > 0
    ? galleryRows.map((row, i) => ({ src: row.url, alt: `${title} ${i + 1}` }))
    : demoFallback;
}

// Lightbox navigation wraps around the image list.
export const galleryNextIndex = (i: number, len: number): number => (i + 1) % len;
export const galleryPrevIndex = (i: number, len: number): number => (i - 1 + len) % len;
