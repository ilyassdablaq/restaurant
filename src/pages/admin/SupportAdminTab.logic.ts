// Filter options, status config and formatting helpers for SupportAdminTab —
// kept in a separate module so the page file only exports a component.
import { Clock, AlertCircle, CheckCircle } from "lucide-react";

export type Category = "design" | "features" | "datenschutz" | "bugs" | "technisch" | "sonstiges";
export type TicketStatus = "offen" | "in_bearbeitung" | "erledigt";

export const CATEGORY_OPTIONS: { value: Category | "all"; label: string }[] = [
  { value: "all",         label: "Alle Kategorien" },
  { value: "design",      label: "Design" },
  { value: "features",    label: "Features" },
  { value: "datenschutz", label: "Datenschutz" },
  { value: "bugs",        label: "Bugs" },
  { value: "technisch",   label: "Technische Probleme" },
  { value: "sonstiges",   label: "Sonstiges" },
];

export const STATUS_OPTIONS: { value: TicketStatus | "all"; label: string }[] = [
  { value: "all",           label: "Alle Status" },
  { value: "offen",         label: "Offen" },
  { value: "in_bearbeitung",label: "In Bearbeitung" },
  { value: "erledigt",      label: "Erledigt" },
];

export const STATUS_CONFIG: Record<TicketStatus, { label: string; cls: string; icon: typeof Clock }> = {
  offen:          { label: "Offen",          cls: "bg-blue-100 text-blue-700 border-blue-200",   icon: Clock },
  in_bearbeitung: { label: "In Bearbeitung", cls: "bg-amber-100 text-amber-700 border-amber-200", icon: AlertCircle },
  erledigt:       { label: "Erledigt",       cls: "bg-green-100 text-green-700 border-green-200", icon: CheckCircle },
};

export const CATEGORY_LABELS: Record<Category, string> = {
  design:      "Design",
  features:    "Features",
  datenschutz: "Datenschutz",
  bugs:        "Bugs",
  technisch:   "Technische Probleme",
  sonstiges:   "Sonstiges",
};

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
