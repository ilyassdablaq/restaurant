import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import { ErrorBoundary, SilentErrorBoundary } from "@/components/ErrorBoundary";

vi.mock("@sentry/react", () => ({
  captureException: vi.fn(),
}));

const Boom = () => {
  throw new Error("kaboom");
};

describe("ErrorBoundary", () => {
  beforeEach(() => {
    // Suppress React's expected error-boundary console noise
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("renders children when no error is thrown", () => {
    const { getByText } = render(
      <ErrorBoundary>
        <span>safe content</span>
      </ErrorBoundary>,
    );
    expect(getByText("safe content")).toBeTruthy();
  });

  it("renders the default fallback UI when a child throws", () => {
    const { getByText } = render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(getByText("Etwas ist schiefgelaufen")).toBeTruthy();
  });

  it("renders a custom fallback when provided", () => {
    const { getByText } = render(
      <ErrorBoundary fallback={<span>custom fallback</span>}>
        <Boom />
      </ErrorBoundary>,
    );
    expect(getByText("custom fallback")).toBeTruthy();
  });

  it("reports the error to Sentry", async () => {
    const Sentry = await import("@sentry/react");
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(Sentry.captureException).toHaveBeenCalled();
  });
});

describe("SilentErrorBoundary", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("renders children normally", () => {
    const { getByText } = render(
      <SilentErrorBoundary>
        <span>visible</span>
      </SilentErrorBoundary>,
    );
    expect(getByText("visible")).toBeTruthy();
  });

  it("renders nothing by default on error", () => {
    const { container } = render(
      <SilentErrorBoundary>
        <Boom />
      </SilentErrorBoundary>,
    );
    expect(container.textContent).toBe("");
  });

  it("renders the provided fallback on error", () => {
    const { getByText } = render(
      <SilentErrorBoundary fallback={<span>fb</span>}>
        <Boom />
      </SilentErrorBoundary>,
    );
    expect(getByText("fb")).toBeTruthy();
  });
});
