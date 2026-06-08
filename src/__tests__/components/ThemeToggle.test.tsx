import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";

const toggleTheme = vi.fn();
let currentTheme = "light";

vi.mock("@/context/ThemeContext", () => ({
  useTheme: () => ({ theme: currentTheme, toggleTheme }),
}));

import { ThemeToggle } from "@/components/ThemeToggle";

describe("ThemeToggle", () => {
  it("labels the button to switch to dark mode while in light mode", () => {
    currentTheme = "light";
    const { getByRole } = render(<ThemeToggle />);
    expect(getByRole("button").getAttribute("aria-label")).toBe("Zum Dunkel-Modus wechseln");
  });

  it("labels the button to switch to light mode while in dark mode", () => {
    currentTheme = "dark";
    const { getByRole } = render(<ThemeToggle />);
    expect(getByRole("button").getAttribute("aria-label")).toBe("Zum Hell-Modus wechseln");
  });

  it("calls toggleTheme on click", () => {
    currentTheme = "light";
    toggleTheme.mockClear();
    const { getByRole } = render(<ThemeToggle />);
    fireEvent.click(getByRole("button"));
    expect(toggleTheme).toHaveBeenCalledTimes(1);
  });

  it("forwards an extra className", () => {
    currentTheme = "light";
    const { getByRole } = render(<ThemeToggle className="extra-class" />);
    expect(getByRole("button").className).toContain("extra-class");
  });
});
