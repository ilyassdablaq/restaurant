import { describe, it, expect } from "vitest";
import {
  selectGalleryImages,
  galleryNextIndex,
  galleryPrevIndex,
} from "@/components/GallerySection.logic";

// Uploaded gallery rows take priority over the per-template demo fallback. The
// lightbox navigation wraps around the image list with modular arithmetic.

const demo = [
  { src: "demo-1", alt: "Galerie 1" },
  { src: "demo-2", alt: "Galerie 2" },
];

describe("selectGalleryImages", () => {
  it("uses the demo fallback when there are no uploaded rows", () => {
    expect(selectGalleryImages([], demo, "Galerie")).toEqual(demo);
  });

  it("uses uploaded rows when present", () => {
    const rows = [{ url: "real-1" }, { url: "real-2" }];
    const result = selectGalleryImages(rows, demo, "Galerie");
    expect(result.map((r) => r.src)).toEqual(["real-1", "real-2"]);
  });

  it("numbers the alt text from the title", () => {
    const result = selectGalleryImages([{ url: "x" }], demo, "Galerie");
    expect(result[0].alt).toBe("Galerie 1");
  });
});

describe("gallery lightbox navigation", () => {
  it("advances to the next index", () => {
    expect(galleryNextIndex(0, 3)).toBe(1);
  });

  it("wraps to the first image after the last", () => {
    expect(galleryNextIndex(2, 3)).toBe(0);
  });

  it("goes to the previous index", () => {
    expect(galleryPrevIndex(2, 3)).toBe(1);
  });

  it("wraps to the last image before the first", () => {
    expect(galleryPrevIndex(0, 3)).toBe(2);
  });

  it("a full forward cycle returns to the start", () => {
    let i = 0;
    for (let n = 0; n < 3; n++) i = galleryNextIndex(i, 3);
    expect(i).toBe(0);
  });
});
