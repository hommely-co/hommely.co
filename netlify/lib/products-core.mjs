// Hommely Digital products: one-time purchases, payment checks and licenses, shared by all three products.
// Nothing unlocks because a browser came back from checkout. Only a signed message from Stripe, or our own
// question to Stripe about that checkout, marks an order paid. The license key is made in the buyer's browser
// session at checkout, kept here only as a hash, and works only while its order is paid and not refunded.
//
// Payment modes:
//   live  real cards. Only on the public site, and only with STRIPE_SECRET_KEY=sk_live_…, PRODUCTS_WEBHOOK_SECRET
//         and PRODUCTS_PAYMENTS=live, all set by the owner. Until then the public site sells nothing ("off").
//   test  Stripe test cards, on previews with a sk_test_ key.
//   demo  our own practice checkout, on previews with no Stripe test key. Never charges anything.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const env = (k) => (process.env[k] || "").trim().replace(/^["']|["']$/g, "");
export const sha = (v) => createHash("sha256").update(String(v)).digest("hex");
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const rid = (n) => { const a = "abcdefghijkmnpqrstuvwxyz23456789", b = randomBytes(n); let s = ""; for (const c of b) s += a[c % a.length]; return s; };

// ---- The catalog. Prices are proposals in cents, waiting for the owner's approval. ----
export const PRODUCTS = {
  movein: { name: { en: "Move-In Kit", es: "Estrena tu Casa", fr: "Trousse d’emménagement" }, ready: true, path: { en: "/move-in-kit/app/", es: "/move-in-kit/app/?lang=es" },
    prices: { cad: 1900, usd: 1500, eur: 1400, gbp: 1200, aud: 2200, mxn: 26900, cop: 59900 } },
  passport: { name: { en: "Home Passport", es: "Pasaporte del Hogar", fr: "Passeport de la maison" }, ready: false, prices: { cad: 2900, usd: 2200, eur: 2000, gbp: 1800, aud: 3300, mxn: 39900, cop: 89900 } },
  abroad: { name: { en: "Hommely Abroad", es: "Hommely en el Extranjero", fr: "Hommely à l’étranger" }, ready: false, prices: { cad: 3900, usd: 2900, eur: 2700, gbp: 2300, aud: 4400, mxn: 52900, cop: 119900 } },
};
const HOME = { CA: "cad", US: "usd", GB: "gbp", AU: "aud", MX: "mxn", CO: "cop" };
for (const c of "AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK".split(" ")) HOME[c] = "eur";
export const currencyFor = (country) => HOME[country] || "cad";
export const isProduct = (p) => Object.hasOwn(PRODUCTS, p) && PRODUCTS[p].ready;

export function mode(isPublic) {
  const k = env("STRIPE_SECRET_KEY");
  if (isPublic) return /^(sk|rk)_live_/.test(k) && env("PRODUCTS_PAYMENTS") === "live" && env("PRODUCTS_WEBHOOK_SECRET") ? "live" : "off";
  return /^(sk|rk)_test_/.test(k) ? "test" : "demo";
}
export function quote(product, currency) {
  if (!isProduct(product)) throw new HttpError(400, "That product isn't for sale yet.");
  const cur = Object.hasOwn(PRODUCTS[product].prices, currency) ? currency : "cad";
  return { product, amount: PRODUCTS[product].prices[cur], currency: cur };
}

// ---- Orders ----
export const isOrder = (v) => typeof v === "string" && /^hp[a-z0-9]{14}$/.test(v);
export const isKey = (v) => typeof v === "string" && /^[a-z0-9]{24}$/.test(v);
export function newOrder(q, m, country, now = Date.now()) {
  const key = rid(24);
  return { order: { v: 1, id: "hp" + rid(14), product: q.product, amount: q.amount, currency: q.currency, mode: m, country: /^[A-Z]{2}$/.test(country || "") ? country : "",
    status: "pending", at: now, keyHash: sha("lic:" + key), refunded: 0, session: "" }, key };
}
export function markPaid(o, facts, now = Date.now()) {
  if (o.status === "paid" || o.status === "refunded") return o;
  if (facts.mode !== o.mode) throw new HttpError(400, "This payment belongs to another mode.");
  if (facts.amount !== o.amount || String(facts.currency).toLowerCase() !== o.currency) throw new HttpError(400, "The amount paid doesn't match the order.");
  return Object.assign(o, { status: "paid", paidAt: now, pi: facts.pi || "" });
}
export function markRefund(o, total, now = Date.now()) {
  o.refunded = Math.max(o.refunded || 0, Math.min(Number(total) || 0, o.amount));
  if (o.refunded >= o.amount) { o.status = "refunded"; o.refundedAt ||= now; }
  return o;
}
export const keyFits = (o, key) => isKey(key) && same(o.keyHash, sha("lic:" + key));
export const license = (o) => ({ order: o.id, product: o.product, valid: o.status === "paid", status: o.status, mode: o.mode, paidAt: o.paidAt || 0 });
export const receipt = (o) => ({ id: o.id, product: o.product, amount: o.amount, currency: o.currency, status: o.status, mode: o.mode, at: o.paidAt || o.at, refunded: o.refunded });

// ---- Stripe ----
async function stripe(path, form, extra = {}, fetchImpl = fetch) {
  let r;
  try {
    r = await fetchImpl("https://api.stripe.com/v1/" + path, { method: form ? "POST" : "GET", signal: AbortSignal.timeout(15000),
      headers: { authorization: "Bearer " + env("STRIPE_SECRET_KEY"), ...(form ? { "content-type": "application/x-www-form-urlencoded" } : {}), ...extra }, body: form ? new URLSearchParams(form).toString() : undefined });
  } catch { throw new HttpError(502, "The payment service didn't answer. You haven't been charged. Please try again."); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { console.error("products stripe", r.status, j.error?.type, j.error?.code); throw new HttpError(502, "The payment page couldn't open. You haven't been charged. Please try again later."); }
  return j;
}
export async function openCheckout(o, origin, lang, fetchImpl) {
  const app = PRODUCTS[o.product].path.en, sep = "?lang=" + (lang === "es" ? "es" : "en");
  if (o.mode === "demo") return { id: "demo_" + o.id, url: `${origin}${app}${sep}#/practice-pay/${o.id}` };
  const s = await stripe("checkout/sessions", {
    mode: "payment", client_reference_id: o.id, "metadata[order]": o.id, "metadata[product]": o.product, "payment_intent_data[metadata][order]": o.id,
    "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": o.currency, "line_items[0][price_data][unit_amount]": String(o.amount),
    "line_items[0][price_data][product_data][name]": "Hommely " + PRODUCTS[o.product].name[lang === "es" ? "es" : "en"],
    success_url: `${origin}${app}${sep}#/paid/${o.id}`, cancel_url: `${origin}${app}${sep}#/premium`, locale: lang === "es" ? "es" : "auto",
    expires_at: String(Math.floor(Date.now() / 1000) + 31 * 60),
  }, { "idempotency-key": o.id }, fetchImpl);
  return { id: s.id, url: s.url };
}
export const factsOf = (s) => ({ paid: s.payment_status === "paid", amount: s.amount_total, currency: s.currency, order: s.metadata?.order || s.client_reference_id || "",
  pi: typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id || "", mode: s.livemode ? "live" : String(s.id).startsWith("demo_") ? "demo" : "test" });
export const askStripe = async (session, fetchImpl) => factsOf(await stripe("checkout/sessions/" + encodeURIComponent(session), null, {}, fetchImpl));
export const giveBack = (o, fetchImpl) => (o.mode === "demo" ? { ok: true } : stripe("refunds", { payment_intent: o.pi, "metadata[order]": o.id }, { "idempotency-key": "refund-" + o.id }, fetchImpl));

// Signature on a message from Stripe: t=<time>,v1=<hmac of "time.body">. Older than five minutes is refused.
export function signed(raw, header, secret, now = Date.now()) {
  const part = {}, sigs = [];
  for (const x of String(header || "").split(",")) { const i = x.indexOf("="), k = x.slice(0, i).trim(), v = x.slice(i + 1).trim(); if (k === "v1") sigs.push(v); else part[k] = v; }
  const t = Number(part.t); if (!secret || !Number.isFinite(t) || Math.abs(now / 1000 - t) > 300) return false;
  const want = createHmac("sha256", secret).update(`${part.t}.${raw}`).digest();
  return sigs.some((s) => /^[a-f0-9]{64}$/.test(s) && timingSafeEqual(Buffer.from(s, "hex"), want));
}
export const sign = (raw, secret, now = Date.now()) => { const t = Math.floor(now / 1000); return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex")}`; };

// ---- Owner ----
export function isOwner(given, isPublic) {
  const want = env("PRODUCTS_ADMIN_KEY");
  if (want.length < 12) return !isPublic && given === "preview";
  return same(sha("own:" + String(given || "").trim()), sha("own:" + want));
}
// Real counts only: orders that exist, and anonymous tallies of free-preview steps (no personal data).
export function summary(orders, tallies) {
  const by = {};
  for (const o of orders) {
    const r = (by[`${o.product}|${o.currency}|${o.mode}`] ||= { product: o.product, currency: o.currency, mode: o.mode, started: 0, paid: 0, refunded: 0, sales: 0, refundTotal: 0 });
    r.started++; if (o.status === "paid" || o.status === "refunded") { r.paid++; r.sales += o.amount; }
    if (o.status === "refunded") r.refunded++; r.refundTotal += o.refunded || 0;
  }
  const funnel = {};
  for (const [, t] of Object.entries(tallies || {})) for (const [k, n] of Object.entries(t)) funnel[k] = (funnel[k] || 0) + n;
  return { rows: Object.values(by), funnel, days: tallies || {} };
}
export const EVENTS = ["movein:setup", "movein:preview", "movein:checkout", "movein:export", "movein:passport", "movein:support"];
