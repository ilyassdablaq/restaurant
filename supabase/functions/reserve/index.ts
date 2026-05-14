// deno-lint-ignore no-import-prefix
import { createClient } from "npm:@supabase/supabase-js@2";

const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 3;

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,253}\.[^\s@]{2,}$/;
const VALID_TIMES = new Set(["12:00","12:30","13:00","13:30","14:00","18:00","18:30","19:00","19:30","20:00","20:30","21:00","21:30"]);
const VALID_GUESTS = new Set(["1","2","3","4","5","6","7","8","more"]);

function buildCorsHeaders(origin: string | null): Record<string, string> {
  const allowed = (Deno.env.get("ALLOWED_ORIGIN") ?? "").split(",").map(s => s.trim()).filter(Boolean);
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

  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown";

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  // Rate-Limit prüfen
  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
  const { count, error: countError } = await supabase
    .from("reservation_rate_log")
    .select("*", { count: "exact", head: true })
    .eq("ip", clientIp)
    .gte("created_at", windowStart);

  if (countError) {
    console.error("Rate limit check failed:", countError.message);
  } else if ((count ?? 0) >= RATE_LIMIT_MAX) {
    return new Response(
      JSON.stringify({ error: "Zu viele Reservierungen. Bitte warten Sie eine Stunde." }),
      {
        status: 429,
        headers: { ...cors, "Content-Type": "application/json", "Retry-After": "3600" },
      },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Ungültiges JSON" }), {
      status: 400,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  const { name, email, date, time, guests, notes, restaurantId } = body;

  // Restaurant validieren (Pflichtfeld)
  if (typeof restaurantId !== "string" || restaurantId.trim().length === 0) {
    return new Response(JSON.stringify({ error: "restaurant_required" }), {
      status: 422,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  const { data: restaurant, error: restError } = await supabase
    .from("restaurants")
    .select("id")
    .eq("id", restaurantId.trim())
    .eq("active", true)
    .maybeSingle();

  if (restError || !restaurant) {
    return new Response(JSON.stringify({ error: "restaurant_not_found" }), {
      status: 404,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  // Eingaben validieren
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
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  // Datum nicht in der Vergangenheit
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (new Date(date) < today) {
    return new Response(JSON.stringify({ error: "Datum in der Vergangenheit" }), {
      status: 422,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  const payload = {
    name: String(name).trim().slice(0, 100),
    email: String(email).trim().toLowerCase().slice(0, 200),
    date: String(date),
    time: String(time),
    guests: String(guests),
    notes: notes ? String(notes).slice(0, 500) : null,
    restaurant_id: restaurant.id,
  };

  const { error: insertError } = await supabase.from("Reservierung").insert([payload]);
  if (insertError) {
    const { error: retryError } = await supabase.from("reservierung").insert([payload]);
    if (retryError) {
      return new Response(JSON.stringify({ error: "Speicherfehler" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }
  }

  // Rate-Limit-Log eintragen + IP-Einträge älter als 2h löschen (DSGVO)
  if (!countError) {
    await supabase.from("reservation_rate_log").insert([{ ip: clientIp }]);
    await supabase
      .from("reservation_rate_log")
      .delete()
      .lt("created_at", new Date(Date.now() - 2 * RATE_LIMIT_WINDOW_MS).toISOString());
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 201,
    headers: { ...cors, "Content-Type": "application/json" },
  });
});
