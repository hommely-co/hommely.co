// Knook Hub marketplace API: POST /api/market with JSON { op, ... }; Stripe webhooks at /api/market/stripe.
// Works with no payment keys (test payments only). Environment variables (Netlify > Project configuration):
//   KNOOK_ADMIN_KEY         the same admin key /admin already uses
//   STRIPE_SECRET_KEY       optional, sk_test_... for Stripe test mode (live keys stay off, see below)
//   STRIPE_WEBHOOK_SECRET   optional, whsec_... from the Stripe webhook for /api/market/stripe
//   KNOOK_PAYMENTS_LIVE     set to "approved" only when the owner approves real charges with a live key
import { getStore } from "@netlify/blobs";
import * as M from "./lib/market-core.mjs";
import * as S from "./lib/market-stripe.mjs";
import { COUNTRIES, COMMISSION, CANCEL_FULL_REFUND_HOURS } from "./lib/market-config.mjs";

export const config = { path: ["/api/market", "/api/market/stripe"] };

const json = (status, body) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" },
});

export function makeHandler({ store, env = process.env, fetchImpl = fetch }) {
  const mode = () => S.stripeMode(env);
  // Refund through the method the booking was paid with.
  const refund = async (b, amount) => (b.payment.mode === "stripe" ? S.refund(env, b, amount, fetchImpl) : { ref: "test_refund_" + M.newId(8) });

  async function webhook(req) {
    const payload = await req.text();
    if (!S.verifyWebhook(payload, req.headers.get("stripe-signature"), env.STRIPE_WEBHOOK_SECRET)) return json(400, { error: "Bad signature." });
    const ev = JSON.parse(payload);
    const o = ev.data?.object || {};
    if (ev.type === "checkout.session.completed" && o.payment_status === "paid" && o.metadata?.knook_booking) {
      await M.markPaid(store, o.metadata.knook_booking, { mode: "stripe", ref: o.payment_intent, live: !!ev.livemode });
    }
    if (ev.type === "account.updated" && o.metadata?.knook_provider) {
      const p = await store.get("prov/" + o.metadata.knook_provider, { type: "json" });
      if (p) { p.payoutsEnabled = !!(o.charges_enabled && o.payouts_enabled); await store.setJSON("prov/" + p.id, p); }
    }
    return json(200, { received: true });
  }

  return async (req) => {
    const url = new URL(req.url);
    if (url.pathname.endsWith("/stripe")) return req.method === "POST" ? webhook(req) : json(405, { error: "Use POST." });
    if (req.method !== "POST") return json(405, { error: "Use POST." });
    let d;
    try { const t = await req.text(); if (t.length > 20000) return json(413, { error: "Too long." }); d = JSON.parse(t || "{}"); }
    catch { return json(400, { error: "Bad request." }); }
    const isAdmin = !!env.KNOOK_ADMIN_KEY && d.key === env.KNOOK_ADMIN_KEY;
    const admin = () => { if (!isAdmin) throw new M.MarketError(403, "Wrong admin key."); };
    const origin = url.origin;
    try {
      switch (d.op) {
        case "config": return json(200, { countries: Object.fromEntries(Object.entries(COUNTRIES).map(([k, c]) => [k, { name: c.name, currency: c.currency, launched: c.launched }])),
          payments: mode() === "test" || mode() === "live" ? "card" : "test", cancelHours: CANCEL_FULL_REFUND_HOURS });
        case "apply": return json(200, await M.applyProvider(store, d));
        case "search": return json(200, await M.search(store, d));
        case "profile": return json(200, await M.providerProfile(store, d));
        case "book": return json(200, await M.createBooking(store, d));
        case "booking": return json(200, await M.viewBooking(store, d));
        case "message": return json(200, await M.message(store, d));
        case "review": return json(200, await M.review(store, d));
        case "cancel": return json(200, await M.cancel(store, { ...d, adminOk: false }, refund));
        case "pay": {
          if (mode() === "off" || mode() === "blocked") return json(200, await M.testPay(store, d));
          const b = await store.get("book/" + d.bookingId, { type: "json" });
          await M.viewBooking(store, d);                                   // checks the customer's private link
          if (b.status !== "accepted") return json(409, { error: "This booking cannot be paid now." });
          const p = await store.get("prov/" + b.providerId, { type: "json" });
          const back = `${origin}/booking?b=${b.id}&t=${encodeURIComponent(d.token)}`;
          return json(200, { redirect: (await S.checkout(env, b, p, { success: back + "&paid=1", cancel: back }, fetchImpl)).url });
        }
        case "portal": return json(200, await M.providerPortal(store, d));
        case "updateProfile": return json(200, await M.updateProfile(store, d));
        case "respond": return json(200, await M.respond(store, d));
        case "complete": return json(200, await M.complete(store, d));
        case "connect": {
          if (mode() !== "test" && mode() !== "live") return json(409, { error: "Card payouts are not switched on yet. Knook Hub will tell you when to set them up." });
          const port = await M.providerPortal(store, d);                   // checks the provider's private link
          const p = await store.get("prov/" + port.provider.id, { type: "json" });
          const r = await S.connectLink(env, p, origin, fetchImpl);
          if (!p.stripeAccountId) { p.stripeAccountId = r.accountId; await store.setJSON("prov/" + p.id, p); }
          return json(200, { redirect: r.url });
        }
        case "adminMetrics": admin(); return json(200, { ...(await M.metrics(store)), paymentsMode: mode(), commission: COMMISSION });
        case "adminProviders": admin(); return json(200, await M.adminProviders(store));
        case "adminSetProvider": admin(); return json(200, await M.setProviderStatus(store, d));
        case "adminBookings": admin(); return json(200, await M.adminBookings(store));
        case "adminCancel": admin(); return json(200, await M.cancel(store, { ...d, adminOk: true }, refund));
        case "adminPayout": admin(); return json(200, await M.simulatePayout(store, d));
        default: return json(400, { error: "Unknown request." });
      }
    } catch (e) {
      if (e instanceof M.MarketError) return json(e.status, { error: e.message });
      console.error("market", e);
      return json(500, { error: e.message?.startsWith("Stripe") || e.message?.includes("payouts") ? e.message : "Something went wrong. Please try again." });
    }
  };
}

export default (req) => makeHandler({ store: getStore({ name: "knook", consistency: "strong" }) })(req);
