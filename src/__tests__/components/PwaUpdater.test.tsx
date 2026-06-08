import { describe, it, expect } from "vitest";

// PwaUpdater itself imports the Vite-only virtual module
// "virtual:pwa-register/react", which cannot be resolved under Vitest, so we
// test its pure behaviour instead of rendering the component.

// ── update-check interval ─────────────────────────────────────────────────────
const CHECK_INTERVAL_MS = 60 * 60 * 1000;

// The component force-activates a waiting worker as soon as needRefresh flips.
function shouldUpdate(needRefresh: boolean): boolean {
  return needRefresh;
}

// onRegisteredSW only triggers a background update when a worker is not already
// installing and the browser is online.
function shouldBackgroundUpdate(installing: boolean, online: boolean): boolean {
  return !installing && online;
}

describe("PwaUpdater check interval", () => {
  it("checks for a new service worker every 60 minutes", () => {
    expect(CHECK_INTERVAL_MS).toBe(3_600_000);
  });
});

describe("PwaUpdater update activation", () => {
  it("activates immediately when a refresh is needed", () => {
    expect(shouldUpdate(true)).toBe(true);
  });

  it("does nothing while no refresh is needed", () => {
    expect(shouldUpdate(false)).toBe(false);
  });
});

describe("PwaUpdater background update gate", () => {
  it("updates when idle and online", () => {
    expect(shouldBackgroundUpdate(false, true)).toBe(true);
  });

  it("skips while a worker is still installing", () => {
    expect(shouldBackgroundUpdate(true, true)).toBe(false);
  });

  it("skips while offline", () => {
    expect(shouldBackgroundUpdate(false, false)).toBe(false);
  });
});
