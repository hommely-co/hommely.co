// Full order journey against a stand-in for Stripe: no network and no real card.
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { PRODUCTS, productUrl } from "../netlify/lib/shop-catalog.mjs";
import { createCheckout, getOrder, publicOrder, verifyWebhook, handleEvent, requireAdmin, salesReport, paymentMode } from "../netlify/lib/shop-core.mjs";

const db = new Map();
const store = {
  async get(k) { return db.has(k) ? JSON.parse(db.get(k)) : null; },
  async setJSON(k, v) { db.set(k, JSON.stringify(v)); },
  async list({ prefix }) { return { blobs: [...db.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; },
};
const env = { STRIPE_SECRET_KEY: "sk_test_x", STRIPE_WEBHOOK_SECRET: "whsec_x", SHOP_ADMIN_KEY: "admin" };
const sessions = new Map();
let sent;
const fetchImpl = async (url, o) => {
  if (o.method === "POST") {
    sent = new URLSearchParams(o.body);
    const id = "cs_test_" + sessions.size, amount = Number(sent.get("line_items[0][price_data][unit_amount]"));
    const s = { id, url: "https://checkout.stripe.com/" + id, payment_status: "unpaid", amount_subtotal: amount, amount_total: amount, currency: "cad",
      payment_intent: "pi_" + sessions.size, metadata: { order_token: sent.get("metadata[order_token]") } };
    sessions.set(id, s);
    return Response.json(s);
  }
  return Response.json(sessions.get(url.split("/").pop()));
};
const ctx = { env, store, fetchImpl, isProduction: false };

assert.equal(new Set(PRODUCTS.map((p) => p.sku)).size, 5, "five unique SKUs");
assert.equal(new Set(PRODUCTS.map((p) => productUrl(p))).size, 5, "one page per product");
assert.deepEqual(PRODUCTS.map((p) => [p.brand, p.price]), [["knookhub", 1699], ["knookhub", 1299], ["homfetti", 799], ["homfetti", 1099], ["hommely", 999]]);

const live = { ...env, STRIPE_SECRET_KEY: "sk_live_x" };
assert.throws(() => paymentMode({}, true), /not set up/);
assert.throws(() => paymentMode(env, true), /does not match/, "a test key can't give files away on the live site");
assert.throws(() => paymentMode(live, false), /does not match/, "a preview can't charge a real card");
assert.throws(() => paymentMode(live, true), /tax/, "live sales wait for a tax decision");
assert.equal(paymentMode({ ...live, SHOP_TAX: "none" }, true), "live");

for (const p of PRODUCTS) {
  const { url, token } = await createCheckout({ ...ctx, origin: "https://hommely.co", input: { sku: p.sku, lang: "es", price: "1", utm_source: "instagram", utm_content: "post<1>" } });
  assert.match(url, /^https:\/\/checkout\.stripe\.com\//);
  assert.equal(sent.get("line_items[0][price_data][unit_amount]"), String(p.price), "the price comes from the catalog, not the browser");
  assert.equal(sent.get("line_items[0][price_data][currency]"), "cad");
  assert.equal(sent.get("cancel_url"), productUrl(p, "es"));
  assert.equal(sent.get("metadata[utm_content]"), "post1");
  // Declined or abandoned: still locked
  let o = await getOrder({ ...ctx, token });
  assert.equal(o.status, "pending");
  assert.equal(publicOrder(o).total, undefined);
  // Paid
  sessions.get(o.sessionId).payment_status = "paid";
  o = await getOrder({ ...ctx, token });
  assert.equal(o.status, "paid");
  assert.equal(publicOrder(o).value, p.price / 100);
}
await assert.rejects(createCheckout({ ...ctx, origin: "x", input: { sku: "FREE" } }), /Unknown product/);
await assert.rejects(getOrder({ ...ctx, token: "../o" }), /not found/);
await assert.rejects(getOrder({ ...ctx, token: "a".repeat(48) }), /not found/);

// Webhook: signature, payment, repeat, then full refund closes the download
const body = (type, object) => JSON.stringify({ type, data: { object } });
const sign = (b, t = Math.floor(Date.now() / 1000), s = "whsec_x") => `t=${t},v1=${createHmac("sha256", s).update(`${t}.${b}`).digest("hex")}`;
const { token } = await createCheckout({ ...ctx, origin: "https://hommely.co", input: { sku: "HOM-MOVEIN-001" } });
const session = { ...sessions.get((await store.get("o/" + token)).sessionId), payment_status: "paid" };
const paid = body("checkout.session.completed", session);
assert.throws(() => verifyWebhook(paid, sign(paid, undefined, "wrong"), env.STRIPE_WEBHOOK_SECRET), /signature/);
assert.throws(() => verifyWebhook(paid, sign(paid, 1), env.STRIPE_WEBHOOK_SECRET), /signature/, "old events are refused");
assert.equal(await handleEvent({ store, event: verifyWebhook(paid, sign(paid), env.STRIPE_WEBHOOK_SECRET) }), "paid");
await handleEvent({ store, event: JSON.parse(paid) });
let r = await salesReport({ store });
assert.equal(r.allTime.orders, 6, "a repeated event is counted once");
assert.equal(r.allTime.revenue, 16.99 + 12.99 + 7.99 + 10.99 + 9.99 * 2);
assert.equal(await handleEvent({ store, event: JSON.parse(body("charge.refunded", { refunded: true, payment_intent: session.payment_intent })) }), "refunded");
await handleEvent({ store, event: JSON.parse(paid) });
assert.equal((await getOrder({ ...ctx, token })).status, "refunded", "a late event can't reopen a refund");
r = await salesReport({ store });
assert.equal(r.allTime.orders, 5);
assert.equal(r.campaigns["instagram / post1"].orders, 5);

// Stripe Tax on: tax is added on top and the product is marked as digital
await createCheckout({ ...ctx, env: { ...env, SHOP_TAX: "stripe" }, origin: "https://hommely.co", input: { sku: "KNK-RENO-001" } });
assert.equal(sent.get("automatic_tax[enabled]"), "true");
assert.equal(sent.get("line_items[0][price_data][tax_behavior]"), "exclusive");
assert.throws(() => requireAdmin(env, "Bearer nope"), /Not allowed/);
assert.throws(() => requireAdmin({}, "Bearer undefined"), /Not allowed/);
requireAdmin(env, "Bearer admin");
console.log("shop: catalog, checkout, paid/unpaid, refund, webhook, tax and report ok");
