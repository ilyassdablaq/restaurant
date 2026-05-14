// deno-lint-ignore no-import-prefix
import { createClient } from "npm:@supabase/supabase-js@2";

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
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(JSON.stringify({ error: "Server misconfiguration" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const userClient = createClient(supabaseUrl, anonKey);
    const { data: { user }, error: userError } = await userClient.auth.getUser(
      authHeader.replace("Bearer ", ""),
    );

    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(supabaseUrl, serviceRoleKey);

    const { data: restaurant } = await admin
      .from("restaurants")
      .select("id, slug, name, created_at")
      .eq("owner_user_id", user.id)
      .maybeSingle();

    if (!restaurant) {
      return new Response(JSON.stringify({ error: "No restaurant found" }), {
        status: 404,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const rid = restaurant.id;

    const [settings, categories, items, jobs, reservations, ratings] = await Promise.all([
      admin.from("restaurant_settings").select("key, value").eq("restaurant_id", rid),
      admin.from("menu_categories").select("id, label, sort_order").eq("restaurant_id", rid).order("sort_order"),
      admin.from("menu_items").select("id, category_id, name, description, price, tags, active, sort_order").eq("restaurant_id", rid).order("sort_order"),
      admin.from("career_jobs").select("id, title, description, area, hours, active").eq("restaurant_id", rid),
      admin.from("Reservierung").select("id, name, email, date, time, guests, notes, created_at").eq("restaurant_id", rid).order("created_at", { ascending: false }),
      admin.from("ratings").select("id, stars_overall, stars_food, stars_service, stars_atmosphere, comment, created_at").eq("restaurant_id", rid).order("created_at", { ascending: false }),
    ]);

    const exportData = {
      exported_at: new Date().toISOString(),
      account: {
        email: user.email,
        created_at: user.created_at,
      },
      restaurant: {
        id: restaurant.id,
        slug: restaurant.slug,
        name: restaurant.name,
        created_at: restaurant.created_at,
      },
      settings: settings.data ?? [],
      menu: {
        categories: categories.data ?? [],
        items: items.data ?? [],
      },
      career_jobs: jobs.data ?? [],
      reservations: reservations.data ?? [],
      ratings: ratings.data ?? [],
    };

    return new Response(JSON.stringify(exportData, null, 2), {
      status: 200,
      headers: {
        ...cors,
        "Content-Type": "application/json",
      },
    });

  } catch (err) {
    console.error("Unhandled error in export-data:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }
});
