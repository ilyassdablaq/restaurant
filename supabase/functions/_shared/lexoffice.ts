import { createClient } from "@supabase/supabase-js";

const LEXOFFICE_API = "https://api.lexoffice.io/v1";

function fmtPeriod(iso: string): string {
  return new Date(iso).toLocaleDateString("de-DE", { month: "short", year: "numeric" });
}

function buildVoucher(
  invoice: {
    id: string;
    provider: string;
    provider_invoice_id: string | null;
    amount_cents: number;
    currency: string;
    period_start: string | null;
    period_end: string | null;
    created_at: string;
  },
  restaurantName: string,
): object {
  const grossAmount = invoice.amount_cents / 100;
  const netAmount = Math.round((invoice.amount_cents / 1.19) * 100) / 10000;

  const description =
    invoice.period_start && invoice.period_end
      ? `${fmtPeriod(invoice.period_start)} – ${fmtPeriod(invoice.period_end)}`
      : "Monatliches Abonnement";

  const voucherDate = new Date(invoice.created_at).toISOString().replace("Z", "+00:00");

  return {
    type: "salesinvoice",
    voucherDate,
    address: { name: restaurantName },
    lineItems: [
      {
        type: "custom",
        name: "Rest-OS Pro-Abonnement",
        description,
        quantity: 1.0,
        unitName: "Monat",
        unitPrice: {
          currency: invoice.currency.toUpperCase(),
          netAmount,
          taxRatePercentage: 19,
        },
      },
    ],
    taxConditions: { taxType: "net" },
    shippingConditions: { shippingType: "none" },
    remark: `${invoice.provider} Rechnung: ${invoice.provider_invoice_id ?? invoice.id}  |  Brutto: ${grossAmount.toFixed(2)} ${invoice.currency.toUpperCase()}`,
  };
}

/**
 * Syncs a single invoice (by its DB id) to Lexoffice.
 * Silently skips if LEXOFFICE_API_KEY is not configured or already synced.
 */
export async function syncInvoiceToLexoffice(
  admin: ReturnType<typeof createClient>,
  invoiceId: string,
): Promise<void> {
  const lexofficeKey = Deno.env.get("LEXOFFICE_API_KEY");
  if (!lexofficeKey) return;

  const { data: invoice } = await admin
    .from("invoices")
    .select(`
      id, provider, provider_invoice_id, amount_cents, currency,
      period_start, period_end, created_at, lexoffice_voucher_id,
      restaurants ( name )
    `)
    .eq("id", invoiceId)
    .maybeSingle();

  if (!invoice || invoice.lexoffice_voucher_id) return;

  const restaurantName = (invoice.restaurants as { name: string } | null)?.name ?? "Unbekannt";
  const payload = buildVoucher(invoice, restaurantName);

  try {
    const lexRes = await fetch(`${LEXOFFICE_API}/vouchers`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${lexofficeKey}`,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!lexRes.ok) {
      const body = await lexRes.text();
      console.error(`Lexoffice sync failed for invoice ${invoiceId}: HTTP ${lexRes.status} ${body.slice(0, 200)}`);
      return;
    }

    const lexData = await lexRes.json() as { id: string };
    await admin.from("invoices").update({ lexoffice_voucher_id: lexData.id }).eq("id", invoiceId);
    console.log(`Invoice ${invoiceId} synced to Lexoffice as voucher ${lexData.id}`);
  } catch (err) {
    console.error(`Lexoffice sync unexpected error for invoice ${invoiceId}:`, err);
  }
}
