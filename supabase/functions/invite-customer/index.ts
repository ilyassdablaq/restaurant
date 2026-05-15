import { createClient } from "@supabase/supabase-js";

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,253}\.[^\s@]{2,}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,78}[a-z0-9]$|^[a-z0-9]$/;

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

  const authHeader = req.headers.get("authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  // Caller als Super-Admin verifizieren
  const token = authHeader.replace("Bearer ", "");
  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
  if (authError || !user) {
    return new Response(JSON.stringify({ error: "Invalid token" }), {
      status: 401,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  const { data: saRow } = await supabaseAdmin
    .from("super_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!saRow) {
    return new Response(JSON.stringify({ error: "Forbidden: not a super admin" }), {
      status: 403,
      headers: { ...cors, "Content-Type": "application/json" },
    });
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

  const { email, restaurantName, slug, reassignRestaurantId } = body;

  if (typeof email !== "string" || !EMAIL_RE.test(email.trim())) {
    return new Response(JSON.stringify({ error: "Valid email required" }), {
      status: 422,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  const cleanEmail = email.trim().toLowerCase();

  const siteUrl = Deno.env.get("SITE_URL") ?? "https://restaurant-six-gules.vercel.app";
  const { data: inviteData, error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(cleanEmail, {
    redirectTo: `${siteUrl}/admin`,
    data: {
      restaurant_name: typeof restaurantName === "string" ? restaurantName.trim() : "",
      login_url: `${siteUrl}/admin`,
      platform_name: "RestaurantOS",
    },
  });

  if (inviteError && !inviteError.message.toLowerCase().includes("already")) {
    return new Response(JSON.stringify({ error: inviteError.message }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  let ownerUserId: string | null = inviteData?.user?.id ?? null;
  const wasInvited = !!inviteData?.user;

  if (!ownerUserId) {
    const { data: listData } = await supabaseAdmin.auth.admin.listUsers();
    const existingUser = listData?.users.find((u) => u.email === cleanEmail);
    ownerUserId = existingUser?.id ?? null;
  }

  if (!ownerUserId) {
    return new Response(JSON.stringify({ error: "Could not resolve user ID" }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  // REASSIGN MODE: bestehendes Restaurant einem anderen User zuweisen
  if (typeof reassignRestaurantId === "string" && reassignRestaurantId.length > 0) {
    const { error: updateError } = await supabaseAdmin
      .from("restaurants")
      .update({ owner_user_id: ownerUserId })
      .eq("id", reassignRestaurantId);

    if (updateError) {
      return new Response(JSON.stringify({ error: updateError.message }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({
      success: true,
      invited: wasInvited,
      message: wasInvited
        ? `Einladung an ${cleanEmail} gesendet und Restaurant zugeordnet.`
        : `Restaurant wurde ${cleanEmail} zugeordnet.`,
    }), {
      status: 200,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  // CREATE MODE: neues Restaurant anlegen
  if (
    typeof restaurantName !== "string" || restaurantName.trim().length < 1 ||
    typeof slug !== "string" || slug.trim().length < 1
  ) {
    return new Response(JSON.stringify({ error: "Missing required fields: restaurantName, slug" }), {
      status: 422,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  const cleanSlug = (slug as string).trim().toLowerCase().replace(/\s+/g, "-");

  if (!SLUG_RE.test(cleanSlug)) {
    return new Response(JSON.stringify({ error: "Slug darf nur Kleinbuchstaben, Ziffern und Bindestriche enthalten" }), {
      status: 422,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  const { data: existingRest } = await supabaseAdmin
    .from("restaurants")
    .select("id")
    .eq("slug", cleanSlug)
    .maybeSingle();

  if (existingRest) {
    return new Response(JSON.stringify({ error: `Slug "${cleanSlug}" already exists` }), {
      status: 409,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  const { data: restaurant, error: restError } = await supabaseAdmin
    .from("restaurants")
    .insert([{
      slug: cleanSlug,
      name: (restaurantName as string).trim(),
      owner_user_id: ownerUserId,
      active: true,
    }])
    .select()
    .single();

  if (restError) {
    return new Response(JSON.stringify({ error: restError.message }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({
    success: true,
    restaurant,
    invited: wasInvited,
    message: wasInvited
      ? `Einladung an ${cleanEmail} gesendet. Restaurant "${(restaurantName as string).trim()}" wurde erstellt.`
      : `Benutzer ${cleanEmail} existiert bereits. Restaurant "${(restaurantName as string).trim()}" wurde verknüpft.`,
  }), {
    status: 201,
    headers: { ...cors, "Content-Type": "application/json" },
  });
});
