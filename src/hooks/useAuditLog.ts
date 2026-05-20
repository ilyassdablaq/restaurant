import { supabase } from "@/integrations/client";

export type AuditAction =
  | "settings.save"
  | "menu.item.create"
  | "menu.item.update"
  | "menu.item.delete"
  | "menu.category.create"
  | "menu.category.update"
  | "menu.category.delete"
  | "career.job.create"
  | "career.job.update"
  | "career.job.delete"
  | "location.create"
  | "location.update"
  | "location.delete"
  | "media.upload"
  | "reservation.status_change";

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

  await (supabase as any).from("admin_audit_log").insert({
    restaurant_id: restaurantId,
    user_id: user.id,
    action,
    entity: entity ?? null,
    entity_id: entityId ?? null,
    meta: meta ?? null,
  });
}

export type AuditLogEntry = {
  id: number;
  restaurant_id: string;
  user_id: string | null;
  action: string;
  entity: string | null;
  entity_id: string | null;
  meta: Record<string, unknown> | null;
  created_at: string;
};

export async function loadAuditLog(restaurantId: string, limit = 100): Promise<AuditLogEntry[]> {
  if (!supabase) return [];
  const { data } = await (supabase as any)
    .from("admin_audit_log")
    .select("*")
    .eq("restaurant_id", restaurantId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}
