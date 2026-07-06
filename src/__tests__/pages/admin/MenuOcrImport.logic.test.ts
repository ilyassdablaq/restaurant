import { describe, it, expect } from "vitest";
import {
  normalizeOcrPrice, isItemValid, matchCategoryId, buildNewCategoryId,
  toReviewState, countImportable,
  type OcrItem, type OcrCategory,
} from "@/pages/admin/MenuOcrImport.logic";
import type { MenuCategoryRow } from "@/integrations/types";

const item = (over: Partial<OcrItem> = {}): OcrItem => ({
  name: "Margherita", description: "Tomate, Mozzarella", price: "9,50", variants: [], ...over,
});

const cats: MenuCategoryRow[] = [
  { id: "r1_pizza", label: "Pizza", sort_order: 1, restaurant_id: "r1" } as MenuCategoryRow,
  { id: "r1_getraenke", label: "Getränke", sort_order: 2, restaurant_id: "r1" } as MenuCategoryRow,
];

describe("normalizeOcrPrice", () => {
  it("entfernt Währungszeichen und Whitespace", () => {
    expect(normalizeOcrPrice("12,90 €")).toBe("12,90");
    expect(normalizeOcrPrice("€ 8,00")).toBe("8,00");
    expect(normalizeOcrPrice("7 EUR")).toBe("7");
  });

  it("wandelt Punkt-Dezimal in Komma um", () => {
    expect(normalizeOcrPrice("12.90")).toBe("12,90");
    expect(normalizeOcrPrice("$5.5")).toBe("5,5");
  });

  it("lässt bereits saubere Preise unverändert", () => {
    expect(normalizeOcrPrice("12,90")).toBe("12,90");
    expect(normalizeOcrPrice("15")).toBe("15");
  });

  it("verändert unlesbare Werte nicht in gültige", () => {
    expect(normalizeOcrPrice("ab")).toBe("ab");
    expect(normalizeOcrPrice("")).toBe("");
  });
});

describe("isItemValid", () => {
  it("akzeptiert Gericht mit gültigem Flat-Preis", () => {
    expect(isItemValid(item())).toBe(true);
    expect(isItemValid(item({ price: "12.90" }))).toBe(true);
  });

  it("lehnt Gericht ohne Namen oder ohne brauchbaren Preis ab", () => {
    expect(isItemValid(item({ name: " " }))).toBe(false);
    expect(isItemValid(item({ price: "" }))).toBe(false);
    expect(isItemValid(item({ price: "auf Anfrage" }))).toBe(false);
  });

  it("akzeptiert Gericht ohne Flat-Preis, wenn eine gültige Variante existiert", () => {
    const it1 = item({ price: "", variants: [{ label: "Klein", price: "8,90" }] });
    expect(isItemValid(it1)).toBe(true);
    const it2 = item({ price: "", variants: [{ label: "", price: "8,90" }] });
    expect(isItemValid(it2)).toBe(false);
  });
});

describe("matchCategoryId", () => {
  it("findet bestehende Kategorie case-insensitiv", () => {
    expect(matchCategoryId("pizza", cats)).toBe("r1_pizza");
    expect(matchCategoryId("  GETRÄNKE ", cats)).toBe("r1_getraenke");
  });

  it("liefert leeren String für unbekannte Labels (= neu anlegen)", () => {
    expect(matchCategoryId("Desserts", cats)).toBe("");
  });
});

describe("buildNewCategoryId", () => {
  it("baut die ID nach demselben Muster wie saveCat im MenuTab", () => {
    expect(buildNewCategoryId("r1", "Warme Speisen")).toBe("r1_warme_speisen");
  });
});

describe("toReviewState / countImportable", () => {
  const ocr: OcrCategory[] = [
    {
      name: "Pizza",
      items: [
        item({ price: "9.50" }),
        item({ name: "Tagespizza", price: "" }), // ungültig → nicht vorausgewählt
      ],
    },
    { name: "Desserts", items: [item({ name: "Tiramisu", price: "6,50 €" })] },
  ];

  it("mappt bekannte Kategorien, normalisiert Preise und wählt Gültiges vor", () => {
    const review = toReviewState(ocr, cats);
    expect(review[0].targetCategoryId).toBe("r1_pizza");
    expect(review[1].targetCategoryId).toBe("");
    expect(review[0].items[0].price).toBe("9,50");
    expect(review[1].items[0].price).toBe("6,50");
    expect(review[0].items[0].selected).toBe(true);
    expect(review[0].items[1].selected).toBe(false);
  });

  it("zählt nur ausgewählte und gültige Gerichte", () => {
    const review = toReviewState(ocr, cats);
    expect(countImportable(review)).toBe(2);
    review[0].items[0].selected = false;
    expect(countImportable(review)).toBe(1);
    // manuell ausgewählt, aber weiterhin ungültig → zählt nicht
    review[0].items[1].selected = true;
    expect(countImportable(review)).toBe(1);
  });
});
