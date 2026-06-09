import { useLocation } from "react-router-dom";

// Params that identify which restaurant (or demo template) is being viewed.
const TENANT_PARAMS = ["r", "demo", "template"] as const;

/**
 * Returns the current tenant/demo query string (e.g. "?r=cuccineta" or
 * "?demo=true&template=pizza"), or "" when none is present.
 *
 * Cross-page links such as the footer "Impressum"/"Datenschutz" links must
 * carry this suffix, otherwise the context is lost: RootRoute ("/") falls back
 * to the platform landing page and useRestaurantSettings reads the cached real
 * tenant instead of the demo placeholder data.
 */
export function useTenantSearch(): string {
  const { search } = useLocation();
  const incoming = new URLSearchParams(search);
  const keep = new URLSearchParams();
  for (const key of TENANT_PARAMS) {
    const value = incoming.get(key);
    if (value) keep.set(key, value);
  }
  const out = keep.toString();
  return out ? `?${out}` : "";
}
