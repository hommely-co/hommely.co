// Paying for something: a book, a voice collection... "kind" is a name from KINDS in homfetti-pay.mjs.
import * as B from "./homfetti-books.mjs";
import * as P from "./homfetti-pay.mjs";
import { day } from "./homfetti-letters.mjs";
import { change, count } from "./homfetti-letter-store.mjs";
import { prices, settle, shelf } from "./homfetti-book-store.mjs";

const order = async (s, id) => (P.isOrder(id) ? (await s.getWithMetadata("o/" + id, { type: "json" }))?.data || null : null);
export async function receipts(s, b) { return (await Promise.all((b.log || []).map((id) => order(s, id)))).filter((o) => o && !["pending", "expired", "failed"].includes(o.status)).map(P.receipt); }

// Opens the payment page and gives back its address. The caller already checked that b belongs to whoever is asking.
export async function checkout(s, name, b, body, { m, country, back, now = Date.now() }) {
  const kind = P.KINDS[name], key = kind.at + b.id, home = shelf(s, kind);
  if (m === "off") throw B.bad("Paid plans aren't open yet. Everything you made is saved.", "Los planes de pago todavía no están abiertos. Todo lo que hiciste está guardado.", 503);
  await count(s, `n/${day(now)}/pay/${b.id}`, 25);
  const c = await prices(s, kind), q = P.quote(c, b, body.plan, c.prices[body.currency] ? body.currency : P.currencyFor(c, country), kind), o = P.newOrder(b, body.plan, q, m, country, now, name);
  // One checkout at a time for each one, so a double tap can't become two charges.
  const was = await change(home, key, null, (x) => {
    const w = x.paying;
    if (w && w.plan === o.plan && w.amount === o.amount && w.currency === o.currency && w.url && w.exp > now + 12e4) return { same: w.url };
    if (w && !w.url && now - w.at < 2e4) throw B.bad("The payment page is already opening. Wait a moment.", "La página de pago ya se está abriendo. Espera un momento.", 409);
    x.paying = { id: o.id, plan: o.plan, amount: o.amount, currency: o.currency, at: now }; x.log = [...(x.log || []), o.id].slice(-40); return { old: w?.session };
  });
  if (was.same) return was.same;
  if (was.old) try { await P.closeCheckout(was.old); } catch { /* it was finished or closed already */ }
  await s.setJSON("o/" + o.id, o, { onlyIfNew: true });
  try {
    const page = await P.openCheckout(o, b, kind.names[body.ui === "es" ? "es" : "en"], back, body.ui, now);
    await change(s, "o/" + o.id, null, (x) => { x.session = page.id; });
    await change(home, key, null, (x) => { if (x.paying?.id === o.id) Object.assign(x.paying, { url: page.url, session: page.id, exp: page.exp }); });
    return page.url;
  } catch (e) { await change(home, key, null, (x) => { if (x.paying?.id === o.id) delete x.paying; }); throw e; }
}
// Back from checkout: Stripe is asked directly, the address in the browser proves nothing.
export async function confirm(s, name, b, oid) {
  const o = await order(s, oid);
  if (!o || o.book !== b.id || (o.kind || "book") !== name) throw B.bad("We couldn't find that order.", "No encontramos esa compra.", 404);
  if (o.status === "pending" && o.mode !== "demo" && o.session) { const f = await P.askStripe(o.session); if (f.paid && f.order === o.id) await settle(s, o.id, f); }
  return P.receipt(await order(s, o.id));
}
