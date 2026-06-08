// Categories, status config and formatting helpers for SupportTab — kept in a
// separate module so the page file only exports a component.
import { Clock, AlertCircle, CheckCircle } from "lucide-react";

export type Category = "design" | "features" | "datenschutz" | "bugs" | "technisch" | "sonstiges";
export type TicketStatus = "offen" | "in_bearbeitung" | "erledigt";

export const CATEGORIES: { value: Category; label: string }[] = [
  { value: "design",       label: "Design" },
  { value: "features",     label: "Features" },
  { value: "datenschutz",  label: "Datenschutz" },
  { value: "bugs",         label: "Bugs" },
  { value: "technisch",    label: "Technische Probleme" },
  { value: "sonstiges",    label: "Sonstiges" },
];

export const STATUS_CONFIG: Record<TicketStatus, { label: string; cls: string; icon: typeof Clock }> = {
  offen:          { label: "Offen",          cls: "bg-blue-100 text-blue-700",   icon: Clock },
  in_bearbeitung: { label: "In Bearbeitung", cls: "bg-amber-100 text-amber-700", icon: AlertCircle },
  erledigt:       { label: "Erledigt",       cls: "bg-green-100 text-green-700", icon: CheckCircle },
};

export const CATEGORY_LABELS: Record<Category, string> = {
  design:      "Design",
  features:    "Features",
  datenschutz: "Datenschutz",
  bugs:        "Bugs",
  technisch:   "Technische Probleme",
  sonstiges:   "Sonstiges",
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
