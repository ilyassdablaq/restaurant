import { createClient } from "@supabase/supabase-js";

function corsHeaders(origin: string | null): Record<string, string> {
  const allowed = (Deno.env.get("ALLOWED_ORIGIN") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const isLocal = origin !== null && /^https?:\/\/localhost(:\d+)?$/.test(origin);
  const o = allowed.length === 0 || isLocal || (origin !== null && allowed.includes(origin))
    ? (origin ?? "*") : allowed[0];
  return {
    "Access-Control-Allow-Origin": o,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Vary": "Origin",
  };
}

function json(data: unknown, status = 200, cors: Record<string, string>) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  const cors = corsHeaders(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });

  const authHeader = req.headers.get("authorization");
  if (!authHeader) return json({ error: "Unauthorized" }, 401, cors);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const token = authHeader.replace("Bearer ", "");
  const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
  if (authErr || !user) return json({ error: "Invalid token" }, 401, cors);

  const isSuperAdmin = async (): Promise<boolean> => {
    const { data } = await supabase
      .from("super_admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();
    return !!data;
  };

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* no-op */ }

  const action = body.action as string | undefined;

  // ── POST: create ticket ───────────────────────────────────
  if (req.method === "POST" && action === "create") {
    const { restaurantId, category, message, attachments } = body as {
      restaurantId: string;
      category: string;
      message: string;
      attachments?: { file_name: string; file_size: number; mime_type: string; storage_path: string }[];
    };

    if (!restaurantId || !category || !message?.trim()) {
      return json({ error: "Pflichtfelder fehlen" }, 400, cors);
    }

    const validCategories = ["design", "features", "datenschutz", "bugs", "technisch", "sonstiges"];
    if (!validCategories.includes(category)) {
      return json({ error: "Ungültige Kategorie" }, 400, cors);
    }

    // Verify user owns the restaurant AND has pro plan
    const { data: restaurant, error: restErr } = await supabase
      .from("restaurants")
      .select("id, name, plan, owner_user_id")
      .eq("id", restaurantId)
      .eq("owner_user_id", user.id)
      .maybeSingle();

    if (restErr || !restaurant) {
      return json({ error: "Restaurant nicht gefunden" }, 404, cors);
    }

    if (restaurant.plan !== "pro") {
      return json({ error: "Prioritätssupport ist nur für Pro-Nutzer verfügbar" }, 403, cors);
    }

    const email = user.email ?? "";
    const username = email.split("@")[0] ?? restaurant.name;

    const { data: ticket, error: ticketErr } = await supabase
      .from("support_tickets")
      .insert({
        restaurant_id: restaurantId,
        user_id: user.id,
        username,
        email,
        category,
        message: message.trim(),
        status: "offen",
      })
      .select()
      .single();

    if (ticketErr || !ticket) {
      return json({ error: ticketErr?.message ?? "Ticket konnte nicht erstellt werden" }, 500, cors);
    }

    // Save attachments if provided
    if (attachments && attachments.length > 0) {
      const rows = attachments.map((a) => ({
        ticket_id: ticket.id,
        file_name: a.file_name,
        file_size: a.file_size,
        mime_type: a.mime_type,
        storage_path: a.storage_path,
      }));
      await supabase.from("support_ticket_attachments").insert(rows);
    }

    return json({ success: true, ticket }, 201, cors);
  }

  // ── POST: list tickets (user sees own; super-admin sees all) ─
  if (req.method === "POST" && action === "list") {
    const admin = await isSuperAdmin();

    if (admin) {
      // Super-admin: all tickets with filter support
      const { category, status, search } = body as {
        category?: string;
        status?: string;
        search?: string;
      };

      let query = supabase
        .from("support_tickets")
        .select("*, support_ticket_attachments(*)")
        .order("created_at", { ascending: false });

      if (category && category !== "all") query = query.eq("category", category);
      if (status && status !== "all") query = query.eq("status", status);
      if (search) query = query.ilike("message", `%${search}%`);

      const { data, error } = await query;
      if (error) return json({ error: error.message }, 500, cors);
      return json({ tickets: data ?? [] }, 200, cors);
    }

    // Regular user: own tickets only
    const { restaurantId } = body as { restaurantId?: string };
    if (!restaurantId) return json({ error: "restaurantId fehlt" }, 400, cors);

    const { data, error } = await supabase
      .from("support_tickets")
      .select("*, support_ticket_attachments(*)")
      .eq("user_id", user.id)
      .eq("restaurant_id", restaurantId)
      .order("created_at", { ascending: false });

    if (error) return json({ error: error.message }, 500, cors);
    return json({ tickets: data ?? [] }, 200, cors);
  }

  // ── POST: update status (super-admin only) ────────────────
  if (req.method === "POST" && action === "update-status") {
    const admin = await isSuperAdmin();
    if (!admin) return json({ error: "Forbidden" }, 403, cors);

    const { ticketId, status } = body as { ticketId: string; status: string };
    const validStatuses = ["offen", "in_bearbeitung", "erledigt"];
    if (!ticketId || !validStatuses.includes(status)) {
      return json({ error: "Ungültige Parameter" }, 400, cors);
    }

    const { error } = await supabase
      .from("support_tickets")
      .update({ status })
      .eq("id", ticketId);

    if (error) return json({ error: error.message }, 500, cors);
    return json({ success: true }, 200, cors);
  }

  // ── POST: delete ticket (super-admin only) ────────────────
  if (req.method === "POST" && action === "delete") {
    const admin = await isSuperAdmin();
    if (!admin) return json({ error: "Forbidden" }, 403, cors);

    const { ticketId } = body as { ticketId: string };
    if (!ticketId) return json({ error: "ticketId fehlt" }, 400, cors);

    // Fetch attachments for storage cleanup
    const { data: attachments } = await supabase
      .from("support_ticket_attachments")
      .select("storage_path")
      .eq("ticket_id", ticketId);

    if (attachments && attachments.length > 0) {
      const paths = attachments.map((a) => a.storage_path);
      await supabase.storage.from("support-attachments").remove(paths);
    }

    const { error } = await supabase.from("support_tickets").delete().eq("id", ticketId);
    if (error) return json({ error: error.message }, 500, cors);
    return json({ success: true }, 200, cors);
  }

  // ── POST: signed URL for attachment download (super-admin) ─
  if (req.method === "POST" && action === "attachment-url") {
    const admin = await isSuperAdmin();
    if (!admin) return json({ error: "Forbidden" }, 403, cors);

    const { storagePath } = body as { storagePath: string };
    if (!storagePath) return json({ error: "storagePath fehlt" }, 400, cors);

    const { data, error } = await supabase.storage
      .from("support-attachments")
      .createSignedUrl(storagePath, 3600);

    if (error) return json({ error: error.message }, 500, cors);
    return json({ url: data.signedUrl }, 200, cors);
  }

  return json({ error: "Unbekannte Aktion" }, 400, cors);
});
