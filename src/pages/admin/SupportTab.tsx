import { useState, useRef, useCallback } from "react";
import {
  Loader2, Send, Paperclip, X, CheckCircle, ChevronDown, ChevronUp,
  Clock, AlertCircle, Tag, Lock, Zap,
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
  category: Category;
  message: string;
  status: TicketStatus;
  created_at: string;
  support_ticket_attachments: Attachment[];
}

interface PendingFile {
  file: File;
  preview?: string;
}

const CATEGORIES: { value: Category; label: string }[] = [
  { value: "design",       label: "Design" },
  { value: "features",     label: "Features" },
  { value: "datenschutz",  label: "Datenschutz" },
  { value: "bugs",         label: "Bugs" },
  { value: "technisch",    label: "Technische Probleme" },
  { value: "sonstiges",    label: "Sonstiges" },
];

const STATUS_CONFIG: Record<TicketStatus, { label: string; cls: string; icon: typeof Clock }> = {
  offen:          { label: "Offen",          cls: "bg-blue-100 text-blue-700",   icon: Clock },
  in_bearbeitung: { label: "In Bearbeitung", cls: "bg-amber-100 text-amber-700", icon: AlertCircle },
  erledigt:       { label: "Erledigt",       cls: "bg-green-100 text-green-700", icon: CheckCircle },
};

const CATEGORY_LABELS: Record<Category, string> = {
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

export { CATEGORIES, STATUS_CONFIG, CATEGORY_LABELS };

interface Props {
  restaurantId: string;
  plan: "free" | "pro" | null;
}

export function SupportTab({ restaurantId, plan }: Props) {
  const isPro = plan === "pro";

  // Form state
  const [category, setCategory] = useState<Category | "">("");
  const [message, setMessage] = useState("");
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Ticket history
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [ticketsLoaded, setTicketsLoaded] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  const loadTickets = useCallback(async () => {
    if (!supabase || loadingTickets) return;
    setLoadingTickets(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) return;

      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/support-ticket`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: "list", restaurantId }),
      });
      const data = await res.json() as { tickets?: Ticket[]; error?: string };
      if (data.tickets) {
        setTickets(data.tickets);
        setTicketsLoaded(true);
      }
    } finally {
      setLoadingTickets(false);
    }
  }, [restaurantId, loadingTickets]);

  const addFiles = (files: FileList | File[]) => {
    const arr = Array.from(files);
    const valid: PendingFile[] = [];
    for (const file of arr) {
      if (file.size > MAX_FILE_SIZE) {
        setSubmitError(`"${file.name}" ist zu groß (max. 10 MB).`);
        continue;
      }
      if (!ALLOWED_TYPES.includes(file.type)) {
        setSubmitError(`"${file.name}" hat ein nicht erlaubtes Dateiformat.`);
        continue;
      }
      const preview = file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined;
      valid.push({ file, preview });
    }
    if (valid.length) {
      setSubmitError(null);
      setPendingFiles((prev) => [...prev, ...valid]);
    }
  };

  const removeFile = (idx: number) => {
    setPendingFiles((prev) => {
      const next = [...prev];
      if (next[idx].preview) URL.revokeObjectURL(next[idx].preview!);
      next.splice(idx, 1);
      return next;
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    addFiles(e.dataTransfer.files);
  };

  const uploadAttachment = async (file: File, ticketId: string): Promise<{
    file_name: string; file_size: number; mime_type: string; storage_path: string;
  } | null> => {
    if (!supabase) return null;
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user.id;
    if (!uid) return null;

    const ext = file.name.split(".").pop() ?? "bin";
    const path = `${uid}/${ticketId}/${crypto.randomUUID()}.${ext}`;

    const { error } = await supabase.storage.from("support-attachments").upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) return null;

    return {
      file_name: file.name,
      file_size: file.size,
      mime_type: file.type,
      storage_path: path,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !category || !message.trim()) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) { setSubmitError("Sitzung abgelaufen."); return; }

      // First create the ticket (without attachments to get the ID)
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/support-ticket`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: "create", restaurantId, category, message }),
      });
      const data = await res.json() as { success?: boolean; ticket?: { id: string }; error?: string };

      if (!res.ok || data.error || !data.ticket) {
        setSubmitError(data.error ?? "Ticket konnte nicht erstellt werden.");
        return;
      }

      // Upload attachments and patch the ticket
      if (pendingFiles.length > 0) {
        const uploaded = await Promise.all(
          pendingFiles.map((pf) => uploadAttachment(pf.file, data.ticket!.id))
        );
        const valid = uploaded.filter(Boolean) as NonNullable<typeof uploaded[0]>[];

        if (valid.length > 0) {
          // Re-call create with attachments via a patch (re-insert attachment rows via edge function update)
          await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/support-ticket`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              action: "create",
              restaurantId,
              category,
              message,
              attachments: valid,
              // Edge function re-insert: we use a workaround by storing attachments via
              // a direct Supabase insert from client side since we already have the ticket ID
            }),
          });
          // Direct client-side attachment insert (simpler + guaranteed)
          await supabase.from("support_ticket_attachments").insert(
            valid.map((v) => ({ ticket_id: data.ticket!.id, ...v }))
          );
        }
      }

      setSubmitSuccess(true);
      setCategory("");
      setMessage("");
      setPendingFiles([]);
      // Refresh ticket list
      setTicketsLoaded(false);
      void loadTickets();

    } catch (err) {
      setSubmitError("Verbindungsfehler. Bitte erneut versuchen.");
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Pro-Gate ──────────────────────────────────────────────────
  if (!isPro) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
          <Lock size={28} className="text-amber-600" />
        </div>
        <h2 className="font-serif text-2xl font-bold text-warm-dark mb-2">Prioritätssupport</h2>
        <p className="text-sm text-warm-dark/60 max-w-sm mb-6 leading-relaxed">
          Der Prioritätssupport ist exklusiv für Pro-Nutzer verfügbar. Upgrade jetzt und erhalte
          direkten Zugang zu unserem Support-Team.
        </p>
        <div className="flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200 px-5 py-2.5">
          <Zap size={15} className="text-amber-600" />
          <span className="text-sm font-semibold text-amber-700">Nur für Pro-Nutzer</span>
        </div>
        <p className="mt-4 text-xs text-warm-dark/40">
          Wechsle in der Abrechnung auf Pro, um diesen Bereich zu nutzen.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/15 text-accent shrink-0">
          <Tag size={17} />
        </div>
        <div>
          <h2 className="font-serif text-xl font-semibold text-warm-dark">Prioritätssupport</h2>
          <p className="text-xs text-warm-dark/50 mt-0.5">Dein direkter Draht zu unserem Team — wir antworten innerhalb von 24 Stunden.</p>
        </div>
      </div>

      {/* Success Banner */}
      {submitSuccess && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3.5 shadow-sm"
        >
          <CheckCircle size={18} className="mt-0.5 shrink-0 text-green-600" />
          <div>
            <p className="text-sm font-semibold text-green-800">Ticket erfolgreich erstellt!</p>
            <p className="text-xs text-green-700 mt-0.5">
              Deine Anfrage wurde übermittelt. Du erhältst eine Rückmeldung von uns so schnell wie möglich.
            </p>
          </div>
          <button
            onClick={() => setSubmitSuccess(false)}
            className="ml-auto p-0.5 text-green-600 hover:text-green-800"
            aria-label="Schließen"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Ticket Form */}
      <section className="rounded-xl border border-warm-dark/12 bg-white p-5 shadow-sm">
        <h3 className="font-medium text-warm-dark mb-4">Neue Anfrage erstellen</h3>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
          {/* Category */}
          <div>
            <label className="block text-xs font-medium text-warm-dark/70 mb-1.5">
              Kategorie <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium text-left transition-all ${
                    category === cat.value
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-warm-dark/15 text-warm-dark/60 hover:border-accent/50 hover:text-warm-dark"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Message */}
          <div>
            <label htmlFor="support-message" className="block text-xs font-medium text-warm-dark/70 mb-1.5">
              Nachricht <span className="text-red-500">*</span>
            </label>
            <textarea
              id="support-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Beschreibe dein Anliegen so detailliert wie möglich…"
              rows={5}
              required
              className="w-full resize-none rounded-lg border border-warm-dark/20 px-3.5 py-3 text-sm placeholder:text-warm-dark/35 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/20 transition-colors"
            />
            <p className="mt-1 text-xs text-warm-dark/35">{message.length} / 5000 Zeichen</p>
          </div>

          {/* File Upload */}
          <div>
            <label className="block text-xs font-medium text-warm-dark/70 mb-1.5">
              Anhänge <span className="text-warm-dark/40">(optional, max. 10 MB pro Datei)</span>
            </label>
            <div
              ref={dropZoneRef}
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-warm-dark/15 px-4 py-6 text-center transition-colors hover:border-accent/40 hover:bg-accent/3"
            >
              <Paperclip size={20} className="text-warm-dark/30" />
              <p className="text-xs text-warm-dark/50">
                Klicken oder Dateien hierher ziehen
              </p>
              <p className="text-xs text-warm-dark/35">PNG, JPG, GIF, WebP, PDF, TXT</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.txt"
              multiple
              className="sr-only"
              onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }}
            />

            {pendingFiles.length > 0 && (
              <div className="mt-2 space-y-1.5">
                {pendingFiles.map((pf, idx) => (
                  <div key={idx} className="flex items-center gap-2 rounded-md border border-warm-dark/10 bg-warm-cream/50 px-3 py-2">
                    {pf.preview ? (
                      <img src={pf.preview} alt="" className="h-8 w-8 rounded object-cover shrink-0" />
                    ) : (
                      <div className="flex h-8 w-8 items-center justify-center rounded bg-warm-dark/8 shrink-0 text-xs font-medium text-warm-dark/50 uppercase">
                        {pf.file.name.split(".").pop()}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-warm-dark truncate">{pf.file.name}</p>
                      <p className="text-xs text-warm-dark/40">{formatBytes(pf.file.size)}</p>
                    </div>
                    <button type="button" onClick={() => removeFile(idx)} className="p-1 text-warm-dark/30 hover:text-red-500 transition-colors">
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {submitError && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              {submitError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !category || !message.trim()}
            className="flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-accent-foreground transition-all hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <><Loader2 size={15} className="animate-spin" /> Wird gesendet…</>
            ) : (
              <><Send size={15} /> Anfrage senden</>
            )}
          </button>
        </form>
      </section>

      {/* Ticket History */}
      <section className="rounded-xl border border-warm-dark/12 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-medium text-warm-dark">Meine Anfragen</h3>
          <button
            onClick={() => { setTicketsLoaded(false); void loadTickets(); }}
            className="text-xs text-accent hover:underline"
          >
            {loadingTickets ? (
              <Loader2 size={13} className="animate-spin inline" />
            ) : "Aktualisieren"}
          </button>
        </div>

        {!ticketsLoaded && !loadingTickets && (
          <button
            onClick={() => void loadTickets()}
            className="w-full rounded-md border border-warm-dark/15 py-3 text-sm text-warm-dark/50 hover:text-warm-dark transition-colors"
          >
            Anfragen laden
          </button>
        )}

        {loadingTickets && (
          <div className="flex justify-center py-8">
            <Loader2 size={24} className="animate-spin text-warm-dark/30" />
          </div>
        )}

        {ticketsLoaded && tickets.length === 0 && (
          <p className="py-8 text-center text-sm text-warm-dark/40">Noch keine Anfragen vorhanden.</p>
        )}

        {ticketsLoaded && tickets.length > 0 && (
          <div className="divide-y divide-warm-dark/8">
            {tickets.map((ticket) => {
              const sc = STATUS_CONFIG[ticket.status];
              const StatusIcon = sc.icon;
              const isExpanded = expandedId === ticket.id;
              return (
                <div key={ticket.id} className="py-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : ticket.id)}
                    className="flex w-full items-start gap-3 text-left"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-xs font-semibold text-warm-dark/50 uppercase tracking-wide">
                          {CATEGORY_LABELS[ticket.category]}
                        </span>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${sc.cls}`}>
                          <StatusIcon size={10} />
                          {sc.label}
                        </span>
                      </div>
                      <p className="text-sm text-warm-dark line-clamp-2">{ticket.message}</p>
                      <p className="mt-1 text-xs text-warm-dark/35">{formatDate(ticket.created_at)}</p>
                    </div>
                    <span className="mt-1 shrink-0 text-warm-dark/30">
                      {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="mt-3 ml-0 space-y-3">
                      <div className="rounded-md bg-warm-cream/60 px-3.5 py-3 text-sm text-warm-dark whitespace-pre-wrap leading-relaxed">
                        {ticket.message}
                      </div>
                      {ticket.support_ticket_attachments?.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-warm-dark/50 mb-1.5">Anhänge ({ticket.support_ticket_attachments.length})</p>
                          <div className="flex flex-wrap gap-2">
                            {ticket.support_ticket_attachments.map((att) => (
                              <div key={att.id} className="flex items-center gap-1.5 rounded-md border border-warm-dark/10 bg-white px-2.5 py-1.5 text-xs text-warm-dark/60">
                                <Paperclip size={11} />
                                <span className="truncate max-w-[140px]">{att.file_name}</span>
                                <span className="text-warm-dark/35">{formatBytes(att.file_size)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <p className="text-xs text-warm-dark/35">
                        Ticket-ID: <span className="font-mono">{ticket.id.slice(0, 8)}</span>
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
