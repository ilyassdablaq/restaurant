// Local gateway for the self-hosted Supabase stack.
// Proxies the core API to the local Supabase backend and serves selected
// edge functions directly so the app can run without cloud-hosted functions.

// deno-lint-ignore no-import-prefix
import { createClient } from "npm:@supabase/supabase-js@2";

const GATEWAY_PORT = Number(Deno.env.get("GATEWAY_PORT") ?? "8001");
const INTERNAL_URL = Deno.env.get("SUPABASE_INTERNAL_URL") ?? "http://localhost:8000";
const SERVICE_ROLE_KEY = Deno.env.get("SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ALLOWED_ORIGIN = Deno.env.get("ALLOWED_ORIGIN") ?? "";

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,253}\.[^\s@]{2,}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,78}[a-z0-9]$|^[a-z0-9]$/;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 3;
const VALID_TIMES = new Set(["12:00", "12:30", "13:00", "13:30", "14:00", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00", "21:30"]);
const VALID_GUESTS = new Set(["1", "2", "3", "4", "5", "6", "7", "8", "more"]);

function corsHeaders(origin: string | null): Record<string, string> {
  const allowed = ALLOWED_ORIGIN.split(",").map((value) => value.trim()).filter(Boolean);
  const selected = allowed.length === 0 || (origin !== null && allowed.includes(origin))
    ? (origin ?? "*")
    : allowed[0];

  return {
    "Access-Control-Allow-Origin": selected,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Vary": "Origin",
  };
}

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });
}

function upstreamUrl(requestUrl: URL): URL {
  const upstream = new URL(INTERNAL_URL);
  upstream.pathname = requestUrl.pathname;
  upstream.search = requestUrl.search;
  return upstream;
}

async function proxyToBackend(req: Request, cors: Record<string, string>): Promise<Response> {
  const requestUrl = new URL(req.url);
  const target = upstreamUrl(requestUrl);
  const headers = new Headers(req.headers);
  headers.delete("host");
  headers.delete("content-length");

  const init: RequestInit = {
    method: req.method,
    headers,
    redirect: "manual",
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = req.body;
  }

  const response = await fetch(target, init);
  const responseHeaders = new Headers(response.headers);
  Object.entries(cors).forEach(([key, value]) => responseHeaders.set(key, value));

  return new Response(response.body, {
    status: response.status,
    headers: responseHeaders,
  });
}

function createSupabaseAdmin() {
  if (!SERVICE_ROLE_KEY) {
    throw new Error("SERVICE_ROLE_KEY not configured");
  }

  return createClient(INTERNAL_URL, SERVICE_ROLE_KEY);
}

async function handleRegisterRestaurant(req: Request, cors: Record<string, string>): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: cors });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405, cors);
  }

  if (!SERVICE_ROLE_KEY) {
    return jsonResponse({ error: "Server misconfiguration" }, 500, cors);
  }

  const supabaseAdmin = createSupabaseAdmin();

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON" }, 400, cors);
  }

  const { email, password, restaurantName, slug, consentVersion } = body;

  if (typeof email !== "string" || !EMAIL_RE.test(email.trim())) {
    return jsonResponse({ error: "valid_email_required" }, 422, cors);
  }

  if (typeof password !== "string" || password.length < 8) {
    return jsonResponse({ error: "valid_password_required" }, 422, cors);
  }

  if (
    typeof restaurantName !== "string" ||
    restaurantName.trim().length < 2 ||
    restaurantName.trim().length > 100
  ) {
    return jsonResponse({ error: "valid_restaurant_name_required" }, 422, cors);
  }

  if (typeof slug !== "string" || slug.trim().length < 1) {
    return jsonResponse({ error: "valid_slug_required" }, 422, cors);
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanName = restaurantName.trim();
  const cleanSlug = slug.trim().toLowerCase().replace(/\s+/g, "-");

  if (!SLUG_RE.test(cleanSlug)) {
    return jsonResponse({ error: "invalid_slug_format" }, 422, cors);
  }

  const { data: existingRest } = await supabaseAdmin
    .from("restaurants")
    .select("id")
    .eq("slug", cleanSlug)
    .maybeSingle();

  if (existingRest) {
    return jsonResponse({ error: "slug_taken" }, 409, cors);
  }

  const { data: listData } = await supabaseAdmin.auth.admin.listUsers();
  const existingUser = listData?.users.find((user) => user.email === cleanEmail);
  if (existingUser) {
    return jsonResponse({ error: "email_taken" }, 409, cors);
  }

  const { data: userData, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email: cleanEmail,
    password,
    email_confirm: false,
  });

  if (createError || !userData?.user) {
    return jsonResponse({ error: createError?.message ?? "create_user_failed" }, 500, cors);
  }

  const { data: restaurant, error: restError } = await supabaseAdmin
    .from("restaurants")
    .insert([{ slug: cleanSlug, name: cleanName, owner_user_id: userData.user.id, active: true }])
    .select()
    .single();

  if (restError) {
    await supabaseAdmin.auth.admin.deleteUser(userData.user.id);
    return jsonResponse({ error: restError.message }, 500, cors);
  }

  const version = typeof consentVersion === "string" ? consentVersion : "2026-05-01";
  const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const userAgent = req.headers.get("user-agent") ?? null;

  await supabaseAdmin.from("consent_log").insert([{ 
    user_id: userData.user.id,
    consent_type: "registration_agb_privacy",
    version,
    ip_address: clientIp,
    user_agent: userAgent,
  }]);

  return jsonResponse({ success: true, restaurant }, 201, cors);
}

async function handleReserve(req: Request, cors: Record<string, string>): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: cors });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405, cors);
  }

  if (!SERVICE_ROLE_KEY) {
    return jsonResponse({ error: "Server misconfiguration" }, 500, cors);
  }

  const supabase = createSupabaseAdmin();

  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown";

  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
  const { count, error: countError } = await supabase
    .from("reservation_rate_log")
    .select("*", { count: "exact", head: true })
    .eq("ip", clientIp)
    .gte("created_at", windowStart);

  if (countError) {
    console.error("Rate limit check failed:", countError.message);
  } else if ((count ?? 0) >= RATE_LIMIT_MAX) {
    return jsonResponse(
      { error: "Zu viele Reservierungen. Bitte warten Sie eine Stunde." },
      429,
      { ...cors, "Retry-After": "3600" },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Ungültiges JSON" }, 400, cors);
  }

  const { name, email, date, time, guests, notes, restaurantId } = body;

  if (typeof restaurantId !== "string" || restaurantId.trim().length === 0) {
    return jsonResponse({ error: "restaurant_required" }, 422, cors);
  }

  const { data: restaurant, error: restError } = await supabase
    .from("restaurants")
    .select("id")
    .eq("id", restaurantId.trim())
    .eq("active", true)
    .maybeSingle();

  if (restError || !restaurant) {
    return jsonResponse({ error: "restaurant_not_found" }, 404, cors);
  }

  if (
    typeof name !== "string" || name.trim().length < 2 || name.length > 100 ||
    typeof email !== "string" || !EMAIL_RE.test(email.trim()) ||
    typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    typeof time !== "string" || !VALID_TIMES.has(time) ||
    (typeof guests !== "string" && typeof guests !== "number") ||
    !VALID_GUESTS.has(String(guests))
  ) {
    return jsonResponse({ error: "Ungültige Eingaben" }, 422, cors);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (new Date(date) < today) {
    return jsonResponse({ error: "Datum in der Vergangenheit" }, 422, cors);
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
      return jsonResponse({ error: "Speicherfehler" }, 500, cors);
    }
  }

  if (!countError) {
    await supabase.from("reservation_rate_log").insert([{ ip: clientIp }]);
    await supabase
      .from("reservation_rate_log")
      .delete()
      .lt("created_at", new Date(Date.now() - 2 * RATE_LIMIT_WINDOW_MS).toISOString());
  }

  return jsonResponse({ success: true }, 201, cors);
}

Deno.serve({ port: GATEWAY_PORT }, async (req: Request) => {
  const requestUrl = new URL(req.url);
  const cors = corsHeaders(req.headers.get("origin"));

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: cors });
  }

  if (requestUrl.pathname === "/functions/v1/register-restaurant") {
    return handleRegisterRestaurant(req, cors);
  }

  if (requestUrl.pathname === "/functions/v1/reserve") {
    return handleReserve(req, cors);
  }

  return proxyToBackend(req, cors);
});
