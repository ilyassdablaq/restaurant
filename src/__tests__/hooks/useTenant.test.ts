import { describe, it, expect, afterEach, vi } from "vitest";

vi.mock("@/integrations/client", () => ({
  supabase: null,
  hasSupabaseConfig: false,
}));

import { getTenantLookup, getTenantId, resolveTenantId, setTenantCache, clearTenantCache } from "@/hooks/useTenant";

describe("getTenantLookup", () => {
  // ── Query-Parameter ?r= ────────────────────────────────────

  it("returns slug type for ?r= query param", () => {
    const result = getTenantLookup("localhost", "?r=cuccineta");
    expect(result).toEqual({ type: "slug", value: "cuccineta" });
  });

  it("normalizes slug to lowercase", () => {
    const result = getTenantLookup("localhost", "?r=Cuccineta");
    expect(result).toEqual({ type: "slug", value: "cuccineta" });
  });

  it("rejects slug with special characters", () => {
    expect(getTenantLookup("localhost", "?r=<script>")).toBeNull();
    expect(getTenantLookup("localhost", "?r=../etc/passwd")).toBeNull();
    expect(getTenantLookup("localhost", "?r=slug with spaces")).toBeNull();
  });

  it("rejects slug starting with hyphen", () => {
    expect(getTenantLookup("localhost", "?r=-invalid")).toBeNull();
  });

  it("rejects slug ending with hyphen", () => {
    expect(getTenantLookup("localhost", "?r=invalid-")).toBeNull();
  });

  it("accepts slug with hyphens in the middle", () => {
    const result = getTenantLookup("localhost", "?r=my-restaurant");
    expect(result).toEqual({ type: "slug", value: "my-restaurant" });
  });

  it("accepts single-char slug", () => {
    const result = getTenantLookup("localhost", "?r=a");
    expect(result).toEqual({ type: "slug", value: "a" });
  });

  it("rejects empty ?r= param", () => {
    // Empty string fails SLUG_RE
    expect(getTenantLookup("localhost", "?r=")).toBeNull();
  });

  // ── Localhost → no tenant ──────────────────────────────────

  it("returns null for localhost without query param", () => {
    expect(getTenantLookup("localhost", "")).toBeNull();
  });

  it("returns null for 127.0.0.1", () => {
    expect(getTenantLookup("127.0.0.1", "")).toBeNull();
  });

  // ── Subdomain ──────────────────────────────────────────────

  it("extracts slug from 3-part hostname", () => {
    const result = getTenantLookup("cuccineta.farina.app", "");
    expect(result).toEqual({ type: "slug", value: "cuccineta" });
  });

  it("extracts slug from 4-part hostname", () => {
    const result = getTenantLookup("cuccineta.www.farina.app", "");
    expect(result).toEqual({ type: "slug", value: "cuccineta" });
  });

  it("rejects subdomain with invalid slug characters", () => {
    expect(getTenantLookup("bad_slug.farina.app", "")).toBeNull();
    expect(getTenantLookup("-bad.farina.app", "")).toBeNull();
  });

  it("prefers ?r= query param over subdomain", () => {
    const result = getTenantLookup("cuccineta.farina.app", "?r=overridden");
    expect(result).toEqual({ type: "slug", value: "overridden" });
  });

  // ── Custom domain ──────────────────────────────────────────

  it("returns domain type for 2-part hostname", () => {
    const result = getTenantLookup("cuccineta.de", "");
    expect(result).toEqual({ type: "domain", value: "cuccineta.de" });
  });

  it("returns domain type for restaurant TLD", () => {
    const result = getTenantLookup("la-piazza.com", "");
    expect(result).toEqual({ type: "domain", value: "la-piazza.com" });
  });

  it("prefers ?r= query param over custom domain", () => {
    const result = getTenantLookup("cuccineta.de", "?r=override");
    expect(result).toEqual({ type: "slug", value: "override" });
  });
});

// A browser that has visited restaurant A's ?r= link keeps A cached (module
// state + localStorage). Visiting restaurant B's ?r= link afterwards, in the
// same browser, must not silently keep serving A's data just because a cache
// entry exists — getTenantId() has to notice the slug mismatch and refuse it,
// so callers fall back to re-resolving via loadTenant() instead.
describe("getTenantId — stale cross-site cache guard", () => {
  afterEach(() => {
    clearTenantCache();
    window.history.pushState({}, "", "/");
  });

  it("returns null when the cached tenant's slug doesn't match the current ?r= param", () => {
    setTenantCache({ id: "restaurant-a-id", slug: "cuccineta", name: "Cuccineta" });
    window.history.pushState({}, "", "/?r=neues-restaurant");
    expect(getTenantId()).toBeNull();
  });

  it("returns the cached id when it matches the current ?r= param", () => {
    setTenantCache({ id: "restaurant-a-id", slug: "cuccineta", name: "Cuccineta" });
    window.history.pushState({}, "", "/?r=cuccineta");
    expect(getTenantId()).toBe("restaurant-a-id");
  });

  it("trusts the cache when there is no ?r= param", () => {
    setTenantCache({ id: "id-1", slug: "cuccineta", name: "Cuccineta" });
    window.history.pushState({}, "", "/");
    expect(getTenantId()).toBe("id-1");
  });

  it("trusts the cache on /admin even if a stray ?r= param names a different restaurant", () => {
    // AdminDashboard's selectRestaurant()/preview flow is the only place that
    // calls setTenantCache(), and it always runs on /admin — that explicit
    // selection must win regardless of the URL's own slug signal.
    setTenantCache({ id: "admin-selected-id", slug: "cuccineta", name: "Cuccineta" });
    window.history.pushState({}, "", "/admin?r=some-other-restaurant");
    expect(getTenantId()).toBe("admin-selected-id");
  });
});

// A one-shot fetch-on-mount effect (menu, locations, ...) that reads only
// getTenantId() has no way to retry once a stale cache gets invalidated and
// re-resolved — it already ran with null and won't re-render for it. Every
// such effect must go through resolveTenantId() instead, which awaits a fresh
// loadTenant() when the cache is empty/stale rather than giving up.
describe("resolveTenantId", () => {
  afterEach(() => {
    clearTenantCache();
    window.history.pushState({}, "", "/");
  });

  it("resolves immediately from a valid cache without hitting the network", async () => {
    setTenantCache({ id: "id-1", slug: "cuccineta", name: "Cuccineta" });
    window.history.pushState({}, "", "/?r=cuccineta");
    await expect(resolveTenantId()).resolves.toBe("id-1");
  });

  it("does not resolve a stale cache from a different ?r= slug", async () => {
    setTenantCache({ id: "restaurant-a-id", slug: "cuccineta", name: "Cuccineta" });
    window.history.pushState({}, "", "/?r=neues-restaurant");
    // hasSupabaseConfig is mocked false above, so the loadTenant() fallback
    // can't actually re-resolve — it resolves to null. The point being locked
    // in here is that the stale id is never returned.
    await expect(resolveTenantId()).resolves.toBeNull();
  });
});
