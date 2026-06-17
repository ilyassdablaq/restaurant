import { useState, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  Loader2, Send, Paperclip, X, CheckCircle, ChevronDown, ChevronUp,
  Tag, Lock, Zap,
} from "lucide-react";
import { supabase } from "@/integrations/client";
import {
  CATEGORIES, STATUS_CONFIG, CATEGORY_LABEL_KEYS, MAX_FILE_SIZE, ALLOWED_TYPES,
  formatDate, formatBytes, type Category, type TicketStatus,
} from "./SupportTab.logic";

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


interface Props {
  restaurantId: string;
  plan: "free" | "pro" | null;
  onNavigateToBilling?: () => void;
}

export function SupportTab({ restaurantId, plan, onNavigateToBilling }: Props) {
  const { t } = useTranslation();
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
        setSubmitError(t("admin.support_file_too_large", { name: file.name }));
        continue;
      }
      if (!ALLOWED_TYPES.includes(file.type)) {
        setSubmitError(t("admin.support_file_invalid_type", { name: file.name }));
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
      if (!token) { setSubmitError(t("admin.support_session_expired")); return; }

      // First create the ticket (without attachments to get the ID)
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/support-ticket`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: "create", restaurantId, category, message }),
      });
      const data = await res.json() as { success?: boolean; ticket?: { id: string }; error?: string };

      if (!res.ok || data.error || !data.ticket) {
        setSubmitError(data.error ?? t("admin.support_ticket_create_failed"));
        return;
      }

      // Upload attachments and patch the ticket
      if (pendingFiles.length > 0) {
        const uploaded = await Promise.all(
          pendingFiles.map((pf) => uploadAttachment(pf.file, data.ticket!.id))
        );
        const valid = uploaded.filter(Boolean) as NonNullable<typeof uploaded[0]>[];

        if (valid.length > 0) {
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
      setSubmitError(t("admin.support_connection_error"));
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
        <h2 className="font-serif text-2xl font-bold text-warm-dark mb-2">{t("admin.support_title")}</h2>
        <p className="text-sm text-warm-dark/60 max-w-sm mb-6 leading-relaxed">
          {t("admin.support_pro_gate_desc")}
        </p>
        <div className="flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200 px-5 py-2.5">
          <Zap size={15} className="text-amber-600" />
          <span className="text-sm font-semibold text-amber-700">{t("admin.support_pro_only")}</span>
        </div>
        {onNavigateToBilling ? (
          <button
            type="button"
            onClick={onNavigateToBilling}
            className="mt-5 flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-accent-foreground transition-all hover:bg-accent/90"
          >
            <Zap size={15} /> {t("admin.upgrade_to_pro")}
          </button>
        ) : (
          <p className="mt-4 text-xs text-warm-dark/40">
            {t("admin.support_pro_cta")}
          </p>
        )}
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
          <h2 className="font-serif text-xl font-semibold text-warm-dark">{t("admin.support_title")}</h2>
          <p className="text-xs text-warm-dark/50 mt-0.5">{t("admin.support_subtitle")}</p>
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
            <p className="text-sm font-semibold text-green-800">{t("admin.support_success_title")}</p>
            <p className="text-xs text-green-700 mt-0.5">
              {t("admin.support_success_desc")}
            </p>
          </div>
          <button
            onClick={() => setSubmitSuccess(false)}
            className="ml-auto p-0.5 text-green-600 hover:text-green-800"
            aria-label={t("admin.support_close")}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Ticket Form */}
      <section className="rounded-xl border border-warm-dark/12 bg-white p-5 shadow-sm">
        <h3 className="font-medium text-warm-dark mb-4">{t("admin.support_new_request_title")}</h3>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
          {/* Category */}
          <div>
            <label className="block text-xs font-medium text-warm-dark/70 mb-1.5">
              {t("admin.support_category_label")} <span className="text-red-500">*</span>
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
                  {t(cat.labelKey)}
                </button>
              ))}
            </div>
          </div>

          {/* Message */}
          <div>
            <label htmlFor="support-message" className="block text-xs font-medium text-warm-dark/70 mb-1.5">
              {t("admin.support_message_label")} <span className="text-red-500">*</span>
            </label>
            <textarea
              id="support-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t("admin.support_message_placeholder")}
              rows={5}
              required
              className="w-full resize-none rounded-lg border border-warm-dark/20 px-3.5 py-3 text-sm placeholder:text-warm-dark/35 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/20 transition-colors"
            />
            <p className="mt-1 text-xs text-warm-dark/35">{t("admin.support_char_count", { count: message.length, max: 5000 })}</p>
          </div>

          {/* File Upload */}
          <div>
            <label className="block text-xs font-medium text-warm-dark/70 mb-1.5">
              {t("admin.support_attachments_label")} <span className="text-warm-dark/40">{t("admin.support_attachments_hint")}</span>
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
                {t("admin.support_dropzone_text")}
              </p>
              <p className="text-xs text-warm-dark/35">{t("admin.support_allowed_types")}</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.txt"
              multiple
              className="sr-only"
              onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }}
            />
            {pendingFiles.length === 0 && (
              <p className="mt-1.5 text-xs text-warm-dark/35">{t("admin.support_no_files_selected")}</p>
            )}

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
              <><Loader2 size={15} className="animate-spin" /> {t("admin.support_sending")}</>
            ) : (
              <><Send size={15} /> {t("admin.support_send")}</>
            )}
          </button>
        </form>
      </section>

      {/* Ticket History */}
      <section className="rounded-xl border border-warm-dark/12 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-medium text-warm-dark">{t("admin.support_my_requests")}</h3>
          <button
            onClick={() => { setTicketsLoaded(false); void loadTickets(); }}
            className="text-xs text-accent hover:underline"
          >
            {loadingTickets ? (
              <Loader2 size={13} className="animate-spin inline" />
            ) : t("admin.support_refresh")}
          </button>
        </div>

        {!ticketsLoaded && !loadingTickets && (
          <button
            onClick={() => void loadTickets()}
            className="w-full rounded-md border border-warm-dark/15 py-3 text-sm text-warm-dark/50 hover:text-warm-dark transition-colors"
          >
            {t("admin.support_load_tickets")}
          </button>
        )}

        {loadingTickets && (
          <div className="flex justify-center py-8">
            <Loader2 size={24} className="animate-spin text-warm-dark/30" />
          </div>
        )}

        {ticketsLoaded && tickets.length === 0 && (
          <p className="py-8 text-center text-sm text-warm-dark/40">{t("admin.support_no_tickets")}</p>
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
                          {t(CATEGORY_LABEL_KEYS[ticket.category])}
                        </span>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${sc.cls}`}>
                          <StatusIcon size={10} />
                          {t(sc.labelKey)}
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
                          <p className="text-xs font-medium text-warm-dark/50 mb-1.5">{t("admin.support_attachments_count", { count: ticket.support_ticket_attachments.length })}</p>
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
                        {t("admin.support_ticket_id")} <span className="font-mono">{ticket.id.slice(0, 8)}</span>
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
