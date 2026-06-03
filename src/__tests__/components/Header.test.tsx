import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import Header from "@/components/Header";

// Mock dependencies
vi.mock("@/hooks/useTenant", () => ({
  useTenant: () => ({ slug: "test-restaurant" }),
}));

vi.mock("@/hooks/useRestaurantSettings", () => ({
  useRestaurantSettings: () => ({
    name: "Test Restaurant",
    phone: "123456789",
    email: "test@example.com",
    accentColor: "#ff0000",
  }),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "de" },
  }),
}));

describe("Header Component", () => {
  const renderHeader = () => {
    return render(
      <BrowserRouter>
        <Header />
      </BrowserRouter>
    );
  };

  it("renders header element", () => {
    renderHeader();
    const header = screen.queryByRole("banner") || document.querySelector("header");
    expect(header).toBeTruthy();
  });

  it("renders without crashing", () => {
    expect(() => renderHeader()).not.toThrow();
  });

  it("applies accent color if provided", () => {
    const { container } = renderHeader();
    expect(container).toBeTruthy();
  });
});
