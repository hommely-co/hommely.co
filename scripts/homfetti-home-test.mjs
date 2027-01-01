// A Voice from Home: node scripts/homfetti-home-test.mjs
process.env.HOMFETTI_MEMORY = "1";
import assert from "node:assert/strict";
import * as H from "../netlify/lib/homfetti-home.mjs";
import * as P from "../netlify/lib/homfetti-pay.mjs";
import * as acc from "../netlify/lib/homfetti-account.mjs";
import { shop } from "../netlify/lib/homfetti-book-store.mjs";
const { default: api } = await import("../netlify/functions/homfetti-home.mjs"), { default: books } = await import("../netlify/functions/homfetti-books.mjs"), { default: hook } = await import("../netlify/functions/homfetti-pay-hook.mjs"), { default: clean } = await import("../netlify/functions/homfetti-home-clean.mjs");
let ip = 1; const ctx = () => ({ ip: String(ip), geo: { country: { code: "CA" } } });
const call = async (f, b) => { const r = await f(new Request("http://l/x", { method: "POST", body: JSON.stringify(b) }), ctx()); return { st: r.status, ...(await r.json()) }; };
const post = (b) => call(api, b), url = (id, msg, part) => `http://l/x?id=${id}&msg=${msg}&part=${part}`;
const put = async (id, msg, part, key, bytes) => (await api(new Request(url(id, msg, part), { method: "PUT", headers: { "x-home-key": key }, body: new Uint8Array(bytes) }), ctx())).status;
const get = async (id, msg, part, key) => (await api(new Request(url(id, msg, part), { headers: { "x-home-key": key } }), ctx())).status;
const MP3 = [0xff, 0xf3, 1, 2, 3], MP4 = [0, 0, 0, 24, 102, 116, 121, 112, 1, 2, 3, 4], JPG = [0xff, 0xd8, 0xff, 1];
const make = async (more) => { ip++; const c = await post({ op: "create", to: "Rosa", from: "Your family", lang: "es", agreed: true, ...more }); assert.equal(c.st, 200, c.error); const o = { id: c.id, owner: c.owner }, l = (await post({ op: "manage", ...o })).home.links; return { ...o, o, listen: l.listen.key, helper: l.helper.key, invite: l.invite.key }; };
const voice = (secs = 20, parts = 1) => ({ type: "audio/mpeg", parts, secs });
async function add(h, by, more = {}, mine) {
  ip++; const a = await post({ op: "add", id: h.id, ...(mine ? { owner: h.owner } : { invite: h.invite }), by, rel: "your granddaughter", voice: voice(), agreed: true, ...more }); assert.equal(a.st, 200, a.error);
  const v = more.voice === undefined ? voice() : more.voice;
  for (let i = 0; i < (v?.parts || 0); i++) assert.equal(await put(h.id, a.msg, "v" + i, a.secret, MP3), 200);
  for (let i = 0; i < (more.film?.parts || 0); i++) assert.equal(await put(h.id, a.msg, "f" + i, a.secret, i ? [9] : MP4), 200);
  for (let i = 0; i < (more.photos || 0); i++) assert.equal(await put(h.id, a.msg, "p" + i, a.secret, JPG), 200);
  const d = await post({ op: "done", id: h.id, msg: a.msg, secret: a.secret }); assert.equal(d.st, 200, d.error); return { ...a, on: d.on };
}
const open = (h, key = h.listen) => post({ op: "open", id: h.id, key }), manage = (h) => post({ op: "manage", ...h.o });
const buy = async (h, plan) => { const c = await post({ op: "checkout", ...h.o, plan, currency: "cad" }); assert.equal(c.st, 200, c.error); return c.url.split("/pay/")[1]; };

// Anyone can start alone, with nobody invited. Permission comes before it reaches the person
const solo = await make({ agreed: undefined }); await add(solo, "Ana", {}, true); let sr = await manage(solo); assert.equal(sr.home.msgs.length, 1); assert.equal(sr.home.agreed, false);
sr = await post({ op: "live", ...solo.o, on: true }); assert.equal(sr.st, 400); assert.match((await post({ op: "live", ...solo.o, on: true, ui: "es" })).error, /quiere recibirlo/); assert.equal((await open(solo)).st, 404, "nothing opens without permission");
assert.equal((await post({ op: "live", ...solo.o, on: true, agreed: true })).home.live, true); assert.equal((await open(solo)).st, 200); await post({ op: "live", ...solo.o, on: false }); assert.equal((await post({ op: "live", ...solo.o, on: true })).st, 200, "asked only once");
let h = await make(); assert.equal((await post({ op: "add", id: h.id, invite: h.invite, by: "Ana", voice: voice() })).st, 400, "consent is needed to add a voice");

// The free letter, start to finish. Each link opens only its own door
const mine = await add(h, "Ana", {}, true); assert.equal(mine.on, true, "the organizer's own message needs no second yes");
assert.equal((await open(h)).st, 404, "nothing opens before it's shared"); assert.equal(await get(h.id, mine.msg, "v0", h.listen), 404);
assert.equal((await post({ op: "live", ...h.o, on: true })).home.live, true); let r = await open(h); assert.equal(r.home.msgs.length, 1); assert.equal(r.home.lang, "es");
assert.ok(!/owner|invite|secret|"h"|orders|plan|price|exp/.test(JSON.stringify(r)), "the listener gets no other keys and no prices");
assert.equal((await open(h, h.invite)).st, 404); assert.equal((await open(h, h.helper)).st, 404, "the helper link starts off"); assert.equal((await post({ op: "invited", id: h.id, invite: h.listen })).st, 404); assert.equal((await post({ op: "manage", id: h.id, owner: h.listen })).st, 404);
assert.equal(await get(h.id, mine.msg, "v0", h.listen), 200); for (const k of [h.invite, mine.secret, "", "x".repeat(28)]) assert.equal(await get(h.id, mine.msg, "v0", k), 404); assert.equal(await get(h.id, mine.msg, "v1", h.listen), 404); assert.equal(await get(h.id, mine.msg, "../x", h.listen), 400);
const other = await make(); assert.equal(await get(other.id, mine.msg, "v0", other.owner), 404, "another family can't reach it"); assert.equal((await open(other, h.listen)).st, 404);

// Relatives: heard only after a yes, and they can take it back
let leo = await add(h, "Leo"); assert.equal(leo.on, false); assert.equal((await open(h)).home.msgs.length, 1); assert.equal(await get(h.id, leo.msg, "v0", h.listen), 404, "waiting messages can't be heard"); assert.equal(await get(h.id, leo.msg, "v0", h.owner), 200, "the organizer listens first");
assert.ok(!JSON.stringify(await post({ op: "invited", id: h.id, invite: h.invite })).includes("Ana"), "relatives don't see each other's messages");
r = await post({ op: "allow", ...h.o, msg: leo.msg, on: true }); assert.equal(r.st, 402, "the free letter has one message"); assert.equal((await open(h)).home.msgs.length, 1, "and nothing changes for the listener");
assert.equal(await put(h.id, leo.msg, "v0", leo.secret, MP3), 400, "a finished message can't be swapped after the yes");
assert.equal((await post({ op: "undo", id: h.id, msg: leo.msg, secret: mine.secret })).st, 404); assert.equal((await post({ op: "undo", id: h.id, msg: leo.msg, secret: leo.secret })).st, 200); assert.equal(await get(h.id, leo.msg, "v0", h.owner), 404);

// Bigger offers, with practice payments. The same link keeps working while the collection grows
const oid = await buy(h, "family"); let o = (await call(books, { op: "practice", order: oid })); assert.equal(o.order.amount, 1900); assert.equal(o.back, "home");
assert.equal((await post({ op: "confirm", ...h.o, order: oid })).home.plan, "free", "coming back proves nothing"); assert.equal((await call(books, { op: "practicePay", order: oid })).st, 200); r = await manage(h); assert.equal(r.home.plan, "family"); assert.equal(r.orders.length, 1); assert.ok(r.home.exp > Date.now() + 700 * 864e5);
leo = await add(h, "Leo", { photos: 2, alts: ["Us at the lake", 5], film: { type: "video/mp4", parts: 2, secs: 60 }, music: true, voice: { ...voice(200, 2), ai: true, caps: [{ t: 0, text: "Hi" }, { t: 3, text: "Bye" }, { t: 1, text: "Late" }] } });
assert.equal((await post({ op: "allow", ...h.o, msg: leo.msg, on: true })).st, 200); r = (await open(h)).home; assert.equal(r.msgs.length, 2); const m = r.msgs[1]; assert.equal(m.voice.ai, true); assert.deepEqual(m.voice.caps.map((c) => c.t), [0, 3, 3]); assert.deepEqual(m.alts, ["Us at the lake", ""]);
for (const p of ["v1", "f1", "p1"]) assert.equal(await get(h.id, leo.msg, p, h.listen), 200);
await post({ op: "order", ...h.o, msgs: [leo.msg, mine.msg] }); assert.equal((await open(h)).home.msgs[0].id, leo.msg);
assert.deepEqual((await post({ op: "fave", id: h.id, key: h.listen, msg: leo.msg, on: true })).faves, [leo.msg]); assert.deepEqual((await open(h)).home.faves, [leo.msg]); assert.equal((await post({ op: "fave", id: h.id, key: h.invite, msg: leo.msg, on: true })).st, 404);
assert.equal((await post({ op: "edit", ...h.o, to: "Rosa", from: "All of us", lang: "fr", wall: true })).st, 402, "choosing by picture goes with the biggest offer"); r = await post({ op: "edit", ...h.o, to: "Rosa", from: "All of us", lang: "fr", intro: false, flow: true }); assert.equal(r.home.flow, true); assert.equal((await open(h)).home.lang, "fr");
const up = await buy(h, "memory"); assert.equal((await call(books, { op: "practice", order: up })).order.amount, 1000, "an upgrade costs the difference");

// Links: off, on, replaced
assert.equal((await post({ op: "link", ...h.o, what: "helper", on: true })).st, 200); assert.equal((await open(h, h.helper)).home.msgs.length, 2); await post({ op: "link", ...h.o, what: "helper", on: false }); assert.equal((await open(h, h.helper)).st, 404); assert.equal(await get(h.id, leo.msg, "v0", h.helper), 404); assert.equal((await open(h)).st, 200, "the person's own link isn't touched");
r = await post({ op: "link", ...h.o, what: "listen", renew: true }); assert.equal((await open(h)).st, 404, "the old link stops"); assert.equal((await open(h, r.home.links.listen.key)).st, 200); h.listen = r.home.links.listen.key;
await post({ op: "link", ...h.o, what: "invite", on: false }); assert.equal((await post({ op: "add", id: h.id, invite: h.invite, by: "Late", voice: voice(), agreed: true })).st, 404); assert.equal((await post({ op: "link", ...h.o, what: "constructor", on: true })).st, 400);
await post({ op: "opened", id: h.id, key: h.listen }); assert.ok((await manage(h)).home.opened); await post({ op: "live", ...h.o, on: false }); assert.equal((await open(h)).st, 404, "paused"); await post({ op: "live", ...h.o, on: true });

// Files that aren't what they say, and unfinished uploads
const z = await make(), bad = async (more) => (await post({ op: "add", id: z.id, invite: z.invite, by: "Ana", agreed: true, ...more })).st;
assert.equal(await bad({}), 400); assert.equal(await bad({ voice: voice(400) }), 400); assert.equal(await bad({ voice: { ...voice(), type: "text/html" } }), 400); assert.equal(await bad({ voice: voice(), photos: 9 }), 400); assert.equal(await bad({ film: { type: "video/mp4", parts: 1, secs: 200 } }), 400); assert.equal(await bad({ voice: voice(9, 17) }), 400);
const half = await post({ op: "add", id: z.id, invite: z.invite, by: "Ana", agreed: true, voice: voice(20, 2), photos: 1 }); assert.equal(await put(z.id, half.msg, "v0", half.secret, [60, 104, 116, 109, 108]), 400, "a web page isn't a recording"); assert.equal(await put(z.id, half.msg, "p0", half.secret, MP4), 400); assert.equal(await put(z.id, half.msg, "v0", half.secret, new Array(2.7e6).fill(255)), 413); assert.equal(await put(z.id, half.msg, "f0", half.secret, MP4), 400); assert.equal(await put(z.id, half.msg, "v0", z.invite, MP3), 404);
assert.equal((await post({ op: "done", id: z.id, msg: half.msg, secret: half.secret })).st, 400); assert.equal((await manage(z)).home.msgs.length, 0);
assert.equal((await post({ op: "live", ...z.o, on: true })).st, 400, "nothing to hear yet");

// A refund closes what was paid for, kindly
const { s } = shop(ctx()); process.env.STRIPE_SECRET_KEY = "sk_test_x"; process.env.STRIPE_WEBHOOK_SECRET = "whsec_t";
globalThis.fetch = async (u, q) => { const f = new URLSearchParams(q.body || ""), id = f.get("metadata[order]"); return Response.json(/expire/.test(u) ? {} : { id: "cs_test_" + id, url: "https://checkout.stripe.com/c/" + id }); };
const w = await make(); await add(w, "Ana", {}, true); await add(w, "Tom", {}, true); r = await post({ op: "checkout", ...w.o, plan: "family" }); assert.match(r.url, /checkout\.stripe\.com/, r.error); const q = r.url.split("/").pop();
const send = async (id, type, obj) => { const raw = JSON.stringify({ id, type, livemode: false, data: { object: obj } }); return (await hook(new Request("http://l/h", { method: "POST", headers: { "stripe-signature": P.sign(raw, "whsec_t") }, body: raw }), ctx())).status; };
assert.equal(await send("evt_1", "checkout.session.completed", { id: "cs_test_" + q, payment_status: "paid", amount_total: 1900, currency: "cad", payment_intent: "pi_1", livemode: false, metadata: { order: q } }), 200); assert.equal((await post({ op: "live", ...w.o, on: true })).st, 200);
await send("evt_2", "charge.refunded", { payment_intent: "pi_1", amount_refunded: 1900 }); r = await open(w); assert.equal(r.st, 409); assert.ok(!/pay|plan|refund/i.test(r.error), "the listener is never told about money");
delete process.env.STRIPE_SECRET_KEY; assert.equal(P.mode(true), "off", "the public site takes no payments until they're turned on");

// Deleting removes every file, and so does time
const left = async (id) => (await s.list({ prefix: "hm/" + id })).blobs.length + ((await s.getWithMetadata("h/" + id)) ? 1 : 0);
assert.ok(await left(h.id) > 5); await post({ op: "drop", ...h.o, msg: leo.msg }); assert.equal((await s.list({ prefix: `hm/${h.id}/${leo.msg}` })).blobs.length, 0); assert.equal((await open(h)).home.faves.length, 0);
assert.equal((await post({ op: "delete", id: h.id, owner: h.listen })).st, 404); assert.equal((await post({ op: "delete", ...h.o })).st, 200); assert.equal(await left(h.id), 0); assert.equal((await open(h)).st, 404); assert.equal((await post({ op: "mine", homes: [h.o, z.o] })).homes[h.id].gone, true);
const old = await make(); await add(old, "Ana", {}, true); const x = (await s.getWithMetadata("h/" + old.id, { type: "json" })).data; x.exp = Date.now() - 2 * 864e5; await s.setJSON("h/" + old.id, x); await s.setJSON(`xh/${new Date(x.exp + 864e5).toISOString().slice(0, 10)}/${old.id}`, 1);
assert.equal((await manage(old)).st, 404, "expired"); await clean(new Request("http://l/"), ctx()); assert.equal(await left(old.id), 0, "and its files are gone"); assert.ok(await left(z.id) > 0, "others stay");

// The account remembers collections, and forgets the deleted ones
const A = acc.newAccount(); acc.mergeHomes(A, { homes: { [z.id]: { owner: z.owner, to: "Rosa", at: 5e12 }, bad: { owner: "x" } } }); assert.deepEqual(Object.keys(A.homes), [z.id]); acc.mergeHomes(A, { homesGone: [z.id] }); acc.mergeHomes(A, { homes: { [z.id]: { owner: z.owner, to: "Rosa", at: 1 } } }); assert.deepEqual(A.homes, {});
assert.equal(H.PRICES.prices.cad.letter + H.PRICES.prices.cad.family + H.PRICES.prices.cad.memory, 5700);
console.log("homfetti: a voice from home ok");
