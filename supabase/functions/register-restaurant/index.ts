import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    console.log("ENV check:", { hasUrl: !!supabaseUrl, hasKey: !!serviceRoleKey });

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(JSON.stringify({ error: "Server misconfiguration: missing env vars" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch (_e) {
      return new Response(JSON.stringify({ error: "Invalid JSON" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Body received:", JSON.stringify(body));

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
    const { data: existingRest, error: slugCheckError } = await supabaseAdmin
      .from("restaurants")
      .select("id")
      .eq("slug", cleanSlug)
      .maybeSingle();

    console.log("Slug check:", { existingRest, slugCheckError: slugCheckError?.message });

    if (existingRest) {
      return new Response(JSON.stringify({ error: "slug_taken" }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if email already registered
    const { data: listData, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    console.log("List users error:", listError?.message);
    const existingUser = listData?.users.find((u) => u.email === cleanEmail);

    if (existingUser) {
      return new Response(JSON.stringify({ error: "email_taken" }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Invite the new user
    const { data: inviteData, error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(
      cleanEmail,
      { data: { restaurant_name: cleanName, restaurant_slug: cleanSlug } },
    );

    console.log("Invite result:", { userId: inviteData?.user?.id, error: inviteError?.message });

    if (inviteError || !inviteData?.user) {
      return new Response(
        JSON.stringify({ error: inviteError?.message ?? "invite_failed" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Create the restaurant
    const { data: restaurant, error: restError } = await supabaseAdmin
      .from("restaurants")
      .insert([{ slug: cleanSlug, name: cleanName, owner_user_id: inviteData.user.id, active: true }])
      .select()
      .single();

    console.log("Restaurant insert:", { id: restaurant?.id, error: restError?.message });

    if (restError) {
      await supabaseAdmin.auth.admin.deleteUser(inviteData.user.id);
      return new Response(JSON.stringify({ error: restError.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({ success: true, restaurant }),
      { status: 201, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );

  } catch (err) {
    console.error("Unhandled error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error", detail: String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
