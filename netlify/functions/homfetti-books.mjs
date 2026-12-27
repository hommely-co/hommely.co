// Celebration Books API, /api/homfetti-books
//   POST { op }   PUT ?id&page&part=photo|voice one file of a page   GET the same file back
// Netlify Blobs: "b/<id>" book, "bm/<id>/<page>-<part>" files, "o/<id>" order, "x/<day>/<id>" clean-up, "m/<day>" counters,
// "cfg/prices", "ev/<id>" Stripe messages already handled. Previews keep their own store, so practice never touches real books.
import { HttpError, hash } from "../lib/homfetti-core.mjs";
import * as B from "../lib/homfetti-books.mjs";
import * as P from "../lib/homfetti-pay.mjs";
import { checkPart, day } from "../lib/homfetti-letters.mjs";
import { change, count } from "../lib/homfetti-letter-store.mjs";
import { shop, book, tally, prices, settle, refund, handle, wipeBook, orders } from "../lib/homfetti-book-store.mjs";

export const config = { path: "/api/homfetti-books" };
const HEAD = { "cache-control": "no-store", "x-robots-tag": "noindex", "x-content-type-options": "nosniff" };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...HEAD, "content-type": "application/json; charset=utf-8" } });
const NAMES = { en: { card: "Premium card", party: "Interactive celebration", group: "Group celebration" }, es: { card: "Tarjeta premium", party: "Celebración interactiva", group: "Celebración en grupo" } };
const who = (what, ip) => `${hash(what + day(Date.now()) + ip).slice(0, 24)}`;

async function mine(s, b, owner) {
  const list = (await Promise.all((b.log || []).map((o) => s.getWithMetadata("o/" + o, { type: "json" })))).map((r) => r?.data).filter((o) => o && o.status !== "pending" && o.status !== "expired" && o.status !== "failed");
  return { book: B.ownerView(b, owner), orders: list.map(P.receipt), free: B.PLANS.free };
}

async function post({ s, open, m }, body, ip, req, country) {
  const now = Date.now(), d = day(now);
  switch (body.op) {
    case "hit": { if (["visits", "plans"].includes(body.what)) { await count(s, `n/${d}/hit/${who("hit", ip)}`, 60); await tally(s, body.what); } return { ok: true }; }
    case "plans": { const c = await prices(s), cur = P.currencyFor(c, country); return { mode: m, currency: P.CURRENCIES.includes(body.currency) && c.prices[body.currency] ? body.currency : cur, prices: c.prices, plans: B.PLANS }; }
    case "create": {
      await count(s, `n/${d}/new/${who("new", ip)}`, 15); await count(s, `n/${d}/newall`, 600);
      const { book: b, owner } = B.newBook(body, now);
      await s.setJSON("b/" + b.id, b, { onlyIfNew: true }); await s.setJSON(`x/${day(b.exp + 864e5)}/${b.id}`, 1); await tally(s, "created");
      return { id: b.id, owner };
    }
    case "mine": {
      const out = {};
      for (const q of (Array.isArray(body.books) ? body.books : []).slice(0, 40)) { if (!B.isBook(q?.id)) continue; const b = await book(s, q.id); try { B.asOwner(b, q.owner); out[q.id] = { state: b.state, to: b.to, occasion: b.occasion, pages: B.ready(b).length, openAt: b.openAt, opened: b.opened, reaction: b.reaction, plan: B.planOf(b), orders: (await mine(s, b, q.owner)).orders }; } catch { out[q.id] = { gone: true }; } }
      return { books: out };
    }
    case "manage": { const b = B.asOwner(await book(s, body.id), body.owner); return { ...(await mine(s, b, body.owner)), mode: m }; }
    case "edit": case "order": case "drop": case "send": {
      B.asOwner(await book(s, body.id), body.owner);
      const b = await change(s, "b/" + body.id, null, (x) => { if (x.state !== "draft" && body.op !== "send") throw B.bad("This book was already sent.", "Este libro ya se envió."); if (body.op === "edit") B.edit(x, body); else if (body.op === "order") B.arrange(x, body.pages); else if (body.op === "drop") B.dropPage(x, body.page); else { const first = x.state !== "sent"; B.send(x); x.fresh = first; } return x; });
      if (body.op === "drop") for (const k of ["photo", "voice"]) await s.delete(`bm/${b.id}/${body.page}-${k}`);
      if (body.op === "send") { await s.setJSON(`x/${day(b.exp + 864e5)}/${b.id}`, 1); if (b.fresh) await tally(s, "sent"); }
      return mine(s, b, body.owner);
    }
    case "delete": { const b = B.asOwner(await book(s, body.id), body.owner); await wipeBook(s, b.id); return { ok: true }; }

    // ---- Guests ----
    case "invited": return { book: B.guestView(B.asGuest(await book(s, body.id), body.invite)) };
    case "add": {
      const b = await book(s, body.id); if (body.owner) B.asOwner(b, body.owner); else B.asGuest(b, body.invite);
      await count(s, `n/${d}/add/${b.id}`, 200); await count(s, `n/${d}/addip/${who("add", ip)}`, 80);
      return change(s, "b/" + b.id, null, (x) => B.addPage(x, body));
    }
    case "done": {
      B.pageOf(await need(s, body.id), body.page, body.secret);
      const have = (await s.list({ prefix: `bm/${body.id}/${body.page}` })).blobs.map((x) => x.key.split("/").pop());
      await change(s, "b/" + body.id, null, (x) => B.finish(x, body.page, body.secret, have)); await tally(s, "pages");
      return { ok: true };
    }
    case "undo": { // a guest takes their own page back, any time before or after it's sent
      B.pageOf(await need(s, body.id), body.page, body.secret);
      await change(s, "b/" + body.id, null, (x) => B.dropPage(x, body.page));
      for (const k of ["photo", "voice"]) await s.delete(`bm/${body.id}/${body.page}-${k}`);
      return { ok: true };
    }

    // ---- The person it's for ----
    case "open": return { book: B.readerView(B.asReader(await book(s, body.id), body.key)) };
    case "opened": case "react": {
      const b = B.asReader(await book(s, body.id), body.key); if (B.locked(b)) throw B.bad("It's not time yet.", "Todavía no es la hora.");
      if (body.op === "react" && !B.REACTIONS.includes(body.kind)) throw B.bad("Pick one.", "Elige uno.");
      if (body.op === "opened" && b.opened) return { ok: true };
      await change(s, "b/" + b.id, null, (x) => { if (body.op === "react") x.reaction = body.kind; x.opened ||= Date.now(); }); if (!b.opened) await tally(s, "opened");
      return { ok: true };
    }

    // ---- Paying ----
    case "checkout": {
      if (m === "off") throw B.bad("Paid plans aren't open yet. Your book is saved.", "Los planes de pago todavía no están abiertos. Tu libro está guardado.", 503);
      const b = B.asOwner(await book(s, body.id), body.owner); if (b.state !== "draft") throw B.bad("This book was already sent.", "Este libro ya se envió.");
      await count(s, `n/${d}/pay/${b.id}`, 25);
      const c = await prices(s), q = P.quote(c, b, body.plan, c.prices[body.currency] ? body.currency : P.currencyFor(c, country)), o = P.newOrder(b, body.plan, q, m, country, now);
      // One checkout at a time for each book, so a double tap can't become two charges.
      const was = await change(s, "b/" + b.id, null, (x) => {
        const w = x.paying;
        if (w && w.plan === o.plan && w.amount === o.amount && w.currency === o.currency && w.url && w.exp > now + 12e4) return { same: w.url };
        if (w && !w.url && now - w.at < 2e4) throw B.bad("The payment page is already opening. Wait a moment.", "La página de pago ya se está abriendo. Espera un momento.", 409);
        x.paying = { id: o.id, plan: o.plan, amount: o.amount, currency: o.currency, at: now }; x.log = [...(x.log || []), o.id].slice(-40); return { old: w?.session };
      });
      if (was.same) return { url: was.same };
      if (was.old) try { await P.closeCheckout(was.old); } catch { /* it was finished or closed already */ }
      await s.setJSON("o/" + o.id, o, { onlyIfNew: true });
      try {
        const page = await P.openCheckout(o, b, NAMES[body.ui === "es" ? "es" : "en"], open + "/homfetti/", body.ui, now);
        await change(s, "o/" + o.id, null, (x) => { x.session = page.id; });
        await change(s, "b/" + b.id, null, (x) => { if (x.paying?.id === o.id) Object.assign(x.paying, { url: page.url, session: page.id, exp: page.exp }); });
        await tally(s, "checkout"); return { url: page.url };
      } catch (e) { await change(s, "b/" + b.id, null, (x) => { if (x.paying?.id === o.id) delete x.paying; }); throw e; }
    }
    case "confirm": { // back from checkout: Stripe is asked directly, the address in the browser proves nothing
      const b = B.asOwner(await book(s, body.id), body.owner), o = P.isOrder(body.order) ? (await s.getWithMetadata("o/" + body.order, { type: "json" }))?.data : null;
      if (!o || o.book !== b.id) throw B.bad("We couldn't find that order.", "No encontramos esa compra.", 404);
      if (o.status === "pending" && o.mode !== "demo" && o.session) { const f = await P.askStripe(o.session); if (f.paid && f.order === o.id) await settle(s, o.id, f); }
      const now1 = (await s.getWithMetadata("o/" + o.id, { type: "json" })).data;
      return { ...(await mine(s, await book(s, b.id), body.owner)), order: P.receipt(now1), mode: m };
    }
    case "practice": case "practicePay": {
      if (m !== "demo") throw new HttpError(404, "Unknown request.");
      const o = P.isOrder(body.order) ? (await s.getWithMetadata("o/" + body.order, { type: "json" }))?.data : null; if (!o || o.mode !== "demo") throw B.bad("We couldn't find that order.", "No encontramos esa compra.", 404);
      if (body.op === "practicePay") { // goes through the same signed door as a real payment
        const raw = JSON.stringify({ id: "evt_demo_" + o.id, type: "checkout.session.completed", livemode: false, data: { object: { id: "demo_" + o.id, payment_status: "paid", amount_total: o.amount, currency: o.currency, payment_intent: "pi_demo_" + o.id, metadata: { order: o.id }, customer_details: { email: "practice@example.com" } } } });
        await handle(s, m, raw, P.sign(raw, P.hookSecret(m)));
      }
      return { order: P.receipt((await s.getWithMetadata("o/" + o.id, { type: "json" })).data), book: o.book };
    }

    // ---- The owner page ----
    case "boss": {
      const k = `n/${d}/boss/${who("boss", ip)}`;
      if (((await s.getWithMetadata(k, { type: "json" }))?.data?.n || 0) >= 10) throw new HttpError(429, "Too many tries. Please try again tomorrow.");
      if (!P.isBoss(body.key, open.isPublic)) { await count(s, k, 99); throw new HttpError(403, "That isn't the owner password."); }
      if (body.what === "prices") { const c = P.cleanPrices(body.prices); await s.setJSON("cfg/prices", c); return { prices: c }; }
      const all = await orders(s);
      if (body.what === "refund") {
        const o = all.find((x) => x.id === body.order); if (!o || o.status !== "paid") throw new HttpError(400, "That order can't be refunded.");
        if (o.mode !== m) throw new HttpError(400, "That order belongs to another payment mode.");
        await P.giveBack(o); await refund(s, o.id, o.amount); return { ok: true };
      }
      const days = []; for (const { key } of (await s.list({ prefix: "m/" })).blobs) if (key.slice(2) >= day(now - 30 * 864e5)) days.push((await s.getWithMetadata(key, { type: "json" }))?.data || {});
      return { mode: m, prices: await prices(s), currencies: P.CURRENCIES, sum: P.summary(all.filter((o) => o.mode === m && (o.paidAt || o.at) > now - 30 * 864e5), days), orders: all.filter((o) => o.status !== "pending" && o.status !== "expired").sort((a, b) => b.at - a.at).slice(0, 100).map((o) => ({ ...P.receipt(o), country: o.country, extra: !!o.extra })) };
    }
    default: throw new HttpError(400, "Unknown request.");
  }
}
async function need(s, id) { const b = await book(s, id); if (!b) throw B.bad("We couldn't find that book.", "No encontramos ese libro.", 404); return b; }

export default async (req, context) => {
  const u = new URL(req.url), at = shop(context), { s, isPublic } = at;
  const open = Object.assign(new String(isPublic ? "https://hommely.co" : u.origin), { isPublic });
  let ui = u.searchParams.get("ui");
  try {
    if (req.method === "POST") {
      const t = await req.text(); if (t.length > 30000) throw new HttpError(413, "That's too much text.");
      let body; try { body = JSON.parse(t || "{}"); } catch { throw new HttpError(400, "Bad request."); }
      ui = body.ui;
      return json(200, await post({ s, open, m: P.mode(isPublic) }, body, context?.ip || "local", req, context?.geo?.country?.code || ""));
    }
    const id = u.searchParams.get("id"), page = u.searchParams.get("page") || "", part = u.searchParams.get("part"), key = req.headers.get("x-book-key") || "", b = await book(s, id);
    if (part !== "photo" && part !== "voice") throw new HttpError(400, "Bad request.");
    if (req.method === "PUT") {
      const p = B.pageOf(b || { pages: [] }, page, key); if (p.ok || !p[part]) throw new HttpError(400, "That page is already finished.");
      if (Number(req.headers.get("content-length") || 0) > 2.7e6) throw B.bad("That file is too big.", "Ese archivo es demasiado grande.", 413);
      const buf = await req.arrayBuffer(); checkPart(part === "photo" ? "p0" : "s0", buf);
      await s.set(`bm/${b.id}/${page}-${part}`, buf); return json(200, { ok: true });
    }
    if (req.method === "GET") {
      try { B.asOwner(b, key); } catch { if (B.locked(B.asReader(b, key))) throw B.bad("It's not time yet.", "Todavía no es la hora.", 403); }
      const buf = B.ready(b).some((p) => p.id === page) ? await s.get(`bm/${b.id}/${page}-${part}`, { type: "arrayBuffer" }) : null; if (!buf) throw new HttpError(404, "That piece is missing.");
      return new Response(buf, { headers: { ...HEAD, "content-type": "application/octet-stream" } });
    }
    return json(405, { error: "Not allowed." });
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: ui === "es" && e.es ? e.es : e.message });
    console.error("homfetti-books", e); return json(500, { error: ui === "es" ? "Algo falló de nuestro lado. Inténtalo otra vez." : "Something went wrong on our side. Please try again." });
  }
};
