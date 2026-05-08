import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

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

  // Verify caller is authenticated
  const authHeader = req.headers.get("authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  // Verify the caller is a super admin
  const token = authHeader.replace("Bearer ", "");
  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
  if (authError || !user) {
    return new Response(JSON.stringify({ error: "Invalid token" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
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
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Parse body
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const { email, restaurantName, slug } = body;

  if (
    typeof email !== "string" || !email.includes("@") ||
    typeof restaurantName !== "string" || restaurantName.trim().length < 1 ||
    typeof slug !== "string" || slug.trim().length < 1
  ) {
    return new Response(JSON.stringify({ error: "Missing required fields: email, restaurantName, slug" }), {
      status: 422,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const cleanSlug = slug.trim().toLowerCase().replace(/\s+/g, "-");
  const cleanEmail = email.trim().toLowerCase();

  // Check if slug already exists
  const { data: existingRest } = await supabaseAdmin
    .from("restaurants")
    .select("id")
    .eq("slug", cleanSlug)
    .maybeSingle();

  if (existingRest) {
    return new Response(JSON.stringify({ error: `Slug "${cleanSlug}" already exists` }), {
      status: 409,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Invite the user (creates account + sends invitation email)
  const { data: inviteData, error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(cleanEmail, {
    data: { restaurant_slug: cleanSlug },
  });

  if (inviteError) {
    // If user already exists, look them up instead
    if (!inviteError.message.toLowerCase().includes("already")) {
      return new Response(JSON.stringify({ error: inviteError.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }

  // Get user id — either from invite or existing user lookup
  let ownerUserId: string | null = inviteData?.user?.id ?? null;

  if (!ownerUserId) {
    // User already exists — find by email via admin list
    const { data: listData } = await supabaseAdmin.auth.admin.listUsers();
    const existingUser = listData?.users.find((u) => u.email === cleanEmail);
    ownerUserId = existingUser?.id ?? null;
  }

  // Create the restaurant
  const { data: restaurant, error: restError } = await supabaseAdmin
    .from("restaurants")
    .insert([{
      slug: cleanSlug,
      name: restaurantName.trim(),
      owner_user_id: ownerUserId,
      active: true,
    }])
    .select()
    .single();

  if (restError) {
    return new Response(JSON.stringify({ error: restError.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const wasInvited = !!inviteData?.user;

  return new Response(JSON.stringify({
    success: true,
    restaurant,
    invited: wasInvited,
    message: wasInvited
      ? `Einladung an ${cleanEmail} gesendet. Restaurant "${restaurantName.trim()}" wurde erstellt.`
      : `Benutzer ${cleanEmail} existiert bereits. Restaurant "${restaurantName.trim()}" wurde verknüpft.`,
  }), {
    status: 201,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
