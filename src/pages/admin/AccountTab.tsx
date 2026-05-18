import { useState } from "react";
import { useTranslation } from "react-i18next";
import { User, CreditCard, Trash2, Loader2, LogOut, Mail, Calendar, Download } from "lucide-react";
import { supabase } from "@/integrations/client";

interface Props {
  userEmail: string | null;
  createdAt: string | null;
  plan?: "free" | "pro" | null;
  onAccountDeleted: () => void;
}

export function AccountTab({ userEmail, createdAt, plan, onAccountDeleted }: Props) {
  const { t } = useTranslation();

  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteInput, setDeleteInput] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportDone, setExportDone] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const formattedDate = createdAt
    ? new Date(createdAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
    : "—";

  const handleExportData = async () => {
    if (!supabase) return;
    setExporting(true);
    setExportDone(false);
    setExportError(null);
    try {
      const { data, error } = await supabase.functions.invoke("export-data");
      if (error || !data) {
        setExportError(t("account.export_error"));
        return;
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `restaurantos-export-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setExportDone(true);
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!supabase) return;
    setDeleteError(null);
    setDeleting(true);
    const { error } = await supabase.functions.invoke("delete-account");
    setDeleting(false);
    if (error) {
      setDeleteError(t("account.delete_error"));
      return;
    }
    await supabase.auth.signOut();
    onAccountDeleted();
  };

  const sectionCls = "rounded-xl border border-warm-dark/10 bg-white p-6";
  const labelCls = "text-xs uppercase tracking-[0.12em] font-semibold text-warm-dark/40";
  const valueCls = "mt-1 text-sm font-medium text-warm-dark";

  return (
    <div className="space-y-5">

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
      {/* Account info */}
      <div className={sectionCls}>
        <div className="flex items-center gap-2 mb-5">
          <User size={16} className="text-accent" />
          <h2 className="font-semibold text-warm-dark">{t("account.info_title")}</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <p className={labelCls}><Mail size={11} className="inline mr-1" />{t("account.email_label")}</p>
            <p className={valueCls}>{userEmail ?? "—"}</p>
          </div>
          <div>
            <p className={labelCls}><Calendar size={11} className="inline mr-1" />{t("account.member_since")}</p>
            <p className={valueCls}>{formattedDate}</p>
          </div>
        </div>
      </div>

      {/* Subscription */}
      <div className={sectionCls}>
        <div className="flex items-center gap-2 mb-5">
          <CreditCard size={16} className="text-accent" />
          <h2 className="font-semibold text-warm-dark">{t("account.subscription_title")}</h2>
        </div>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className={labelCls}>{t("account.current_plan")}</p>
            <div className="mt-1 flex items-center gap-2">
              {plan === "pro" ? (
                <>
                  <span className="text-sm font-semibold text-warm-dark">{t("account.plan_pro")}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                    ⚡ Pro
                  </span>
                </>
              ) : (
                <>
                  <span className="text-sm font-semibold text-warm-dark">{t("account.plan_free")}</span>
                  <span className="rounded-full bg-warm-dark/8 px-2.5 py-0.5 text-xs font-medium text-warm-dark/50">
                    {t("account.plan_free")}
                  </span>
                </>
              )}
            </div>
          </div>
          {plan === "pro" && (
            <button
              type="button"
              onClick={() => setShowCancelConfirm(true)}
              className="flex items-center gap-1.5 rounded-md border border-warm-dark/20 px-3 py-1.5 text-xs font-medium text-warm-dark/60 hover:text-warm-dark transition-colors"
            >
              <LogOut size={12} />
              {t("account.cancel_sub")}
            </button>
          )}
        </div>

        {showCancelConfirm && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-medium text-amber-800">{t("account.cancel_confirm_title")}</p>
            <p className="mt-1 text-sm text-amber-700">{t("account.cancel_confirm_desc")}</p>
            <div className="mt-3 flex gap-2">
              <a
                href={`mailto:support@restaurantos.app?subject=Abo kündigen – ${userEmail}`}
                className="rounded-md bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 transition-colors"
              >
                {t("account.cancel_contact")}
              </a>
              <button
                type="button"
                onClick={() => setShowCancelConfirm(false)}
                className="rounded-md border border-amber-200 px-4 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-100 transition-colors"
              >
                {t("account.cancel_abort")}
              </button>
            </div>
          </div>
        )}
      </div>
      </div>{/* end top grid */}

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
      {/* Datenschutz & Daten */}
      <div className={sectionCls}>
        <div className="flex items-center gap-2 mb-4">
          <Download size={16} className="text-accent" />
          <h2 className="font-semibold text-warm-dark">{t("account.export_title")}</h2>
        </div>
        <p className="text-sm text-warm-dark/60 mb-4">{t("account.export_desc")}</p>
        {exportError && (
          <p className="mb-3 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
            {exportError}
          </p>
        )}
        {exportDone && (
          <p className="mb-3 rounded-md bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-700">
            {t("account.export_success")}
          </p>
        )}
        <button
          type="button"
          onClick={handleExportData}
          disabled={exporting}
          className="flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-medium text-warm-dark hover:bg-secondary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
          {exporting ? t("account.export_loading") : t("account.export_btn")}
        </button>
      </div>

      {/* Danger zone */}
      <div className="rounded-xl border border-red-200 bg-white p-6">
        <div className="flex items-center gap-2 mb-2">
          <Trash2 size={16} className="text-red-500" />
          <h2 className="font-semibold text-red-700">{t("account.danger_title")}</h2>
        </div>
        <p className="text-sm text-warm-dark/60 mb-4">{t("account.danger_desc")}</p>

        {!showDeleteConfirm ? (
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            {t("account.delete_btn")}
          </button>
        ) : (
          <div className="space-y-3">
            <p className="text-sm font-medium text-red-700">{t("account.delete_confirm_title")}</p>
            <p className="text-sm text-warm-dark/60">
              {t("account.delete_confirm_type")} <strong className="text-warm-dark">LÖSCHEN</strong>
            </p>
            <input
              type="text"
              value={deleteInput}
              onChange={(e) => setDeleteInput(e.target.value)}
              placeholder="LÖSCHEN"
              className="w-full rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm focus:border-red-400 focus:outline-none"
            />
            {deleteError && (
              <p className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{deleteError}</p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleteInput !== "LÖSCHEN" || deleting}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                {t("account.delete_confirm_btn")}
              </button>
              <button
                type="button"
                onClick={() => { setShowDeleteConfirm(false); setDeleteInput(""); setDeleteError(null); }}
                className="rounded-md border border-warm-dark/15 px-4 py-2 text-sm font-medium text-warm-dark/60 hover:text-warm-dark transition-colors"
              >
                {t("account.delete_abort")}
              </button>
            </div>
          </div>
        )}
      </div>
      </div>{/* end bottom grid */}

    </div>
  );
}
