import * as Sentry from "@sentry/react";
import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  fallback?: ReactNode;
};

type State = {
  error: Error | null;
};

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    Sentry.captureException(error, { extra: { componentStack: info.componentStack } });
    if (import.meta.env.DEV) console.error("[ErrorBoundary]", error, info.componentStack);
  }

  handleReset = () => this.setState({ error: null });

  render() {
    if (this.state.error) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-8 text-center">
          <div className="rounded-full bg-red-100 p-4">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-red-500">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <div className="max-w-md">
            <h1 className="font-serif text-2xl font-bold text-foreground mb-2">
              Etwas ist schiefgelaufen
            </h1>
            <p className="text-muted-foreground text-sm mb-1">
              Ein unerwarteter Fehler ist aufgetreten.
            </p>
            {import.meta.env.DEV && (
              <pre className="mt-3 rounded bg-red-50 p-3 text-left text-xs text-red-700 overflow-auto max-h-40">
                {this.state.error.message}
              </pre>
            )}
          </div>
          <div className="flex gap-3">
            <button
              onClick={this.handleReset}
              className="rounded-sm bg-accent px-5 py-2 text-sm font-medium text-accent-foreground hover:bg-accent/90 transition-colors"
            >
              Erneut versuchen
            </button>
            <button
              onClick={() => window.location.assign("/")}
              className="rounded-sm border border-warm-dark/20 px-5 py-2 text-sm font-medium text-warm-dark hover:bg-warm-dark/5 transition-colors"
            >
              Zur Startseite
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/** Lightweight boundary for individual sections — shows nothing on error */
export class SilentErrorBoundary extends Component<Props, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State {
    return { error };
  }
  componentDidCatch(error: Error) {
    Sentry.captureException(error);
  }
  render() {
    if (this.state.error) return this.props.fallback ?? null;
    return this.props.children;
  }
}
