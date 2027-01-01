// Where books and orders are kept, and what happens to them when a payment message arrives.
import { HttpError } from "./homfetti-core.mjs";
import * as B from "./homfetti-books.mjs";
import * as P from "./homfetti-pay.mjs";
import { isHome } from "./homfetti-home.mjs";
import { day } from "./homfetti-letters.mjs";
import { letterStore, change } from "./homfetti-letter-store.mjs";

// Anything that isn't clearly a preview counts as the public site, the strict one.
export function shop(context) {
  const c = process.env.HOMFETTI_MEMORY ? process.env.HOMFETTI_CONTEXT || "dev" : context?.deploy?.context || "production";
  const isPublic = c === "production";
  const side = isPublic ? "" : "-preview";
  return { isPublic, s: Object.assign(letterStore("homfetti-books" + side), { side }) };
}
export const book = async (s, id) => (B.isBook(id) ? (await s.getWithMetadata("b/" + id, { type: "json" }))?.data || null : null);
export const prices = async (s, kind = P.KINDS.book) => (await s.getWithMetadata(kind.cfg, { type: "json" }))?.data || kind.prices;
export async function tally(s, what) { try { await change(s, "m/" + day(Date.now()), () => ({}), (c) => { c[what] = (c[what] || 0) + 1; }); } catch { /* a missed count is fine */ } }
export async function orders(s) {
  const keys = (await s.list({ prefix: "o/" })).blobs.map((b) => b.key), out = [];
  for (let i = 0; i < keys.length; i += 25) out.push(...(await Promise.all(keys.slice(i, i + 25).map((k) => s.getWithMetadata(k, { type: "json" })))).map((r) => r?.data).filter(Boolean));
  return out;
}
// Orders stay (they're the accounts); the words, photos and voices go.
export async function wipeBook(s, id) { for (const { key } of (await s.list({ prefix: `bm/${id}/` })).blobs) await s.delete(key); await s.delete("b/" + id); }

export const homeOf = async (s, id) => (isHome(id) ? (await s.getWithMetadata("h/" + id, { type: "json" }))?.data || null : null);
export async function wipeHome(s, id) { for (const { key } of (await s.list({ prefix: `hm/${id}/` })).blobs) await s.delete(key); await s.delete("h/" + id); }

const load = async (s, oid) => (P.isOrder(oid) ? (await s.getWithMetadata("o/" + oid, { type: "json" }))?.data || null : null);
// What the order is for: a book, a voice collection...
export const shelf = (s, kind) => (kind.store ? letterStore(kind.store + (s.side ?? "-preview")) : s);
export const thing = async (s, kind, id) => (typeof id === "string" ? (await shelf(s, kind).getWithMetadata(kind.at + id, { type: "json" }))?.data || null : null);
async function onThing(s, o, fn) { const k = P.kindOf(o); if (await thing(s, k, o.book)) await change(shelf(s, k), k.at + o.book, null, fn); }
export async function settle(s, oid, facts) {
  if (!(await load(s, oid))) return;
  const o = await change(s, "o/" + oid, null, (x) => P.markPaid(x, facts));
  if (o.pi) await s.setJSON("pi/" + o.pi, { o: o.id });
  if (o.status !== "paid") return;
  // Runs again on a repeated message, in case the first one stopped halfway.
  let extra = false; const kind = P.kindOf(o);
  await onThing(s, o, (b) => {
    if (!b.orders[o.id]) { extra = P.covers(kind, Object.values(b.orders), o.plan); b.orders[o.id] = { plan: o.plan, amount: o.amount, currency: o.currency }; }
    kind.paid(b, Date.now());
    if (b.paying?.id === o.id) delete b.paying;
  });
  const b = await thing(s, kind, o.book); if (b) await shelf(s, kind).setJSON(`${kind.due}${day(b.exp + 864e5)}/${b.id}`, 1);
  if (extra) await change(s, "o/" + o.id, null, (x) => { x.extra = true; }); // paid twice for the same thing: shown to the owner, to refund
}
export async function refund(s, oid, total) {
  if (!(await load(s, oid))) return;
  const o = await change(s, "o/" + oid, null, (x) => P.markRefund(x, total));
  if (o.status === "refunded") await onThing(s, o, (b) => { delete b.orders[o.id]; });
}

// One message from Stripe. Signed or refused; the same message twice does nothing the second time.
export async function handle(s, m, raw, header) {
  if (m === "off" || !P.signed(raw, header, P.hookSecret(m))) throw new HttpError(400, "Not signed.");
  const e = JSON.parse(raw), x = e.data?.object || {};
  if ((m === "live") !== !!e.livemode) throw new HttpError(400, "Wrong mode.");
  if (typeof e.id !== "string" || (await s.getWithMetadata("ev/" + e.id, { type: "json" }))) return "again";
  const find = async () => x.metadata?.order || (x.payment_intent && (await s.getWithMetadata("pi/" + x.payment_intent, { type: "json" }))?.data?.o) || "";
  const status = async (to, from) => { const oid = x.metadata?.order; if (await load(s, oid)) await change(s, "o/" + oid, null, (o) => { if (from.includes(o.status)) o.status = to; }); };
  switch (e.type) {
    case "checkout.session.completed": case "checkout.session.async_payment_succeeded": { const f = P.factsOf(x); if (m === "demo") f.mode = "demo"; if (f.paid) await settle(s, f.order, f); break; } // slow bank payments complete first and are paid later
    case "checkout.session.async_payment_failed": await status("failed", ["pending"]); break;
    case "checkout.session.expired": await status("expired", ["pending"]); break;
    case "charge.refunded": await refund(s, await find(), x.amount_refunded); break;
    case "charge.dispute.created": { const oid = await find(); if (await load(s, oid)) await change(s, "o/" + oid, null, (o) => { if (o.status === "paid") o.status = "disputed"; }); break; }
    default: return "ignored";
  }
  await s.setJSON("ev/" + e.id, { at: Date.now() }, { onlyIfNew: true });
  return "ok";
}
