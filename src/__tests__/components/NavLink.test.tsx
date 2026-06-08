import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { NavLink } from "@/components/NavLink";

// NavLink wraps react-router's NavLink and merges a base className with an
// activeClassName when the route matches (via the cn() className callback).

describe("NavLink", () => {
  it("renders an anchor with the target href", () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/"]}>
        <NavLink to="/about">About</NavLink>
      </MemoryRouter>,
    );
    const a = container.querySelector("a");
    expect(a).toBeTruthy();
    expect(a?.getAttribute("href")).toBe("/about");
  });

  it("applies the base className", () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/"]}>
        <NavLink to="/about" className="base-link">About</NavLink>
      </MemoryRouter>,
    );
    expect(container.querySelector("a")?.className).toContain("base-link");
  });

  it("adds activeClassName when the route is active", () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/about"]}>
        <NavLink to="/about" className="base" activeClassName="is-active">About</NavLink>
      </MemoryRouter>,
    );
    const cls = container.querySelector("a")?.className ?? "";
    expect(cls).toContain("base");
    expect(cls).toContain("is-active");
  });

  it("omits activeClassName when the route does not match", () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/somewhere-else"]}>
        <NavLink to="/about" className="base" activeClassName="is-active">About</NavLink>
      </MemoryRouter>,
    );
    expect(container.querySelector("a")?.className ?? "").not.toContain("is-active");
  });
});
