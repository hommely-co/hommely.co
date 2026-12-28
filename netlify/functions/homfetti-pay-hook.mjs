// Messages from Stripe about payments, /api/homfetti-pay-hook. In Stripe, send it these events:
// checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed,
// checkout.session.expired, charge.refunded, charge.dispute.created
import { HttpError } from "../lib/homfetti-core.mjs";
import { mode } from "../lib/homfetti-pay.mjs";
import { shop, handle } from "../lib/homfetti-book-store.mjs";
export const config = { path: "/api/homfetti-pay-hook" };
export default async (req, context) => {
  if (req.method !== "POST") return new Response("Use POST.", { status: 405 });
  const { s, isPublic } = shop(context), raw = await req.text();
  if (raw.length > 300000) return new Response("Too big.", { status: 413 });
  try { return new Response(await handle(s, mode(isPublic), raw, req.headers.get("stripe-signature"))); }
  catch (e) { if (!(e instanceof HttpError)) console.error("homfetti-pay-hook", e); else console.error("homfetti-pay-hook refused:", e.message); return new Response("no", { status: e instanceof HttpError ? e.status : 500 }); } // Stripe tries again later
};
