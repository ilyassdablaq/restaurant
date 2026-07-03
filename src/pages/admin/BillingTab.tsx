/* eslint-disable react-refresh/only-export-components */
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle, XCircle, Loader2, ExternalLink, AlertTriangle,
  RefreshCw, Sparkles, Download, ArrowRight, Check,
} from "lucide-react";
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

export const STATUS_CLS: Record<string, string> = {
  active:     "bg-green-100 text-green-700",
  trialing:   "bg-blue-100 text-blue-700",
  past_due:   "bg-amber-100 text-amber-700",
  canceled:   "bg-red-100 text-red-700",
  incomplete: "bg-gray-100 text-gray-600",
  pending:    "bg-gray-100 text-gray-600",
};

const STATUS_DOT: Record<string, string> = {
  active:     "bg-emerald-500",
  trialing:   "bg-blue-500",
  past_due:   "bg-amber-500",
  canceled:   "bg-red-500",
  incomplete: "bg-gray-400",
  pending:    "bg-gray-400",
};

function StatusPill({ status }: { status: string }) {
  const { t } = useTranslation();
  const label = t(`admin.billing_status_${status}` as never, { defaultValue: status });
  const dot = STATUS_DOT[status] ?? "bg-gray-400";
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-warm-dark/5 px-2.5 py-1 text-xs font-medium text-warm-dark/80">
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label as string}
    </span>
  );
}

function ProviderLogo({ provider }: { provider: "stripe" | "paypal" }) {
  if (provider === "stripe") {
    return (
      <span className="inline-flex items-center gap-1.5 text-warm-dark/70">
        <svg width="14" height="14" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect width="32" height="32" rx="6" fill="#635BFF" />
          <path d="M13.3 12.7c0-1 .9-1.4 2.3-1.4 2 0 4.6.7 6.4 1.8V8.4C20.1 7.5 18.1 7 16 7c-4.4 0-7.3 2.3-7.3 6.1 0 6 8.3 5 8.3 7.6 0 1.2-1 1.6-2.5 1.6-2.2 0-5-.9-7-2.1v4.7c2.2 1 4.4 1.4 7 1.4 4.5 0 7.6-2.2 7.6-6.1-.1-6.4-8.8-5.3-8.8-7.5z" fill="white" />
        </svg>
        <span className="text-xs font-medium">Stripe</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-warm-dark/70">
      <svg width="14" height="14" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect width="32" height="32" rx="6" fill="#FFC439" />
        <path d="M22.7 11.6c-.6-1-1.8-1.6-3.6-1.6h-4.6c-.4 0-.7.3-.8.6L11.9 19c0 .3.2.6.5.6h2.4l.6-3.9v.2c0-.4.4-.6.7-.6h1.5c2.9 0 5.2-1.2 5.9-4.6V11c-.2-.2-.5-.3-.8-.4z" fill="#003087" />
      </svg>
      <span className="text-xs font-medium">PayPal</span>
    </span>
  );
}

// ── Feature lists used by the plan-comparison cards ──
// Feature labels are translated at render time via t()
const FREE_FEATURE_KEYS = [
  { key: "billing_free_feat_1", on: true },
  { key: "billing_free_feat_2", on: true },
  { key: "billing_free_feat_3", on: true },
  { key: "billing_free_feat_4", on: false },
  { key: "billing_free_feat_5", on: false },
];
const PRO_FEATURE_KEYS = [
  { key: "billing_pro_feat_1", on: true },
  { key: "billing_pro_feat_2", on: true },
  { key: "billing_pro_feat_3", on: true },
  { key: "billing_pro_feat_4", on: true },
];

export function BillingTab({ restaurantId }: { restaurantId?: string | null }) {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { data, isLoading, error, refetch } = useSubscription(restaurantId);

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
          const cached = queryClient.getQueryData<{ plan?: string }>(["subscription", restaurantId ?? null]);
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
      const { data: result, error: fnErr } = await supabase.functions.invoke("create-checkout-session", {
        body: restaurantId ? { restaurant_id: restaurantId } : {},
      });
      if (fnErr || !result?.url) {
        setActionError(t("admin.billing_checkout_error"));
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
        setActionError(t("admin.billing_not_logged_in"));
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
        body: JSON.stringify(restaurantId ? { restaurant_id: restaurantId } : {}),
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
      const { data: result, error: fnErr } = await supabase.functions.invoke("billing-portal", {
        body: restaurantId ? { restaurant_id: restaurantId } : {},
      });
      if (fnErr || !result?.url) {
        setActionError(t("admin.billing_portal_error"));
        return;
      }
      window.location.href = result.url;
    } finally {
      setPortalLoading(false);
    }
  };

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
        <p className="text-sm font-medium text-red-700">{t("admin.billing_load_error")}</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-3 flex items-center gap-1.5 text-sm text-red-600 hover:underline"
        >
          <RefreshCw size={13} /> {t("admin.billing_retry")}
        </button>
      </div>
    );
  }

  const isPro = data?.plan === "pro";
  const sub = data?.subscription;
  const isSubActive = sub?.status === "active" || sub?.status === "trialing";
  const invoices = data?.invoices ?? [];

  const cardCls = "rounded-2xl border border-warm-dark/10 bg-white shadow-sm";

  return (
    <div className="space-y-6 max-w-5xl">

      {/* ─── Action banners ────────────────────────────────── */}
      {(billingSuccess || paypalVerified) && (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <CheckCircle size={18} className="mt-0.5 shrink-0 text-emerald-600" />
          <div>
            <p className="text-sm font-semibold text-emerald-900">{t("admin.billing_success_title")}</p>
            <p className="text-sm text-emerald-800/80">{t("admin.billing_success_desc")}</p>
          </div>
        </div>
      )}
      {billingCanceled && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <XCircle size={18} className="mt-0.5 shrink-0 text-amber-600" />
          <p className="text-sm text-amber-900">{t("admin.billing_canceled_desc")}</p>
        </div>
      )}
      {verifyingPayPal && (
        <div className="flex items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4">
          <Loader2 size={16} className="animate-spin text-blue-600" />
          <p className="text-sm text-blue-900">{t("admin.billing_verifying_paypal")}</p>
        </div>
      )}

      {/* ─── Hero: Aktueller Plan ─────────────────────────── */}
      <section className={`${cardCls} overflow-hidden`}>
        <div className="p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5">
            {/* Left: plan name + meta */}
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-[0.14em] font-semibold text-warm-dark/40 mb-2">
                {t("admin.billing_current_plan")}
              </p>
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="font-serif text-3xl font-bold text-warm-dark leading-none">
                  {isPro ? "Pro" : "Free"}
                </h2>
                {isPro && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                    <Sparkles size={11} /> Pro
                  </span>
                )}
                {sub && <StatusPill status={sub.status} />}
              </div>
              <p className="mt-2 text-sm text-warm-dark/55 max-w-md leading-relaxed">
                {isPro ? t("admin.billing_pro_active") : t("admin.billing_free_active")}
              </p>
            </div>

            {/* Right: price */}
            <div className="shrink-0 text-left sm:text-right">
              <p className="text-3xl font-bold text-warm-dark leading-none tabular-nums">
                {isPro ? `€${PRO_PRICE_EUR}` : "€0"}
                <span className="ml-1 text-sm font-normal text-warm-dark/45">{t("admin.billing_month")}</span>
              </p>
              {sub?.current_period_end && (
                <p className="mt-2 text-xs text-warm-dark/55">
                  {sub.cancel_at_period_end ? t("admin.billing_ends_at") : t("admin.billing_renews_at")}{" "}
                  <span className="font-medium text-warm-dark/80">{formatDate(sub.current_period_end)}</span>
                </p>
              )}
            </div>
          </div>

          {/* Cancellation warning */}
          {sub?.cancel_at_period_end && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5">
              <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600" />
              <p className="text-xs text-amber-900 leading-relaxed">
                {t("admin.billing_cancel_warning", { date: formatDate(sub.current_period_end) })}
              </p>
            </div>
          )}

          {/* Free state: prominent upgrade CTA in hero */}
          {!isPro && (
            <a
              href="#plans"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById("plans")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-warm-dark px-5 py-2.5 text-sm font-medium text-warm-cream hover:bg-warm-dark/85 transition-colors"
            >
              {t("admin.billing_compare_plans")}
              <ArrowRight size={14} />
            </a>
          )}
        </div>

        {/* Footer: subscription details + manage actions (Pro only) */}
        {isPro && sub && (
          <div className="border-t border-warm-dark/8 bg-warm-cream/30 px-6 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs text-warm-dark/60">
              <span>{t("admin.billing_payment_via")}</span>
              <ProviderLogo provider={sub.provider} />
            </div>
            {isSubActive && (
              <div className="flex items-center gap-2 flex-wrap">
                {sub.provider === "stripe" && (
                  <button
                    type="button"
                    onClick={() => void handleManageStripe()}
                    disabled={portalLoading}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-warm-dark/15 bg-white px-3.5 py-2 text-xs font-medium text-warm-dark hover:bg-warm-dark/5 transition-colors disabled:opacity-50"
                  >
                    {portalLoading ? <Loader2 size={12} className="animate-spin" /> : <ExternalLink size={12} />}
                    {t("admin.billing_manage")}
                  </button>
                )}
                <a
                  href="mailto:support@restaurantos.app?subject=Abo k%C3%BCndigen"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-warm-dark/15 bg-white px-3.5 py-2 text-xs font-medium text-warm-dark/70 hover:text-red-700 hover:border-red-200 hover:bg-red-50 transition-colors"
                >
                  {t("admin.billing_cancel")}
                </a>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ─── Plan comparison (Free only) ─────────────────── */}
      {!isPro && (
        <section id="plans" className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-sm font-semibold text-warm-dark/80">{t("admin.billing_available_plans")}</h3>
            <p className="text-xs text-warm-dark/45">{t("admin.billing_no_min_term")}</p>
          </div>

          {actionError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {actionError}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">

            {/* Free card — current */}
            <div className={`${cardCls} p-6 flex flex-col`}>
              <div className="flex items-center justify-between gap-3 mb-1">
                <h4 className="text-base font-semibold text-warm-dark">Free</h4>
                <span className="inline-flex items-center gap-1 rounded-full border border-warm-dark/15 bg-warm-dark/5 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-warm-dark/60">
                  {t("admin.billing_current_plan")}
                </span>
              </div>
              <p className="mt-2 text-3xl font-bold text-warm-dark tabular-nums">
                €0<span className="ml-1 text-sm font-normal text-warm-dark/45">/ Monat</span>
              </p>
              <p className="mt-1.5 text-xs text-warm-dark/55">{t("admin.billing_free_desc")}</p>
              <ul className="my-6 space-y-2.5 flex-1">
                {FREE_FEATURE_KEYS.map((f) => (
                  <li key={f.key} className="flex items-start gap-2 text-sm">
                    {f.on ? (
                      <Check size={15} className="mt-0.5 shrink-0 text-emerald-600" strokeWidth={2.5} />
                    ) : (
                      <span className="mt-0.5 shrink-0 inline-block h-[15px] w-[15px] text-center">
                        <span className="inline-block h-[1.5px] w-[10px] bg-warm-dark/30 mt-[6px] rounded-full" />
                      </span>
                    )}
                    <span className={f.on ? "text-warm-dark/80" : "text-warm-dark/35 line-through"}>
                      {t(`admin.${f.key}`)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Pro card — upgrade */}
            <div className={`${cardCls} relative p-6 flex flex-col ring-1 ring-accent/30`}>
              <span className="absolute -top-2.5 right-5 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-amber-800 shadow-sm">
                <Sparkles size={10} /> {t("admin.billing_recommended")}
              </span>
              <div className="flex items-center gap-2 mb-1">
                <h4 className="text-base font-semibold text-warm-dark">Pro</h4>
              </div>
              <p className="mt-2 text-3xl font-bold text-warm-dark tabular-nums">
                €{PRO_PRICE_EUR}<span className="ml-1 text-sm font-normal text-warm-dark/45">/ Monat</span>
              </p>
              <p className="mt-1.5 text-xs text-warm-dark/55">{t("admin.billing_pro_desc")}</p>
              <ul className="my-6 space-y-2.5 flex-1">
                {PRO_FEATURE_KEYS.map((f) => (
                  <li key={f.key} className="flex items-start gap-2 text-sm">
                    <Check size={15} className="mt-0.5 shrink-0 text-emerald-600" strokeWidth={2.5} />
                    <span className="text-warm-dark/80">{t(`admin.${f.key}`)}</span>
                  </li>
                ))}
              </ul>

              <div className="space-y-2 mt-auto">
                <button
                  type="button"
                  onClick={() => void handleStripeCheckout()}
                  disabled={!!checkoutLoading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5249ff] transition-colors disabled:opacity-60"
                >
                  {checkoutLoading === "stripe"
                    ? <Loader2 size={14} className="animate-spin" />
                    : <span aria-hidden="true">→</span>}
                  {t("admin.billing_upgrade_stripe")}
                </button>
                {/* SEPA hint shown below Stripe button */}
                <p className="flex items-center justify-center gap-1.5 text-[11px] text-warm-dark/45">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>
                  {t("admin.billing_sepa_hint")}
                </p>
                <button
                  type="button"
                  onClick={() => void handlePayPalCheckout()}
                  disabled={!!checkoutLoading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-warm-dark/15 bg-white px-5 py-2.5 text-sm font-semibold text-warm-dark hover:bg-warm-dark/5 transition-colors disabled:opacity-60"
                >
                  {checkoutLoading === "paypal" ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                      <path d="M25.3 9.1C24.5 7.8 23 7 20.4 7H12.8c-.6 0-1.1.4-1.2 1L8.9 22.5c-.1.5.3 1 .8 1h4l1-6.3v.2c.1-.6.6-1 1.2-1h2.5c4.9 0 8.7-2 9.8-7.7 0-.1 0-.2.1-.3-.3-.2-.7-.3-1-.3z" fill="#003087" />
                      <path d="M26.4 9.4c-.1.1-.1.2-.1.3-1.1 5.7-4.9 7.7-9.8 7.7h-2.5c-.6 0-1.1.4-1.2 1l-1.3 8.4c-.1.4.2.8.7.8H16c.5 0 1-.4 1.1-.9l.9-5.5c.1-.5.6-.9 1.1-.9h.7c4.3 0 7.6-1.7 8.6-6.7.4-2-.1-3.7-1.3-4.7-.2-.1-.5-.2-.7-.2z" fill="#009cde" />
                    </svg>
                  )}
                  {t("admin.billing_upgrade_paypal")}
                </button>
              </div>
            </div>

          </div>
        </section>
      )}

      {/* ─── Invoices ───────────────────────────────────── */}
      <section className={cardCls}>
        <header className="flex items-center justify-between px-6 sm:px-8 py-4 border-b border-warm-dark/8">
          <h3 className="text-sm font-semibold text-warm-dark">{t("admin.billing_invoices")}</h3>
          {invoices.length > 0 && (
            <span className="text-xs text-warm-dark/45">{t("admin.billing_invoices_count", { count: invoices.length })}</span>
          )}
        </header>

        {invoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <Download size={28} className="text-warm-dark/20" />
            <p className="text-sm font-medium text-warm-dark/50">{t("admin.billing_no_invoices")}</p>
            <p className="text-xs text-warm-dark/35">{t("admin.billing_no_invoices_desc")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left">
                  <th className="px-6 sm:px-8 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-warm-dark/40">{t("admin.billing_col_date")}</th>
                  <th className="px-3 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-warm-dark/40 hidden sm:table-cell">{t("admin.billing_col_period")}</th>
                  <th className="px-3 py-3 text-right text-[10px] font-semibold uppercase tracking-[0.12em] text-warm-dark/40">{t("admin.billing_col_amount")}</th>
                  <th className="px-6 sm:px-8 py-3 text-right text-[10px] font-semibold uppercase tracking-[0.12em] text-warm-dark/40">{t("admin.billing_col_receipt")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-warm-dark/6">
                {invoices.map((inv: Invoice) => {
                  const downloadHref = inv.invoice_pdf_url ?? inv.invoice_url ?? null;
                  return (
                    <tr key={inv.id} className="hover:bg-warm-cream/30 transition-colors">
                      <td className="px-6 sm:px-8 py-4 text-warm-dark/80 whitespace-nowrap">{formatDate(inv.created_at)}</td>
                      <td className="px-3 py-4 text-warm-dark/50 text-xs hidden sm:table-cell whitespace-nowrap">
                        {inv.period_start && inv.period_end
                          ? `${formatDate(inv.period_start)} – ${formatDate(inv.period_end)}`
                          : "—"}
                      </td>
                      <td className="px-3 py-4 text-right font-medium text-warm-dark tabular-nums whitespace-nowrap">
                        {formatCents(inv.amount_cents, inv.currency)}
                      </td>
                      <td className="px-6 sm:px-8 py-4 text-right">
                        {downloadHref ? (
                          <a
                            href={downloadHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Rechnung vom ${formatDate(inv.created_at)} herunterladen`}
                            className="inline-flex items-center gap-1.5 rounded-md border border-warm-dark/12 bg-white px-2.5 py-1.5 text-xs font-medium text-warm-dark hover:bg-warm-dark/5 transition-colors"
                          >
                            <Download size={12} />
                            PDF
                          </a>
                        ) : (
                          <span className="text-warm-dark/30 text-xs">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

    </div>
  );
}
