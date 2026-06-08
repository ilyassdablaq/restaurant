// Cookie-consent persistence for CookieBanner — kept in a separate module so the
// component file only exports a component.

export const STORAGE_KEY = "cookie_consent_v2";

export interface ConsentState {
  statistics: boolean;
  marketing: boolean;
}

export function loadConsent(): ConsentState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ConsentState) : null;
  } catch {
    return null;
  }
}

export function saveConsent(state: ConsentState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

// Shared open-state so the footer link can trigger the modal. The component
// registers its setter on mount and clears it on unmount.
let _setOpen: ((v: boolean) => void) | null = null;

export function setCookieSettingsOpener(fn: ((v: boolean) => void) | null) {
  _setOpen = fn;
}

export function openCookieSettings() {
  _setOpen?.(true);
}
