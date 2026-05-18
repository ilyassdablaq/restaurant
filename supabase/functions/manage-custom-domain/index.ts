import { createClient } from "npm:@supabase/supabase-js@2";

function buildCorsHeaders(origin: string | null): Record<string, string> {
  const allowed = (Deno.env.get("ALLOWED_ORIGIN") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const isLocalhost = origin !== null && /^https?:\/\/localhost(:\d+)?$/.test(origin);
  const o = allowed.length === 0 || isLocalhost || (origin !== null && allowed.includes(origin))
    ? (origin ?? "*")
    : allowed[0];
  return {
    "Access-Control-Allow-Origin": o,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Vary": "Origin",
  };
}

function json(data: unknown, status: number, cors: Record<string, string>) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

async function verifyDnsTxt(domain: string, token: string): Promise<boolean> {
  try {
    const res = await fetch(
      `https://cloudflare-dns.com/dns-query?name=_rest-os-verify.${domain}&type=TXT`,
      { headers: { Accept: "application/dns-json" } },
    );
    if (!res.ok) return false;
    const data = await res.json();
    const answers: { data?: string }[] = data.Answer ?? [];
    return answers.some((a) => (a.data ?? "").replace(/"/g, "") === `rest-os-verify=${token}`);
  } catch {
    return false;
  }
}

Deno.serve(async (req: Request) => {
  const cors = buildCorsHeaders(req.headers.get("origin"));

  if (req.method === "OPTIONS") return new Response(null, { headers: cors });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Authenticate caller
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Unauthorized" }, 401, cors);

    const anonClient = createClient(supabaseUrl, anonKey);
    const { data: { user }, error: authErr } = await anonClient.auth.getUser(token);
    if (authErr || !user) return json({ error: "Unauthorized" }, 401, cors);

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Resolve restaurant
    const { data: restaurant } = await supabase
      .from("restaurants")
      .select("id, plan")
      .eq("owner_user_id", user.id)
      .eq("active", true)
      .maybeSingle();

    if (!restaurant) return json({ error: "Restaurant not found" }, 404, cors);
    if (restaurant.plan !== "pro") return json({ error: "Pro plan required" }, 403, cors);

    const body = await req.json().catch(() => ({}));
    const { action } = body;

    // VERIFY domain — only action that needs server-side DNS lookup
    if (action === "verify") {
      const { data: record } = await supabase
        .from("custom_domains")
        .select("domain, txt_token")
        .eq("restaurant_id", restaurant.id)
        .maybeSingle();

      if (!record) return json({ error: "No domain registered" }, 404, cors);

      const ok = await verifyDnsTxt(record.domain, record.txt_token);
      if (!ok) return json({ verified: false, message: "TXT record not found yet" }, 200, cors);

      await supabase
        .from("custom_domains")
        .update({ verified: true })
        .eq("restaurant_id", restaurant.id);

      return json({ verified: true }, 200, cors);
    }

    return json({ error: "Unknown action" }, 400, cors);

  } catch (err) {
    console.error("Unhandled error:", err);
    return json({ error: "Internal server error" }, 500, cors);
  }
});
