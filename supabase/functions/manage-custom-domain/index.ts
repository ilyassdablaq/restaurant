import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

function generateToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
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

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  // Authenticate caller
  const authHeader = req.headers.get("authorization");
  if (!authHeader) return json({ error: "Unauthorized" }, 401);

  const { data: { user }, error: authErr } = await supabase.auth.getUser(
    authHeader.replace("Bearer ", ""),
  );
  if (authErr || !user) return json({ error: "Unauthorized" }, 401);

  // Resolve restaurant owned by user
  const { data: restaurant } = await supabase
    .from("restaurants")
    .select("id, plan")
    .eq("owner_user_id", user.id)
    .eq("active", true)
    .maybeSingle();

  if (!restaurant) return json({ error: "Restaurant not found" }, 404);
  if (restaurant.plan !== "pro") return json({ error: "Pro plan required" }, 403);

  const { action, domain: rawDomain } = await req.json().catch(() => ({}));
  const domain = (rawDomain ?? "").toLowerCase().trim().replace(/^https?:\/\//, "").replace(/\/$/, "");

  if (!domain && action !== "get") return json({ error: "Domain required" }, 400);

  // GET current domain
  if (action === "get") {
    const { data } = await supabase
      .from("custom_domains")
      .select("domain, verified, txt_token, created_at")
      .eq("restaurant_id", restaurant.id)
      .maybeSingle();
    return json({ domain: data ?? null });
  }

  // ADD domain
  if (action === "add") {
    const domainRe = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/;
    if (!domainRe.test(domain)) return json({ error: "Invalid domain format" }, 400);

    const token = generateToken();
    const { error } = await supabase
      .from("custom_domains")
      .upsert({ restaurant_id: restaurant.id, domain, verified: false, txt_token: token }, { onConflict: "restaurant_id" });

    if (error) return json({ error: error.message }, 500);
    return json({ ok: true, domain, txt_token: token });
  }

  // VERIFY domain
  if (action === "verify") {
    const { data: record } = await supabase
      .from("custom_domains")
      .select("domain, txt_token")
      .eq("restaurant_id", restaurant.id)
      .maybeSingle();

    if (!record) return json({ error: "No domain registered" }, 404);

    const ok = await verifyDnsTxt(record.domain, record.txt_token);
    if (!ok) return json({ verified: false, message: "TXT record not found yet" });

    await supabase
      .from("custom_domains")
      .update({ verified: true })
      .eq("restaurant_id", restaurant.id);

    return json({ verified: true });
  }

  // REMOVE domain
  if (action === "remove") {
    await supabase
      .from("custom_domains")
      .delete()
      .eq("restaurant_id", restaurant.id);
    return json({ ok: true });
  }

  return json({ error: "Unknown action" }, 400);
});
