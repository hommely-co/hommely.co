// Hommely Digital products, /api/products and /api/products/hook (Stripe).
// In Stripe, point a webhook at /api/products/hook with: checkout.session.completed,
// checkout.session.async_payment_succeeded, charge.refunded. Its signing secret goes in PRODUCTS_WEBHOOK_SECRET.
import { getStore } from "@netlify/blobs";
import * as P from "../lib/products-core.mjs";

export const config = { path: ["/api/products", "/api/products/hook"] };
const mem = new Map(); let n = 0;
function memStore() {
  return {
    async getWithMetadata(k) { const v = mem.get(k); return v ? { data: JSON.parse(v.d), etag: v.e } : null; },
    async setJSON(k, d, o = {}) { const c = mem.get(k); if ((o.onlyIfNew && c) || (o.onlyIfMatch && c?.e !== o.onlyIfMatch)) return { modified: false }; mem.set(k, { d: JSON.stringify(d), e: String(++n) }); return { modified: true }; },
    async list({ prefix }) { return { blobs: [...mem.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; },
  };
}
export function where(context) {
  const c = process.env.PRODUCTS_MEMORY ? process.env.PRODUCTS_CONTEXT || "dev" : context?.deploy?.context || "production";
  const isPublic = c === "production";
  return { isPublic, s: process.env.PRODUCTS_MEMORY ? memStore() : getStore({ name: isPublic ? "hommely-products" : "hommely-products-preview", consistency: "strong" }) };
}
async function change(s, key, make, fn) {
  for (let i = 0; i < 6; i++) {
    const r = await s.getWithMetadata(key, { type: "json" });
    if (!r && !make) throw new P.HttpError(404, "We couldn't find that order.");
    const d = r?.data || make(), out = await fn(d);
    if ((await s.setJSON(key, d, r ? { onlyIfMatch: r.etag } : { onlyIfNew: true })).modified) return out;
    await new Promise((ok) => setTimeout(ok, 30 + Math.random() * 90));
  }
  throw new P.HttpError(409, "Please try again.");
}
const load = async (s, id) => (P.isOrder(id) ? (await s.getWithMetadata("o/" + id, { type: "json" }))?.data || null : null);
const day = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
const tally = async (s, what) => { try { await change(s, "m/" + day(), () => ({}), (c) => { c[what] = (c[what] || 0) + 1; }); } catch { /* a missed count is fine */ } };
async function all(s, prefix) {
  const keys = (await s.list({ prefix })).blobs.map((b) => b.key), out = {};
  for (let i = 0; i < keys.length; i += 25) (await Promise.all(keys.slice(i, i + 25).map((k) => s.getWithMetadata(k, { type: "json" })))).forEach((r, j) => { if (r?.data) out[keys[i + j]] = r.data; });
  return out;
}
async function settle(s, id, facts) {
  if (!(await load(s, id))) return null;
  const o = await change(s, "o/" + id, null, (x) => { P.markPaid(x, facts); return x; });
  if (o.pi) await s.setJSON("pi/" + o.pi, { o: o.id });
  return o;
}
// Check with Stripe ourselves: covers a webhook that is late or not set up yet on a preview.
async function fresh(s, o, fetchImpl) {
  if (o.status !== "pending" || !o.session || o.mode === "demo") return o;
  const f = await P.askStripe(o.session, fetchImpl).catch(() => null);
  return f?.paid && f.order === o.id ? (await settle(s, o.id, f)) || o : o;
}

const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
export function makeHandler({ fetchImpl } = {}) {
  return async (req, context) => {
    const { s, isPublic } = where(context), m = P.mode(isPublic), url = new URL(req.url);
    try {
      if (url.pathname.endsWith("/hook")) {
        if (req.method !== "POST") return new Response("Use POST.", { status: 405 });
        const raw = await req.text(); if (raw.length > 300000) return new Response("Too big.", { status: 413 });
        const secret = m === "demo" ? "" : process.env.PRODUCTS_WEBHOOK_SECRET || "";
        if (!P.signed(raw, req.headers.get("stripe-signature"), secret)) return new Response("bad signature", { status: 400 });
        const ev = JSON.parse(raw), ob = ev.data?.object || {};
        if (ev.type === "checkout.session.completed" || ev.type === "checkout.session.async_payment_succeeded") { const f = P.factsOf(ob); if (f.paid && P.isOrder(f.order)) await settle(s, f.order, f); }
        if (ev.type === "charge.refunded" && ob.payment_intent) { const pi = (await s.getWithMetadata("pi/" + ob.payment_intent, { type: "json" }))?.data; if (pi) await change(s, "o/" + pi.o, null, (o) => P.markRefund(o, ob.amount_refunded)); }
        return new Response("ok");
      }
      if (req.method === "GET") {
        const product = url.searchParams.get("product") || "movein", country = context?.geo?.country?.code || "";
        const q = P.isProduct(product) ? P.quote(product, url.searchParams.get("currency") || P.currencyFor(country)) : null;
        return json({ mode: m, selling: m !== "off", price: q, catalog: Object.fromEntries(Object.entries(P.PRODUCTS).map(([k, v]) => [k, { ready: v.ready, name: v.name }])) });
      }
      if (req.method !== "POST") return json({ error: "Use GET or POST." }, 405);
      const b = await req.json().catch(() => ({})), op = String(b.op || "");
      if (op === "event") { if (P.EVENTS.includes(b.event)) await tally(s, b.event); return json({ ok: true }); }
      if (op === "checkout") {
        if (m === "off") throw new P.HttpError(403, "Purchases aren't open yet. You can keep using the free preview.");
        const country = context?.geo?.country?.code || "", q = P.quote(String(b.product || ""), String(b.currency || P.currencyFor(country)));
        const { order, key } = P.newOrder(q, m, country);
        const origin = (process.env.URL && isPublic ? process.env.URL : url.origin).replace(/\/$/, "");
        const c = await P.openCheckout(order, origin, b.lang, fetchImpl); order.session = c.id;
        await s.setJSON("o/" + order.id, order); await tally(s, q.product + ":checkout");
        return json({ order: order.id, key, url: c.url, mode: m, amount: q.amount, currency: q.currency });
      }
      if (op === "practice-pay") {
        if (m !== "demo") throw new P.HttpError(403, "Practice payments only work on previews without a payment key.");
        const o = await load(s, b.order); if (!o || !P.keyFits(o, b.key)) throw new P.HttpError(404, "We couldn't find that order.");
        return json({ license: P.license(await settle(s, o.id, { mode: "demo", amount: o.amount, currency: o.currency, pi: "demo_" + o.id })) });
      }
      if (op === "license") { // check a license, also to restore it on another device
        let o = await load(s, b.order); if (!o || !P.keyFits(o, b.key)) throw new P.HttpError(404, "That order number and key don't match. Check both and try again.");
        o = await fresh(s, o, fetchImpl); return json({ license: P.license(o), receipt: P.receipt(o) });
      }
      if (op === "owner" || op === "refund") {
        if (!P.isOwner(b.ownerKey, isPublic)) throw new P.HttpError(403, "That owner key isn't right.");
        if (op === "refund") {
          const o = await load(s, b.order); if (!o || o.status !== "paid") throw new P.HttpError(400, "Only paid orders can be refunded.");
          await P.giveBack(o, fetchImpl); return json({ receipt: P.receipt(await change(s, "o/" + o.id, null, (x) => P.markRefund(x, x.amount) && x)) });
        }
        const orders = Object.values(await all(s, "o/")), tallies = Object.fromEntries(Object.entries(await all(s, "m/")).map(([k, v]) => [k.slice(2), v]));
        return json({ mode: m, ...P.summary(orders, tallies), orders: orders.sort((a, z) => z.at - a.at).slice(0, 100).map(P.receipt) });
      }
      throw new P.HttpError(400, "Unknown request.");
    } catch (e) {
      if (!(e instanceof P.HttpError)) console.error("hommely-products", e);
      return json({ error: e instanceof P.HttpError ? e.message : "Something went wrong. Nothing was charged. Please try again." }, e instanceof P.HttpError ? e.status : 500);
    }
  };
}
export default makeHandler();
