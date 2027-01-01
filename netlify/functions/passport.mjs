// Home Passport API: POST /api/passport with JSON { op, acct, token, lang, ... }. See netlify/lib/passport-api.mjs.
import { handle } from "../lib/passport-api.mjs";
import { msg, ERR } from "../../site/passport/lib/errors.mjs";
export const config = { path: "/api/passport" };
const HEAD = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "x-robots-tag": "noindex" };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: HEAD });
export default async (req) => {
  if (req.method !== "POST") return json(405, { error: "POST only." });
  let body, lang = "en";
  try {
    const raw = await req.text();
    if (raw.length > 1_000_000) return json(413, { code: "TOO_BIG", error: msg("TOO_BIG", lang) });
    body = JSON.parse(raw); lang = body?.lang === "es" ? "es" : "en";
  } catch { return json(400, { code: "BAD_REQUEST", error: msg("BAD_REQUEST", lang) }); }
  try {
    return json(200, await handle(body, { origin: new URL(req.url).origin }));
  } catch (e) {
    if (e?.code) return json(e.status || 400, { code: e.code, error: ERR[e.code] ? msg(e.code, lang) : e.message });
    if (e?.message === "bad kind" || e?.message === "not found" || e?.message === "too many") return json(400, { code: "BAD_REQUEST", error: msg("BAD_REQUEST", lang) });
    console.error("passport", body?.op, e?.name, e?.status || ""); // never the body: it can hold personal records
    return json(500, { code: "SERVER", error: msg("SERVER", lang) });
  }
};
