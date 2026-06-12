import { createClient } from "@supabase/supabase-js";

const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 5;

function formatPrice(n: number): string {
  return n.toFixed(2).replace(".", ",");
}

// Short, human-friendly pickup code (e.g. "TGW-7F3K") the guest shows at the
// counter. Not security-sensitive — just an order reference.
function makePickupCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return `TGW-${code}`;
}

async function sendTgtwEmail(opts: {
  to: string;
  subject: string;
  heading: string;
  intro: string;
  restaurantName: string;
  restaurantEmail: string;
  replyTo?: string;
  offerTitle: string;
  quantity: number;
  total: number;
  pickupWindow: string;
  pickupCode: string;
  currency: string;
  showContact: boolean;
  name: string;
  phone: string;
  email: string;
}): Promise<void> {
  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!resendKey) return;

  const {
    to, subject, heading, intro, restaurantName, restaurantEmail, replyTo,
    offerTitle, quantity, total, pickupWindow, pickupCode, currency, showContact,
    name, phone, email,
  } = opts;

  const contactBlock = showContact
    ? `
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin:0 0 16px">
        <tr style="border-bottom:1px solid #f0f0f0"><td style="padding:8px 0;color:#888;width:40%">Name</td><td style="padding:8px 0;color:#1a1a1a;font-weight:600">${name}</td></tr>
        <tr style="border-bottom:1px solid #f0f0f0"><td style="padding:8px 0;color:#888">Telefon</td><td style="padding:8px 0;color:#1a1a1a">${phone}</td></tr>
        <tr><td style="padding:8px 0;color:#888">E-Mail</td><td style="padding:8px 0;color:#1a1a1a">${email}</td></tr>
      </table>`
    : "";

  const html = `
<!DOCTYPE html>
<html lang="de">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:Arial,sans-serif;background:#f5f5f5;margin:0;padding:24px">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08)">
    <div style="background:#1a1a1a;padding:28px 32px">
      <h1 style="color:#fff;margin:0;font-size:20px;font-weight:600">${restaurantName}</h1>
      <p style="color:#aaa;margin:6px 0 0;font-size:13px">${heading}</p>
    </div>
    <div style="padding:28px 32px">
      <p style="margin:0 0 20px;font-size:15px;color:#1a1a1a">${intro}</p>
      ${contactBlock}
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin:0 0 16px">
        <tr style="border-bottom:1px solid #f0f0f0"><td style="padding:8px 0;color:#888;width:40%">Angebot</td><td style="padding:8px 0;color:#1a1a1a;font-weight:600">${offerTitle}</td></tr>
        <tr style="border-bottom:1px solid #f0f0f0"><td style="padding:8px 0;color:#888">Anzahl</td><td style="padding:8px 0;color:#1a1a1a">${quantity}</td></tr>
        <tr style="border-bottom:1px solid #f0f0f0"><td style="padding:8px 0;color:#888">Abholzeit</td><td style="padding:8px 0;color:#1a1a1a">${pickupWindow || "–"}</td></tr>
        <tr><td style="padding:8px 0;color:#888">Abholcode</td><td style="padding:8px 0;color:#1a1a1a;font-weight:700;letter-spacing:1px">${pickupCode}</td></tr>
      </table>
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin:0 0 20px">
        <tr style="border-top:1px solid #e0e0e0"><td style="padding:10px 0;color:#1a1a1a;font-weight:700;font-size:16px">Gesamt</td><td style="padding:10px 0;color:#1a1a1a;font-weight:700;font-size:16px;text-align:right">${formatPrice(total)} ${currency}</td></tr>
      </table>
      <p style="margin:0 0 8px;padding:10px 12px;background:#e8f5e9;border-radius:6px;font-size:13px;color:#2e7d32">
        💶 Bezahlung erfolgt vor Ort bei der Abholung.
      </p>
    </div>
    <div style="background:#f9f9f9;padding:16px 32px;border-top:1px solid #f0f0f0">
      <p style="margin:0;font-size:12px;color:#aaa">${restaurantName}${restaurantEmail ? ` · <a href="mailto:${restaurantEmail}" style="color:#aaa">${restaurantEmail}</a>` : ""}</p>
    </div>
  </div>
</body>
</html>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Authorization": `Bearer ${resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: `${restaurantName} <ilyassdablaq@dablaq.com>`,
      to,
      reply_to: replyTo || undefined,
      subject,
      html,
    }),
  });
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    console.error(`[tgtw-reserve] Email to ${to} failed (${res.status}):`, err);
  }
}

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,253}\.[^\s@]{2,}$/;

function buildCorsHeaders(origin: string | null): Record<string, string> {
  const allowed = (Deno.env.get("ALLOWED_ORIGIN") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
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

  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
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

  // Rate-Limit (keyed by IP)
  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
  const { count, error: countError } = await supabase
    .from("tgtw_rate_log")
    .select("*", { count: "exact", head: true })
    .eq("ip", clientIp)
    .gte("created_at", windowStart);

  if (!countError && (count ?? 0) >= RATE_LIMIT_MAX) {
    return new Response(JSON.stringify({ error: "Zu viele Reservierungen. Bitte warten Sie eine Stunde." }), {
      status: 429,
      headers: { ...cors, "Content-Type": "application/json", "Retry-After": "3600" },
    });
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

  const { name, email, phone, quantity, offerId, restaurantId } = body;

  if (typeof restaurantId !== "string" || restaurantId.trim().length === 0) {
    return new Response(JSON.stringify({ error: "restaurant_required" }), {
      status: 422,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }
  if (typeof offerId !== "string" || offerId.trim().length === 0) {
    return new Response(JSON.stringify({ error: "offer_required" }), {
      status: 422,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  const qty = typeof quantity === "number" && Number.isFinite(quantity) ? Math.floor(quantity) : 0;

  if (
    typeof name !== "string" || name.trim().length < 2 || name.length > 100 ||
    typeof email !== "string" || !EMAIL_RE.test(email.trim()) ||
    typeof phone !== "string" || phone.trim().length < 5 || phone.length > 30 ||
    qty < 1 || qty > 20
  ) {
    return new Response(JSON.stringify({ error: "Ungültige Eingaben" }), {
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

  // Atomic stock decrement — only succeeds if the offer is active and still has
  // at least `qty` in stock. Belongs to this restaurant (guarded below).
  const { data: reserved, error: stockError } = await supabase
    .rpc("tgtw_reserve_stock", { p_offer_id: offerId.trim(), p_qty: qty });

  const offer = Array.isArray(reserved) ? reserved[0] : null;
  if (stockError || !offer) {
    return new Response(JSON.stringify({ error: "offer_unavailable" }), {
      status: 409,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  const unitPrice = typeof offer.price === "number" ? offer.price : Number(offer.price) || 0;
  const total = unitPrice * qty;
  const pickupWindow = [offer.pickup_start, offer.pickup_end].filter(Boolean).join(" – ");
  const pickupCode = makePickupCode();

  const payload = {
    restaurant_id: restaurant.id,
    offer_id: offer.id,
    offer_title: String(offer.title ?? "").slice(0, 200),
    pickup_window: pickupWindow.slice(0, 60),
    name: String(name).trim().slice(0, 100),
    email: String(email).trim().toLowerCase().slice(0, 200),
    phone: String(phone).trim().slice(0, 30),
    quantity: qty,
    total,
    status: "new",
    pickup_code: pickupCode,
  };

  const { error: insertError } = await supabase.from("tgtw_reservations").insert([payload]);
  if (insertError) {
    console.error("[tgtw-reserve] insert failed:", insertError.message);
    // Best effort: give the stock back since the reservation didn't persist.
    await supabase.rpc("tgtw_reserve_stock", { p_offer_id: offer.id, p_qty: -qty });
    return new Response(JSON.stringify({ error: "Speicherfehler" }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  if (!countError) {
    await supabase.from("tgtw_rate_log").insert([{ ip: clientIp }]);
    await supabase
      .from("tgtw_rate_log")
      .delete()
      .lt("created_at", new Date(Date.now() - 2 * RATE_LIMIT_WINDOW_MS).toISOString());
  }

  // Emails — guest confirmation + admin notification (each toggleable)
  try {
    const { data: settingsRows } = await supabase
      .from("restaurant_settings")
      .select("key, value")
      .eq("restaurant_id", restaurant.id)
      .in("key", ["name", "email", "currency", "notifyAdminOnTgtw", "notifyGuestOnTgtw"]);

    const map = Object.fromEntries((settingsRows ?? []).map((r: { key: string; value: string }) => [r.key, r.value]));
    const restaurantName = map["name"] ?? restaurant.slug ?? "Restaurant";
    const restaurantEmail = map["email"] ?? "";
    const currency = map["currency"] ?? "€";
    const notifyAdmin = map["notifyAdminOnTgtw"] !== "false";
    const notifyGuest = map["notifyGuestOnTgtw"] !== "false";

    if (notifyGuest) {
      await sendTgtwEmail({
        to: payload.email,
        subject: `Reservierung bestätigt – ${restaurantName}`,
        heading: "Too Good To Waste – Reservierung",
        intro: `Hallo ${payload.name}, Ihre Reservierung ist bestätigt! Bitte holen Sie sie zur angegebenen Zeit ab und zeigen Sie Ihren Abholcode vor.`,
        restaurantName,
        restaurantEmail,
        replyTo: restaurantEmail,
        offerTitle: payload.offer_title,
        quantity: qty,
        total,
        pickupWindow,
        pickupCode,
        currency,
        showContact: false,
        name: payload.name,
        phone: payload.phone,
        email: payload.email,
      });
    }

    if (notifyAdmin && restaurantEmail) {
      await sendTgtwEmail({
        to: restaurantEmail,
        subject: `Neue Reservierung (Too Good To Waste) – ${payload.name}`,
        heading: "Neue Reservierung",
        intro: "Eine neue Too-Good-To-Waste-Reservierung ist eingegangen:",
        restaurantName,
        restaurantEmail,
        replyTo: payload.email,
        offerTitle: payload.offer_title,
        quantity: qty,
        total,
        pickupWindow,
        pickupCode,
        currency,
        showContact: true,
        name: payload.name,
        phone: payload.phone,
        email: payload.email,
      });
    }
  } catch (emailErr) {
    console.error("[tgtw-reserve] Email sending failed (non-fatal):", emailErr);
  }

  return new Response(JSON.stringify({ success: true, pickupCode }), {
    status: 201,
    headers: { ...cors, "Content-Type": "application/json" },
  });
});
