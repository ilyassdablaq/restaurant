import { createClient } from "@supabase/supabase-js";

const LEXOFFICE_API = "https://api.lexoffice.io/v1";

function buildCorsHeaders(origin: string | null): Record<string, string> {
  const allowed = (Deno.env.get("ALLOWED_ORIGIN") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const isLocalhost = origin !== null && /^https?:\/\/localhost(:\d+)?$/.test(origin);
  const o =
    allowed.length === 0 || isLocalhost || (origin !== null && allowed.includes(origin))
      ? (origin ?? "*")
      : allowed[0];
  return {
    "Access-Control-Allow-Origin": o,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Vary": "Origin",
  };
}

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
  // Net = gross / 1.19 (German standard VAT 19 %)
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

Deno.serve(async (req: Request) => {
  const cors = buildCorsHeaders(req.headers.get("origin"));

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: cors });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  const lexofficeKey = Deno.env.get("LEXOFFICE_API_KEY");
  if (!lexofficeKey) {
    return new Response(
      JSON.stringify({
        error: "LEXOFFICE_API_KEY not configured",
        hint: "Lexoffice → Einstellungen → API-Schnittstelle → API-Schlüssel erstellen, dann in .env eintragen",
      }),
      { status: 503, headers: { ...cors, "Content-Type": "application/json" } },
    );
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: "Server misconfiguration" }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  // Verify caller is a super admin
  const userClient = createClient(supabaseUrl, anonKey);
  const { data: { user }, error: userError } = await userClient.auth.getUser(
    authHeader.replace("Bearer ", ""),
  );
  if (userError || !user) {
    return new Response(JSON.stringify({ error: "Invalid token" }), {
      status: 401,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  const admin = createClient(supabaseUrl, serviceRoleKey);

  const { data: saRow } = await admin
    .from("super_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!saRow) {
    return new Response(JSON.stringify({ error: "Forbidden — Super-Admin only" }), {
      status: 403,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  // Fetch ALL paid invoices across the platform not yet pushed to Lexoffice
  const { data: invoices, error: invError } = await admin
    .from("invoices")
    .select(`
      id, provider, provider_invoice_id, amount_cents, currency,
      period_start, period_end, created_at,
      restaurants ( name )
    `)
    .eq("status", "paid")
    .is("lexoffice_voucher_id", null)
    .order("created_at", { ascending: true });

  if (invError) {
    console.error("Failed to fetch invoices:", invError);
    return new Response(JSON.stringify({ error: "Failed to fetch invoices" }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  if (!invoices || invoices.length === 0) {
    return new Response(
      JSON.stringify({ synced: 0, message: "Alle Rechnungen sind bereits in Lexoffice." }),
      { status: 200, headers: { ...cors, "Content-Type": "application/json" } },
    );
  }

  const synced: string[] = [];
  const errors: { id: string; error: string }[] = [];

  for (const invoice of invoices) {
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
        console.error(`Lexoffice error for invoice ${invoice.id}: ${lexRes.status} ${body}`);
        errors.push({ id: invoice.id, error: `HTTP ${lexRes.status}: ${body.slice(0, 200)}` });
        continue;
      }

      const lexData = await lexRes.json() as { id: string };

      const { error: updateErr } = await admin
        .from("invoices")
        .update({ lexoffice_voucher_id: lexData.id })
        .eq("id", invoice.id);

      if (updateErr) {
        console.error(`Failed to update invoice ${invoice.id}:`, updateErr);
        errors.push({ id: invoice.id, error: "DB update failed after Lexoffice push" });
      } else {
        synced.push(invoice.id);
      }
    } catch (err) {
      console.error(`Unexpected error for invoice ${invoice.id}:`, err);
      errors.push({ id: invoice.id, error: String(err) });
    }
  }

  return new Response(
    JSON.stringify({ synced: synced.length, errors }),
    { status: 200, headers: { ...cors, "Content-Type": "application/json" } },
  );
});
