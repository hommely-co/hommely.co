// "Buy now" posts here from hommely.co, Homfetti and hommelyhub.com; the buyer is sent on to Stripe Checkout.
import { getStore } from "@netlify/blobs";
import { createCheckout, paymentMode, ShopError } from "../lib/shop-core.mjs";
import { bySku, productUrl } from "../lib/shop-catalog.mjs";

export const config = {
  path: "/api/shop/checkout", method: "POST",
  rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 15 },
};

export default async (req, context) => {
  const isProduction = context.deploy?.context === "production";
  const origin = isProduction ? "https://hommely.co" : new URL(req.url).origin;
  let input = {};
  try {
    input = Object.fromEntries(await req.formData());
    const store = getStore({ name: "shop-" + paymentMode(process.env, isProduction), consistency: "strong" });
    const { url } = await createCheckout({ env: process.env, store, input, origin, isProduction });
    return new Response(null, { status: 303, headers: { location: url, "cache-control": "no-store" } });
  } catch (e) {
    console.error("shop-checkout", e.message);
    const p = bySku(input.sku);
    if (!p) return new Response("Unknown product.", { status: e instanceof ShopError ? e.status : 400 });
    return new Response(null, { status: 303, headers: { location: productUrl(p, input.lang) + "?checkout=unavailable", "cache-control": "no-store" } });
  }
};
