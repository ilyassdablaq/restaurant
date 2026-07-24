import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { PopupAnnouncement } from "@/components/PopupAnnouncement";

// Mutable settings object the mocked hook returns; each test tweaks it.
const settings: Record<string, string> = {
  popupVisible: "false",
  popupTitle: "",
  popupMessage: "",
  popupButtonLabel: "",
  popupIcon: "megaphone",
  popupBgColor: "",
  popupTextColor: "",
  popupAccentColor: "",
  popupShowSocial: "false",
  instagramUrl: "",
  facebookUrl: "",
  whatsappUrl: "",
  bgColor: "",
  accentColor: "",
};

vi.mock("@/hooks/useRestaurantSettings", () => ({
  useRestaurantSettings: () => settings,
}));

vi.mock("@/hooks/useTenant", () => ({
  useTenant: () => ({ id: "test-tenant" }),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const mockLoadConsent = vi.fn();
vi.mock("@/components/CookieBanner.logic", () => ({
  loadConsent: () => mockLoadConsent(),
}));

const DECIDED_CONSENT = { statistics: false, marketing: false };

function resetSettings() {
  settings.popupVisible = "false";
  settings.popupTitle = "";
  settings.popupMessage = "";
  settings.popupButtonLabel = "";
  settings.popupIcon = "megaphone";
  settings.popupBgColor = "";
  settings.popupTextColor = "";
  settings.popupAccentColor = "";
  settings.popupShowSocial = "false";
  settings.instagramUrl = "";
  settings.facebookUrl = "";
  settings.whatsappUrl = "";
  settings.bgColor = "";
  settings.accentColor = "";
}

describe("PopupAnnouncement", () => {
  beforeEach(() => {
    resetSettings();
    sessionStorage.clear();
    mockLoadConsent.mockReset();
    mockLoadConsent.mockReturnValue(DECIDED_CONSENT); // consent already decided by default
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not render when popupVisible is not 'true'", async () => {
    settings.popupTitle = "Sommerfest";
    render(<PopupAnnouncement />);
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not render when enabled but title and message are both empty", async () => {
    settings.popupVisible = "true";
    render(<PopupAnnouncement />);
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders title, message, and the default close label once consent is decided", async () => {
    settings.popupVisible = "true";
    settings.popupTitle = "Sommerfest am 15. August!";
    settings.popupMessage = "Feiere mit uns bei Live-Musik.";
    render(<PopupAnnouncement />);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Sommerfest am 15. August!")).toBeInTheDocument();
    expect(screen.getByText("Feiere mit uns bei Live-Musik.")).toBeInTheDocument();
    // t() is mocked as the identity function, so the untranslated key surfaces directly.
    expect(screen.getByText("popup.close_btn")).toBeInTheDocument();
  });

  it("renders a custom button label instead of the default", async () => {
    settings.popupVisible = "true";
    settings.popupTitle = "Sommerfest";
    settings.popupButtonLabel = "Jetzt Platz sichern";
    render(<PopupAnnouncement />);
    await screen.findByRole("dialog");
    expect(screen.getByText("Jetzt Platz sichern")).toBeInTheDocument();
    expect(screen.queryByText("popup.close_btn")).not.toBeInTheDocument();
  });

  it("does not reopen once dismissed earlier in the same session", async () => {
    sessionStorage.setItem("popup_seen_test-tenant", "1");
    settings.popupVisible = "true";
    settings.popupTitle = "Sommerfest";
    render(<PopupAnnouncement />);
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closing the popup marks it as seen for this session", async () => {
    settings.popupVisible = "true";
    settings.popupTitle = "Sommerfest";
    render(<PopupAnnouncement />);
    await screen.findByRole("dialog");

    fireEvent.click(screen.getByLabelText("Schließen"));

    expect(sessionStorage.getItem("popup_seen_test-tenant")).toBe("1");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("waits for cookie consent before opening, then opens once consent is decided", async () => {
    vi.useFakeTimers();
    mockLoadConsent.mockReturnValue(null); // cookie banner still pending
    settings.popupVisible = "true";
    settings.popupTitle = "Sommerfest";

    render(<PopupAnnouncement />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    mockLoadConsent.mockReturnValue(DECIDED_CONSENT); // guest just accepted/dismissed cookies
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("does not show the social row when popupShowSocial is off", async () => {
    settings.popupVisible = "true";
    settings.popupTitle = "Sommerfest";
    settings.popupShowSocial = "false";
    settings.instagramUrl = "https://instagram.com/test";
    render(<PopupAnnouncement />);
    await screen.findByRole("dialog");
    expect(screen.queryByLabelText("Instagram")).not.toBeInTheDocument();
  });

  it("shows only the social icons whose URLs are configured", async () => {
    settings.popupVisible = "true";
    settings.popupTitle = "Sommerfest";
    settings.popupShowSocial = "true";
    settings.instagramUrl = "https://instagram.com/test";
    settings.facebookUrl = "";
    settings.whatsappUrl = "https://wa.me/491234567";
    render(<PopupAnnouncement />);
    await screen.findByRole("dialog");
    expect(screen.getByLabelText("Instagram")).toHaveAttribute("href", "https://instagram.com/test");
    expect(screen.queryByLabelText("Facebook")).not.toBeInTheDocument();
    expect(screen.getByLabelText("WhatsApp")).toHaveAttribute("href", "https://wa.me/491234567");
  });

  it("does not show the social row at all when no URL is configured, even if enabled", async () => {
    settings.popupVisible = "true";
    settings.popupTitle = "Sommerfest";
    settings.popupShowSocial = "true";
    render(<PopupAnnouncement />);
    await screen.findByRole("dialog");
    expect(screen.queryByLabelText("Instagram")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Facebook")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("WhatsApp")).not.toBeInTheDocument();
  });

  it("applies a custom popupAccentColor to the icon badge and CTA button", async () => {
    settings.popupVisible = "true";
    settings.popupTitle = "Sommerfest";
    settings.popupAccentColor = "#c0392b";
    render(<PopupAnnouncement />);
    const dialog = await screen.findByRole("dialog");
    const badge = dialog.querySelector(".h-12.w-12") as HTMLElement;
    expect(badge.style.background).toContain("rgb(192, 57, 43)"); // #c0392b
    const button = screen.getByText("popup.close_btn");
    expect(button.style.background).toContain("rgb(192, 57, 43)");
  });

  it("falls back to the site accentColor when no popup-specific accent is set", async () => {
    settings.popupVisible = "true";
    settings.popupTitle = "Sommerfest";
    settings.accentColor = "#1a6b4a";
    render(<PopupAnnouncement />);
    const dialog = await screen.findByRole("dialog");
    const badge = dialog.querySelector(".h-12.w-12") as HTMLElement;
    expect(badge.style.background).toContain("rgb(26, 107, 74)"); // #1a6b4a
  });

  it("renders a different icon depending on popupIcon", async () => {
    settings.popupVisible = "true";
    settings.popupTitle = "Sommerfest";
    settings.popupIcon = "megaphone";
    const { unmount } = render(<PopupAnnouncement />);
    const dialog1 = await screen.findByRole("dialog");
    const svg1 = dialog1.querySelector(".h-12.w-12 svg")!.innerHTML;
    unmount();

    settings.popupIcon = "gift";
    render(<PopupAnnouncement />);
    const dialog2 = await screen.findByRole("dialog");
    const svg2 = dialog2.querySelector(".h-12.w-12 svg")!.innerHTML;

    expect(svg1).not.toBe(svg2);
  });

  it("falls back to the megaphone icon for an unknown popupIcon value", async () => {
    settings.popupVisible = "true";
    settings.popupTitle = "Sommerfest";
    settings.popupIcon = "not-a-real-icon";
    render(<PopupAnnouncement />);
    const dialog = await screen.findByRole("dialog");
    expect(dialog.querySelector(".h-12.w-12 svg")).toBeInTheDocument();
  });
});
