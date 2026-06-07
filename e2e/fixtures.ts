import { test as base, expect } from "@playwright/test";

/**
 * Shared test fixture that pre-seeds cookie consent so the CookieBanner
 * (a full-screen `fixed inset-0 z-[200]` overlay shown on first visit) never
 * appears during E2E runs. Without this the banner intercepts pointer events
 * and every click/scroll in the landing/nav/register/reservation specs times out.
 *
 * The key + shape must match CookieBanner.tsx (STORAGE_KEY = "cookie_consent_v2").
 */
export const test = base.extend({
  // Param is named `run` (not Playwright's conventional `use`) so the
  // react-hooks/rules-of-hooks lint rule doesn't mistake it for the React
  // `use` hook in this non-React file.
  page: async ({ page }, run) => {
    await page.addInitScript(() => {
      try {
        localStorage.setItem(
          "cookie_consent_v2",
          JSON.stringify({ statistics: false, marketing: false }),
        );
      } catch {
        /* localStorage unavailable — banner will show, test may still pass */
      }
    });
    await run(page);
  },
});

export { expect };
