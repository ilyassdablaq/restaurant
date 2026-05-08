import { useState, useEffect } from "react";
import { hasSupabaseConfig, supabase } from "@/integrations/client";

export type Tenant = {
  id: string;      // restaurant UUID
  slug: string;
  name: string;
};

let cachedTenant: Tenant | null = null;
const tenantListeners: Set<(t: Tenant | null) => void> = new Set();

// Ermittelt den Slug aus der aktuellen Domain:
// cuccineta.farina.app    → "cuccineta"
// cuccineta.de            → lookup via custom_domains
// localhost / farina.app  → "default" (Entwicklung / Super-Admin-Domain)
function getTenantLookup(): { type: "id"; value: string } | { type: "slug"; value: string } | { type: "domain"; value: string } | null {
  // 1. Query-Parameter ?restaurant=<uuid> — gesetzt vom Admin-Dashboard "Zur Webseite" Link
  const params = new URLSearchParams(window.location.search);
  const qRestaurant = params.get("restaurant");
  if (qRestaurant) return { type: "id", value: qRestaurant };

  const host = window.location.hostname;

  // 2. Localhost / direkte Plattform-Domain ohne Query-Param → kein Tenant
  if (host === "localhost" || host === "127.0.0.1") return null;

  // 3. Subdomain: cuccineta.farina.app → slug = "cuccineta"
  const parts = host.split(".");
  if (parts.length >= 3) return { type: "slug", value: parts[0] };

  // 4. Custom domain: cuccineta.de → domain lookup
  return { type: "domain", value: host };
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
  tenantListeners.forEach((fn) => fn(t));
}

export function getTenantId(): string | null {
  return cachedTenant?.id ?? null;
}
