import { describe, it, expect, beforeEach } from "vitest";
import { loadConsent, saveConsent, STORAGE_KEY } from "@/components/CookieBanner.logic";

// Consent is stored under cookie_consent_v2 as JSON. loadConsent returns null
// on a missing key or invalid JSON; saveConsent round-trips the state.

describe("CookieBanner consent persistence", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns null when no consent is stored (first visit)", () => {
    expect(loadConsent()).toBeNull();
  });

  it("round-trips a saved consent state", () => {
    saveConsent({ statistics: true, marketing: false });
    expect(loadConsent()).toEqual({ statistics: true, marketing: false });
  });

  it("persists 'accept all'", () => {
    saveConsent({ statistics: true, marketing: true });
    expect(loadConsent()).toEqual({ statistics: true, marketing: true });
  });

  it("persists 'necessary only'", () => {
    saveConsent({ statistics: false, marketing: false });
    expect(loadConsent()).toEqual({ statistics: false, marketing: false });
  });

  it("returns null for corrupted JSON", () => {
    localStorage.setItem(STORAGE_KEY, "{not-json");
    expect(loadConsent()).toBeNull();
  });

  it("stores under the versioned key cookie_consent_v2", () => {
    saveConsent({ statistics: true, marketing: true });
    expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();
  });
});
