import { createClient } from "@supabase/supabase-js";
import { syncInvoiceToLexoffice } from "../_shared/lexoffice.ts";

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

  let synced = 0;
  const errors: { id: string; error: string }[] = [];

  for (const invoice of invoices) {
    try {
      const before = (await admin.from("invoices").select("lexoffice_voucher_id").eq("id", invoice.id).maybeSingle()).data;
      await syncInvoiceToLexoffice(admin, invoice.id);
      const after = (await admin.from("invoices").select("lexoffice_voucher_id").eq("id", invoice.id).maybeSingle()).data;
      if (after?.lexoffice_voucher_id && !before?.lexoffice_voucher_id) {
        synced++;
      } else if (!after?.lexoffice_voucher_id) {
        errors.push({ id: invoice.id, error: "Lexoffice sync failed — see function logs" });
      }
    } catch (err) {
      errors.push({ id: invoice.id, error: String(err) });
    }
  }

  return new Response(
    JSON.stringify({ synced, errors }),
    { status: 200, headers: { ...cors, "Content-Type": "application/json" } },
  );
});
