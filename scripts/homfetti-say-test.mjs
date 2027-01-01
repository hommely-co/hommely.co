// Quick checks for the expression helper (the AI is replaced by canned answers): node scripts/homfetti-say-test.mjs
process.env.HOMFETTI_MEMORY = "1"; process.env.HOMFETTI_HELPER_FINE = "1"; process.env.HOMFETTI_HELPER_MONTHLY = "12";
import assert from "node:assert/strict";
import * as L from "../netlify/lib/homfetti-letters.mjs";
import fs from "node:fs";
const { MOMENTS, STYLES } = await import("../netlify/lib/homfetti-helper.mjs");
const { default: api } = await import("../netlify/functions/homfetti-say.mjs"); console.error = () => {};
let reply; const calls = []; globalThis.fetch = async (u, o) => { calls.push(JSON.parse(o.body)); return reply(calls.at(-1)); };
const post = async (b, ip = "1") => { const r = await api(new Request("http://l/", { method: "POST", body: JSON.stringify(b) }), { ip }); return { s: r.status, ...(await r.json()) }; };
const say = (j, more) => () => Response.json({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(j) }], ...more }), ok = say({ kind: "ok", message: "I miss you.", tip: "What do you miss most?" });
const Q = { to: "Ana", relation: "my sister", say: "I miss her", moment: "miss", style: ["funny", "nope", "short"], lang: "es" };
assert.equal((await post(Q)).s, 503); process.env.ANTHROPIC_API_KEY = "k"; process.env.ANTHROPIC_BASE_URL = "https://gw/a/";
assert.equal((await post({ say: "hi" })).s, 400); assert.match((await post({ to: "Ana", ui: "es" })).error, /Cuéntame/); assert.equal((await post({ ...Q, message: "Hi" })).s, 400); assert.equal(calls.length, 0);
reply = ok; let r = await post(Q); assert.deepEqual([r.s, r.kind, r.message, r.tip], [200, "ok", "I miss you.", "What do you miss most?"]);
assert.match(calls[0].system, /Never invent a memory/); assert.match(calls[0].system, /worth receiving/); assert.match(calls[0].messages[0].content, /Spanish[\s\S]*my sister[\s\S]*funny; short/); assert.match(calls[0].model, /sonnet/);
await post({ ...Q, moment: "grief" }); assert.ok(!/funny/.test(calls.at(-1).messages[0].content), "no jokes about grief"); assert.match(calls.at(-1).model, /haiku/);
await post({ ...Q, message: "Te extraño.", change: "Less dramatic" }); assert.match(calls.at(-1).messages[0].content, /Te extraño\.[\s\S]*Less dramatic/);
await post({ to: "Ana", moment: "condolences" }); assert.match(calls.at(-1).messages[0].content, /don't know what to say/);
await post({ ...Q, moment: undefined, moments: ["miss", "love", "nope", "miss", "birthday", "thanks", "proud"] }); let c4 = calls.at(-1).messages[0].content; assert.match(c4, /I miss you; I love you; A birthday; Thank you\n\(The sender chose all/); assert.ok(!/proud/.test(c4), "up to four things to say");
await post({ ...Q, moment: undefined, moments: ["birthday", "illness"] }); assert.ok(!/funny/.test(calls.at(-1).messages[0].content), "one hard moment is enough to drop the jokes");
reply = say({ kind: "care", message: "I'm glad you told me.", tip: "x" }); r = await post(Q); assert.deepEqual([r.kind, r.tip], ["care", ""]);
let k = 0; reply = () => (k++ ? ok() : say({ kind: "ok", message: "Hi [name of place]", tip: "" })()); assert.equal((await post(Q)).message, "I miss you.", "blanks are written again");
reply = say({}, { stop_reason: "refusal" }); assert.equal((await post(Q)).kind, "no"); reply = () => new Response("{}", { status: 529 }); assert.equal((await post(Q)).s, 503);
reply = ok; for (let i = 0; i < 9; i++) r = await post(Q, "z" + i); assert.equal(r.s, 429, "monthly limit");
// The page offers exactly what the server knows
const page = fs.readFileSync(new URL("../site/homfetti/say.js", import.meta.url), "utf8"); for (const m of [...Object.keys(MOMENTS), ...Object.keys(STYLES)]) assert.ok(page.match(new RegExp("\\b" + m + ": \"", "g"))?.length >= 2, m + " in both languages");
// Simple listening travels with the letter
const { letter } = L.newLetter(); L.seal(letter, { template: "classic", to: "Rosa", from: "Ana", message: "Hi", easy: true }, []); assert.equal(L.letterView(letter).easy, true);
// Netlify's shared names work too, wherever the gateway keeps Claude
const W = await import("../netlify/lib/homfetti-writer.mjs"), went = []; delete process.env.ANTHROPIC_API_KEY; delete process.env.ANTHROPIC_BASE_URL; assert.equal(W.writerOn(), false); process.env.NETLIFY_AI_GATEWAY_KEY = "g"; process.env.NETLIFY_AI_GATEWAY_URL = "https://site/ai/"; assert.equal(W.writerOn(), true);
globalThis.fetch = async (u, o) => { went.push(u + " " + o.headers["x-api-key"]); return new Response("{}", { status: u.includes("/anthropic/") ? 200 : 404 }); }; await W.call("m", { messages: [] }); await W.call("m", { messages: [] });
assert.deepEqual(went, ["https://site/ai/v1/messages g", "https://site/ai/anthropic/v1/messages g", "https://site/ai/anthropic/v1/messages g"]);
console.log("homfetti: expression helper ok");
