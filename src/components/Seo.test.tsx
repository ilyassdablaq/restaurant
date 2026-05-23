import type { ReactNode } from "react";
import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import Seo from "@/components/Seo";

vi.mock("react-helmet-async", () => ({
  Helmet: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
}));

describe("Seo Component", () => {
  it("renders without crashing", () => {
    expect(() => {
      render(
        <Seo
          title="Test Title"
          description="Test Description"
          path="/"
          type="website"
        />
      );
    }).not.toThrow();
  });

  it("accepts title prop", () => {
    const { container } = render(
      <Seo
        title="My Page Title"
        description="Description"
        path="/"
        type="website"
      />
    );
    expect(container).toBeTruthy();
  });

  it("accepts optional image prop", () => {
    const { container } = render(
      <Seo
        title="Title"
        description="Description"
        path="/"
        type="website"
        image="https://example.com/image.jpg"
      />
    );
    expect(container).toBeTruthy();
  });

  it("accepts optional jsonLd prop", () => {
    const jsonLd = [{ "@context": "https://schema.org", "@type": "Thing" }];
    const { container } = render(
      <Seo
        title="Title"
        description="Description"
        path="/"
        type="website"
        jsonLd={jsonLd}
      />
    );
    expect(container).toBeTruthy();
  });
});
