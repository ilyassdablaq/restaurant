import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { FaqAccordion, type FaqTheme } from "@/components/FaqAccordion";

// Mutable settings object the mocked hook returns; each test tweaks it.
const settings: Record<string, string> = {
  faqJson: "[]",
  faqBgColor: "",
  faqTextColor: "",
  faqEyebrow: "",
  faqTitle: "",
};

vi.mock("@/hooks/useRestaurantSettings", () => ({
  useRestaurantSettings: () => settings,
}));

const baseTheme: FaqTheme = {
  sectionBg: "#111111",
  itemBg: "#222222",
  itemBorder: "1px solid #333333",
  radius: "8px",
  headingColor: "#eeeeee",
  answerColor: "#aaaaaa",
  accent: "#ff0000",
  headingFont: "serif",
};

const FAQ = [
  { question: "Habt ihr vegetarische Gerichte?", answer: "Ja, viele." },
  { question: "Kann ich reservieren?", answer: "Online oder telefonisch." },
];

describe("FaqAccordion", () => {
  beforeEach(() => {
    settings.faqJson = "[]";
    settings.faqBgColor = "";
    settings.faqTextColor = "";
    settings.faqEyebrow = "";
    settings.faqTitle = "";
  });

  it("returns null when there are no FAQ items", () => {
    settings.faqJson = "[]";
    const { container } = render(<FaqAccordion theme={baseTheme} />);
    expect(container.firstChild).toBeNull();
  });

  it("returns null for malformed faqJson instead of throwing", () => {
    settings.faqJson = "not-json{{{";
    expect(() => render(<FaqAccordion theme={baseTheme} />)).not.toThrow();
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("renders all questions", () => {
    settings.faqJson = JSON.stringify(FAQ);
    render(<FaqAccordion theme={baseTheme} />);
    expect(screen.getByText("Habt ihr vegetarische Gerichte?")).toBeInTheDocument();
    expect(screen.getByText("Kann ich reservieren?")).toBeInTheDocument();
  });

  it("skips items with an empty question", () => {
    settings.faqJson = JSON.stringify([
      { question: "", answer: "leer" },
      { question: "Gültig?", answer: "Ja" },
    ]);
    render(<FaqAccordion theme={baseTheme} />);
    expect(screen.getByText("Gültig?")).toBeInTheDocument();
    expect(screen.queryByText("leer")).not.toBeInTheDocument();
  });

  it("renders a custom section title when provided", () => {
    settings.faqJson = JSON.stringify(FAQ);
    render(<FaqAccordion theme={{ ...baseTheme, title: "FAQ" }} />);
    expect(screen.getByRole("heading", { name: "FAQ" })).toBeInTheDocument();
  });

  it("uses the default German heading when no title given", () => {
    settings.faqJson = JSON.stringify(FAQ);
    render(<FaqAccordion theme={baseTheme} />);
    expect(screen.getByRole("heading", { name: "Häufig gestellte Fragen" })).toBeInTheDocument();
  });

  it("renders the default 'FAQ' eyebrow above the title", () => {
    settings.faqJson = JSON.stringify(FAQ);
    render(<FaqAccordion theme={baseTheme} />);
    expect(screen.getByText("FAQ")).toBeInTheDocument();
  });

  it("uses the theme eyebrow when provided", () => {
    settings.faqJson = JSON.stringify(FAQ);
    render(<FaqAccordion theme={{ ...baseTheme, eyebrow: "Gut zu wissen" }} />);
    expect(screen.getByText("Gut zu wissen")).toBeInTheDocument();
  });

  it("lets the Extra-tab faqEyebrow override the eyebrow", () => {
    settings.faqJson = JSON.stringify(FAQ);
    settings.faqEyebrow = "Antworten";
    render(<FaqAccordion theme={{ ...baseTheme, eyebrow: "Gut zu wissen" }} />);
    expect(screen.getByText("Antworten")).toBeInTheDocument();
    expect(screen.queryByText("Gut zu wissen")).not.toBeInTheDocument();
  });

  it("lets the Extra-tab faqTitle override the heading", () => {
    settings.faqJson = JSON.stringify(FAQ);
    settings.faqTitle = "Eure Fragen";
    render(<FaqAccordion theme={baseTheme} />);
    expect(screen.getByRole("heading", { name: "Eure Fragen" })).toBeInTheDocument();
  });

  it("toggles a question open and closed on click", () => {
    settings.faqJson = JSON.stringify(FAQ);
    render(<FaqAccordion theme={baseTheme} />);
    // All items start collapsed (aria-expanded false).
    const buttons = screen.getAllByRole("button");
    const second = buttons.find((b) => b.textContent?.includes("Kann ich reservieren?"))!;
    expect(second).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(second);
    expect(second).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(second);
    expect(second).toHaveAttribute("aria-expanded", "false");
  });

  it("falls back to the template background when faqBgColor is empty", () => {
    settings.faqJson = JSON.stringify(FAQ);
    settings.faqBgColor = "";
    const { container } = render(<FaqAccordion theme={baseTheme} />);
    const section = container.querySelector("section")!;
    expect(section.style.background).toContain("rgb(17, 17, 17)"); // #111111
  });

  it("overrides the section background with faqBgColor from the Design tab", () => {
    settings.faqJson = JSON.stringify(FAQ);
    settings.faqBgColor = "#00ff00";
    const { container } = render(<FaqAccordion theme={baseTheme} />);
    const section = container.querySelector("section")!;
    expect(section.style.background).toContain("rgb(0, 255, 0)");
  });

  it("overrides heading + answer color with faqTextColor from the Design tab", () => {
    settings.faqJson = JSON.stringify(FAQ);
    settings.faqTextColor = "#0000ff";
    render(<FaqAccordion theme={baseTheme} />);
    const heading = screen.getByRole("heading", { name: "Häufig gestellte Fragen" });
    expect(heading.style.color).toContain("rgb(0, 0, 255)");
  });
});
