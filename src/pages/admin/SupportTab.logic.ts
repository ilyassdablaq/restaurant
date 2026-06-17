// Categories, status config and formatting helpers for SupportTab — kept in a
// separate module so the page file only exports a component.
import { Clock, AlertCircle, CheckCircle } from "lucide-react";

export type Category = "design" | "features" | "datenschutz" | "bugs" | "technisch" | "sonstiges";
export type TicketStatus = "offen" | "in_bearbeitung" | "erledigt";

export const CATEGORIES: { value: Category; labelKey: string }[] = [
  { value: "design",       labelKey: "admin.support_category_design" },
  { value: "features",     labelKey: "admin.support_category_features" },
  { value: "datenschutz",  labelKey: "admin.support_category_privacy" },
  { value: "bugs",         labelKey: "admin.support_category_bugs" },
  { value: "technisch",    labelKey: "admin.support_category_technical" },
  { value: "sonstiges",    labelKey: "admin.support_category_other" },
];

export const STATUS_CONFIG: Record<TicketStatus, { labelKey: string; cls: string; icon: typeof Clock }> = {
  offen:          { labelKey: "admin.support_status_open",         cls: "bg-blue-100 text-blue-700",   icon: Clock },
  in_bearbeitung: { labelKey: "admin.support_status_in_progress",  cls: "bg-amber-100 text-amber-700", icon: AlertCircle },
  erledigt:       { labelKey: "admin.support_status_done",         cls: "bg-green-100 text-green-700", icon: CheckCircle },
};

export const CATEGORY_LABEL_KEYS: Record<Category, string> = {
  design:      "admin.support_category_design",
  features:    "admin.support_category_features",
  datenschutz: "admin.support_category_privacy",
  bugs:        "admin.support_category_bugs",
  technisch:   "admin.support_category_technical",
  sonstiges:   "admin.support_category_other",
};

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
export const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp", "application/pdf", "text/plain"];

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("de-DE", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
