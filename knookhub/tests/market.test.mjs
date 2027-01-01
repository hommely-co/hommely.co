// Run: node --test knookhub/tests/market.test.mjs  (no network, no Netlify needed: a memory store stands in for Netlify Blobs)
import test from "node:test";
import assert from "node:assert/strict";
import { makeHandler } from "../functions/market.mjs";
import { split, commissionRate, refundDue } from "../functions/lib/market-core.mjs";
import * as S from "../functions/lib/market-stripe.mjs";
import { createHmac } from "node:crypto";

export function memStore() {
  const m = new Map();
  return { m, async get(k) { return m.has(k) ? structuredClone(m.get(k)) : null; }, async setJSON(k, v) { m.set(k, structuredClone(v)); },
    async list({ prefix }) { return { blobs: [...m.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; } };
}
function client(env = { KNOOK_ADMIN_KEY: "admin-secret" }, fetchImpl) {
  const store = memStore(), h = makeHandler({ store, env, fetchImpl });
  const call = async (body, path = "/api/market", headers = {}) => {
    const r = await h(new Request("https://preview.example" + path, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }));
    return { status: r.status, ...(await r.json()) };
  };
  return { store, call };
}
const PRO = { op: "apply", name: "Ana Plumber", phone: "+1 905 000 0000", city: "Toronto", services: ["plumbing", "handyman"], consent: "yes", language: "en" };
const BOOK = { what: "Clogged sink", name: "Carl Customer", phone: "+1 416 000 0000", email: "carl@example.com", city: "Toronto", service: "plumbing", consent: "yes" };

async function bookedAndAccepted(c, price = 200) {
  const a = await c.call(PRO);
  await c.call({ op: "adminSetProvider", key: "admin-secret", providerId: a.providerId, status: "approved" });
  const b = await c.call({ op: "book", providerId: a.providerId, ...BOOK, date: "2099-01-10" });
  await c.call({ op: "respond", providerId: a.providerId, token: a.token, bookingId: b.bookingId, accept: true, price });
  return { a, b };
}

test("1. customer booking request needs name, phone, consent", async () => {
  const c = client(); const a = await c.call(PRO);
  await c.call({ op: "adminSetProvider", key: "admin-secret", providerId: a.providerId, status: "approved" });
  assert.equal((await c.call({ op: "book", providerId: a.providerId, what: "x" })).status, 400);
  const b = await c.call({ op: "book", providerId: a.providerId, ...BOOK });
  assert.ok(b.ok && b.bookingId && b.token.length > 20);
  const v = await c.call({ op: "booking", bookingId: b.bookingId, token: b.token });
  assert.equal(v.booking.status, "requested");
  assert.equal((await c.call({ op: "booking", bookingId: b.bookingId, token: "wrong" })).status, 403);
  assert.equal(v.booking.tokenHash, undefined);
});

test("2-3. provider registers (pending, not searchable), admin approves (searchable)", async () => {
  const c = client(); const a = await c.call(PRO);
  assert.ok(a.providerId && a.token);
  assert.equal((await c.call({ op: "search", city: "Toronto", service: "plumbing" })).providers.length, 0);
  assert.equal((await c.call({ op: "adminSetProvider", key: "nope", providerId: a.providerId, status: "approved" })).status, 403);
  await c.call({ op: "adminSetProvider", key: "admin-secret", providerId: a.providerId, status: "approved" });
  const portal = await c.call({ op: "portal", providerId: a.providerId, token: a.token });
  assert.equal(portal.provider.status, "approved");
  const stored = [...c.store.m.values()].find((x) => x.id === a.providerId);
  assert.notEqual(stored.tokenHash, a.token, "token is stored hashed");
});

test("4. search by service, city, price; other countries not launched", async () => {
  const c = client(); const a = await c.call(PRO);
  await c.call({ op: "adminSetProvider", key: "admin-secret", providerId: a.providerId, status: "approved" });
  await c.call({ op: "updateProfile", providerId: a.providerId, token: a.token, priceFrom: "80", priceUnit: "hour", availability: "Weekdays" });
  assert.equal((await c.call({ op: "search", city: "toronto", service: "plumbing" })).providers.length, 1);
  assert.equal((await c.call({ op: "search", city: "Toronto", service: "pets" })).providers.length, 0);
  assert.equal((await c.call({ op: "search", city: "Toronto", maxPrice: "50" })).providers.length, 0);
  assert.equal((await c.call({ op: "search", city: "Toronto", maxPrice: "100" })).providers.length, 1);
  const co = await c.call({ op: "search", country: "CO", city: "Bogotá" });
  assert.equal(co.launched, false); assert.equal(co.providers.length, 0);
  const pub = (await c.call({ op: "search", city: "Toronto" })).providers[0];
  assert.equal(pub.phone, undefined, "no provider phone in public search");
});

test("5-6. provider accepts with a price; commission 15% calculated", async () => {
  const c = client(); const { a, b } = await bookedAndAccepted(c, 200);
  const v = (await c.call({ op: "booking", bookingId: b.bookingId, token: b.token })).booking;
  assert.equal(v.status, "accepted");
  assert.deepEqual([v.quote.amount, v.quote.commission, v.quote.provider], [20000, 3000, 17000]);
  // another provider cannot answer this booking
  const other = await c.call({ ...PRO, name: "Other" });
  assert.equal((await c.call({ op: "respond", providerId: other.providerId, token: other.token, bookingId: b.bookingId, accept: true, price: 1 })).status, 403);
});

test("7. test payment (no money moves) only after acceptance", async () => {
  const c = client(); const a = await c.call(PRO);
  await c.call({ op: "adminSetProvider", key: "admin-secret", providerId: a.providerId, status: "approved" });
  const b = await c.call({ op: "book", providerId: a.providerId, ...BOOK });
  assert.equal((await c.call({ op: "pay", bookingId: b.bookingId, token: b.token })).status, 409);
  await c.call({ op: "respond", providerId: a.providerId, token: a.token, bookingId: b.bookingId, accept: true, price: "149.99" });
  const p = await c.call({ op: "pay", bookingId: b.bookingId, token: b.token });
  assert.equal(p.booking.status, "paid"); assert.equal(p.booking.payment.mode, "test");
});

test("8. commission is configurable and rounds to the cent", () => {
  assert.equal(commissionRate("CA", "plumbing"), 0.15);
  assert.deepEqual(split(14999, 0.15), { amount: 14999, rate: 0.15, commission: 2250, provider: 12749 });
  assert.throws(() => split(0, 0.15));
});

test("9. completion makes the payout eligible; admin records a simulated payout; earnings add up", async () => {
  const c = client(); const { a, b } = await bookedAndAccepted(c, 200);
  await c.call({ op: "pay", bookingId: b.bookingId, token: b.token });
  assert.equal((await c.call({ op: "adminPayout", key: "admin-secret", bookingId: b.bookingId })).status, 409, "not before completion");
  await c.call({ op: "complete", providerId: a.providerId, token: a.token, bookingId: b.bookingId });
  assert.equal((await c.call({ op: "adminPayout", key: "admin-secret", bookingId: b.bookingId })).ok, true);
  const portal = await c.call({ op: "portal", providerId: a.providerId, token: a.token });
  assert.deepEqual([portal.earnings.gross, portal.earnings.commission, portal.earnings.net, portal.earnings.paidOut], [20000, 3000, 17000, 17000]);
  assert.equal((await c.call({ op: "review", bookingId: b.bookingId, token: b.token, stars: 5, text: "Great" })).ok, true);
  assert.equal((await c.call({ op: "review", bookingId: b.bookingId, token: b.token, stars: 5 })).status, 409, "one review per booking");
  const m = await c.call({ op: "adminMetrics", key: "admin-secret" });
  assert.deepEqual([m.paidBookings, m.completedBookings, m.money.gross, m.money.net, m.activeProviders, m.visits], [1, 1, 20000, 3000, 1, null]);
});

test("10. cancellations and refunds", async () => {
  const c = client();
  // customer cancels before paying: no refund needed
  let { a, b } = await bookedAndAccepted(c);
  assert.equal((await c.call({ op: "cancel", bookingId: b.bookingId, token: b.token })).booking.status, "cancelled");
  // customer cancels a paid booking well before the date: full refund, commission not kept
  ({ a, b } = await bookedAndAccepted(c));
  await c.call({ op: "pay", bookingId: b.bookingId, token: b.token });
  const r = await c.call({ op: "cancel", bookingId: b.bookingId, token: b.token });
  assert.equal(r.booking.status, "refunded"); assert.equal(r.booking.payment.refunded, 20000);
  // provider cancels a paid booking: full refund
  ({ a, b } = await bookedAndAccepted(c));
  await c.call({ op: "pay", bookingId: b.bookingId, token: b.token });
  assert.equal((await c.call({ op: "cancel", providerId: a.providerId, token: a.token, bookingId: b.bookingId })).booking.status, "refunded");
  // late customer cancellation is refused and sent to the provider / Knook Hub
  const late = { status: "paid", date: "2000-01-01", quote: { amount: 5000 } };
  assert.equal(refundDue(late, "customer"), 0); assert.equal(refundDue(late, "admin"), 5000);
  const m = await c.call({ op: "adminMetrics", key: "admin-secret" });
  assert.equal(m.refunded, 2); assert.equal(m.money.net, 0); assert.equal(m.money.refunds, 40000);
});

test("payments: live keys stay off without owner approval", () => {
  assert.equal(S.stripeMode({}), "off");
  assert.equal(S.stripeMode({ STRIPE_SECRET_KEY: "sk_test_x" }), "test");
  assert.equal(S.stripeMode({ STRIPE_SECRET_KEY: "sk_live_x" }), "blocked");
  assert.equal(S.stripeMode({ STRIPE_SECRET_KEY: "sk_live_x", KNOOK_PAYMENTS_LIVE: "approved" }), "live");
});

test("payments: Stripe test mode sends commission as application fee to the provider's account", async () => {
  const calls = [];
  const fake = async (url, init) => { calls.push({ url, body: new URLSearchParams(init.body) });
    return new Response(JSON.stringify({ id: "cs_test_1", url: "https://checkout.stripe.test/cs_test_1" }), { status: 200 }); };
  const c = client({ KNOOK_ADMIN_KEY: "admin-secret", STRIPE_SECRET_KEY: "sk_test_abc", STRIPE_WEBHOOK_SECRET: "whsec_1" }, fake);
  const { a, b } = await bookedAndAccepted(c, 100);
  const key = "prov/" + a.providerId, p = await c.store.get(key);
  p.stripeAccountId = "acct_123"; p.payoutsEnabled = true; await c.store.setJSON(key, p);
  const r = await c.call({ op: "pay", bookingId: b.bookingId, token: b.token });
  assert.equal(r.redirect, "https://checkout.stripe.test/cs_test_1");
  const body = calls[0].body;
  assert.equal(body.get("payment_intent_data[application_fee_amount]"), "1500");
  assert.equal(body.get("payment_intent_data[transfer_data][destination]"), "acct_123");
  assert.equal(body.get("line_items[0][price_data][currency]"), "cad");
  // signed webhook marks the booking paid; a bad signature is rejected
  const ev = JSON.stringify({ type: "checkout.session.completed", livemode: false, data: { object: { payment_status: "paid", payment_intent: "pi_1", metadata: { knook_booking: b.bookingId } } } });
  const t = Math.floor(Date.now() / 1000), sig = createHmac("sha256", "whsec_1").update(`${t}.${ev}`).digest("hex");
  assert.equal((await c.call(ev, "/api/market/stripe", { "stripe-signature": `t=${t},v1=bad` })).status, 400);
  assert.equal((await c.call(ev, "/api/market/stripe", { "stripe-signature": `t=${t},v1=${sig}` })).received, true);
  assert.equal((await c.call({ op: "booking", bookingId: b.bookingId, token: b.token })).booking.status, "paid");
});
