// Celebration Books and payments: node scripts/homfetti-books-test.mjs
process.env.HOMFETTI_MEMORY = "1";
import assert from "node:assert/strict";
import * as P from "../netlify/lib/homfetti-pay.mjs";
import * as acc from "../netlify/lib/homfetti-account.mjs";
import { shop, settle } from "../netlify/lib/homfetti-book-store.mjs";
const { default: api } = await import("../netlify/functions/homfetti-books.mjs"), { default: hook } = await import("../netlify/functions/homfetti-pay-hook.mjs");
let ip = 1, country = "CA";
const ctx = () => ({ ip: String(ip), geo: { country: { code: country } } });
const post = async (b) => { const r = await api(new Request("http://l/api/homfetti-books", { method: "POST", body: JSON.stringify(b) }), ctx()); return { st: r.status, ...(await r.json()) }; };
const put = async (id, page, part, key, bytes) => (await api(new Request(`http://l/x?id=${id}&page=${page}&part=${part}`, { method: "PUT", headers: { "x-book-key": key }, body: new Uint8Array(bytes) }), ctx())).status;
const get = async (id, page, part, key) => (await api(new Request(`http://l/x?id=${id}&page=${page}&part=${part}`, { headers: { "x-book-key": key } }), ctx())).status;
const send = async (raw, sig) => (await hook(new Request("http://l/h", { method: "POST", headers: { "stripe-signature": sig }, body: raw }), ctx())).status;
const JPG = [0xff, 0xd8, 0xff, 1, 2, 3], base = { to: "Rosa", from: "The whole family", occasion: "birthday", lang: "en" };
const page = async (id, invite, by, more = {}) => { const a = await post({ op: "add", id, invite, by, text: "Happy birthday from " + by, ...more }); assert.equal(a.st, 200, a.error); if (more.photo) assert.equal(await put(id, a.page, "photo", a.secret, JPG), 200); assert.equal((await post({ op: "done", id, page: a.page, secret: a.secret })).st, 200); return a; };
const make = async (n = 0, more = {}) => { ip++; const c = await post({ op: "create", ...base, ...more }); assert.equal(c.st, 200, c.error); const m = await post({ op: "manage", ...c }); for (let i = 0; i < n; i++) { ip++; await page(c.id, m.book.invite, "Person " + i); } return { id: c.id, owner: c.owner, key: m.book.key, invite: m.book.invite }; };

// A free book, start to finish
assert.equal((await post({ op: "create", from: "x" })).st, 400); assert.match((await post({ op: "create", from: "x", ui: "es" })).error, /Para quién/);
let b = await make(2); const pic = await page(b.id, b.invite, "Leo", { photo: true });
assert.equal((await post({ op: "invited", id: b.id, invite: b.invite })).book.count, 3); assert.equal((await post({ op: "invited", id: b.id, invite: b.key })).st, 404, "the reader's key doesn't open the guest door");
assert.ok(!JSON.stringify(await post({ op: "invited", id: b.id, invite: b.invite })).includes("Happy birthday"), "guests don't see other pages");
assert.equal((await post({ op: "open", id: b.id, key: b.key })).st, 404, "closed until it's sent"); assert.equal((await post({ op: "send", id: b.id, owner: b.invite })).st, 404, "only the organizer sends");
assert.equal((await post({ op: "send", ...b })).book.state, "sent"); let o = await post({ op: "open", id: b.id, key: b.key }); assert.equal(o.book.pages.length, 3);
assert.equal(await get(b.id, pic.page, "photo", b.key), 200); assert.equal(await get(b.id, pic.page, "photo", b.invite), 404); assert.equal((await post({ op: "add", id: b.id, invite: b.invite, by: "Late", text: "hi" })).st, 400, "sent books are closed");
assert.equal((await post({ op: "undo", id: b.id, page: pic.page, secret: "x".repeat(20) })).st, 404); assert.equal((await post({ op: "undo", id: b.id, page: pic.page, secret: pic.secret })).st, 200); assert.equal(await get(b.id, pic.page, "photo", b.key), 404, "a guest can take their page back");
assert.equal((await post({ op: "react", id: b.id, key: b.key, kind: "love" })).st, 200); assert.equal((await post({ op: "manage", ...b })).book.reaction, "love");
assert.equal((await post({ op: "delete", ...b })).st, 200); assert.equal((await post({ op: "open", id: b.id, key: b.key })).st, 404);
b = await make(); let a = await post({ op: "add", id: b.id, invite: b.invite, by: "Ana", photo: true }); assert.equal((await post({ op: "done", id: b.id, page: a.page, secret: a.secret })).st, 400, "unfinished upload"); assert.equal(await put(b.id, a.page, "photo", a.secret, [1, 2, 3, 4]), 400, "not a photo");
assert.equal((await post({ op: "create", ...base, gift: { link: "javascript:alert(1)" } })).st, 400);

// Bigger books need a plan, and the server decides, not the page
b = await make(5); assert.equal((await post({ op: "manage", ...b })).book.needs, "card"); assert.equal((await post({ op: "send", ...b })).st, 402);
const later = Date.now() + 864e5, x = await make(1, { openAt: later, game: true, gift: { title: "A trip" } }); assert.equal((await post({ op: "manage", ...x })).book.needs, "party");
let c = await post({ op: "checkout", ...b, plan: "card", amount: 1 }); assert.equal(c.st, 200, c.error); const oid = c.url.split("/pay/")[1];
assert.equal((await post({ op: "checkout", ...b, plan: "card" })).url, c.url, "a double tap opens the same checkout");
assert.equal((await post({ op: "confirm", ...b, order: oid })).order.status, "pending", "coming back from checkout unlocks nothing"); assert.equal((await post({ op: "send", ...b })).st, 402);
assert.equal((await post({ op: "practicePay", order: oid })).order.status, "paid"); assert.equal((await post({ op: "practicePay", order: oid })).st, 200); let v = await post({ op: "manage", ...b }); assert.equal(v.book.plan, "card"); assert.equal(v.orders.length, 1); assert.equal(v.orders[0].amount, 900);
c = await post({ op: "checkout", ...b, plan: "group" }); const up = c.url.split("/pay/")[1]; assert.equal((await post({ op: "practice", order: up })).order.amount, 3000, "an upgrade costs the difference"); assert.equal((await post({ op: "checkout", ...b, plan: "card" })).st, 400, "not twice");
assert.equal((await post({ op: "send", ...b })).st, 200);
// Opening early gives nothing away
await post({ op: "practicePay", order: (await post({ op: "checkout", ...x, plan: "party" })).url.split("/pay/")[1] }); assert.equal((await post({ op: "send", ...x })).st, 200);
o = await post({ op: "open", id: x.id, key: x.key }); assert.equal(o.book.locked, true); assert.ok(!/A trip|Person 0|pages|gift/.test(JSON.stringify(o))); const pg = (await post({ op: "manage", ...x })).book.pages[0].id; assert.equal(await get(x.id, pg, "photo", x.key), 403); assert.equal((await post({ op: "opened", id: x.id, key: x.key })).st, 400);

// Real Stripe messages
process.env.STRIPE_SECRET_KEY = "sk_test_x"; process.env.STRIPE_WEBHOOK_SECRET = "whsec_t"; const calls = [], paidNow = {};
globalThis.fetch = async (u, q) => { calls.push([String(u), q.body || "", q.headers["idempotency-key"]]); const f = new URLSearchParams(q.body || ""); if (/refunds$/.test(u)) return Response.json({ id: "re_1" }); if (/expire$/.test(u)) return Response.json({}); if (q.method === "GET") return Response.json(paidNow[String(u).split("/").pop()] || { id: "cs_test_z", payment_status: "unpaid", livemode: false }); return Response.json({ id: "cs_test_" + f.get("client_reference_id"), url: "https://checkout.stripe.com/c/" + f.get("client_reference_id") }); };
const evt = (id, type, obj, live = false) => JSON.stringify({ id, type, livemode: live, data: { object: obj } }), ses = (oid, more = {}) => ({ id: "cs_test_" + oid, payment_status: "paid", amount_total: 3900, currency: "cad", payment_intent: "pi_" + oid, livemode: false, metadata: { order: oid }, customer_details: { email: "Ana@x.com" }, ...more });
b = await make(25); c = await post({ op: "checkout", ...b, plan: "group" }); assert.match(c.url, /checkout\.stripe\.com/); let q = c.url.split("/").pop(); const form = new URLSearchParams(calls[0][1]); assert.equal(form.get("line_items[0][price_data][unit_amount]"), "3900"); assert.equal(form.get("payment_intent_data[metadata][order]"), q); assert.equal(calls[0][2], q);
let raw = evt("evt_1", "checkout.session.completed", ses(q)); assert.equal(await send(raw, "t=1,v1=00"), 400); assert.equal(await send(raw, P.sign(raw, "wrong")), 400, "forged"); assert.equal(await send(raw, P.sign(raw, "whsec_t", Date.now() - 6e5)), 400, "too old"); assert.equal(await send(raw + " ", P.sign(raw, "whsec_t")), 400, "changed on the way");
const plan = async () => (await post({ op: "manage", ...b })).book.plan; assert.equal(await plan(), "free");
let bad = evt("evt_2", "checkout.session.completed", ses(q, { amount_total: 100 })); assert.equal(await send(bad, P.sign(bad, "whsec_t")), 400, "wrong amount"); bad = evt("evt_3", "checkout.session.completed", ses(q), true); assert.equal(await send(bad, P.sign(bad, "whsec_t")), 400, "live message in test mode");
let slow = evt("evt_4", "checkout.session.completed", ses(q, { payment_status: "unpaid" })); assert.equal(await send(slow, P.sign(slow, "whsec_t")), 200); assert.equal(await plan(), "free", "bank payment still on its way");
assert.equal(await send(raw, P.sign(raw, "whsec_t")), 200); assert.equal(await plan(), "group"); assert.equal(await send(raw, P.sign(raw, "whsec_t")), 200); assert.equal((await post({ op: "manage", ...b })).orders.length, 1, "the same message twice counts once");
await post({ op: "send", ...b }); let ref = evt("evt_5", "charge.refunded", { payment_intent: "pi_" + q, amount_refunded: 1000 }); await send(ref, P.sign(ref, "whsec_t")); assert.equal(await plan(), "group", "part of the money back keeps the plan");
ref = evt("evt_6", "charge.refunded", { payment_intent: "pi_" + q, amount_refunded: 3900 }); await send(ref, P.sign(ref, "whsec_t")); assert.equal(await plan(), "free"); assert.equal((await post({ op: "open", id: b.id, key: b.key })).st, 402); raw = evt("evt_7", "checkout.session.completed", ses(q)); await send(raw, P.sign(raw, "whsec_t")); assert.equal(await plan(), "free", "a late message can't undo a refund");
ref = evt("evt_8", "charge.refunded", { payment_intent: "pi_someone_else", amount_refunded: 5 }); assert.equal(await send(ref, P.sign(ref, "whsec_t")), 200, "other Hommely charges are ignored");
// No message arrived: Stripe is asked, and only its answer counts
b = await make(4); q = (await post({ op: "checkout", ...b, plan: "card" })).url.split("/").pop(); assert.equal((await post({ op: "confirm", ...b, order: q })).order.status, "pending"); paidNow["cs_test_" + q] = ses(q, { amount_total: 900 }); assert.equal((await post({ op: "confirm", ...b, order: q })).order.status, "paid"); assert.equal(await plan(), "card");
// Changing plan closes the first checkout; paying both anyway is flagged
b = await make(4); q = (await post({ op: "checkout", ...b, plan: "card" })).url.split("/").pop(); const q2 = (await post({ op: "checkout", ...b, plan: "group" })).url.split("/").pop(); assert.ok(calls.some((z) => z[0].endsWith(`cs_test_${q}/expire`)));
const { s } = shop({}); await settle(s, q2, P.factsOf(ses(q2))); await settle(s, q, P.factsOf(ses(q, { amount_total: 900 })));

// The owner page
process.env.HOMFETTI_ADMIN_KEY = "a long secret"; const boss = (m) => post({ op: "boss", key: "a long secret", ...m }); ip = 900; assert.equal((await post({ op: "boss", key: "preview" })).st, 403); let r = await boss(); assert.equal(r.st, 200, r.error);
assert.ok(r.orders.find((z) => z.id === q).extra); const cad = r.sum.totals.find((t) => t.currency === "cad"); assert.equal(cad.sales, 3900 + 900 + 3900 + 900); assert.equal(cad.refunds, 3900); assert.equal(cad.net, cad.sales - cad.refunds); assert.equal(r.sum.repeat, 1); assert.ok(r.sum.seen.created > 5);
assert.equal((await boss({ what: "refund", order: q })).st, 200); assert.ok(calls.some((z) => /refunds$/.test(z[0]) && z[2] === "refund-" + q)); assert.equal((await boss({ what: "refund", order: q })).st, 400, "once"); assert.equal(await plan(), "group");
assert.equal((await boss({ what: "prices", prices: { prices: { cad: { card: 900, party: 800, group: 3900 } } } })).st, 400); assert.equal((await boss({ what: "prices", prices: { prices: { cad: { card: 1000, party: 2000, group: 4000 }, usd: { card: 700, party: 1500, group: 2900 } } } })).st, 200);
country = "US"; assert.equal((await post({ op: "plans" })).currency, "usd"); country = "JP"; assert.equal((await post({ op: "plans" })).currency, "cad"); country = "CA";
for (let i = 0; i < 12; i++) r = await post({ op: "boss", key: "guess" + i }); assert.equal(r.st, 429, "no guessing");

// The public site: closed until a live key AND the owner's switch
process.env.HOMFETTI_CONTEXT = "production"; ip = 950; assert.equal(P.mode(true), "off", "a test key never sells on the public site"); b = await make(4); assert.equal((await post({ op: "checkout", ...b, plan: "card" })).st, 503); assert.equal((await post({ op: "practicePay", order: q })).st, 404); raw = evt("evt_9", "checkout.session.completed", ses(q)); assert.equal(await send(raw, P.sign(raw, "whsec_t")), 400);
process.env.STRIPE_SECRET_KEY = "sk_live_x"; assert.equal(P.mode(true), "off"); process.env.HOMFETTI_PAYMENTS = "live"; assert.equal(P.mode(true), "live"); assert.equal(P.mode(false), "demo", "a live key is never used on a preview"); delete process.env.HOMFETTI_ADMIN_KEY; assert.equal((await post({ op: "boss", key: "preview" })).st, 403);

// Books follow the person's account
const ac = acc.newAccount(), own = "a".repeat(28); acc.mergeBooks(ac, { books: { abcdefghijk2: { owner: own, to: "Rosa", at: 5e12 } } }); assert.equal(ac.books.abcdefghijk2.owner, own); acc.mergeBooks(ac, { booksGone: ["abcdefghijk2"], books: { abcdefghijk2: { owner: own } } }); assert.deepEqual(ac.books, {});
console.log("homfetti: celebration books + payments ok");
