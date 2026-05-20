import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { CreditCard, Zap, CheckCircle, XCircle, Loader2, ExternalLink, FileText, AlertTriangle, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/client";
import { useSubscription, type Invoice } from "@/hooks/useSubscription";

const PRO_PRICE_EUR = "50";

export function formatCents(cents: number, currency: string): string {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}

export function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("de-DE", {
    year: "numeric", month: "short", day: "numeric",
  });
}

export const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  active:     { label: "Aktiv",       cls: "bg-green-100 text-green-700" },
  trialing:   { label: "Testphase",   cls: "bg-blue-100 text-blue-700" },
  past_due:   { label: "Überfällig",  cls: "bg-amber-100 text-amber-700" },
  canceled:   { label: "Gekündigt",   cls: "bg-red-100 text-red-700" },
  incomplete: { label: "Ausstehend",  cls: "bg-gray-100 text-gray-600" },
  pending:    { label: "Ausstehend",  cls: "bg-gray-100 text-gray-600" },
};

function StatusBadge({ status }: { status: string }) {
  const { label, cls } = STATUS_MAP[status] ?? { label: status, cls: "bg-gray-100 text-gray-600" };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {label}
    </span>
  );
}

function ProviderBadge({ provider }: { provider: "stripe" | "paypal" }) {
  return (
    <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium bg-warm-dark/8 text-warm-dark/60">
      {provider === "stripe" ? "Stripe" : "PayPal"}
    </span>
  );
}

export function BillingTab() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { data, isLoading, error, refetch } = useSubscription();

  const [checkoutLoading, setCheckoutLoading] = useState<"stripe" | "paypal" | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Handle return from PayPal
  const paypalSuccess = searchParams.get("billing") === "paypal_success";
  const billingSuccess = searchParams.get("billing") === "success";
  const billingCanceled = searchParams.get("billing") === "canceled";
  const [verifyingPayPal, setVerifyingPayPal] = useState(false);
  const [paypalVerified, setPaypalVerified] = useState(false);

  useEffect(() => {
    if (!paypalSuccess) return;

    const subscriptionId = searchParams.get("subscription_id");
    if (!subscriptionId || !supabase) return;

    setVerifyingPayPal(true);
    supabase.functions.invoke("paypal-verify-subscription", {
      body: { subscription_id: subscriptionId },
    }).then(({ data: verifyData }) => {
      if (verifyData?.active) {
        setPaypalVerified(true);
        void queryClient.invalidateQueries({ queryKey: ["subscription"] });
      }
    }).finally(() => {
      setVerifyingPayPal(false);
      setSearchParams((p) => {
        p.delete("billing");
        p.delete("subscription_id");
        return p;
      });
    });
  // queryClient and setSearchParams are stable refs — intentionally omitted
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paypalSuccess]);

  useEffect(() => {
    if (billingSuccess || billingCanceled) {
      setSearchParams((p) => {
        p.delete("billing");
        p.delete("session_id");
        return p;
      });
      if (billingSuccess) {
        // Webhook may take a few seconds — poll until plan is pro or timeout
        let attempts = 0;
        const poll = setInterval(async () => {
          attempts++;
          await queryClient.invalidateQueries({ queryKey: ["subscription"] });
          const cached = queryClient.getQueryData<{ plan?: string }>(["subscription"]);
          if (cached?.plan === "pro" || attempts >= 8) clearInterval(poll);
        }, 2000);
      } else {
        void queryClient.invalidateQueries({ queryKey: ["subscription"] });
      }
    }
  // queryClient and setSearchParams are stable refs — intentionally omitted
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [billingSuccess, billingCanceled]);

  const handleStripeCheckout = async () => {
    if (!supabase) return;
    setActionError(null);
    setCheckoutLoading("stripe");
    try {
      const { data: result, error: fnErr } = await supabase.functions.invoke("create-checkout-session");
      if (fnErr || !result?.url) {
        setActionError("Fehler beim Erstellen der Zahlungssitzung. Bitte versuche es erneut.");
        return;
      }
      window.location.href = result.url;
    } finally {
      setCheckoutLoading(null);
    }
  };

  const handlePayPalCheckout = async () => {
    if (!supabase) return;
    setActionError(null);
    setCheckoutLoading("paypal");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) {
        setActionError("Nicht eingeloggt. Bitte Seite neu laden.");
        return;
      }
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
      const supabaseKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string;
      const res = await fetch(`${supabaseUrl}/functions/v1/paypal-create-subscription`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "apikey": supabaseKey,
        },
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok || !result?.approvalUrl) {
        const msg = result?.error ?? result?.message ?? `HTTP ${res.status}`;
        setActionError(`PayPal-Fehler: ${msg}`);
        return;
      }
      window.location.href = result.approvalUrl;
    } finally {
      setCheckoutLoading(null);
    }
  };

  const handleManageStripe = async () => {
    if (!supabase) return;
    setActionError(null);
    setPortalLoading(true);
    try {
      const { data: result, error: fnErr } = await supabase.functions.invoke("billing-portal");
      if (fnErr || !result?.url) {
        setActionError("Fehler beim Öffnen des Kundenportals.");
        return;
      }
      window.location.href = result.url;
    } finally {
      setPortalLoading(false);
    }
  };

  const sectionCls = "rounded-xl border border-warm-dark/10 bg-white p-6";
  const labelCls = "text-xs uppercase tracking-[0.12em] font-semibold text-warm-dark/40";
  const valueCls = "mt-1 text-sm font-medium text-warm-dark";

  const isPro = data?.plan === "pro";
  const sub = data?.subscription;
  const isSubActive = sub?.status === "active" || sub?.status === "trialing";

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-accent" size={28} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl rounded-xl border border-red-200 bg-red-50 p-6">
        <p className="text-sm font-medium text-red-700">Abrechnungsdaten konnten nicht geladen werden.</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-3 flex items-center gap-1.5 text-sm text-red-600 hover:underline"
        >
          <RefreshCw size={13} /> Erneut versuchen
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* Success / canceled banners */}
      {(billingSuccess || paypalVerified) && (
        <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4">
          <CheckCircle size={18} className="mt-0.5 shrink-0 text-green-600" />
          <div>
            <p className="text-sm font-semibold text-green-800">Upgrade erfolgreich!</p>
            <p className="text-sm text-green-700">Dein Account ist jetzt auf dem Pro-Plan. Danke!</p>
          </div>
        </div>
      )}
      {billingCanceled && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <XCircle size={18} className="mt-0.5 shrink-0 text-amber-600" />
          <p className="text-sm text-amber-800">Zahlung abgebrochen. Dein Account bleibt auf dem Free-Plan.</p>
        </div>
      )}
      {verifyingPayPal && (
        <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
          <Loader2 size={16} className="animate-spin text-blue-600" />
          <p className="text-sm text-blue-800">PayPal-Zahlung wird verifiziert…</p>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">

      {/* Current plan */}
      <div className={sectionCls}>
        <div className="flex items-center gap-2 mb-5">
          <CreditCard size={16} className="text-accent" />
          <h2 className="font-semibold text-warm-dark">Aktuelles Abonnement</h2>
        </div>

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <p className={labelCls}>Plan</p>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-warm-dark">{isPro ? "Pro" : "Free"}</span>
              {isPro && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                  <Zap size={10} /> Pro
                </span>
              )}
            </div>
          </div>

          {sub && (
            <div className="space-y-1">
              <p className={labelCls}>Status</p>
              <div className="flex items-center gap-2">
                <StatusBadge status={sub.status} />
                <ProviderBadge provider={sub.provider} />
              </div>
            </div>
          )}

          {sub?.current_period_end && (
            <div className="space-y-1">
              <p className={labelCls}>{sub.cancel_at_period_end ? "Endet am" : "Nächste Verlängerung"}</p>
              <p className={valueCls}>{formatDate(sub.current_period_end)}</p>
            </div>
          )}
        </div>

        {sub?.cancel_at_period_end && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-600" />
            <p className="text-xs text-amber-800">
              Dein Abo wird zum <strong>{formatDate(sub.current_period_end)}</strong> nicht verlängert.
              Du kannst es im Kundenportal wieder reaktivieren.
            </p>
          </div>
        )}

        {/* Manage / cancel buttons */}
        {isSubActive && (
          <div className="mt-5 flex flex-wrap gap-2">
            {sub?.provider === "stripe" && (
              <button
                type="button"
                onClick={() => void handleManageStripe()}
                disabled={portalLoading}
                className="flex items-center gap-2 rounded-md border border-warm-dark/20 px-4 py-2 text-sm font-medium text-warm-dark hover:bg-secondary transition-colors disabled:opacity-50"
              >
                {portalLoading ? <Loader2 size={14} className="animate-spin" /> : <ExternalLink size={14} />}
                Abo verwalten (Stripe Portal)
              </button>
            )}
            <a
              href={`mailto:support@restaurantos.app?subject=Abo kündigen`}
              className="flex items-center gap-2 rounded-md border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
            >
              Abo kündigen
            </a>
          </div>
        )}
      </div>

      {/* Upgrade section — only shown on Free plan */}
      {!isPro && (
        <div className={sectionCls}>
          <div className="flex items-center gap-2 mb-4">
            <Zap size={16} className="text-amber-500" />
            <h2 className="font-semibold text-warm-dark">Auf Pro upgraden</h2>
          </div>

          <ul className="mb-5 space-y-2">
            {[
              "Eigene Domain",
              "Prioritäts-Support",
              "Alle zukünftigen Pro-Features",
            ].map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm text-warm-dark/80">
                <CheckCircle size={14} className="shrink-0 text-green-600" />
                {f}
              </li>
            ))}
          </ul>

          <p className="mb-5 text-2xl font-bold text-warm-dark">
            €{PRO_PRICE_EUR}<span className="text-base font-normal text-warm-dark/50"> / Monat</span>
          </p>

          {actionError && (
            <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              {actionError}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            {/* Stripe */}
            <button
              type="button"
              onClick={() => void handleStripeCheckout()}
              disabled={!!checkoutLoading}
              className="flex flex-1 items-center justify-center gap-2 rounded-md bg-[#635BFF] px-5 py-3 text-sm font-semibold text-white hover:bg-[#5851e5] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {checkoutLoading === "stripe" ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <svg width="15" height="15" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                  <rect width="32" height="32" rx="6" fill="white" fillOpacity="0.15" />
                  <path d="M13.3 12.7c0-1 .9-1.4 2.3-1.4 2 0 4.6.7 6.4 1.8V8.4C20.1 7.5 18.1 7 16 7c-4.4 0-7.3 2.3-7.3 6.1 0 6 8.3 5 8.3 7.6 0 1.2-1 1.6-2.5 1.6-2.2 0-5-.9-7-2.1v4.7c2.2 1 4.4 1.4 7 1.4 4.5 0 7.6-2.2 7.6-6.1-.1-6.4-8.8-5.3-8.8-7.5z" fill="white" />
                </svg>
              )}
              Mit Stripe zahlen
            </button>

            {/* PayPal */}
            <button
              type="button"
              onClick={() => void handlePayPalCheckout()}
              disabled={!!checkoutLoading}
              className="flex flex-1 items-center justify-center gap-2 rounded-md bg-[#FFC439] px-5 py-3 text-sm font-semibold text-[#003087] hover:bg-[#f0b429] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {checkoutLoading === "paypal" ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <svg width="15" height="15" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                  <path d="M25.3 9.1C24.5 7.8 23 7 20.4 7H12.8c-.6 0-1.1.4-1.2 1L8.9 22.5c-.1.5.3 1 .8 1h4l1-6.3v.2c.1-.6.6-1 1.2-1h2.5c4.9 0 8.7-2 9.8-7.7 0-.1 0-.2.1-.3-.3-.2-.7-.3-1-.3z" fill="#003087" />
                  <path d="M26.4 9.4c-.1.1-.1.2-.1.3-1.1 5.7-4.9 7.7-9.8 7.7h-2.5c-.6 0-1.1.4-1.2 1l-1.3 8.4c-.1.4.2.8.7.8H16c.5 0 1-.4 1.1-.9l.9-5.5c.1-.5.6-.9 1.1-.9h.7c4.3 0 7.6-1.7 8.6-6.7.4-2-.1-3.7-1.3-4.7-.2-.1-.5-.2-.7-.2z" fill="#009cde" />
                </svg>
              )}
              Mit PayPal zahlen
            </button>
          </div>

          <p className="mt-3 text-xs text-warm-dark/40 text-center">
            Keine Mindestlaufzeit · Jederzeit kündbar
          </p>
        </div>
      )}

      </div>{/* end plan grid */}

      {/* Invoice history */}
      {(data?.invoices?.length ?? 0) > 0 && (
        <div className={sectionCls}>
          <div className="flex items-center gap-2 mb-4">
            <FileText size={16} className="text-accent" />
            <h2 className="font-semibold text-warm-dark">Rechnungshistorie</h2>
          </div>

          <div className="overflow-x-auto -mx-2">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-warm-dark/8">
                  <th className="pb-2 px-2 text-left text-xs font-semibold uppercase tracking-[0.1em] text-warm-dark/40">Datum</th>
                  <th className="pb-2 px-2 text-left text-xs font-semibold uppercase tracking-[0.1em] text-warm-dark/40">Zeitraum</th>
                  <th className="pb-2 px-2 text-right text-xs font-semibold uppercase tracking-[0.1em] text-warm-dark/40">Betrag</th>
                  <th className="pb-2 px-2 text-right text-xs font-semibold uppercase tracking-[0.1em] text-warm-dark/40">Rechnung</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-warm-dark/6">
                {(data?.invoices ?? []).map((inv: Invoice) => (
                  <tr key={inv.id}>
                    <td className="py-3 px-2 text-warm-dark/70">{formatDate(inv.created_at)}</td>
                    <td className="py-3 px-2 text-warm-dark/50 text-xs">
                      {inv.period_start && inv.period_end
                        ? `${formatDate(inv.period_start)} – ${formatDate(inv.period_end)}`
                        : "—"}
                    </td>
                    <td className="py-3 px-2 text-right font-medium text-warm-dark">
                      {formatCents(inv.amount_cents, inv.currency)}
                    </td>
                    <td className="py-3 px-2 text-right">
                      {inv.invoice_pdf_url ? (
                        <a
                          href={inv.invoice_pdf_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-accent hover:underline text-xs"
                        >
                          PDF <ExternalLink size={11} />
                        </a>
                      ) : inv.invoice_url ? (
                        <a
                          href={inv.invoice_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-accent hover:underline text-xs"
                        >
                          Ansehen <ExternalLink size={11} />
                        </a>
                      ) : (
                        <span className="text-warm-dark/30 text-xs">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}

