import { useState, useEffect } from "react";
import { hasSupabaseConfig, supabase } from "@/integrations/client";

export type Tenant = {
  id: string;      // restaurant UUID
  slug: string;
  name: string;
};

const LS_TENANT_KEY = "rs:tenant";

function readLocalTenant(): Tenant | null {
  try { const r = localStorage.getItem(LS_TENANT_KEY); return r ? JSON.parse(r) : null; } catch { return null; }
}
function writeLocalTenant(t: Tenant) {
  try { localStorage.setItem(LS_TENANT_KEY, JSON.stringify(t)); } catch { /* quota */ }
}

let cachedTenant: Tenant | null = readLocalTenant();
const tenantListeners: Set<(t: Tenant | null) => void> = new Set();

// Ermittelt den Slug aus der aktuellen Domain:
// cuccineta.deine-domain.app → "cuccineta"
// cuccineta.de               → lookup via custom_domains
// localhost                  → kein Tenant (Entwicklung)
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,78}[a-z0-9]$|^[a-z0-9]$/;

export function getTenantLookup(
  hostname = window.location.hostname,
  search = window.location.search,
): { type: "id"; value: string } | { type: "slug"; value: string } | { type: "domain"; value: string } | null {
  // 1. Query-Parameter ?r=<slug> — gesetzt vom Admin-Dashboard "Zur Webseite" Link
  const params = new URLSearchParams(search);
  const qSlug = params.get("r");
  if (qSlug) {
    const normalized = qSlug.trim().toLowerCase();
    if (SLUG_RE.test(normalized)) return { type: "slug", value: normalized };
    return null;
  }

  // 2. Localhost / direkte Plattform-Domain ohne Query-Param → kein Tenant
  if (hostname === "localhost" || hostname === "127.0.0.1") return null;

  // 3. Subdomain: cuccineta.farina.app → slug = "cuccineta"
  const parts = hostname.split(".");
  if (parts.length >= 3) {
    const sub = parts[0].toLowerCase();
    if (SLUG_RE.test(sub)) return { type: "slug", value: sub };
    return null;
  }

  // 4. Custom domain: cuccineta.de → domain lookup
  return { type: "domain", value: hostname };
}

export async function loadTenant(): Promise<Tenant | null> {
  if (!hasSupabaseConfig || !supabase) return null;

  const lookup = getTenantLookup();
  if (!lookup) return null;

  if (lookup.type === "id") {
    const { data } = await supabase
      .from("restaurants")
      .select("id, slug, name")
      .eq("id", lookup.value)
      .eq("active", true)
      .maybeSingle();
    if (data) {
      cachedTenant = data as Tenant;
      writeLocalTenant(cachedTenant);
      tenantListeners.forEach((fn) => fn(cachedTenant));
      return cachedTenant;
    }
    return null;
  }

  if (lookup.type === "slug") {
    const { data } = await supabase
      .from("restaurants")
      .select("id, slug, name")
      .eq("slug", lookup.value)
      .eq("active", true)
      .maybeSingle();
    if (data) {
      cachedTenant = data as Tenant;
      writeLocalTenant(cachedTenant);
      tenantListeners.forEach((fn) => fn(cachedTenant));
      return cachedTenant;
    }
    return null;
  }

  // domain lookup
  const { data: byDomain } = await supabase
    .from("custom_domains")
    .select("restaurant_id, restaurants(id, slug, name)")
    .eq("domain", lookup.value)
    .eq("verified", true)
    .maybeSingle();

  if (byDomain?.restaurants) {
    cachedTenant = byDomain.restaurants as Tenant;
    writeLocalTenant(cachedTenant);
    tenantListeners.forEach((fn) => fn(cachedTenant));
    return cachedTenant;
  }

  return null;
}

export function useTenant(): Tenant | null {
  const [tenant, setTenant] = useState<Tenant | null>(isCachedTenantValid() ? cachedTenant : null);

  useEffect(() => {
    tenantListeners.add(setTenant);
    if (!isCachedTenantValid()) {
      void loadTenant().then(setTenant);
    }
    return () => { tenantListeners.delete(setTenant); };
  }, []);

  return tenant;
}

export function setTenantCache(t: Tenant) {
  cachedTenant = t;
  writeLocalTenant(t);
  tenantListeners.forEach((fn) => fn(t));
}

export function clearTenantCache() {
  cachedTenant = null;
  try { localStorage.removeItem(LS_TENANT_KEY); } catch { /* localStorage unavailable in restricted environments */ }
  tenantListeners.forEach((fn) => fn(null));
}

// The tenant cache is a single module-level slot backed by localStorage, shared
// by every site a browser visits. Without this check, a stale tenant from a
// previously visited restaurant (e.g. still cached from a ?r=<slug> test link,
// a customer subdomain, or an admin session) gets silently reused on a
// different restaurant's page, because callers only re-resolve via
// loadTenant() when the cache is *empty*, not when it's simply wrong for the
// current URL.
// The admin dashboard lives at the fixed path /admin (see App.tsx's route
// table) and manages its own tenant selection explicitly via setTenantCache()
// (AdminDashboard's selectRestaurant/preview flow — the only two callers of
// setTenantCache in the app) — its hostname doesn't necessarily match any
// customer's slug, so it's exempted rather than cross-checked here.
// Everywhere else, a "slug" lookup (?r=<slug> or a customer subdomain) must
// match the cached tenant. Custom-domain lookups aren't cross-checked — the
// Tenant record doesn't carry the resolved domain, so there's nothing cheap
// to compare synchronously here.
function isCachedTenantValid(): boolean {
  if (!cachedTenant) return false;
  if (window.location.pathname.startsWith("/admin")) return true;
  const lookup = getTenantLookup();
  if (!lookup || lookup.type !== "slug") return true;
  return cachedTenant.slug === lookup.value;
}

export function getTenantId(): string | null {
  return isCachedTenantValid() ? (cachedTenant?.id ?? null) : null;
}

// Like getTenantId(), but when the cache is empty or stale (e.g. right after
// switching from another restaurant's ?r=<slug> in the same browser), this
// resolves the current page's real tenant via loadTenant() instead of just
// giving up — callers that fire a one-shot fetch on mount need this, since a
// bare getTenantId() null has no way to make them retry once the tenant is
// known.
export async function resolveTenantId(): Promise<string | null> {
  const id = getTenantId();
  if (id) return id;
  const t = await loadTenant();
  return t?.id ?? null;
}
