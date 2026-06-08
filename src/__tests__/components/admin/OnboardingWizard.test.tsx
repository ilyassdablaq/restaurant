import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, fireEvent } from "@testing-library/react";

vi.mock("@/integrations/client", () => ({
  hasSupabaseConfig: false,
  supabase: null,
}));

import { OnboardingWizard } from "@/components/admin/OnboardingWizard";

function renderWizard(onComplete = vi.fn()) {
  const utils = render(
    <OnboardingWizard restaurantId="rid-1" restaurantSlug="bella" onComplete={onComplete} />,
  );
  return { ...utils, onComplete };
}

describe("OnboardingWizard", () => {
  beforeEach(() => localStorage.clear());

  it("starts on the welcome step", () => {
    const { getByText } = renderWizard();
    expect(getByText("Willkommen bei Rest-OS!")).toBeTruthy();
    expect(getByText("Schritt 1 von 4")).toBeTruthy();
  });

  it("advances to the next step on 'Weiter'", () => {
    const { getByText } = renderWizard();
    fireEvent.click(getByText("Weiter"));
    expect(getByText("Grundeinstellungen")).toBeTruthy();
    expect(getByText("Schritt 2 von 4")).toBeTruthy();
  });

  it("goes back with 'Zurück'", () => {
    const { getByText } = renderWizard();
    fireEvent.click(getByText("Weiter"));
    fireEvent.click(getByText("Zurück"));
    expect(getByText("Schritt 1 von 4")).toBeTruthy();
  });

  it("shows the dashboard button on the final step", () => {
    const { getByText } = renderWizard();
    fireEvent.click(getByText("Weiter")); // step 2
    fireEvent.click(getByText("Weiter")); // step 3
    fireEvent.click(getByText("Weiter")); // step 4 (done)
    expect(getByText("Dashboard öffnen")).toBeTruthy();
    expect(getByText("Alles bereit!")).toBeTruthy();
  });

  it("renders the restaurant slug link on the final step", () => {
    const { getByText } = renderWizard();
    fireEvent.click(getByText("Weiter"));
    fireEvent.click(getByText("Weiter"));
    fireEvent.click(getByText("Weiter"));
    expect(getByText("restaurantos.app/?r=bella")).toBeTruthy();
  });

  it("calls onComplete and caches completion when skipped", () => {
    const { container, onComplete } = renderWizard();
    fireEvent.click(container.querySelector('button[aria-label="Onboarding überspringen"]')!);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("ros_onboarding_rid-1")).toBe("1");
  });

  it("completes from the final step's dashboard button", () => {
    const { getByText, onComplete } = renderWizard();
    fireEvent.click(getByText("Weiter"));
    fireEvent.click(getByText("Weiter"));
    fireEvent.click(getByText("Weiter"));
    fireEvent.click(getByText("Dashboard öffnen"));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
