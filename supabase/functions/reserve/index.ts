import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 Stunde
const RATE_LIMIT_MAX = 3; // max. 3 Reservierungen pro IP pro Stunde

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,253}\.[^\s@]{2,}$/;
const VALID_TIMES = new Set(["12:00","12:30","13:00","13:30","14:00","18:00","18:30","19:00","19:30","20:00","20:30","21:00","21:30"]);
const VALID_GUESTS = new Set(["1","2","3","4","5","6","7","8","more"]);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown";

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  // Rate-Limit prüfen: Anzahl Einträge in den letzten 60 Minuten von dieser IP
  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();

  const { count, error: countError } = await supabase
    .from("reservation_rate_log")
    .select("*", { count: "exact", head: true })
    .eq("ip", clientIp)
    .gte("created_at", windowStart);

  if (countError) {
    // Wenn die Tabelle nicht existiert, einfach fortfahren (graceful degradation)
    console.error("Rate limit check failed:", countError.message);
  } else if ((count ?? 0) >= RATE_LIMIT_MAX) {
    return new Response(
      JSON.stringify({ error: "Zu viele Reservierungen. Bitte warten Sie eine Stunde." }),
      {
        status: 429,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
          "Retry-After": "3600",
        },
      },
    );
  }

  // Payload validieren
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch (_e) {
    return new Response(JSON.stringify({ error: "Ungültiges JSON" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const { name, email, date, time, guests, notes } = body;

  // Grundlegende Servervalidierung
  if (
    typeof name !== "string" || name.trim().length < 2 || name.length > 100 ||
    typeof email !== "string" || !EMAIL_RE.test(email.trim()) ||
    typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    typeof time !== "string" || !VALID_TIMES.has(time) ||
    (typeof guests !== "string" && typeof guests !== "number") ||
    !VALID_GUESTS.has(String(guests))
  ) {
    return new Response(JSON.stringify({ error: "Ungültige Eingaben" }), {
      status: 422,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Datum nicht in der Vergangenheit
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (new Date(date) < today) {
    return new Response(JSON.stringify({ error: "Datum in der Vergangenheit" }), {
      status: 422,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Reservierung einspeichern
  const payload = {
    name: String(name).trim().slice(0, 100),
    email: String(email).trim().toLowerCase().slice(0, 200),
    date: String(date),
    time: String(time),
    guests: String(guests),
    notes: notes ? String(notes).slice(0, 500) : null,
  };

  const { error: insertError } = await supabase.from("Reservierung").insert([payload]);

  if (insertError) {
    // Fallback auf Kleinschreibung
    const { error: retryError } = await supabase.from("reservierung").insert([payload]);
    if (retryError) {
      return new Response(JSON.stringify({ error: "Speicherfehler" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }

  // Rate-Limit-Log-Eintrag anlegen
  if (!countError) {
    await supabase.from("reservation_rate_log").insert([{ ip: clientIp }]);
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 201,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
