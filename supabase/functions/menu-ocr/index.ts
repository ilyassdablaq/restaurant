// menu-ocr — liest ein fotografiertes/gescanntes Speisekarten-Bild und extrahiert
// Kategorien, Gerichte und Preise als strukturiertes JSON (Google Gemini Vision).
// Der Admin bekommt das Ergebnis als Vorschau und übernimmt es dann ins Menü.
import { createClient } from "@supabase/supabase-js";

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

function json(data: unknown, status: number, cors: Record<string, string>) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

// Gemini unterstützt bei image inlineData nur jpeg/png/webp (kein gif).
const ALLOWED_MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
// Base64 wächst um ~33 %; 14 MB Base64 ≈ 10 MB Bild — deutlich über dem, was der
// Client nach dem Verkleinern schickt, aber eine harte Grenze gegen Missbrauch.
const MAX_BASE64_LENGTH = 14_000_000;

// Gemini responseSchema ist ein OpenAPI-Subset: Typnamen in Großbuchstaben,
// kein additionalProperties/$ref — dafür garantiert responseMimeType
// "application/json" + responseSchema valides JSON in genau dieser Form.
const MENU_SCHEMA = {
  type: "OBJECT",
  required: ["categories"],
  properties: {
    categories: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        required: ["name", "items"],
        properties: {
          name: { type: "STRING" },
          items: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              required: ["name", "description", "price", "variants"],
              properties: {
                name: { type: "STRING" },
                description: { type: "STRING" },
                price: { type: "STRING" },
                variants: {
                  type: "ARRAY",
                  items: {
                    type: "OBJECT",
                    required: ["label", "price"],
                    properties: {
                      label: { type: "STRING" },
                      price: { type: "STRING" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
} as const;

const EXTRACTION_PROMPT = `Extrahiere alle Gerichte aus diesem Speisekarten-Bild.

Regeln:
- Behalte die Originalsprache der Karte bei (Namen und Beschreibungen nicht übersetzen).
- Gruppiere die Gerichte nach den Kategorien/Überschriften der Karte. Gibt es keine erkennbaren Kategorien, verwende eine Kategorie "Speisen".
- "price": nur die Zahl, exakt wie gedruckt, aber ohne Währungszeichen (z.B. "12,90" statt "12,90 €"). Dezimaltrennzeichen wie auf der Karte übernehmen.
- Hat ein Gericht mehrere Größen/Varianten mit eigenen Preisen (z.B. Klein/Groß, 0,3l/0,5l), fülle "variants" mit {label, price} und lasse "price" leer. Sonst bleibt "variants" ein leeres Array.
- "description": die Zutaten-/Beschreibungszeile unter dem Gericht, falls vorhanden; sonst leerer String. Zusatzstoff-Nummern (z.B. "1,3,8") weglassen.
- Durchgestrichene oder unleserliche Einträge weglassen. Preise, die du nicht sicher lesen kannst, als leeren String lassen statt zu raten.
- Nichts erfinden: nur übernehmen, was wirklich auf dem Bild steht.`;

type OcrVariant = { label: string; price: string };
type OcrItem = { name: string; description: string; price: string; variants: OcrVariant[] };
type OcrCategory = { name: string; items: OcrItem[] };

/** Währungszeichen/Whitespace entfernen, "12.90" → "12,90". */
function cleanPrice(raw: string): string {
  const p = raw.replace(/[€$£\s]|EUR|CHF/gi, "").trim();
  return /^\d+\.\d{1,2}$/.test(p) ? p.replace(".", ",") : p;
}

function sanitize(categories: OcrCategory[]): OcrCategory[] {
  return categories
    .map((cat) => ({
      name: cat.name.trim().slice(0, 80),
      items: (cat.items ?? [])
        .filter((it) => it.name?.trim())
        .slice(0, 200)
        .map((it) => ({
          name: it.name.trim().slice(0, 120),
          description: (it.description ?? "").trim().slice(0, 400),
          price: cleanPrice(it.price ?? ""),
          variants: (it.variants ?? [])
            .filter((v) => v.label?.trim() && v.price?.trim())
            .slice(0, 10)
            .map((v) => ({ label: v.label.trim().slice(0, 40), price: cleanPrice(v.price) })),
        })),
    }))
    .filter((cat) => cat.name && cat.items.length > 0)
    .slice(0, 40);
}

type GeminiPart = { text?: string };
type GeminiCandidate = {
  content?: { parts?: GeminiPart[] };
  finishReason?: string;
};
type GeminiResponse = {
  candidates?: GeminiCandidate[];
  promptFeedback?: { blockReason?: string };
  error?: { code?: number; message?: string; status?: string };
};

Deno.serve(async (req: Request) => {
  const cors = buildCorsHeaders(req.headers.get("origin"));

  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, cors);

  try {
    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiKey) {
      return json({
        error: "GEMINI_API_KEY not configured",
        hint: "Kostenlosen API-Schlüssel unter aistudio.google.com/apikey erstellen, dann als Edge-Function-Secret setzen: supabase secrets set GEMINI_API_KEY=...",
      }, 503, cors);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) return json({ error: "Server misconfiguration" }, 500, cors);

    // Authenticate caller
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Unauthorized" }, 401, cors);
    const anonClient = createClient(supabaseUrl, anonKey);
    const { data: { user }, error: authErr } = await anonClient.auth.getUser(token);
    if (authErr || !user) return json({ error: "Unauthorized" }, 401, cors);

    const body = await req.json().catch(() => ({}));
    const restaurantId = typeof body.restaurant_id === "string" ? body.restaurant_id : "";
    const image = typeof body.image === "string" ? body.image : "";
    const mediaType = typeof body.media_type === "string" ? body.media_type : "";

    if (!restaurantId) return json({ error: "restaurant_id required" }, 400, cors);
    if (!image) return json({ error: "image (base64) required" }, 400, cors);
    if (image.length > MAX_BASE64_LENGTH) return json({ error: "Image too large (max ~10 MB)" }, 413, cors);
    if (!ALLOWED_MEDIA_TYPES.includes(mediaType as typeof ALLOWED_MEDIA_TYPES[number])) {
      return json({ error: "Unsupported media_type (jpeg/png/webp)" }, 400, cors);
    }

    // Authorise: caller must own the restaurant (or be super admin) —
    // same multi-restaurant-aware pattern as the billing functions.
    const admin = createClient(supabaseUrl, serviceRoleKey);
    const { data: restaurant } = await admin
      .from("restaurants")
      .select("id, owner_user_id")
      .eq("id", restaurantId)
      .eq("active", true)
      .maybeSingle();
    if (!restaurant) return json({ error: "Restaurant not found" }, 404, cors);
    if (restaurant.owner_user_id !== user.id) {
      const { data: sa } = await admin
        .from("super_admins")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!sa) return json({ error: "Forbidden" }, 403, cors);
    }

    const model = Deno.env.get("MENU_OCR_MODEL") || "gemini-2.5-flash";
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [
              { inlineData: { mimeType: mediaType, data: image } },
              { text: EXTRACTION_PROMPT },
            ],
          }],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: 16384,
            responseMimeType: "application/json",
            responseSchema: MENU_SCHEMA,
          },
        }),
      },
    );

    const geminiData = await geminiRes.json().catch(() => null) as GeminiResponse | null;

    if (!geminiRes.ok) {
      console.error("Gemini API error:", geminiRes.status, geminiData?.error);
      const msg = geminiRes.status === 429
        ? "OCR-Dienst ist gerade ausgelastet — bitte in einer Minute erneut versuchen."
        : "OCR-Dienst nicht erreichbar — bitte später erneut versuchen.";
      return json({ error: msg }, 502, cors);
    }

    const candidate = geminiData?.candidates?.[0];
    const blockReason = geminiData?.promptFeedback?.blockReason;
    if (!candidate || blockReason) {
      return json({ error: "Das Bild konnte nicht verarbeitet werden. Bitte ein anderes Foto versuchen." }, 422, cors);
    }
    if (candidate.finishReason === "SAFETY" || candidate.finishReason === "RECITATION") {
      return json({ error: "Das Bild konnte nicht verarbeitet werden. Bitte ein anderes Foto versuchen." }, 422, cors);
    }
    if (candidate.finishReason === "MAX_TOKENS") {
      return json({ error: "Speisekarte zu umfangreich für einen Scan — bitte die Karte in mehreren Fotos (z.B. pro Seite) hochladen." }, 422, cors);
    }

    const text = (candidate.content?.parts ?? []).map((p) => p.text ?? "").join("");
    if (!text) return json({ error: "Keine Gerichte erkannt." }, 422, cors);

    let parsed: { categories: OcrCategory[] };
    try {
      parsed = JSON.parse(text);
    } catch {
      return json({ error: "Antwort konnte nicht gelesen werden — bitte erneut versuchen." }, 502, cors);
    }

    const categories = sanitize(parsed.categories ?? []);
    if (categories.length === 0) {
      return json({ error: "Keine Gerichte erkannt. Bitte ein schärferes, gut ausgeleuchtetes Foto versuchen." }, 422, cors);
    }

    return json({ categories }, 200, cors);
  } catch (err) {
    console.error("menu-ocr error:", err);
    return json({ error: "Internal server error" }, 500, cors);
  }
});
