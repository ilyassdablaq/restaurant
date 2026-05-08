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
function getSlugFromHostname(): string | null {
  const host = window.location.hostname;
  // Localhost / direkte Plattform-Domain → kein Tenant-Kontext
  if (host === "localhost" || host === "127.0.0.1") return null;

  // Subdomain-Schema: xxx.farina.app (oder anderer Plattform-Host mit 3+ Teilen)
  const parts = host.split(".");
  if (parts.length >= 3) {
    return parts[0]; // "cuccineta" aus "cuccineta.farina.app"
  }

  // Nur zwei Teile (z.B. cuccineta.de) → custom domain lookup
  return host; // ganzer Host, wird via DB gesucht
}

export async function loadTenant(): Promise<Tenant | null> {
  if (!hasSupabaseConfig || !supabase) return null;

  const slugOrDomain = getSlugFromHostname();
  if (!slugOrDomain) return null;

  // Erst via slug suchen
  const { data: bySlug } = await (supabase as any)
    .from("restaurants")
    .select("id, slug, name")
    .eq("slug", slugOrDomain)
    .eq("active", true)
    .maybeSingle();

  if (bySlug) {
    cachedTenant = bySlug as Tenant;
    tenantListeners.forEach((fn) => fn(cachedTenant));
    return cachedTenant;
  }

  // Dann via custom_domain suchen
  const { data: byDomain } = await (supabase as any)
    .from("custom_domains")
    .select("restaurant_id, restaurants(id, slug, name)")
    .eq("domain", slugOrDomain)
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
