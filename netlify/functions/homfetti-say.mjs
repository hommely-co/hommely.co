// The expression helper, /api/homfetti-say: POST { moment, to, relation, say, style, lang } or { ...same, message, change } -> { kind, message, tip }
import { HttpError, hash } from "../lib/homfetti-core.mjs";
import { day } from "../lib/homfetti-letters.mjs";
import * as H from "../lib/homfetti-helper.mjs";
import { letterStore, change, count } from "../lib/homfetti-letter-store.mjs";
export const config = { path: "/api/homfetti-say" };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
export default async (req, context) => {
  if (req.method !== "POST") return json(405, { error: "Use POST." });
  let ui;
  try {
    const text = await req.text(); if (text.length > 12000) throw new HttpError(413, "That's too much text.");
    let body; try { body = JSON.parse(text); } catch { throw new HttpError(400, "Bad request."); }
    ui = body?.ui; const q = H.cleanAsk(body || {});
    // On previews only: which of Netlify's AI settings reached this function (names, never values).
    if (!H.helperOn() && context?.deploy?.context && context.deploy.context !== "production") return json(503, { error: "The helper isn't ready yet.", sees: { process: Object.keys(process.env).filter((k) => /ANTHROPIC|AI_GATEWAY|OPENAI|GEMINI/.test(k)), netlify: globalThis.Netlify?.env ? ["ANTHROPIC_API_KEY", "ANTHROPIC_BASE_URL", "NETLIFY_AI_GATEWAY_KEY", "NETLIFY_AI_GATEWAY_URL"].filter((k) => Netlify.env.has(k)) : null } });
    if (!H.helperOn()) throw H.bad("The helper isn't ready yet.", "El ayudante todavía no está listo.", 503);
    const s = letterStore(), d = day(Date.now());
    try { await count(s, `n/${d}/say1/${hash("say1:" + d + (context?.ip || "")).slice(0, 24)}`, 40); } catch (e) { if (e.status === 429) throw H.bad("That's a lot of messages for one day. Please try again tomorrow.", "Son muchos mensajes para un día. Inténtalo mañana.", 429); throw e; }
    let n = 0; await change(s, "nv/say/" + d.slice(0, 7), () => ({ n: 0 }), (c) => { if (c.n >= H.MONTH) throw H.bad("The helper has written all it can this month. You can still write your own words.", "El ayudante ya escribió todo lo que puede este mes. Puedes escribir con tus palabras.", 429); n = ++c.n; });
    return json(200, await H.help(q, n <= H.FINE_MONTH));
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: ui === "es" && e.es ? e.es : e.message });
    console.error("homfetti-say", e.message); return json(500, { error: ui === "es" ? "Algo falló de nuestro lado. Inténtalo otra vez." : "Something went wrong on our side. Please try again." });
  }
};
