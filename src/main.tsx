import * as Sentry from "@sentry/react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { ErrorBoundary } from "./components/ErrorBoundary.tsx";
import "./index.css";
import "./i18n";

const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
// Only init in production builds — dev errors must not pollute the dashboard
if (dsn && import.meta.env.PROD) {
  Sentry.init({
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
      // ServiceWorker install failures are non-fatal browser behaviour
      "ServiceWorker script",
      "Installing Service Worker",
    ],
  });
}

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
