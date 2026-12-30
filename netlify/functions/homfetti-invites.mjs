// Interactive invitations API, /api/homfetti-invites
//   POST { op }   PUT ?id&msg&part one piece of a photo or recording   GET the same piece back   (the secret goes in x-invite-key)
import { HttpError, hash } from "../lib/homfetti-core.mjs";
import * as I from "../lib/homfetti-invites.mjs";
import * as P from "../lib/homfetti-pay.mjs";
import { checkPiece, PIECE, MEDIA } from "../lib/homfetti-media.mjs";
import { day } from "../lib/homfetti-letters.mjs";
import { change, count } from "../lib/homfetti-letter-store.mjs";
import { shop, prices } from "../lib/homfetti-book-store.mjs";
import { invites, inviteOf, partsOf, clear, wipeInvite } from "../lib/homfetti-invite-store.mjs";
import { checkout, confirm, receipts } from "../lib/homfetti-checkout.mjs";

export const config = { path: "/api/homfetti-invites" };
const HEAD = { "cache-control": "no-store", "x-robots-tag": "noindex", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...HEAD, "content-type": "application/json; charset=utf-8" } });
const who = (what, ip) => hash(what + day(Date.now()) + ip).slice(0, 24);
const due = (s, v) => s.setJSON(`x/${day(v.exp + 864e5)}/${v.id}`, 1);
const lost = () => I.bad("We couldn't find that.", "No lo encontramos.", 404);
const OWNER = {
  edit: (v, b) => I.edit(v, b), live: (v, b) => { if (b.on === true) { const n = I.hostParts(v).filter((p) => !b.have.includes(p)); if (n.length) throw I.bad("A photo or recording didn't finish uploading. Add it again.", "Una foto o grabación no terminó de subir. Agrégala otra vez."); } I.live(v, b.on === true); },
  album: (v, b) => I.album(v, b.on === true), link: (v, b) => I.link(v, b.owner, b), group: (v, b) => I.group(v, b.group), allow: (v, b) => I.allow(v, b.add, b.on), drop: (v, b) => I.dropAdd(v, b.add),
  dropReply: (v, b) => I.dropReply(v, b.reply), hostReply: (v, b) => { I.reply(v, b, { host: true }); }, news: (v, b) => I.tell(v, b.text), dropNews: (v, b) => I.untell(v, b.news),
};

async function post({ s, books, back, m }, body, ip, country) {
  const now = Date.now(), d = day(now), key = "i/" + body.id, read = () => inviteOf(s, body.id);
  const manage = async (v) => ({ invite: I.ownerView(v, body.owner), orders: await receipts(books, v), mode: m });
  switch (body.op) {
    case "plans": { const c = await prices(books, P.KINDS.invite); return { mode: m, currency: P.currencyFor(c, country), prices: c.prices, plans: I.PLANS, free: I.FREE }; }
    case "create": {
      const { invite: v, owner } = I.newInvite(body, now);
      await count(s, `n/${d}/new/${who("inv", ip)}`, 20); await count(s, `n/${d}/newall`, 600);
      await s.setJSON("i/" + v.id, v, { onlyIfNew: true }); await due(s, v);
      return { id: v.id, owner };
    }
    case "mine": {
      const out = {};
      for (const q of (Array.isArray(body.invites) ? body.invites : []).slice(0, 40)) {
        if (!I.isInvite(q?.id)) continue;
        try { const v = I.asOwner(await inviteOf(s, q.id), q.owner); out[q.id] = { names: v.names, design: v.design, date: v.date, live: v.live, album: v.album, heads: I.heads(v), replies: v.replies.length, wait: v.adds.filter((x) => x.ok && !x.on).length }; } catch { out[q.id] = { gone: true }; }
      }
      return { invites: out };
    }
    case "manage": return manage(I.asOwner(await read(), body.owner));
    case "edit": case "live": case "album": case "link": case "group": case "allow": case "drop": case "dropReply": case "hostReply": case "news": case "dropNews": {
      I.asOwner(await read(), body.owner);
      const have = body.op === "live" || body.op === "edit" ? (await partsOf(s, body.id, "host")).map((k) => k.split("-").pop()) : [];
      const v = await change(s, key, null, (x) => { OWNER[body.op](x, { ...body, have }); return x; });
      if (body.op === "drop") await clear(s, v.id, body.add);
      if (body.op === "edit") for (const p of have) if (!I.hostParts(v).includes(p)) await s.delete(`im/${v.id}/host-${p}`); // removed photos don't stay behind
      if (["live", "album", "edit"].includes(body.op) && v.live) await due(s, v);
      return manage(v);
    }
    case "delete": { I.asOwner(await read(), body.owner); await wipeInvite(s, body.id); return { ok: true }; }

    // ---- Guests: no account, and never asked for money ----
    case "open": return { invite: I.guestView(I.asGuest(await read(), body.key), body) };
    case "opened": { I.asGuest(await read(), body.key); await count(s, `n/${d}/open/${who("open" + body.id, ip)}`, 30); await change(s, key, null, (x) => { x.opens++; }); return { ok: true }; }
    case "reply": {
      I.asGuest(await read(), body.key); await count(s, `n/${d}/reply/${who("reply", ip)}`, 60);
      return change(s, key, null, (x) => I.reply(x, body));
    }
    case "unreply": { const v = await read(); if (!v || !I.replyOf(v, body.reply, body.secret)) throw lost(); await change(s, key, null, (x) => I.dropReply(x, body.reply)); return { ok: true }; }
    case "add": {
      const v = await read(); if (body.owner) I.asOwner(v, body.owner); else I.asGuest(v, body.key);
      await count(s, `n/${d}/add/${v.id}`, 200); await count(s, `n/${d}/addip/${who("iadd", ip)}`, 60);
      return change(s, key, null, (x) => I.add(x, body, !!body.owner));
    }
    case "done": {
      const v = await read(); if (!v) throw lost(); I.addOf(v, body.add, body.secret);
      const have = (await partsOf(s, body.id, body.add)).map((k) => k.split("-").pop());
      return { ok: true, on: await change(s, key, null, (x) => I.finish(x, body.add, body.secret, have).on) };
    }
    case "undo": { // whoever sent it can take it back at any time
      const v = await read(); if (!v) throw lost(); I.addOf(v, body.add, body.secret);
      await change(s, key, null, (x) => I.dropAdd(x, body.add)); await clear(s, body.id, body.add);
      return { ok: true };
    }

    case "checkout": return { url: await checkout(books, "invite", I.asOwner(await read(), body.owner), body, { m, country, back, now }) };
    case "confirm": { const order = await confirm(books, "invite", I.asOwner(await read(), body.owner), body.order); return { ...(await manage(await read())), order }; }
    default: throw new HttpError(400, "Unknown request.");
  }
}

export default async (req, context) => {
  const u = new URL(req.url), { s: books, isPublic } = shop(context), s = invites(books.side);
  let ui = u.searchParams.get("ui");
  try {
    if (req.method === "POST") {
      const t = await req.text(); if (t.length > 60000) throw new HttpError(413, "That's too much text.");
      let body; try { body = JSON.parse(t || "{}"); } catch { throw new HttpError(400, "Bad request."); }
      if (!body || typeof body !== "object") throw new HttpError(400, "Bad request.");
      ui = body.ui;
      return json(200, await post({ s, books, back: (isPublic ? "https://hommely.co" : u.origin) + "/homfetti/", m: P.mode(isPublic) }, body, context?.ip || "local", context?.geo?.country?.code || ""));
    }
    const id = u.searchParams.get("id"), msg = u.searchParams.get("msg") || "", part = u.searchParams.get("part") || "", key = req.headers.get("x-invite-key") || "", v = await inviteOf(s, id);
    if (!PIECE.test(part) || !v) throw lost();
    if (req.method === "PUT") {
      if (msg === "host") { I.asOwner(v, key); if (!/^[pv]/.test(part)) throw lost(); }
      else { const x = I.addOf(v, msg, key); if (x.ok || !I.wants(x).includes(part)) throw lost(); }
      if (Number(req.headers.get("content-length") || 0) > MEDIA.pieceBytes) throw I.bad("That file is too big.", "Ese archivo es demasiado grande.", 413);
      await count(s, `n/${day(Date.now())}/put/${v.id}`, 1500);
      const buf = await req.arrayBuffer(); checkPiece(part, buf);
      await s.set(`im/${v.id}/${msg}-${part}`, buf); return json(200, { ok: true });
    }
    if (req.method === "GET") {
      let all; try { I.asOwner(v, key); all = true; } catch { I.asGuest(v, key); all = false; }
      const ok = msg === "host" ? all || I.hostParts(v).includes(part) : (all ? v.adds.filter((x) => x.ok) : I.shown(v)).some((x) => x.id === msg && I.wants(x).includes(part));
      const buf = ok ? await s.get(`im/${v.id}/${msg}-${part}`, { type: "arrayBuffer" }) : null; if (!buf) throw lost();
      return new Response(buf, { headers: { ...HEAD, "content-type": "application/octet-stream" } });
    }
    return json(405, { error: "Not allowed." });
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: ui === "es" && e.es ? e.es : e.message, ...(e.need && { need: e.need }) });
    console.error("homfetti-invites", e); return json(500, { error: ui === "es" ? "Algo falló de nuestro lado. Inténtalo otra vez." : "Something went wrong on our side. Please try again." });
  }
};
