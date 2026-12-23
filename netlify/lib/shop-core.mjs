// Checkout, payment confirmation, private downloads and the sales report.
// Stripe is the source of truth for payment: nothing is unlocked until Stripe says "paid".
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { PRODUCTS, CURRENCY, bySku, productUrl } from "./shop-catalog.mjs";

export const STRIPE_VERSION = "2026-12-16.endive";
export const MONTHLY_GOAL = 1500000; // C$15,000 in cents, across all Hommely sales channels
const TOKEN = /^[a-f0-9]{48}$/;
const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];

export class ShopError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};

// Test keys never sell on the live site (a test card would unlock the paid files for free),
// and live keys never run on previews (a test there would charge a real card).
export function paymentMode(env, isProduction) {
  const m = /^(?:sk|rk)_(live|test)_/.exec(env.STRIPE_SECRET_KEY || "");
  if (!m) throw new ShopError(503, "Payments are not set up yet.");
  if ((m[1] === "live") !== isProduction) throw new ShopError(503, "The Stripe key does not match this environment.");
  if (m[1] === "live" && !["stripe", "none"].includes(env.SHOP_TAX)) throw new ShopError(503, "Choose the tax setting first.");
  return m[1];
}

function form(obj, prefix = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === "object") form(v, key, out); else out.append(key, String(v));
  }
  return out;
}

export async function stripe(env, method, path, params, fetchImpl = fetch) {
  const r = await fetchImpl("https://api.stripe.com/v1/" + path, {
    method,
    headers: {
      authorization: "Bearer " + env.STRIPE_SECRET_KEY, "stripe-version": STRIPE_VERSION,
      ...(params ? { "content-type": "application/x-www-form-urlencoded" } : {}),
    },
    body: params ? form(params).toString() : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Stripe ${r.status}: ${data.error?.message || "unknown error"}`);
  return data;
}

export async function createCheckout({ env, store, input, origin, isProduction, fetchImpl }) {
  const product = bySku(input.sku);
  if (!product) throw new ShopError(404, "Unknown product.");
  const lang = input.lang === "es" ? "es" : "en";
  const mode = paymentMode(env, isProduction);
  const token = randomBytes(24).toString("hex");
  const utm = {};
  for (const k of UTM) {
    const v = String(input[k] || "").replace(/[^\w.\- ]/g, "").slice(0, 80);
    if (v) utm[k] = v;
  }
  const orderUrl = `${origin}/order?t=${token}&lang=${lang}`;
  const taxed = env.SHOP_TAX === "stripe";
  const metadata = { order_token: token, sku: product.sku, brand: product.brand, lang, ...utm };
  const session = await stripe(env, "POST", "checkout/sessions", {
    mode: "payment",
    locale: lang,
    success_url: orderUrl,
    cancel_url: productUrl(product, lang),
    client_reference_id: product.sku,
    adaptive_pricing: { enabled: false },
    automatic_tax: { enabled: taxed },
    line_items: { 0: { quantity: 1, price_data: {
      currency: CURRENCY, unit_amount: product.price,
      tax_behavior: taxed ? "exclusive" : undefined,
      product_data: { name: product.name[lang], metadata: { sku: product.sku }, tax_code: taxed ? "txcd_10000000" : undefined },
    } } },
    metadata,
    // Stripe receipts carry this text, so the buyer also keeps the download link by email.
    payment_intent_data: { description: `${product.name[lang]}. ${lang === "es" ? "Tu descarga" : "Your download"}: ${orderUrl}`, metadata },
  }, fetchImpl);
  await store.setJSON("o/" + token, {
    token, sku: product.sku, brand: product.brand, lang, mode, utm, status: "pending", sessionId: session.id, createdAt: Date.now(),
  });
  return { url: session.url, token };
}

async function markPaid(store, order, session) {
  if (order.status !== "pending") return order;
  Object.assign(order, {
    status: "paid", paidAt: Date.now(), subtotal: session.amount_subtotal, total: session.amount_total,
    tax: session.total_details?.amount_tax || 0, currency: session.currency,
    country: session.customer_details?.address?.country || "", paymentIntent: session.payment_intent || "",
  });
  if (order.paymentIntent) await store.setJSON("pi/" + order.paymentIntent, { token: order.token });
  await store.setJSON("o/" + order.token, order);
  await store.setJSON("paid/" + order.token, order);
  return order;
}

// Returns the order in its current state, asking Stripe when we haven't seen the payment yet.
export async function getOrder({ env, store, token, isProduction, fetchImpl }) {
  if (typeof token !== "string" || !TOKEN.test(token)) throw new ShopError(404, "Order not found.");
  const order = await store.get("o/" + token, { type: "json" });
  if (!order) throw new ShopError(404, "Order not found.");
  if (order.status !== "pending") return order;
  paymentMode(env, isProduction);
  const session = await stripe(env, "GET", "checkout/sessions/" + encodeURIComponent(order.sessionId), null, fetchImpl);
  if (session.payment_status === "paid" && session.metadata?.order_token === token) return markPaid(store, order, session);
  return order;
}

export function publicOrder(order) {
  const p = bySku(order.sku), paid = order.status === "paid";
  return {
    status: order.status, sku: order.sku, brand: order.brand, name: p.name, productUrl: productUrl(p, order.lang), test: order.mode === "test",
    ...(paid ? { ref: order.token.slice(0, 10), value: order.subtotal / 100, tax: order.tax / 100, total: order.total / 100, currency: order.currency.toUpperCase() } : {}),
  };
}

export function verifyWebhook(payload, header, secret, now = Date.now()) {
  if (!secret) throw new ShopError(503, "Webhook secret missing.");
  const parts = String(header || "").split(",").map((x) => x.split("="));
  const t = parts.find(([k]) => k === "t")?.[1];
  const expected = createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex");
  const ok = t && Math.abs(now / 1000 - Number(t)) <= 300 && parts.some(([k, v]) => k === "v1" && v && safeEqual(v, expected));
  if (!ok) throw new ShopError(400, "Bad signature.");
  return JSON.parse(payload);
}

export async function handleEvent({ store, event }) {
  const obj = event.data?.object || {};
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const token = obj.metadata?.order_token;
    if (obj.payment_status !== "paid" || !TOKEN.test(token || "")) return "ignored";
    const order = await store.get("o/" + token, { type: "json" });
    if (!order || order.sessionId !== obj.id) return "ignored";
    await markPaid(store, order, obj);
    return "paid";
  }
  if (event.type === "charge.refunded" && obj.refunded && obj.payment_intent) {
    const ref = await store.get("pi/" + obj.payment_intent, { type: "json" });
    const order = ref && await store.get("o/" + ref.token, { type: "json" });
    if (!order) return "ignored";
    order.status = "refunded"; order.refundedAt = Date.now();
    await store.setJSON("o/" + order.token, order);
    await store.setJSON("paid/" + order.token, order);
    return "refunded";
  }
  return "ignored";
}

export function requireAdmin(env, header) {
  if (!env.SHOP_ADMIN_KEY || !safeEqual(header || "", "Bearer " + env.SHOP_ADMIN_KEY)) throw new ShopError(403, "Not allowed.");
}

// Real revenue only: paid and not refunded, before tax, grouped by product and by campaign.
export async function salesReport({ store, now = Date.now() }) {
  const { blobs } = await store.list({ prefix: "paid/" });
  const orders = (await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })))).filter(Boolean);
  const kept = orders.filter((o) => o.status === "paid");
  const sum = (list) => ({ orders: list.length, revenue: list.reduce((n, o) => n + o.subtotal, 0) / 100 });
  const since = (days) => kept.filter((o) => o.paidAt > now - days * 864e5);
  const campaigns = {};
  for (const o of kept) {
    const k = [o.utm?.utm_source, o.utm?.utm_campaign, o.utm?.utm_content].filter(Boolean).join(" / ") || "direct";
    (campaigns[k] ||= []).push(o);
  }
  const month = sum(since(30));
  return {
    currency: "CAD", last7Days: sum(since(7)), last30Days: month, allTime: sum(kept), refundedOrders: orders.length - kept.length,
    monthlyGoal: MONTHLY_GOAL / 100, goalPercent: Math.round((month.revenue * 1e4) / (MONTHLY_GOAL / 100)) / 100,
    products: PRODUCTS.map((p) => ({ sku: p.sku, brand: p.brand, name: p.name.en, ...sum(kept.filter((o) => o.sku === p.sku)) })),
    campaigns: Object.fromEntries(Object.entries(campaigns).map(([k, v]) => [k, sum(v)])),
  };
}
