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
    const { data } = await (supabase as any)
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
    const { data } = await (supabase as any)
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
  const { data: byDomain } = await (supabase as any)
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
  const [tenant, setTenant] = useState<Tenant | null>(cachedTenant);

  useEffect(() => {
    tenantListeners.add(setTenant);
    if (!cachedTenant) {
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

export function getTenantId(): string | null {
  return cachedTenant?.id ?? null;
}
