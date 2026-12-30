// Interactive invitations: node scripts/homfetti-invites-test.mjs
process.env.HOMFETTI_MEMORY = "1";
import assert from "node:assert/strict";
import * as I from "../netlify/lib/homfetti-invites.mjs";
import { STORES, inviteOf, invites } from "../netlify/lib/homfetti-invite-store.mjs";
const { default: api } = await import("../netlify/functions/homfetti-invites.mjs"), { default: books } = await import("../netlify/functions/homfetti-books.mjs"), { default: clean } = await import("../netlify/functions/homfetti-invites-clean.mjs");
let ip = 1; const ctx = () => ({ ip: String(ip), geo: { country: { code: "CA" } } });
const call = async (fn, b) => { const r = await fn(new Request("http://l/x", { method: "POST", body: JSON.stringify(b) }), ctx()); return { st: r.status, ...(await r.json()) }; }, post = (b) => call(api, b);
const put = async (id, msg, part, key, bytes) => (await api(new Request(`http://l/x?id=${id}&msg=${msg}&part=${part}`, { method: "PUT", headers: { "x-invite-key": key }, body: new Uint8Array(bytes) }), ctx())).status;
const get = async (id, msg, part, key) => (await api(new Request(`http://l/x?id=${id}&msg=${msg}&part=${part}`, { headers: { "x-invite-key": key } }), ctx())).status;
const JPG = [0xff, 0xd8, 0xff, 1, 2, 3], WEBM = [0x1a, 0x45, 0xdf, 0xa3, 1, 2, 3, 4, 5, 6, 7, 8], T = (t) => ({ en: { title: t, message: "Come!" } });
const form = { names: "Sofia", host: "The Riveras", lang: "en", langs: ["en"], words: T("Sofia is 6"), date: "2030-06-12", time: "15:00", zone: "America/Toronto", rsvp: { on: true, plus: 2, kids: true, who: true }, questions: [], moments: [], photos: [], extras: [] };
const make = async (design, more = {}) => { ip++; const f = { ...form, ...more, design }, c = await post({ op: "create", ...f }); assert.equal(c.st, 200, c.error); const who = { id: c.id, owner: c.owner }, e = await post({ op: "edit", ...who, ...f }); assert.equal(e.st, 200, e.error); return { ...who, key: e.invite.key, f, v: e.invite }; };
const own = (x) => ({ id: x.id, owner: x.owner });

// Free: the basic design, start to finish
assert.equal((await post({ op: "create", design: "nope", names: "a", host: "b" })).st, 400); assert.match((await post({ op: "create", design: "adventure", host: "b", ui: "es" })).error, /Para quién/);
let a = await make("adventure"); assert.equal(a.v.needs, "free");
assert.equal((await post({ op: "open", id: a.id, key: a.key })).st, 404, "closed until it's live"); assert.equal((await post({ op: "manage", id: a.id, owner: a.key })).st, 404, "a guest can't manage");
assert.equal((await post({ op: "live", ...own(a), on: true })).st, 200);
let g = await post({ op: "open", id: a.id, key: a.key }); assert.equal(g.invite.names, "Sofia"); const seen = JSON.stringify(g); for (const s of ["\"oh\"", "\"gh\"", "orders", "\"plan\"", a.owner]) assert.ok(!seen.includes(s), "guests don't see " + s);
let r = await post({ op: "reply", id: a.id, key: a.key, answer: "yes", name: "Leo Paz", adults: 9, kids: 1 }); assert.equal(r.st, 200, r.error);
let m = (await post({ op: "manage", ...own(a) })).invite; assert.equal(m.heads, 4, "extra adults stop at the organizer's limit"); assert.ok(!JSON.stringify(m.replies).includes('"h"'));
assert.deepEqual((await post({ op: "open", id: a.id, key: a.key })).invite.going, ["Leo"]); assert.equal((await post({ op: "open", id: a.id, key: a.key, ...r })).invite.reply.name, "Leo Paz");
assert.equal((await post({ op: "reply", id: a.id, key: a.key, answer: "no", name: "Leo", reply: r.reply, secret: "x".repeat(20) })).st, 404, "nobody else changes a reply");
assert.equal((await post({ op: "reply", id: a.id, key: a.key, answer: "no", name: "Leo", reply: r.reply, secret: r.secret })).st, 200); assert.equal((await post({ op: "manage", ...own(a) })).invite.heads, 0);
for (let i = 0; i < 8; i++) { ip++; assert.equal((await post({ op: "reply", id: a.id, key: a.key, answer: "yes", name: "G" + i, adults: 3 })).st, 200); } assert.equal((await post({ op: "reply", id: a.id, key: a.key, answer: "yes", name: "Late", adults: 3 })).st, 409, "25 guests on the free plan");
assert.equal((await post({ op: "unreply", id: a.id, reply: r.reply, secret: r.secret })).st, 200);
assert.equal((await post({ op: "add", id: a.id, key: a.key, by: "Leo", text: "hi", agreed: true })).st, 400, "free has no guest messages");
let e = await post({ op: "edit", ...own(a), ...a.f, design: "candles" }); assert.equal(e.st, 402); assert.deepEqual(e.need, { needs: "ipremium", why: ["design"] }); assert.equal((await post({ op: "open", id: a.id, key: a.key })).invite.design, "adventure", "guests keep what works");
// Link off, on and replaced
await post({ op: "link", ...own(a), on: false }); assert.equal((await post({ op: "open", id: a.id, key: a.key })).st, 404);
m = (await post({ op: "link", ...own(a), renew: true })).invite; assert.notEqual(m.key, a.key); assert.equal((await post({ op: "open", id: a.id, key: a.key })).st, 404); assert.equal((await post({ op: "open", id: a.id, key: m.key })).st, 200);
m = (await post({ op: "news", ...own(a), text: "Moved indoors" })).invite; assert.equal((await post({ op: "open", id: a.id, key: m.key })).invite.news[0].text, "Moved indoors");

// Newborn: no date, no reply, and a parent has to agree
let b = await make("star", { date: "", gather: false }); assert.equal(b.v.rsvp.on, false);
const pay = async (x, plan) => { const c = await post({ op: "checkout", ...own(x), plan, amount: 1 }); assert.equal(c.st, 200, c.error); const order = c.url.split("/pay/")[1]; assert.equal((await post({ op: "confirm", ...own(x), order })).order.status, "pending", "coming back unlocks nothing"); assert.equal((await call(books, { op: "practicePay", order })).order.status, "paid"); return (await call(books, { op: "practice", order })).order; };
assert.match((await post({ op: "live", ...own(b), on: true })).error, /parent/); await post({ op: "edit", ...own(b), ...b.f, parent: true }); assert.equal((await post({ op: "live", ...own(b), on: true })).st, 402);
assert.equal((await pay(b, "ipremium")).amount, 900); assert.equal((await post({ op: "live", ...own(b), on: true })).st, 200);

// Guests add things: with permission, hidden until approved, and they can take them back
let c = await make("golden", { extras: I.EXTRAS, langs: ["en", "es"], words: { ...T("50 years"), ...{ es: { title: "50 años" } } } }); assert.equal(c.v.needs, "ifull");
assert.equal(await put(c.id, "host", "p0", c.owner, JPG), 200); assert.equal(await put(c.id, "host", "p1", c.owner, [1, 2, 3, 4]), 400, "not a photo"); assert.equal(await put(c.id, "host", "p1", c.key, JPG), 404);
c.f.photos = [{ n: 0, alt: "Us" }, { n: 3, alt: "" }]; await post({ op: "edit", ...own(c), ...c.f });
assert.equal((await pay(c, "iparty")).amount, 1900); assert.equal((await post({ op: "live", ...own(c), on: true })).st, 400, "a missing photo"); c.f.photos.pop(); await post({ op: "edit", ...own(c), ...c.f }); assert.equal((await post({ op: "live", ...own(c), on: true })).st, 402, "videos need the full package");
assert.equal((await pay(c, "ifull")).amount, 2000, "an upgrade costs the difference"); assert.equal((await post({ op: "live", ...own(c), on: true })).st, 200);
const add = { op: "add", id: c.id, key: c.key, by: "Nico", text: "They danced", photo: true, voice: { parts: 1, type: "audio/webm", secs: 5 } };
assert.equal((await post(add)).st, 400, "permission first"); let w = await post({ ...add, agreed: true, keep: false }); assert.equal(w.st, 200, w.error); assert.equal((await post({ op: "done", id: c.id, add: w.add, secret: w.secret })).st, 400, "unfinished upload");
assert.equal(await put(c.id, w.add, "p0", w.secret, JPG), 200); assert.equal(await put(c.id, w.add, "v0", w.secret, WEBM), 200); assert.equal((await post({ op: "done", id: c.id, add: w.add, secret: w.secret })).on, false);
assert.equal((await post({ op: "open", id: c.id, key: c.key })).invite.adds.length, 0, "waits for the host"); assert.equal(await get(c.id, w.add, "p0", c.key), 404); assert.equal(await get(c.id, w.add, "p0", c.owner), 200);
assert.equal((await post({ op: "allow", ...own(c), add: w.add, on: true })).st, 200); assert.equal(await get(c.id, w.add, "p0", c.key), 200); assert.equal((await post({ op: "manage", ...own(c) })).invite.adds[0].keep, false);
assert.equal((await post({ op: "group", ...own(c), group: "abcdef12" })).st, 200); assert.equal((await post({ op: "album", ...own(c), on: true })).st, 200); assert.equal((await post({ op: "open", id: c.id, key: c.key })).invite.album, true);
assert.equal((await post({ op: "undo", id: c.id, add: w.add, secret: "y".repeat(20) })).st, 404); assert.equal((await post({ op: "undo", id: c.id, add: w.add, secret: w.secret })).st, 200); assert.equal(await get(c.id, w.add, "p0", c.owner), 404, "really gone");
await post({ op: "edit", ...own(c), ...c.f, photos: [] }); assert.equal(await get(c.id, "host", "p0", c.owner), 404, "a removed photo is deleted");

// Gift cards: free, need a gift, keep the code for whoever has the link, and never ask for a date or a reply
{ const g = await make("present", { extras: ["wishes"], moments: [{ title: "x" }], questions: [{ q: "x" }], present: { code: "ABC 123", link: "javascript:alert(1)" } });
  assert.deepEqual([g.v.gather, g.v.rsvp.on, g.v.extras, g.v.moments, g.v.questions, g.v.present.link], [false, false, [], [], [], ""]);
  assert.equal((await post({ op: "live", ...own(g), on: true })).st, 400, "a gift is needed");
  g.f.present = { what: "Dinner for two", code: "ABC 123", pin: "9", link: "shop.example.com/redeem", until: "2030-01-31", note: "Ask for the terrace" };
  await post({ op: "edit", ...own(g), ...g.f }); const up = await post({ op: "live", ...own(g), on: true }); assert.equal(up.st, 200); assert.ok(up.invite.exp > Date.now() + 360 * 864e5);
  const seen = await post({ op: "open", id: g.id, key: g.key }); assert.deepEqual([seen.invite.present.code, seen.invite.present.link, seen.invite.kind], ["ABC 123", "https://shop.example.com/redeem", "gift"]);
  assert.equal((await post({ op: "open", id: g.id, key: "x".repeat(24) })).st, 404); assert.equal((await post({ op: "reply", id: g.id, key: g.key, answer: "yes", name: "N" })).st, 400); assert.equal((await post({ op: "add", id: g.id, key: g.key, by: "N", text: "x", agreed: true })).st, 400); }
// Everything in the ten designs saves, and unsafe values don't
for (const k of Object.keys(I.DESIGNS)) assert.equal((await make(k)).v.design, k);
let d = await make("modern", { online: "javascript:alert(1)", accent: "red;}", zone: "Nowhere/City", font: "x", pal: 99, date: "2030-02-31" }); assert.deepEqual([d.v.online, d.v.accent, d.v.zone, d.v.font, d.v.pal, d.v.date], ["", "", "UTC", "", 3, ""]);
// Deleted, and cleaned up when time is over
assert.equal((await post({ op: "delete", ...own(a) })).st, 200); assert.equal((await post({ op: "manage", ...own(a) })).st, 404);
const real = Date.now; Date.now = () => real() + 70 * 864e5; await clean(); Date.now = real; let left = 0; for (const side of ["", "-preview"]) if (await inviteOf(invites(side), d.id)) left++; assert.equal(left, 0, "old drafts go"); let kept = 0; for (const side of ["", "-preview"]) if (await inviteOf(invites(side), c.id)) kept++; assert.ok(kept, "paid ones stay"); assert.equal(STORES.length, 2);
console.log("invitations ok");
