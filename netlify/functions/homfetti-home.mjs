// A Voice from Home API, /api/homfetti-home
//   POST { op }   PUT ?id&msg&part one piece of a message   GET the same piece back   (the secret goes in x-home-key)
// Kept with the books, so orders and the owner page are shared: "h/<id>" a collection, "hm/<id>/<msg>-<part>" its pieces,
// "xh/<day>/<id>" when to clean up. Previews have their own store.
import { HttpError, hash } from "../lib/homfetti-core.mjs";
import * as H from "../lib/homfetti-home.mjs";
import * as P from "../lib/homfetti-pay.mjs";
import { checkPiece, PIECE, MEDIA } from "../lib/homfetti-media.mjs";
import { day } from "../lib/homfetti-letters.mjs";
import { change, count } from "../lib/homfetti-letter-store.mjs";
import { shop, prices, wipeHome, homeOf } from "../lib/homfetti-book-store.mjs";
import { checkout, confirm, receipts } from "../lib/homfetti-checkout.mjs";

export const config = { path: "/api/homfetti-home" };
const HEAD = { "cache-control": "no-store", "x-robots-tag": "noindex", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...HEAD, "content-type": "application/json; charset=utf-8" } });
const who = (what, ip) => hash(what + day(Date.now()) + ip).slice(0, 24);
const due = (s, h) => s.setJSON(`xh/${day(h.exp + 864e5)}/${h.id}`, 1);
const piecesOf = async (s, id, msg) => (await s.list({ prefix: `hm/${id}/${msg}-` })).blobs.map((b) => b.key);
const clear = async (s, id, msg) => { for (const k of await piecesOf(s, id, msg)) await s.delete(k); };
const need = async (s, id) => { const h = await homeOf(s, id); if (!h) throw H.bad("We couldn't find that.", "No lo encontramos.", 404); return h; };

async function post({ s, back, m }, body, ip, country) {
  const now = Date.now(), d = day(now), key = "h/" + body.id;
  const manage = async (h) => ({ home: H.ownerView(h, body.owner), orders: await receipts(s, h), mode: m });
  switch (body.op) {
    case "plans": { const c = await prices(s, P.KINDS.home); return { mode: m, currency: P.currencyFor(c, country), prices: c.prices, plans: H.PLANS }; }
    case "create": {
      const { home: h, owner } = H.newHome(body, now);
      await count(s, `n/${d}/home/${who("home", ip)}`, 15); await count(s, `n/${d}/homeall`, 400);
      await s.setJSON("h/" + h.id, h, { onlyIfNew: true }); await due(s, h);
      return { id: h.id, owner };
    }
    case "mine": {
      const out = {};
      for (const q of (Array.isArray(body.homes) ? body.homes : []).slice(0, 40)) {
        if (!H.isHome(q?.id)) continue;
        try { const h = H.asOwner(await homeOf(s, q.id), q.owner); out[q.id] = { to: h.to, live: h.live, msgs: H.heard(h).length, wait: h.msgs.filter((x) => x.ok && !x.on).length, opened: h.opened }; } catch { out[q.id] = { gone: true }; }
      }
      return { homes: out };
    }
    case "manage": return manage(H.asOwner(await homeOf(s, body.id), body.owner));
    case "edit": case "allow": case "order": case "drop": case "link": case "live": {
      H.asOwner(await homeOf(s, body.id), body.owner);
      const h = await change(s, key, null, (x) => {
        if (body.op === "edit") H.edit(x, body); else if (body.op === "allow") H.allow(x, body.msg, body.on); else if (body.op === "order") H.arrange(x, body.msgs);
        else if (body.op === "drop") H.drop(x, body.msg); else if (body.op === "link") H.link(x, body.owner, body.what, body); else H.live(x, body.on === true, body.agreed);
        return x;
      });
      if (body.op === "drop") await clear(s, h.id, body.msg);
      if (body.op === "live") await due(s, h);
      return manage(h);
    }
    case "delete": { H.asOwner(await homeOf(s, body.id), body.owner); await wipeHome(s, body.id); return { ok: true }; }

    // ---- Relatives and friends ----
    case "invited": return { home: H.guestView(H.asGuest(await homeOf(s, body.id), body.invite)) };
    case "add": {
      const h = await homeOf(s, body.id); if (body.owner) H.asOwner(h, body.owner); else H.asGuest(h, body.invite);
      await count(s, `n/${d}/hadd/${h.id}`, 100); await count(s, `n/${d}/haddip/${who("hadd", ip)}`, 60);
      return change(s, key, null, (x) => H.addMsg(x, body, !!body.owner));
    }
    case "done": {
      H.msgOf(await need(s, body.id), body.msg, body.secret);
      const have = (await piecesOf(s, body.id, body.msg)).map((k) => k.split("-").pop());
      const on = await change(s, key, null, (x) => H.finish(x, body.msg, body.secret, have).on);
      return { ok: true, on };
    }
    case "undo": { // whoever recorded it can take it back at any time
      H.msgOf(await need(s, body.id), body.msg, body.secret);
      await change(s, key, null, (x) => H.drop(x, body.msg)); await clear(s, body.id, body.msg);
      return { ok: true };
    }

    // ---- The person listening, or whoever helps them. Nothing here ever asks for money. ----
    case "open": return { home: H.listenerView(H.asListener(await homeOf(s, body.id), body.key)) };
    case "opened": { const h = H.asListener(await homeOf(s, body.id), body.key); if (!h.opened) await change(s, key, null, (x) => { x.opened ||= now; }); return { ok: true }; }
    case "fave": { H.asListener(await homeOf(s, body.id), body.key); return { faves: await change(s, key, null, (x) => { H.fave(x, body.msg, body.on); return x.faves; }) }; }

    // ---- Paying: only the organizer, and approving a practice payment is in homfetti-books.mjs ----
    case "checkout": return { url: await checkout(s, "home", H.asOwner(await homeOf(s, body.id), body.owner), body, { m, country, back, now }) };
    case "confirm": { const order = await confirm(s, "home", H.asOwner(await homeOf(s, body.id), body.owner), body.order); return { ...(await manage(await homeOf(s, body.id))), order }; }
    default: throw new HttpError(400, "Unknown request.");
  }
}

export default async (req, context) => {
  const u = new URL(req.url), { s, isPublic } = shop(context);
  let ui = u.searchParams.get("ui");
  try {
    if (req.method === "POST") {
      const t = await req.text(); if (t.length > 60000) throw new HttpError(413, "That's too much text.");
      let body; try { body = JSON.parse(t || "{}"); } catch { throw new HttpError(400, "Bad request."); }
      if (!body || typeof body !== "object") throw new HttpError(400, "Bad request.");
      ui = body.ui;
      return json(200, await post({ s, back: (isPublic ? "https://hommely.co" : u.origin) + "/homfetti/", m: P.mode(isPublic) }, body, context?.ip || "local", context?.geo?.country?.code || ""));
    }
    const id = u.searchParams.get("id"), msg = u.searchParams.get("msg") || "", part = u.searchParams.get("part") || "", key = req.headers.get("x-home-key") || "", h = await homeOf(s, id);
    if (!PIECE.test(part)) throw new HttpError(400, "Bad request.");
    if (req.method === "PUT") {
      const x = H.msgOf(h || { msgs: [] }, msg, key); if (x.ok || !H.wants(x).includes(part)) throw new HttpError(400, "That message is already finished.");
      if (Number(req.headers.get("content-length") || 0) > MEDIA.pieceBytes) throw H.bad("That file is too big.", "Ese archivo es demasiado grande.", 413);
      const buf = await req.arrayBuffer(); checkPiece(part, buf);
      await s.set(`hm/${h.id}/${msg}-${part}`, buf); return json(200, { ok: true });
    }
    if (req.method === "GET") {
      let list; try { list = H.asOwner(h, key).msgs.filter((x) => x.ok); } catch { list = H.heard(H.asListener(h, key)); }
      const buf = list.some((x) => x.id === msg && H.wants(x).includes(part)) ? await s.get(`hm/${h.id}/${msg}-${part}`, { type: "arrayBuffer" }) : null;
      if (!buf) throw H.bad("That piece is missing.", "Falta esa parte.", 404);
      return new Response(buf, { headers: { ...HEAD, "content-type": "application/octet-stream" } });
    }
    return json(405, { error: "Not allowed." });
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: ui === "es" && e.es ? e.es : e.message });
    console.error("homfetti-home", e); return json(500, { error: ui === "es" ? "Algo falló de nuestro lado. Inténtalo otra vez." : "Something went wrong on our side. Please try again." });
  }
};
