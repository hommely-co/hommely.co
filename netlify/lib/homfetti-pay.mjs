// Payments for Celebration Books and Voices from Home: prices, orders and Stripe. Nothing is unlocked because a browser came back from checkout:
// only a signed message from Stripe, or our own question to Stripe about that checkout, can mark an order as paid.
//   STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET   and   HOMFETTI_PAYMENTS=live to charge real cards on the public site.
import { createHmac, timingSafeEqual, randomBytes } from "node:crypto";
import { HttpError, id, hash } from "./homfetti-core.mjs";
import { ORDER, bad } from "./homfetti-books.mjs";
import * as H from "./homfetti-home.mjs";
import * as M from "./homfetti-memory.mjs";
import * as TG from "./homfetti-together.mjs";
import * as I from "./homfetti-invites.mjs";

const env = (k) => (process.env[k] || "").trim().replace(/^["']|["']$/g, "");
// Prices to test, in cents. The owner changes them, and adds currencies, on the owner page.
export const DEFAULTS = { base: "cad", prices: { cad: { card: 900, party: 1900, group: 3900 } } };
export const CURRENCIES = ["cad", "usd", "eur", "gbp", "aud", "mxn", "cop"];
const HOMELAND = { CA: "cad", US: "usd", GB: "gbp", AU: "aud", MX: "mxn", CO: "cop" };
for (const c of "AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK".split(" ")) HOMELAND[c] = "eur";

// What an order can be for. An order without a kind is for a book.
// order: plans from small to big. at: where the thing is kept. due: its clean-up list. cfg: its prices. back: its page.
// Optional: store (when it lives in another store; "-preview" is added), covers(owned, plan) and quote(...) when plans aren't a ladder.
// Orders, prices and Stripe messages always stay in the books store, so there is one owner page.
export const KINDS = {
  book: { order: ORDER, at: "b/", due: "x/", cfg: "cfg/prices", prices: DEFAULTS, back: "book", names: { en: { card: "Premium card", party: "Interactive celebration", group: "Group celebration" }, es: { card: "Tarjeta premium", party: "Celebración interactiva", group: "Celebración en grupo" } },
    paid: (b, now) => { if (b.state === "draft") b.exp = Math.max(b.exp, now + 365 * 864e5); } },
  home: { order: H.ORDER, at: "h/", due: "xh/", cfg: "cfg/home-prices", prices: H.PRICES, back: "home", names: H.NAMES, paid: H.paid },
  memory: { store: "homfetti-memory", order: M.ORDER, at: "f/", due: "x/", cfg: "cfg/memory-prices", prices: M.PRICES, back: "family", names: M.NAMES, paid: M.paid },
  tg: { order: TG.ORDER, at: "b/", due: "x/", cfg: "cfg/tg-prices", prices: TG.PRICES, back: "together/m", names: TG.NAMES, paid: TG.paid, store: "homfetti-together" },
  invite: { store: "homfetti-invites", order: I.ORDER, at: "i/", due: "x/", cfg: "cfg/invite-prices", prices: I.PRICES, back: "invite", names: I.NAMES, paid: I.paid },
};
export const kindOf = (o) => (Object.hasOwn(KINDS, o?.kind || "") ? KINDS[o.kind] : KINDS.book);
export const covers = (kind, orders, plan) => (kind.covers ? kind.covers(orders, plan) : orders.some((o) => kind.order.indexOf(o.plan) >= kind.order.indexOf(plan)));

// live: real cards. test: Stripe's test cards. demo: our own practice checkout, for previews without a Stripe key. off: closed.
// The public site takes only a live key, and only after the owner turns payments on. A test key there would give paid books away.
export function mode(isPublic) {
  const k = env("STRIPE_SECRET_KEY");
  if (isPublic) return /^(sk|rk)_live_/.test(k) && env("HOMFETTI_PAYMENTS") === "live" && env("STRIPE_WEBHOOK_SECRET") ? "live" : "off";
  if (/^(sk|rk)_test_/.test(k)) return "test";
  return "demo";
}

export function cleanPrices(raw, kind = KINDS.book) {
  const plans = kind.order.slice(1);
  const out = { base: "cad", prices: {} };
  for (const c of CURRENCIES) {
    const row = raw?.prices?.[c]; if (!row) continue;
    const r = {}; for (const p of plans) { const n = Number(row[p]); if (!Number.isInteger(n) || n < 100 || n > 1e9) throw new HttpError(400, `Check the ${c.toUpperCase()} prices: each one needs a number of at least 1.00.`); r[p] = n; }
    if (!kind.covers && plans.some((p, i) => i && r[p] <= r[plans[i - 1]])) throw new HttpError(400, `${c.toUpperCase()}: each plan has to cost more than the one before it.`);
    out.prices[c] = r;
  }
  if (!out.prices.cad) throw new HttpError(400, "CAD prices are needed: they're used wherever there's no local price.");
  return out;
}
export const currencyFor = (cfg, country) => { const c = HOMELAND[country]; return c && cfg.prices[c] ? c : cfg.base; };
// An upgrade costs only the difference, in the currency of the first purchase.
export function quote(cfg, book, plan, currency, kind = KINDS.book) {
  if (kind.quote) return kind.quote(cfg, book, plan, currency);
  if (plan === "free" || !kind.order.includes(plan)) throw bad("Pick a plan.", "Elige un plan.");
  const paid = Object.values(book.orders), cur = paid[0]?.currency || currency;
  const row = cfg.prices[cur]; if (!row) throw bad("That currency isn't available.", "Esa moneda no está disponible.");
  if (covers(kind, paid, plan)) throw bad("You already have that plan.", "Ya tienes ese plan.");
  const amount = row[plan] - paid.reduce((s, o) => s + o.amount, 0);
  if (amount < 50) throw bad("This upgrade isn't available. Please write to us.", "Este cambio de plan no está disponible. Escríbenos.");
  return { amount, currency: cur };
}
export const newOrder = (book, plan, q, m, country, now = Date.now(), kind = "book") => ({ v: 1, ...(kind === "book" ? {} : { kind }), id: "hf" + id(14), book: book.id, plan, amount: q.amount, currency: q.currency, country: /^[A-Z]{2}$/.test(country || "") ? country : "", mode: m, status: "pending", at: now, refunded: 0 });
export const isOrder = (v) => typeof v === "string" && /^hf[a-z0-9]{14}$/.test(v);

// ---- Changes to an order. Each can run twice without doing anything twice. ----
export function markPaid(o, facts, now = Date.now()) {
  if (o.status !== "pending" && o.status !== "expired" && o.status !== "failed") return o;
  if (facts.mode !== o.mode) throw new HttpError(400, "This payment belongs to another mode.");
  if (facts.amount !== o.amount || String(facts.currency).toLowerCase() !== o.currency) throw new HttpError(400, "The amount paid doesn't match the order.");
  return Object.assign(o, { status: "paid", paidAt: now, pi: facts.pi || "", buyer: facts.email ? hash("buyer:" + String(facts.email).trim().toLowerCase()).slice(0, 20) : "" });
}
export function markRefund(o, total, now = Date.now()) {
  o.refunded = Math.max(o.refunded || 0, Math.min(Number(total) || 0, o.amount));
  if (o.refunded >= o.amount) { o.status = "refunded"; o.refundedAt ||= now; }
  return o;
}
export const receipt = (o) => ({ id: o.id, kind: o.kind || "book", plan: o.plan, amount: o.amount, currency: o.currency, status: o.status, at: o.paidAt || o.at, refunded: o.refunded, mode: o.mode });

// ---- Stripe ----
async function stripe(path, form, extra = {}) {
  let r;
  try {
    r = await fetch("https://api.stripe.com/v1/" + path, { method: form ? "POST" : "GET", signal: AbortSignal.timeout(15000),
      headers: { authorization: "Bearer " + env("STRIPE_SECRET_KEY"), ...(form ? { "content-type": "application/x-www-form-urlencoded" } : {}), ...extra }, body: form ? new URLSearchParams(form).toString() : undefined });
  } catch { throw bad("The payment service didn't answer. You haven't been charged. Please try again.", "El servicio de pagos no respondió. No se te cobró nada. Inténtalo otra vez.", 502); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { console.error("homfetti stripe", r.status, j.error?.type, j.error?.code, j.error?.message); throw Object.assign(bad("The payment page couldn't open. You haven't been charged. Please try again later.", "No se pudo abrir la página de pago. No se te cobró nada. Inténtalo más tarde.", 502), { stripe: j.error?.code }); }
  return j;
}
export async function openCheckout(o, book, names, back, lang, now = Date.now()) {
  if (o.mode === "demo") return { id: "demo_" + o.id, url: `${back}#/pay/${o.id}`, exp: now + 31 * 6e4 };
  const s = await stripe("checkout/sessions", {
    mode: "payment", client_reference_id: o.id, "metadata[order]": o.id, "payment_intent_data[metadata][order]": o.id,
    "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": o.currency, "line_items[0][price_data][unit_amount]": String(o.amount), "line_items[0][price_data][product_data][name]": "Homfetti: " + names[o.plan],
    success_url: `${back}#/${kindOf(o).back}/${book.id}/paid/${o.id}`, cancel_url: `${back}#/${kindOf(o).back}/${book.id}`, expires_at: String(Math.floor(now / 1000) + 31 * 60), locale: lang === "es" ? "es" : "auto",
  }, { "idempotency-key": o.id });
  return { id: s.id, url: s.url, exp: now + 30 * 6e4 };
}
export const closeCheckout = (session) => (session.startsWith("demo_") ? null : stripe(`checkout/sessions/${encodeURIComponent(session)}/expire`, {}));
export const factsOf = (s) => ({ paid: s.payment_status === "paid", amount: s.amount_total, currency: s.currency, pi: typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id || "", email: s.customer_details?.email || "", order: s.metadata?.order || s.client_reference_id || "", mode: s.livemode ? "live" : String(s.id).startsWith("demo_") ? "demo" : "test" });
export const askStripe = async (session) => factsOf(await stripe("checkout/sessions/" + encodeURIComponent(session)));
export const giveBack = (o) => (o.mode === "demo" ? { ok: true } : stripe("refunds", { payment_intent: o.pi, "metadata[order]": o.id }, { "idempotency-key": "refund-" + o.id }));

// The signature on a message from Stripe: t=<time>,v1=<hmac of "time.body">. Older than five minutes is refused.
export function signed(raw, header, secret, now = Date.now()) {
  const part = {}, sigs = []; for (const x of String(header || "").split(",")) { const i = x.indexOf("="), k = x.slice(0, i).trim(), v = x.slice(i + 1).trim(); if (k === "v1") sigs.push(v); else part[k] = v; }
  const t = Number(part.t); if (!secret || !Number.isFinite(t) || Math.abs(now / 1000 - t) > 300) return false;
  const want = createHmac("sha256", secret).update(`${part.t}.${raw}`).digest();
  return sigs.some((s) => /^[a-f0-9]{64}$/.test(s) && timingSafeEqual(Buffer.from(s, "hex"), want));
}
export const sign = (raw, secret, now = Date.now()) => { const t = Math.floor(now / 1000); return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex")}`; };
export const hookSecret = (m) => (m === "demo" ? DEMO : env("STRIPE_WEBHOOK_SECRET"));
const DEMO = randomBytes(32).toString("hex"); // practice messages only work inside this running copy

// ---- The owner page ----
export function isBoss(given, isPublic) {
  const want = env("HOMFETTI_ADMIN_KEY");
  if (want.length < 12) return !isPublic && given === "preview";
  return timingSafeEqual(Buffer.from(hash("boss:" + String(given || "").trim())), Buffer.from(hash("boss:" + want)));
}
export function summary(orders, days) {
  const sum = {}, paid = orders.filter((o) => o.status === "paid" || o.status === "refunded" || o.status === "disputed"), buyers = {}, tot = {};
  const row = (o) => (sum[`${o.currency}|${o.plan}|${o.country || "?"}`] ||= { currency: o.currency, plan: o.plan, country: o.country || "?", orders: 0, sales: 0, refunds: 0 });
  for (const o of paid) {
    const r = row(o), t = (tot[o.currency] ||= { currency: o.currency, orders: 0, sales: 0, refunds: 0 });
    for (const x of [r, t]) { x.orders++; x.sales += o.amount; x.refunds += o.refunded || 0; }
    if (o.buyer) buyers[o.buyer] = (buyers[o.buyer] || 0) + 1;
  }
  const add = (k) => days.reduce((s, d) => s + (d[k] || 0), 0);
  return { totals: Object.values(tot).map((t) => ({ ...t, net: t.sales - t.refunds, average: Math.round(t.sales / t.orders) })), rows: Object.values(sum), count: paid.length, refunds: orders.filter((o) => o.refunded).length, repeat: Object.values(buyers).filter((n) => n > 1).length, buyers: Object.keys(buyers).length,
    seen: Object.fromEntries(["visits", "plans", "created", "pages", "sent", "opened", "checkout"].map((k) => [k, add(k)])) };
}
