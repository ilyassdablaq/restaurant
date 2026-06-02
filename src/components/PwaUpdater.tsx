import { useRegisterSW } from "virtual:pwa-register/react";
import { useEffect } from "react";

// Checks for a new service worker every 60 minutes while the app is open.
// When an update is found it activates immediately and reloads — no manual
// close-and-reopen required.
const CHECK_INTERVAL_MS = 60 * 60 * 1000;

export function PwaUpdater() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(swUrl, registration) {
      if (!registration) return;
      setInterval(async () => {
        if (!registration.installing && navigator.onLine) {
          await registration.update();
        }
      }, CHECK_INTERVAL_MS);
    },
  });

  useEffect(() => {
    if (needRefresh) {
      updateServiceWorker(true);
    }
  }, [needRefresh, updateServiceWorker]);

  return null;
}
