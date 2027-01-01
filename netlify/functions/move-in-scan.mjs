// Hommely Move-In Kit: analyze a room/cupboard photo without persisting the photograph.
// Requires OPENAI_API_KEY in Netlify environment, and optionally MOVE_IN_SCAN_ENABLED=true.
// This endpoint is disabled without its server-side key.
import { getStore } from "@netlify/blobs";
import { take } from "../lib/daily-cap.mjs";
export const config = { path: "/api/move-in-scan" };
const HEAD = { "cache-control": "no-store", "content-type": "application/json; charset=utf-8", "x-content-type-options": "nosniff" };
const json = (status, data) => new Response(JSON.stringify(data), { status, headers: HEAD });
const schema = {
  type: "object", additionalProperties: false, required: ["room", "items", "message"],
  properties: {
    room: { type: "string" }, message: { type: "string" },
    items: { type: "array", maxItems: 70, items: {
      type: "object", additionalProperties: false,
      required: ["name", "quantity", "countConfidence", "fragile", "category", "packingTip"],
      properties: {
        name: { type: "string" },
        quantity: { type: "integer" },
        countConfidence: { type: "string", enum: ["visible", "estimate", "unknown"] },
        fragile: { type: "boolean" },
        category: { type: "string", enum: ["glass", "appliance", "food", "textiles", "electronics", "clothes", "coats", "tools", "toys", "misc"] },
        packingTip: { type: "string" }
      }
    }}
  }
};
export default async (req, context) => {
  if (req.method === "GET") return json(200, { enabled: !!process.env.OPENAI_API_KEY && process.env.MOVE_IN_SCAN_ENABLED === "true" }); // free: no AI call
  if (req.method !== "POST") return json(405, { error: "POST only" });
  if (!process.env.OPENAI_API_KEY || process.env.MOVE_IN_SCAN_ENABLED !== "true") return json(503, { error: "AI_SCAN_NOT_CONFIGURED", message: "Photo analysis is not enabled on this preview yet." });
  const limit = Number(req.headers.get("content-length") || 0);
  if (limit > 4500000) return json(413, { error: "Image too large. Try a smaller photo." });
  let input;
  try { input = await req.json(); } catch { return json(400, { error: "Invalid request." }); }
  const image = input?.image;
  const language = input?.language === "es" ? "Spanish" : "English";
  const data = typeof image === "string" && image.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!data || image.length > 4200000) return json(400, { error: "Please select a JPEG, PNG, or WebP photo under the size limit." });
  // Shared IP quota guards the metered AI endpoint. Fail closed if rate-limit store cannot be read.
  try {
    const ip = String(context?.ip || req.headers.get("x-nf-client-connection-ip") || "").slice(0, 100);
    if (!ip) return json(429, { error: "Unable to verify scan limit." });
    const { createHash } = await import("node:crypto");
    const day = new Date().toISOString().slice(0, 10);
    const hash = createHash("sha256").update(ip + day + (process.env.MOVE_IN_RATE_SALT || "move-in")).digest("hex");
    const store = getStore("move-in-scan-limits");
    const key = day + "/" + hash;
    const n = Number((await store.get(key)) || 0);
    if (n >= 5) return json(429, { error: "Daily photo scan limit reached. Try again tomorrow." });
    // 200 photos a day for everyone together, so the AI bill has a ceiling.
    if (!(await take(getStore({ name: "move-in-scan-limits", consistency: "strong" }), day))) return json(429, { error: language === "Spanish" ? "Hoy ya se analizaron todas las fotos disponibles. Vuelve mañana, o agrega tus cosas a mano." : "All of today's photo scans have been used. Try again tomorrow, or add your things by hand." });
    await store.set(key, String(n + 1));
  } catch (e) {
    console.error("move-in quota", e);
    return json(503, { error: "Photo scan unavailable. Try again later." });
  }
  const prompt = "You are a careful home moving inventory assistant. Examine ONLY the visible objects in this photo. Output in " + language + ". Describe recognizable groups like plates, mugs, clothes and toys, and include quantities. Count exactly when clearly visible; otherwise offer a conservative estimate and set countConfidence=estimate. If objects are obscured, set quantity=0 and countConfidence=unknown (the user should not count upfront). Never invent hidden objects. Group identical items sensibly. For each group provide one short actionable packing suggestion. Do not interpret people, faces, personal details, addresses, or sensitive information. Max 35 groups. Respond only as the required structured JSON.";
  let upstream;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 22000);
    try { upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST", signal: ctrl.signal,
      headers: { authorization: "Bearer " + process.env.OPENAI_API_KEY, "content-type": "application/json" },
      body: JSON.stringify({
        model: process.env.MOVE_IN_VISION_MODEL || "gpt-4.1-mini",
        store: false,
        input: [{ role: "user", content: [{ type: "input_text", text: prompt }, { type: "input_image", image_url: image, detail: "high" }] }],
        text: { format: { type: "json_schema", name: "move_in_inventory", strict: true, schema } },
        max_output_tokens: 2800
      })
    }); } finally { clearTimeout(timer); }
  } catch (e) { return json(504, { error: "Photo analysis timed out. Try again." }); }
  if (!upstream.ok) {
    console.error("move-in upstream status", upstream.status);
    return json(502, { error: "Photo analysis is temporarily unavailable." });
  }
  let result;
  try {
    const response = await upstream.json();
    const text = response.output?.flatMap(o => o.content || []).find(c => c.type === "output_text")?.text;
    result = JSON.parse(text);
  } catch { return json(502, { error: "Unable to interpret photo analysis." }); }
  const items = Array.isArray(result?.items) ? result.items.slice(0, 35).map((it) => ({
    name: String(it.name || "").slice(0, 100),
    quantity: Math.max(0, Math.min(500, Number(it.quantity) || 0)),
    countConfidence: ["visible", "estimate", "unknown"].includes(it.countConfidence) ? it.countConfidence : "unknown",
    fragile: Boolean(it.fragile),
    category: ["glass", "appliance", "food", "textiles", "electronics", "clothes", "coats", "tools", "toys", "misc"].includes(it.category) ? it.category : "misc",
    packingTip: String(it.packingTip || "").slice(0, 220)
  })).filter(x => x.name) : [];
  return json(200, { room: String(result?.room || "").slice(0, 60), items, message: String(result?.message || "").slice(0, 300) });
};
