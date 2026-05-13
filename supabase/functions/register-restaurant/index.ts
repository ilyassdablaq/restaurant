// deno-lint-ignore no-import-prefix
import { createClient } from "npm:@supabase/supabase-js@2";

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,253}\.[^\s@]{2,}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,78}[a-z0-9]$|^[a-z0-9]$/;

function buildCorsHeaders(origin: string | null): Record<string, string> {
  const allowed = (Deno.env.get("ALLOWED_ORIGIN") ?? "").split(",").map(s => s.trim()).filter(Boolean);
  const o = allowed.length === 0 || (origin !== null && allowed.includes(origin))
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

    if (!supabaseUrl || !serviceRoleKey) {
      console.error("Missing env vars:", { hasUrl: !!supabaseUrl, hasKey: !!serviceRoleKey });
      return new Response(JSON.stringify({ error: "Server misconfiguration" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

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

    if (typeof password !== "string" || password.length < 8) {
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

    // Slug prüfen
    const { data: existingRest } = await supabaseAdmin
      .from("restaurants")
      .select("id")
      .eq("slug", cleanSlug)
      .maybeSingle();

    if (existingRest) {
      return new Response(JSON.stringify({ error: "slug_taken" }), {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // User erstellen — Email-Duplikat wird direkt durch createUser erkannt
    const { data: userData, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: false,
    });

    console.log("Create user:", { id: userData?.user?.id, error: createError?.message });

    if (createError) {
      const msg = createError.message?.toLowerCase() ?? "";
      // Supabase returns "User already registered" or similar for duplicate emails
      if (msg.includes("already registered") || msg.includes("already exists") || msg.includes("unique")) {
        // Account may be unconfirmed from a previous attempt — resend confirmation email.
        // generateLink fails for already-confirmed accounts, so we use that to distinguish.
        const { error: resendErr } = await supabaseAdmin.auth.admin.generateLink({
          type: "signup",
          email: cleanEmail,
          password,
        });
        if (!resendErr) {
          return new Response(JSON.stringify({ success: true }), {
            status: 200,
            headers: { ...cors, "Content-Type": "application/json" },
          });
        }
        return new Response(JSON.stringify({ error: "email_taken" }), {
          status: 200,
          headers: { ...cors, "Content-Type": "application/json" },
        });
      }
      return new Response(
        JSON.stringify({ error: createError.message ?? "create_user_failed" }),
        { status: 500, headers: { ...cors, "Content-Type": "application/json" } },
      );
    }

    if (!userData?.user) {
      return new Response(
        JSON.stringify({ error: "create_user_failed" }),
        { status: 500, headers: { ...cors, "Content-Type": "application/json" } },
      );
    }

    // Restaurant erstellen
    const { data: restaurant, error: restError } = await supabaseAdmin
      .from("restaurants")
      .insert([{ slug: cleanSlug, name: cleanName, owner_user_id: userData.user.id, active: true }])
      .select()
      .single();

    console.log("Restaurant insert:", { id: restaurant?.id, error: restError?.message });

    if (restError) {
      await supabaseAdmin.auth.admin.deleteUser(userData.user.id);
      return new Response(JSON.stringify({ error: restError.message }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Send confirmation email via GoTrue (admin createUser does not send it automatically)
    // generateLink dispatches the email through the configured SMTP (Resend)
    try {
      const { error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
        type: "signup",
        email: cleanEmail,
        password,
      });
      if (linkErr) {
        console.warn("generateLink (confirmation email) failed (non-fatal):", linkErr.message);
      }
    } catch (linkEx) {
      console.warn("generateLink exception (non-fatal):", linkEx);
    }

    // DSGVO: Consent-Nachweis speichern (Art. 7 Abs. 1 DSGVO)
    // Non-fatal: if consent_log table doesn't exist yet, registration still succeeds
    try {
      const version = typeof consentVersion === "string" ? consentVersion : "2026-05-01";
      const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
      const userAgent = req.headers.get("user-agent") ?? null;

      const { error: consentErr } = await supabaseAdmin.from("consent_log").insert([{
        user_id: userData.user.id,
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
