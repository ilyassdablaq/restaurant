import { useState, useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  Loader2, Search, Trash2, RefreshCw, Filter, ChevronDown, ChevronUp,
  Paperclip, Download, ExternalLink, Tag, Clock, AlertCircle, CheckCircle,
} from "lucide-react";
import { supabase } from "@/integrations/client";

type Category = "design" | "features" | "datenschutz" | "bugs" | "technisch" | "sonstiges";
type TicketStatus = "offen" | "in_bearbeitung" | "erledigt";

interface Attachment {
  id: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  storage_path: string;
}

interface Ticket {
  id: string;
  restaurant_id: string;
  user_id: string;
  username: string;
  email: string;
  category: Category;
  message: string;
  status: TicketStatus;
  created_at: string;
  updated_at: string;
  support_ticket_attachments: Attachment[];
}

const CATEGORY_OPTIONS: { value: Category | "all"; label: string }[] = [
  { value: "all",         label: "Alle Kategorien" },
  { value: "design",      label: "Design" },
  { value: "features",    label: "Features" },
  { value: "datenschutz", label: "Datenschutz" },
  { value: "bugs",        label: "Bugs" },
  { value: "technisch",   label: "Technische Probleme" },
  { value: "sonstiges",   label: "Sonstiges" },
];

const STATUS_OPTIONS: { value: TicketStatus | "all"; label: string }[] = [
  { value: "all",           label: "Alle Status" },
  { value: "offen",         label: "Offen" },
  { value: "in_bearbeitung",label: "In Bearbeitung" },
  { value: "erledigt",      label: "Erledigt" },
];

const STATUS_CONFIG: Record<TicketStatus, { label: string; cls: string; icon: typeof Clock }> = {
  offen:          { label: "Offen",          cls: "bg-blue-100 text-blue-700 border-blue-200",   icon: Clock },
  in_bearbeitung: { label: "In Bearbeitung", cls: "bg-amber-100 text-amber-700 border-amber-200", icon: AlertCircle },
  erledigt:       { label: "Erledigt",       cls: "bg-green-100 text-green-700 border-green-200", icon: CheckCircle },
};

const CATEGORY_LABELS: Record<Category, string> = {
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

export { STATUS_CONFIG, CATEGORY_LABELS, CATEGORY_OPTIONS, STATUS_OPTIONS };

async function callApi(token: string, body: Record<string, unknown>) {
  const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/support-ticket`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  return res.json();
}

export function SupportAdminTab() {
  const { t } = useTranslation();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<Category | "all">("all");
  const [filterStatus, setFilterStatus] = useState<TicketStatus | "all">("all");

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [downloadingPath, setDownloadingPath] = useState<string | null>(null);

  const getToken = async () => {
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) { setError("Sitzung abgelaufen."); return; }

      const data = await callApi(token, {
        action: "list",
        category: filterCategory !== "all" ? filterCategory : undefined,
        status: filterStatus !== "all" ? filterStatus : undefined,
        search: search.trim() || undefined,
      }) as { tickets?: Ticket[]; error?: string };

      if (data.error) { setError(data.error); return; }
      setTickets(data.tickets ?? []);
    } catch {
      setError("Verbindungsfehler.");
    } finally {
      setLoading(false);
    }
  }, [filterCategory, filterStatus, search]);

  useEffect(() => { void load(); }, [load]);

  const updateStatus = async (ticketId: string, status: TicketStatus) => {
    const token = await getToken();
    if (!token) return;
    setUpdatingId(ticketId);
    try {
      await callApi(token, { action: "update-status", ticketId, status });
      setTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? { ...t, status } : t))
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const deleteTicket = async (ticketId: string) => {
    if (!window.confirm("Ticket wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.")) return;
    const token = await getToken();
    if (!token) return;
    setDeletingId(ticketId);
    try {
      await callApi(token, { action: "delete", ticketId });
      setTickets((prev) => prev.filter((t) => t.id !== ticketId));
      if (expandedId === ticketId) setExpandedId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const downloadAttachment = async (att: Attachment) => {
    const token = await getToken();
    if (!token) return;
    setDownloadingPath(att.storage_path);
    try {
      const data = await callApi(token, {
        action: "attachment-url",
        storagePath: att.storage_path,
      }) as { url?: string; error?: string };

      if (data.url) {
        const a = document.createElement("a");
        a.href = data.url;
        a.download = att.file_name;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    } finally {
      setDownloadingPath(null);
    }
  };

  // Stats
  const stats = {
    total: tickets.length,
    offen: tickets.filter((t) => t.status === "offen").length,
    in_bearbeitung: tickets.filter((t) => t.status === "in_bearbeitung").length,
    erledigt: tickets.filter((t) => t.status === "erledigt").length,
  };

  return (
    <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Tag size={16} className="text-accent" />
          <h2 className="font-serif text-xl font-semibold">{t("admin.support_title")}</h2>
        </div>
        <button
          onClick={() => void load()}
          disabled={loading}
          className="flex items-center gap-1.5 rounded-sm border border-warm-dark/20 px-3 py-2 text-xs hover:bg-warm-dark hover:text-warm-cream disabled:opacity-50 transition-colors"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          {t("admin.support_refresh")}
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {[
          { label: "Gesamt",          value: stats.total,         cls: "border-warm-dark/15" },
          { label: "Offen",           value: stats.offen,         cls: "border-blue-200 bg-blue-50/50" },
          { label: "In Bearbeitung",  value: stats.in_bearbeitung,cls: "border-amber-200 bg-amber-50/50" },
          { label: "Erledigt",        value: stats.erledigt,      cls: "border-green-200 bg-green-50/50" },
        ].map((s) => (
          <div key={s.label} className={`rounded-md border ${s.cls} px-3 py-2.5`}>
            <p className="text-2xl font-bold font-serif text-warm-dark">{s.value}</p>
            <p className="text-xs text-warm-dark/50">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2 mb-5">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-warm-dark/35" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="In Nachrichten suchen…"
            className="w-full rounded-sm border border-warm-dark/20 pl-9 pr-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5 text-warm-dark/40">
          <Filter size={13} />
        </div>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value as Category | "all")}
          className="rounded-sm border border-warm-dark/20 px-3 py-2 text-sm focus:border-accent focus:outline-none bg-white"
        >
          {CATEGORY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as TicketStatus | "all")}
          className="rounded-sm border border-warm-dark/20 px-3 py-2 text-sm focus:border-accent focus:outline-none bg-white"
        >
          {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex justify-center py-10">
          <Loader2 size={24} className="animate-spin text-warm-dark/30" />
        </div>
      )}

      {/* Empty */}
      {!loading && tickets.length === 0 && (
        <p className="py-10 text-center text-sm text-warm-dark/40">Keine Tickets gefunden.</p>
      )}

      {/* Ticket list */}
      {!loading && tickets.length > 0 && (
        <div className="divide-y divide-warm-dark/8">
          {tickets.map((ticket) => {
            const sc = STATUS_CONFIG[ticket.status];
            const StatusIcon = sc.icon;
            const isExpanded = expandedId === ticket.id;

            return (
              <div key={ticket.id} className="py-4">
                {/* Ticket summary row */}
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    {/* Top line: category + status */}
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-xs font-semibold uppercase tracking-wide text-warm-dark/50">
                        {CATEGORY_LABELS[ticket.category]}
                      </span>
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${sc.cls}`}>
                        <StatusIcon size={10} />
                        {sc.label}
                      </span>
                      {ticket.support_ticket_attachments?.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs text-warm-dark/40">
                          <Paperclip size={10} />
                          {ticket.support_ticket_attachments.length}
                        </span>
                      )}
                    </div>

                    {/* User info */}
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 mb-1.5">
                      <span className="text-sm font-medium text-warm-dark">{ticket.username}</span>
                      <span className="text-sm text-warm-dark/50">{ticket.email}</span>
                    </div>

                    {/* Message preview */}
                    <p className="text-sm text-warm-dark/70 line-clamp-2">{ticket.message}</p>

                    {/* Meta */}
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1.5">
                      <span className="text-xs text-warm-dark/35">{formatDate(ticket.created_at)}</span>
                      <span className="font-mono text-xs text-warm-dark/25">#{ticket.id.slice(0, 8)}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : ticket.id)}
                      className="p-1.5 text-warm-dark/40 hover:text-warm-dark transition-colors"
                      title={isExpanded ? "Schließen" : "Öffnen"}
                    >
                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                    <button
                      onClick={() => void deleteTicket(ticket.id)}
                      disabled={deletingId === ticket.id}
                      className="p-1.5 text-red-400 hover:text-red-600 disabled:opacity-40 transition-colors"
                      title="Ticket löschen"
                    >
                      {deletingId === ticket.id ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                    </button>
                  </div>
                </div>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="mt-4 space-y-4 pl-0 sm:pl-2">
                    {/* Full message */}
                    <div className="rounded-md bg-warm-cream/50 border border-warm-dark/8 px-4 py-3 text-sm text-warm-dark leading-relaxed whitespace-pre-wrap">
                      {ticket.message}
                    </div>

                    {/* Attachments */}
                    {ticket.support_ticket_attachments?.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-warm-dark/50 mb-2">
                          Anhänge ({ticket.support_ticket_attachments.length})
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {ticket.support_ticket_attachments.map((att) => (
                            <div
                              key={att.id}
                              className="flex items-center gap-2 rounded-md border border-warm-dark/12 bg-white px-3 py-2 text-xs"
                            >
                              <Paperclip size={12} className="text-warm-dark/40 shrink-0" />
                              <div className="min-w-0">
                                <p className="font-medium text-warm-dark truncate max-w-[160px]">{att.file_name}</p>
                                <p className="text-warm-dark/35">{formatBytes(att.file_size)}</p>
                              </div>
                              <button
                                onClick={() => void downloadAttachment(att)}
                                disabled={downloadingPath === att.storage_path}
                                className="ml-1 flex items-center gap-1 rounded-sm border border-warm-dark/15 px-2 py-1 text-xs text-warm-dark/60 hover:bg-warm-dark hover:text-warm-cream disabled:opacity-40 transition-colors"
                                title="Herunterladen"
                              >
                                {downloadingPath === att.storage_path ? (
                                  <Loader2 size={11} className="animate-spin" />
                                ) : att.mime_type.startsWith("image/") ? (
                                  <ExternalLink size={11} />
                                ) : (
                                  <Download size={11} />
                                )}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Status changer */}
                    <div>
                      <p className="text-xs font-medium text-warm-dark/50 mb-2">Status ändern</p>
                      <div className="flex flex-wrap gap-2">
                        {(["offen", "in_bearbeitung", "erledigt"] as TicketStatus[]).map((s) => {
                          const cfg = STATUS_CONFIG[s];
                          const SIcon = cfg.icon;
                          const isActive = ticket.status === s;
                          return (
                            <button
                              key={s}
                              onClick={() => void updateStatus(ticket.id, s)}
                              disabled={isActive || updatingId === ticket.id}
                              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all disabled:opacity-40 ${
                                isActive
                                  ? cfg.cls + " cursor-default"
                                  : "border-warm-dark/20 text-warm-dark/60 hover:border-accent hover:text-accent"
                              }`}
                            >
                              {updatingId === ticket.id ? (
                                <Loader2 size={10} className="animate-spin" />
                              ) : (
                                <SIcon size={10} />
                              )}
                              {cfg.label}
                              {isActive && " ✓"}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Ticket meta */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-warm-dark/8">
                      {[
                        { label: "Ticket-ID",  value: ticket.id.slice(0, 8) + "…" },
                        { label: "Nutzer-ID",  value: ticket.user_id.slice(0, 8) + "…" },
                        { label: "Erstellt",   value: formatDate(ticket.created_at) },
                        { label: "Aktualisiert", value: formatDate(ticket.updated_at) },
                        { label: "Restaurant", value: ticket.restaurant_id.slice(0, 8) + "…" },
                      ].map(({ label, value }) => (
                        <div key={label}>
                          <p className="text-xs text-warm-dark/40">{label}</p>
                          <p className="text-xs font-mono text-warm-dark/70 mt-0.5">{value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
