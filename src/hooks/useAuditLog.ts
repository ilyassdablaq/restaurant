import { supabase } from "@/integrations/client";
import type { Json } from "@/integrations/types";

export type AuditAction =
  | "settings.save"
  | "menu.item.create"
  | "menu.item.update"
  | "menu.item.delete"
  | "menu.category.create"
  | "menu.category.update"
  | "menu.category.delete"
  | "menu.ocr.import"
  | "career.job.create"
  | "career.job.update"
  | "career.job.delete"
  | "location.create"
  | "location.update"
  | "location.delete"
  | "media.upload"
  | "reservation.status_change"
  | "seo.save";

type LogEntry = {
  action: AuditAction;
  restaurantId: string;
  entity?: string;
  entityId?: string;
  meta?: Record<string, unknown>;
};

export async function logAudit({ action, restaurantId, entity, entityId, meta }: LogEntry): Promise<void> {
  if (!supabase) return;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("admin_audit_log").insert({
    restaurant_id: restaurantId,
    user_id: user.id,
    action,
    entity: entity ?? null,
    entity_id: entityId ?? null,
    // meta is a JSONB column. Cast to Json — caller is responsible for sending
    // serialisable values; logAudit is fire-and-forget so a serialisation
    // failure surfaces in the audit log error stream, not the user flow.
    meta: (meta ?? null) as Json,
  });
}

// Shape returned by loadAuditLog. Mirrors the admin_audit_log table — the
// query joins no other tables, so all columns may be null per RLS.
export type AuditLogEntry = {
  id: number;
  restaurant_id: string | null;
  user_id: string | null;
  action: string;
  entity: string | null;
  entity_id: string | null;
  meta: Json | null;
  created_at: string | null;
};

export async function loadAuditLog(restaurantId: string, limit = 100): Promise<AuditLogEntry[]> {
  if (!supabase) return [];
  const { data } = await supabase
    .from("admin_audit_log")
    .select("*")
    .eq("restaurant_id", restaurantId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}
