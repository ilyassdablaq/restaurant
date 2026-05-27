import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { ErrorBoundary } from "./components/ErrorBoundary.tsx";
import "./index.css";
import "./i18n";

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

// Sentry loaded async — never blocks first paint
const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
if (dsn && import.meta.env.PROD) {
  import("@sentry/react").then(({ init }) => {
    init({
      dsn,
      environment: import.meta.env.MODE,
      tracesSampleRate: 0.1,
      allowUrls: [/rest-os\.com/],
      ignoreErrors: [
        "ResizeObserver loop limit exceeded",
        "ResizeObserver loop completed with undelivered notifications",
        "Load failed",
        "NetworkError",
        "AbortError",
        "ServiceWorker script",
        "Installing Service Worker",
      ],
    });
  });
}
