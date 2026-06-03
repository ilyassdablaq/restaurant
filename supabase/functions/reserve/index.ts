import { createClient } from "@supabase/supabase-js";

const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 3;

async function sendConfirmationEmail(opts: {
  guestEmail: string;
  guestName: string;
  restaurantName: string;
  restaurantEmail: string;
  date: string;
  time: string;
  guests: string;
  notes: string | null;
}): Promise<void> {
  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!resendKey) return; // E-Mail optional — kein Key → kein Versand

  const { guestEmail, guestName, restaurantName, restaurantEmail, date, time, guests, notes } = opts;
  const formattedDate = new Date(date).toLocaleDateString("de-DE", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  const guestsLabel = guests === "more" ? "mehr als 8" : `${guests} ${Number(guests) === 1 ? "Person" : "Personen"}`;

  const html = `
<!DOCTYPE html>
<html lang="de">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:Arial,sans-serif;background:#f5f5f5;margin:0;padding:24px">
  <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08)">
    <div style="background:#1a1a1a;padding:28px 32px">
      <h1 style="color:#fff;margin:0;font-size:20px;font-weight:600">${restaurantName}</h1>
      <p style="color:#aaa;margin:6px 0 0;font-size:13px">Reservierungsbestätigung</p>
    </div>
    <div style="padding:28px 32px">
      <p style="margin:0 0 20px;font-size:15px;color:#1a1a1a">Hallo <strong>${guestName}</strong>,</p>
      <p style="margin:0 0 20px;font-size:14px;color:#444;line-height:1.6">
        Ihre Reservierungsanfrage ist bei uns eingegangen. Wir freuen uns auf Ihren Besuch!
      </p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin:0 0 24px">
        <tr style="border-bottom:1px solid #f0f0f0">
          <td style="padding:10px 0;color:#888;width:40%">Datum</td>
          <td style="padding:10px 0;color:#1a1a1a;font-weight:600">${formattedDate}</td>
        </tr>
        <tr style="border-bottom:1px solid #f0f0f0">
          <td style="padding:10px 0;color:#888">Uhrzeit</td>
          <td style="padding:10px 0;color:#1a1a1a;font-weight:600">${time} Uhr</td>
        </tr>
        <tr style="border-bottom:1px solid #f0f0f0">
          <td style="padding:10px 0;color:#888">Personen</td>
          <td style="padding:10px 0;color:#1a1a1a;font-weight:600">${guestsLabel}</td>
        </tr>
        ${notes ? `<tr><td style="padding:10px 0;color:#888">Wünsche</td><td style="padding:10px 0;color:#1a1a1a">${notes}</td></tr>` : ""}
      </table>
      <p style="margin:0 0 8px;font-size:13px;color:#888;line-height:1.6">
        Bei Fragen oder um Ihre Reservierung zu ändern, kontaktieren Sie uns bitte unter
        <a href="mailto:${restaurantEmail}" style="color:#1a1a1a">${restaurantEmail}</a>.
      </p>
    </div>
    <div style="background:#f9f9f9;padding:16px 32px;border-top:1px solid #f0f0f0">
      <p style="margin:0;font-size:12px;color:#aaa">Diese Bestätigung wurde automatisch verschickt · ${restaurantName}</p>
    </div>
  </div>
</body>
</html>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Authorization": `Bearer ${resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: `${restaurantName} <ilyassdablaq@dablaq.com>`,
      to: guestEmail,
      reply_to: restaurantEmail || undefined,
      subject: `Reservierungsbestätigung – ${restaurantName}`,
      html,
    }),
  });
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    console.error(`[reserve] Guest confirmation email failed (${res.status}):`, err);
  }
}

async function sendAdminNotificationEmail(opts: {
  adminEmail: string;
  restaurantName: string;
  guestName: string;
  guestEmail: string;
  date: string;
  time: string;
  guests: string;
  notes: string | null;
}): Promise<void> {
  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!resendKey) return;

  const { adminEmail, restaurantName, guestName, guestEmail, date, time, guests, notes } = opts;
  const formattedDate = new Date(date).toLocaleDateString("de-DE", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  const guestsLabel = guests === "more" ? "mehr als 8" : `${guests} ${Number(guests) === 1 ? "Person" : "Personen"}`;

  const html = `
<!DOCTYPE html>
<html lang="de">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:Arial,sans-serif;background:#f5f5f5;margin:0;padding:24px">
  <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08)">
    <div style="background:#1a1a1a;padding:28px 32px">
      <h1 style="color:#fff;margin:0;font-size:20px;font-weight:600">${restaurantName}</h1>
      <p style="color:#aaa;margin:6px 0 0;font-size:13px">Neue Reservierungsanfrage</p>
    </div>
    <div style="padding:28px 32px">
      <p style="margin:0 0 20px;font-size:15px;color:#1a1a1a">Eine neue Reservierung ist eingegangen:</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin:0 0 24px">
        <tr style="border-bottom:1px solid #f0f0f0">
          <td style="padding:10px 0;color:#888;width:40%">Gast</td>
          <td style="padding:10px 0;color:#1a1a1a;font-weight:600">${guestName}</td>
        </tr>
        <tr style="border-bottom:1px solid #f0f0f0">
          <td style="padding:10px 0;color:#888">E-Mail</td>
          <td style="padding:10px 0;color:#1a1a1a"><a href="mailto:${guestEmail}" style="color:#1a1a1a">${guestEmail}</a></td>
        </tr>
        <tr style="border-bottom:1px solid #f0f0f0">
          <td style="padding:10px 0;color:#888">Datum</td>
          <td style="padding:10px 0;color:#1a1a1a;font-weight:600">${formattedDate}</td>
        </tr>
        <tr style="border-bottom:1px solid #f0f0f0">
          <td style="padding:10px 0;color:#888">Uhrzeit</td>
          <td style="padding:10px 0;color:#1a1a1a;font-weight:600">${time} Uhr</td>
        </tr>
        <tr style="border-bottom:1px solid #f0f0f0">
          <td style="padding:10px 0;color:#888">Personen</td>
          <td style="padding:10px 0;color:#1a1a1a;font-weight:600">${guestsLabel}</td>
        </tr>
        ${notes ? `<tr><td style="padding:10px 0;color:#888">Wünsche</td><td style="padding:10px 0;color:#1a1a1a">${notes}</td></tr>` : ""}
      </table>
    </div>
    <div style="background:#f9f9f9;padding:16px 32px;border-top:1px solid #f0f0f0">
      <p style="margin:0;font-size:12px;color:#aaa">Automatische Benachrichtigung · ${restaurantName}</p>
    </div>
  </div>
</body>
</html>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Authorization": `Bearer ${resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: `${restaurantName} <ilyassdablaq@dablaq.com>`,
      to: adminEmail,
      reply_to: guestEmail,
      subject: `Neue Reservierung – ${guestName}, ${formattedDate} ${time} Uhr`,
      html,
    }),
  });
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    console.error(`[reserve] Admin notification email failed (${res.status}):`, err);
  }
}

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
    .select("id, slug")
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

  // Bestätigungs-E-Mail an Gast + optional Admin-Benachrichtigung senden
  console.log("[reserve] RESEND_API_KEY present:", !!Deno.env.get("RESEND_API_KEY"));
  try {
    const { data: settingsRows } = await supabase
      .from("restaurant_settings")
      .select("key, value")
      .eq("restaurant_id", restaurant.id)
      .in("key", ["name", "email", "notifyAdminOnReservation"]);

    const settingsMap = Object.fromEntries((settingsRows ?? []).map((r: { key: string; value: string }) => [r.key, r.value]));
    const restaurantName  = settingsMap["name"]  ?? restaurant.slug ?? "Restaurant";
    const restaurantEmail = settingsMap["email"]  ?? "";
    const notifyAdmin     = settingsMap["notifyAdminOnReservation"] !== "false"; // Standard: ein

    await sendConfirmationEmail({
      guestEmail:      payload.email,
      guestName:       payload.name,
      restaurantName,
      restaurantEmail,
      date:            payload.date,
      time:            payload.time,
      guests:          payload.guests,
      notes:           payload.notes,
    });

    if (notifyAdmin && restaurantEmail) {
      await sendAdminNotificationEmail({
        adminEmail:     restaurantEmail,
        restaurantName,
        guestName:      payload.name,
        guestEmail:     payload.email,
        date:           payload.date,
        time:           payload.time,
        guests:         payload.guests,
        notes:          payload.notes,
      });
    }
  } catch (emailErr) {
    console.error("Email sending failed (non-fatal):", emailErr);
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 201,
    headers: { ...cors, "Content-Type": "application/json" },
  });
});
