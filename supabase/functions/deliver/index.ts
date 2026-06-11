import { createClient } from "@supabase/supabase-js";

const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 5;

type OrderItem = { name: string; price: string; qty: number };

function formatPrice(n: number): string {
  return n.toFixed(2).replace(".", ",");
}

function itemsRows(items: OrderItem[], currency: string): string {
  return items
    .map(
      (i) => `
        <tr style="border-bottom:1px solid #f0f0f0">
          <td style="padding:8px 0;color:#1a1a1a">${i.qty} ×</td>
          <td style="padding:8px 0;color:#1a1a1a">${i.name}</td>
          <td style="padding:8px 0;color:#1a1a1a;text-align:right">${i.price} ${currency}</td>
        </tr>`,
    )
    .join("");
}

async function sendDeliveryEmail(opts: {
  to: string;
  subject: string;
  heading: string;
  intro: string;
  restaurantName: string;
  restaurantEmail: string;
  replyTo?: string;
  name: string;
  phone: string;
  address: string;
  email: string;
  items: OrderItem[];
  fee: number;
  total: number;
  notes: string | null;
  currency: string;
  showContact: boolean;
}): Promise<void> {
  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!resendKey) return;

  const {
    to, subject, heading, intro, restaurantName, restaurantEmail, replyTo,
    name, phone, address, email, items, fee, total, notes, currency, showContact,
  } = opts;

  const contactBlock = showContact
    ? `
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin:0 0 16px">
        <tr style="border-bottom:1px solid #f0f0f0"><td style="padding:8px 0;color:#888;width:40%">Name</td><td style="padding:8px 0;color:#1a1a1a;font-weight:600">${name}</td></tr>
        <tr style="border-bottom:1px solid #f0f0f0"><td style="padding:8px 0;color:#888">Telefon</td><td style="padding:8px 0;color:#1a1a1a">${phone}</td></tr>
        <tr style="border-bottom:1px solid #f0f0f0"><td style="padding:8px 0;color:#888">E-Mail</td><td style="padding:8px 0;color:#1a1a1a">${email}</td></tr>
        <tr><td style="padding:8px 0;color:#888">Lieferadresse</td><td style="padding:8px 0;color:#1a1a1a">${address}</td></tr>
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
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin:0 0 12px">
        ${itemsRows(items, currency)}
      </table>
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin:0 0 20px">
        <tr><td style="padding:6px 0;color:#888">Liefergebühr</td><td style="padding:6px 0;color:#1a1a1a;text-align:right">${fee > 0 ? `${formatPrice(fee)} ${currency}` : "Kostenlos"}</td></tr>
        <tr style="border-top:1px solid #e0e0e0"><td style="padding:10px 0;color:#1a1a1a;font-weight:700;font-size:16px">Gesamt</td><td style="padding:10px 0;color:#1a1a1a;font-weight:700;font-size:16px;text-align:right">${formatPrice(total)} ${currency}</td></tr>
      </table>
      <p style="margin:0 0 8px;padding:10px 12px;background:#fff8e1;border-radius:6px;font-size:13px;color:#8a6d00">
        💶 Bezahlung per Barzahlung bei Lieferung (Cash on Delivery).
      </p>
      ${notes ? `<p style="margin:14px 0 0;font-size:13px;color:#666"><strong>Anmerkung:</strong> ${notes}</p>` : ""}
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
    console.error(`[deliver] Email to ${to} failed (${res.status}):`, err);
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

  // Rate-Limit (reuse reservation_rate_log keyed by IP)
  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
  const { count, error: countError } = await supabase
    .from("delivery_rate_log")
    .select("*", { count: "exact", head: true })
    .eq("ip", clientIp)
    .gte("created_at", windowStart);

  if (!countError && (count ?? 0) >= RATE_LIMIT_MAX) {
    return new Response(JSON.stringify({ error: "Zu viele Bestellungen. Bitte warten Sie eine Stunde." }), {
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

  const { name, email, phone, address, items, notes, fee, total, restaurantId } = body;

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

  // Validate inputs
  const validItems = Array.isArray(items) && items.length > 0 && items.length <= 100 &&
    items.every((i) =>
      i && typeof i.name === "string" && i.name.length <= 120 &&
      typeof i.price === "string" && i.price.length <= 20 &&
      typeof i.qty === "number" && i.qty >= 1 && i.qty <= 50,
    );

  if (
    typeof name !== "string" || name.trim().length < 2 || name.length > 100 ||
    typeof email !== "string" || !EMAIL_RE.test(email.trim()) ||
    typeof phone !== "string" || phone.trim().length < 5 || phone.length > 30 ||
    typeof address !== "string" || address.trim().length < 5 || address.length > 300 ||
    !validItems
  ) {
    return new Response(JSON.stringify({ error: "Ungültige Eingaben" }), {
      status: 422,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  const cleanItems: OrderItem[] = (items as OrderItem[]).map((i) => ({
    name: String(i.name).slice(0, 120),
    price: String(i.price).slice(0, 20),
    qty: Math.max(1, Math.min(50, Math.floor(i.qty))),
  }));

  const feeNum = typeof fee === "number" && Number.isFinite(fee) ? fee : 0;
  const totalNum = typeof total === "number" && Number.isFinite(total) ? total : 0;

  const payload = {
    name: String(name).trim().slice(0, 100),
    email: String(email).trim().toLowerCase().slice(0, 200),
    phone: String(phone).trim().slice(0, 30),
    address: String(address).trim().slice(0, 300),
    items: cleanItems,
    fee: feeNum,
    total: totalNum,
    notes: notes ? String(notes).slice(0, 500) : null,
    status: "new",
    restaurant_id: restaurant.id,
  };

  const { error: insertError } = await supabase.from("Lieferung").insert([payload]);
  if (insertError) {
    console.error("[deliver] insert failed:", insertError.message);
    return new Response(JSON.stringify({ error: "Speicherfehler" }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  if (!countError) {
    await supabase.from("delivery_rate_log").insert([{ ip: clientIp }]);
    await supabase
      .from("delivery_rate_log")
      .delete()
      .lt("created_at", new Date(Date.now() - 2 * RATE_LIMIT_WINDOW_MS).toISOString());
  }

  // Emails — guest confirmation + admin notification (each toggleable)
  try {
    const { data: settingsRows } = await supabase
      .from("restaurant_settings")
      .select("key, value")
      .eq("restaurant_id", restaurant.id)
      .in("key", ["name", "email", "currency", "notifyAdminOnDelivery", "notifyGuestOnDelivery"]);

    const map = Object.fromEntries((settingsRows ?? []).map((r: { key: string; value: string }) => [r.key, r.value]));
    const restaurantName = map["name"] ?? restaurant.slug ?? "Restaurant";
    const restaurantEmail = map["email"] ?? "";
    const currency = map["currency"] ?? "€";
    const notifyAdmin = map["notifyAdminOnDelivery"] !== "false";
    const notifyGuest = map["notifyGuestOnDelivery"] !== "false";

    if (notifyGuest) {
      await sendDeliveryEmail({
        to: payload.email,
        subject: `Bestellbestätigung – ${restaurantName}`,
        heading: "Bestellbestätigung",
        intro: `Hallo ${payload.name}, vielen Dank für Ihre Bestellung! Wir bereiten sie vor und liefern sie an Ihre Adresse.`,
        restaurantName,
        restaurantEmail,
        replyTo: restaurantEmail,
        name: payload.name,
        phone: payload.phone,
        address: payload.address,
        email: payload.email,
        items: cleanItems,
        fee: feeNum,
        total: totalNum,
        notes: payload.notes,
        currency,
        showContact: false,
      });
    }

    if (notifyAdmin && restaurantEmail) {
      await sendDeliveryEmail({
        to: restaurantEmail,
        subject: `Neue Lieferbestellung – ${payload.name} (${formatPrice(totalNum)} ${currency})`,
        heading: "Neue Lieferbestellung",
        intro: "Eine neue Lieferbestellung ist eingegangen:",
        restaurantName,
        restaurantEmail,
        replyTo: payload.email,
        name: payload.name,
        phone: payload.phone,
        address: payload.address,
        email: payload.email,
        items: cleanItems,
        fee: feeNum,
        total: totalNum,
        notes: payload.notes,
        currency,
        showContact: true,
      });
    }
  } catch (emailErr) {
    console.error("[deliver] Email sending failed (non-fatal):", emailErr);
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 201,
    headers: { ...cors, "Content-Type": "application/json" },
  });
});
