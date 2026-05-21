import { createClient } from "@supabase/supabase-js";

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,253}\.[^\s@]{2,}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,78}[a-z0-9]$|^[a-z0-9]$/;
// At least 8 chars, one uppercase, one lowercase, one digit
const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

// 5 registration attempts per IP per hour
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 5;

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

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    // Auto-injected on Supabase cloud; also set in docker-compose
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

    if (!supabaseUrl || !serviceRoleKey || !anonKey) {
      console.error("Missing env vars:", { hasUrl: !!supabaseUrl, hasKey: !!serviceRoleKey, hasAnon: !!anonKey });
      return new Response(JSON.stringify({ error: "Server misconfiguration" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
    // Anon client → auth.signUp() goes through GoTrue's normal signup flow,
    // which sends the confirmation email via the configured SMTP (Resend).
    // This is the same path as the dashboard "Send confirmation email" button.
    const supabaseAnon = createClient(supabaseUrl, anonKey);

    // Rate limit: max 5 registrations per IP per hour
    const clientIpRaw =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      req.headers.get("x-real-ip") ??
      "unknown";
    const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
    const { count: rlCount, error: rlError } = await supabaseAdmin
      .from("reservation_rate_log")
      .select("*", { count: "exact", head: true })
      .eq("ip", clientIpRaw)
      .gte("created_at", windowStart);
    if (!rlError && (rlCount ?? 0) >= RATE_LIMIT_MAX) {
      return new Response(
        JSON.stringify({ error: "too_many_requests" }),
        { status: 429, headers: { ...cors, "Content-Type": "application/json", "Retry-After": "3600" } },
      );
    }

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch (_e) {
      return new Response(JSON.stringify({ error: "Invalid JSON" }), {
        status: 400,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const { email, password, restaurantName, slug, consentVersion } = body;

    if (typeof email !== "string" || !EMAIL_RE.test(email.trim())) {
      return new Response(JSON.stringify({ error: "valid_email_required" }), {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    if (typeof password !== "string" || !PASSWORD_RE.test(password)) {
      return new Response(JSON.stringify({ error: "valid_password_required" }), {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    if (
      typeof restaurantName !== "string" ||
      restaurantName.trim().length < 2 ||
      restaurantName.trim().length > 100
    ) {
      return new Response(JSON.stringify({ error: "valid_restaurant_name_required" }), {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    if (typeof slug !== "string" || slug.trim().length < 1) {
      return new Response(JSON.stringify({ error: "valid_slug_required" }), {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = restaurantName.trim();
    const cleanSlug = slug.trim().toLowerCase().replace(/\s+/g, "-");

    if (!SLUG_RE.test(cleanSlug)) {
      return new Response(JSON.stringify({ error: "invalid_slug_format" }), {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Slug uniqueness — also detects same unconfirmed user trying to resend
    const { data: existingSlug } = await supabaseAdmin
      .from("restaurants")
      .select("id, owner_user_id")
      .eq("slug", cleanSlug)
      .maybeSingle();

    if (existingSlug) {
      // If this slug belongs to an unconfirmed account with the same email → resend
      const { data: ownerData } = await supabaseAdmin.auth.admin.getUserById(existingSlug.owner_user_id);
      const owner = ownerData?.user;
      if (owner?.email === cleanEmail && !owner?.email_confirmed_at) {
        await supabaseAnon.auth.signUp({ email: cleanEmail, password });
        return new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { ...cors, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ error: "slug_taken" }), {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Name uniqueness (case-insensitive) — same resend detection
    const { data: existingName } = await supabaseAdmin
      .from("restaurants")
      .select("id, owner_user_id")
      .ilike("name", cleanName)
      .maybeSingle();

    if (existingName) {
      const { data: ownerData } = await supabaseAdmin.auth.admin.getUserById(existingName.owner_user_id);
      const owner = ownerData?.user;
      if (owner?.email === cleanEmail && !owner?.email_confirmed_at) {
        await supabaseAnon.auth.signUp({ email: cleanEmail, password });
        return new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { ...cors, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ error: "name_taken" }), {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Create user via signUp — GoTrue sends confirmation email via configured SMTP (Resend).
    // emailRedirectTo uses the request origin so localhost links go to localhost, not production.
    const clientOrigin = req.headers.get("origin") ?? Deno.env.get("SITE_URL") ?? "";
    const { data: signUpData, error: signUpError } = await supabaseAnon.auth.signUp({
      email: cleanEmail,
      password,
      options: { emailRedirectTo: clientOrigin ? `${clientOrigin}/admin` : undefined },
    });

    console.log("signUp:", { userId: signUpData?.user?.id, error: signUpError?.message });

    if (signUpError) {
      return new Response(
        JSON.stringify({ error: signUpError.message ?? "create_user_failed" }),
        { status: 500, headers: { ...cors, "Content-Type": "application/json" } },
      );
    }

    // GoTrue email enumeration protection: identities empty = email already confirmed
    if (!signUpData?.user || (signUpData.user.identities?.length ?? 0) === 0) {
      return new Response(JSON.stringify({ error: "email_taken" }), {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const userId = signUpData.user.id;

    // Safety check: restaurant already exists for this user (shouldn't happen, but guard it)
    const { data: existingUserRest } = await supabaseAdmin
      .from("restaurants")
      .select("id")
      .eq("owner_user_id", userId)
      .maybeSingle();

    if (existingUserRest) {
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Create restaurant
    const { data: restaurant, error: restError } = await supabaseAdmin
      .from("restaurants")
      .insert([{ slug: cleanSlug, name: cleanName, owner_user_id: userId, active: true }])
      .select()
      .single();

    console.log("Restaurant insert:", { id: restaurant?.id, error: restError?.message });

    if (restError) {
      await supabaseAdmin.auth.admin.deleteUser(userId);
      return new Response(JSON.stringify({ error: restError.message }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Log rate-limit entry + prune entries older than 2 h (DSGVO)
    if (!rlError) {
      await supabaseAdmin.from("reservation_rate_log").insert([{ ip: clientIpRaw }]);
      await supabaseAdmin
        .from("reservation_rate_log")
        .delete()
        .lt("created_at", new Date(Date.now() - 2 * RATE_LIMIT_WINDOW_MS).toISOString());
    }

    // DSGVO: Consent-Nachweis speichern (Art. 7 Abs. 1 DSGVO)
    try {
      const version = typeof consentVersion === "string" ? consentVersion : "2026-05-01";
      const clientIp = clientIpRaw !== "unknown" ? clientIpRaw : null;
      const userAgent = req.headers.get("user-agent") ?? null;

      const { error: consentErr } = await supabaseAdmin.from("consent_log").insert([{
        user_id: userId,
        consent_type: "registration_agb_privacy",
        version,
        ip_address: clientIp,
        user_agent: userAgent,
      }]);

      if (consentErr) {
        console.warn("consent_log insert failed (non-fatal):", consentErr.message);
      }
    } catch (consentEx) {
      console.warn("consent_log exception (non-fatal):", consentEx);
    }

    return new Response(
      JSON.stringify({ success: true, restaurant }),
      { status: 201, headers: { ...cors, "Content-Type": "application/json" } },
    );

  } catch (err) {
    console.error("Unhandled error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error", detail: String(err) }),
      { status: 500, headers: { ...cors, "Content-Type": "application/json" } },
    );
  }
});
