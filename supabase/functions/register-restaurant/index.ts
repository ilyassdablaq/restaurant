import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,253}\.[^\s@]{2,}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,78}[a-z0-9]$|^[a-z0-9]$/;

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

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch (_e) {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const { email, restaurantName, slug } = body;

  if (typeof email !== "string" || !EMAIL_RE.test(email.trim())) {
    return new Response(JSON.stringify({ error: "valid_email_required" }), {
      status: 422,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (
    typeof restaurantName !== "string" ||
    restaurantName.trim().length < 2 ||
    restaurantName.trim().length > 100
  ) {
    return new Response(JSON.stringify({ error: "valid_restaurant_name_required" }), {
      status: 422,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (typeof slug !== "string" || slug.trim().length < 1) {
    return new Response(JSON.stringify({ error: "valid_slug_required" }), {
      status: 422,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanName = restaurantName.trim();
  const cleanSlug = slug.trim().toLowerCase().replace(/\s+/g, "-");

  if (!SLUG_RE.test(cleanSlug)) {
    return new Response(JSON.stringify({ error: "invalid_slug_format" }), {
      status: 422,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Check if slug already exists
  const { data: existingRest } = await supabaseAdmin
    .from("restaurants")
    .select("id")
    .eq("slug", cleanSlug)
    .maybeSingle();

  if (existingRest) {
    return new Response(JSON.stringify({ error: "slug_taken" }), {
      status: 409,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Check if email already registered
  const { data: listData } = await supabaseAdmin.auth.admin.listUsers();
  const existingUser = listData?.users.find((u) => u.email === cleanEmail);

  if (existingUser) {
    return new Response(JSON.stringify({ error: "email_taken" }), {
      status: 409,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Invite the new user — they receive a magic link to set their password
  const { data: inviteData, error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(
    cleanEmail,
    {
      data: {
        restaurant_name: cleanName,
        restaurant_slug: cleanSlug,
      },
    },
  );

  if (inviteError || !inviteData?.user) {
    return new Response(
      JSON.stringify({ error: inviteError?.message ?? "invite_failed" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }

  // Create the restaurant linked to the new user
  const { data: restaurant, error: restError } = await supabaseAdmin
    .from("restaurants")
    .insert([{
      slug: cleanSlug,
      name: cleanName,
      owner_user_id: inviteData.user.id,
      active: true,
    }])
    .select()
    .single();

  if (restError) {
    // Rollback: delete the user we just created
    await supabaseAdmin.auth.admin.deleteUser(inviteData.user.id);
    return new Response(JSON.stringify({ error: restError.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  return new Response(
    JSON.stringify({
      success: true,
      restaurant,
      message: `Einladung an ${cleanEmail} gesendet. Bitte E-Mail bestätigen.`,
    }),
    {
      status: 201,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    },
  );
});
