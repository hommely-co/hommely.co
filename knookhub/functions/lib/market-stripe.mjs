// Stripe Connect adapter (destination charges): the customer pays Knook Hub's Stripe account,
// Stripe keeps the provider's share for the provider's connected account and Knook Hub keeps the
// commission as an application fee. Knook Hub never holds provider money outside Stripe.
// Safety: test keys (sk_test_...) only, unless the owner sets KNOOK_PAYMENTS_LIVE=approved.
import { createHmac, timingSafeEqual } from "node:crypto";
import { COUNTRIES } from "./market-config.mjs";

export function stripeMode(env) {
  const k = env.STRIPE_SECRET_KEY || "";
  if (!k) return "off";
  if (k.startsWith("sk_test_")) return "test";
  if ((k.startsWith("sk_live_") || k.startsWith("rk_live_")) && env.KNOOK_PAYMENTS_LIVE === "approved") return "live";
  return "blocked";   // a live key without the owner's written approval: payments stay off
}

function form(obj, prefix = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}[${k}]` : k;
    if (v && typeof v === "object") form(v, key, out); else if (v !== undefined && v !== null) out.append(key, String(v));
  }
  return out;
}
export async function stripe(env, path, body, fetchImpl = fetch) {
  const r = await fetchImpl("https://api.stripe.com/v1/" + path, {
    method: "POST",
    headers: { authorization: "Bearer " + env.STRIPE_SECRET_KEY, "content-type": "application/x-www-form-urlencoded" },
    body: form(body).toString(),
  });
  const j = await r.json();
  if (!r.ok) throw new Error("Stripe: " + (j.error?.message || r.status));
  return j;
}

// A provider's Stripe Express account and the onboarding link where they add identity and bank details.
export async function connectLink(env, p, origin, fetchImpl) {
  if (!COUNTRIES[p.country].payments) throw new Error("Card payouts are not available in this country yet.");
  let acct = p.stripeAccountId;
  if (!acct) {
    const a = await stripe(env, "accounts", { type: "express", country: p.country, email: p.email || undefined,
      capabilities: { transfers: { requested: true } }, business_type: "individual",
      metadata: { knook_provider: p.id } }, fetchImpl);
    acct = a.id;
  }
  const link = await stripe(env, "account_links", { account: acct, type: "account_onboarding",
    refresh_url: origin + "/provider", return_url: origin + "/provider" }, fetchImpl);
  return { accountId: acct, url: link.url };
}

export async function checkout(env, b, p, urls, fetchImpl) {
  if (!p.stripeAccountId || !p.payoutsEnabled) throw new Error("This provider has not finished setting up payouts yet.");
  const s = await stripe(env, "checkout/sessions", {
    mode: "payment", success_url: urls.success, cancel_url: urls.cancel,
    client_reference_id: b.id, customer_email: b.customer.email || undefined,
    line_items: { 0: { quantity: 1, price_data: { currency: b.currency.toLowerCase(), unit_amount: b.quote.amount,
      product_data: { name: `Knook Hub booking ${b.id}` } } } },
    payment_intent_data: { application_fee_amount: b.quote.commission, transfer_data: { destination: p.stripeAccountId },
      metadata: { knook_booking: b.id } },
    metadata: { knook_booking: b.id },
  }, fetchImpl);
  return { url: s.url, sessionId: s.id };
}

// Full or partial refund; the provider's transfer and the application fee are reversed in proportion.
export async function refund(env, b, amount, fetchImpl) {
  const r = await stripe(env, "refunds", { payment_intent: b.payment.ref, amount,
    reverse_transfer: true, refund_application_fee: true, metadata: { knook_booking: b.id } }, fetchImpl);
  return { ref: r.id };
}

// Webhook signature check (Stripe-Signature: t=...,v1=...), 5-minute tolerance.
export function verifyWebhook(payload, header, secret, now = Math.floor(Date.now() / 1000)) {
  if (!secret || !header) return false;
  const parts = Object.fromEntries(header.split(",").map((x) => x.split("=")));
  const t = parseInt(parts.t, 10);
  if (!t || Math.abs(now - t) > 300 || !parts.v1) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(parts.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}
