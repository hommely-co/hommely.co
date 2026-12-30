// Memory Lane API, /api/homfetti-memory
//   POST { op }   PUT ?id&m&part one piece of a memory   GET the same piece back   (who's asking goes in x-memory-key)
// x-memory-key: "<member>.<key>" for the family, "v.<visit>.<key>" for A Little Visit From Home.
// Netlify Blobs store "homfetti-memory" (previews have their own): "f/<id>" a space, "fm/<id>/<memory>-<part>" its files,
// "x/<day>/<id>" when to clean up. Orders and prices stay in the books store, with the owner page.
import { HttpError, hash } from "../lib/homfetti-core.mjs";
import * as M from "../lib/homfetti-memory.mjs";
import * as A from "../lib/homfetti-memory-helper.mjs";
import * as P from "../lib/homfetti-pay.mjs";
import * as L from "../lib/homfetti-letters.mjs";
import { checkPiece, PIECE, MEDIA } from "../lib/homfetti-media.mjs";
import { letterStore, change, read } from "../lib/homfetti-letter-store.mjs";
import { shop, prices } from "../lib/homfetti-book-store.mjs";
import { checkout, confirm, receipts } from "../lib/homfetti-checkout.mjs";
import { memoryStore, spaceOf, wipeSpace, clearMemory, piecesOf } from "../lib/homfetti-memory-store.mjs";

export const config = { path: "/api/homfetti-memory" };
const HEAD = { "cache-control": "private, no-store", "x-robots-tag": "noindex, nofollow", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "content-security-policy": "default-src 'none'" };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...HEAD, "content-type": "application/json; charset=utf-8" } });
const day = L.day, tag = (what, ip) => hash(what + day(Date.now()) + ip).slice(0, 24);
const due = (s, f) => s.setJSON(`x/${day(f.exp + 864e5)}/${f.id}`, 1);
const limit = (s, key, max) => change(s, key, () => ({ n: 0 }), (c) => { if (++c.n > max) throw M.bad("That's a lot for one day. Please try again tomorrow.", "Es mucho para un solo día. Inténtalo otra vez mañana.", 429); });

async function post({ books, s, back, m: mode }, body, ip, country) {
  const now = Date.now(), d = day(now), key = "f/" + body.id;
  const load = async () => { const f = await spaceOf(s, body.id); if (!f) throw M.bad("We couldn't find that. It may have been deleted, or the link is missing a piece.", "No lo encontramos. Puede que lo hayan borrado, o que al enlace le falte una parte.", 404); return f; };
  const me = (f) => M.who(f, body.member, body.key, now);
  const show = async (f) => { const x = me(f); return { family: M.view(f, x, body.key), ...(x.role === "organizer" ? { orders: await receipts(books, f), mode } : {}), helper: A.helperOn() }; };
  // One change by a member: checked against the newest copy, saved, and shown again.
  const act = async (fn) => { me(await load()); let f; const out = await change(s, key, null, (x) => { f = x; return fn(x, me(x)); }); return { f, out }; };
  const tidy = async (ids) => { for (const i of ids) await clearMemory(s, body.id, i); };
  switch (body.op) {
    case "plans": { const c = await prices(books, P.KINDS.memory); return { mode, currency: P.currencyFor(c, country), prices: c.prices, plans: M.PLANS }; }
    case "create": {
      const { space: f, owner } = M.newSpace(body, now);
      await limit(s, `n/${d}/new/${tag("new", ip)}`, 8); await limit(s, `n/${d}/newall`, 300);
      await s.setJSON("f/" + f.id, f, { onlyIfNew: true }); await due(s, f);
      return { id: f.id, member: f.members[0].id, key: owner };
    }
    case "mine": {
      const out = {};
      for (const q of (Array.isArray(body.families) ? body.families : []).slice(0, 30)) {
        if (!M.isSpace(q?.id)) continue;
        try { const f = await spaceOf(s, q.id), x = M.who(f, q.member, q.key, now), seen = f.memories.filter((z) => M.sees(f, x, z)); out[q.id] = { name: f.name, role: x.role, memories: seen.length, fresh: seen.filter((z) => z.at > x.seen && z.by !== x.id).length, waiting: M.keeps(x) ? seen.filter((z) => z.state === "asked" && !z.okBy).length : 0 }; }
        catch (e) { if (!(e instanceof HttpError)) throw e; out[q.id] = { gone: true }; }
      }
      return { families: out };
    }
    case "view": {
      const f = await load(), x = me(f), old = M.drafts(f, now), out = await show(f); // "seen" is told as it was before this visit
      if (old.length || M.stale(f, now) || now - x.seen > 6e5) { const { f: g } = await act((y, z) => { z.seen = now; M.refresh(y, now); old.forEach((i) => { y.memories = y.memories.filter((k) => k.id !== i); }); }); await tidy(old); if (g.exp !== f.exp) await due(s, g); }
      return out;
    }
    case "edit": return show((await act((f, x) => M.edit(f, (M.organizer(x), body)))).f);
    case "delete": { const f = await load(); M.organizer(me(f)); await wipeSpace(s, f.id); return { ok: true }; }

    // ---- Invitations and members ----
    case "invite": return show((await act((f, x) => { M.organizer(x); M.invite(f, body.key, body, now); })).f);
    case "link": return show((await act((f, x) => M.visitLink(f, x, body.key, body))).f);
    case "peek": { await limit(s, `n/${d}/peek/${tag("peek", ip)}`, 200); const f = await load(), v = M.invited(f, body.invite, body.key, now); return { name: f.name, lang: f.lang, role: v.role, by: f.members[0].name }; }
    case "join": { await limit(s, `n/${d}/join/${tag("join", ip)}`, 40); await load(); return change(s, key, null, (f) => M.join(f, body, now)); }
    case "member": return show((await act((f, x) => M.setMember(f, x, { ...body, member: body.who }))).f);
    case "part": { const { f, out } = await act((y, x) => M.part(y, x, body.who, body.all === true)); await tidy(out); return body.who === body.member ? { ok: true } : show(f); }
    case "person": { const { f, out } = await act((y, x) => M.person(y, x, body)); return { ...(await show(f)), person: out }; }

    // ---- Memories ----
    case "add": { await load(); await limit(s, `n/${d}/add/${tag("add", ip)}`, 250); const { out } = await act((f, x) => M.add(f, x, body, now)); return { memory: out.id }; }
    case "done": { const have = (await piecesOf(s, body.id, body.memory)).map((k) => k.split("-").pop()); return show((await act((f, x) => M.finish(f, x, body.memory, have, now))).f); }
    case "change": return show((await act((f, x) => M.change(f, x, body))).f);
    case "share": return show((await act((f, x) => M.share(f, x, body.memory, body.on === true))).f);
    case "approve": return show((await act((f, x) => M.approve(f, x, body.memory))).f);
    case "drop": { const { f, out } = await act((y, x) => M.drop(y, body.memory, false, x)); await tidy(out); return show(f); }
    case "react": return show((await act((f, x) => M.react(f, x, body.memory, body.kind))).f);

    // ---- Games ----
    case "game": { const { f, out } = await act((y, x) => M.newGame(y, x, body, now)); return { ...(await show(f)), game: out }; }
    case "dropGame": return show((await act((f, x) => M.dropGame(f, x, body.game))).f);
    case "guess": { const { f, out } = await act((y, x) => M.guess(y, x, body)); return { ...(await show(f)), told: out }; }

    // ---- A Little Visit From Home. Opening one never asks for an account, an answer or money. ----
    case "visit": { const { f, out } = await act((y, x) => M.visit(y, x, body, body.key, now)); return { ...(await show(f)), visit: out }; }
    case "dropVisit": return show((await act((f, x) => M.dropVisit(f, x, body.visit))).f);
    case "open": { const f = await load(); return { visit: M.visitView(f, M.visiting(f, body.visit, body.key, now)) }; }
    case "opened": { M.visiting(await load(), body.visit, body.key, now); await change(s, key, null, (f) => { M.visiting(f, body.visit, body.key, now).opened = now; M.refresh(f, now); }); return { ok: true }; }

    // ---- The helper. The person reads what it says before anything is saved. ----
    case "help": case "translate": {
      const f = await load(), x = me(f), es = body.ui === "es" ? "es" : "en"; let q;
      if (!A.helperOn()) throw M.bad("The helper isn't on right now. Your own words are perfect.", "El ayudante no está encendido ahora. Tus propias palabras están perfectas.", 503);
      const mem = body.op === "translate" ? f.memories.find((z) => z.id === body.memory && M.sees(f, x, z)) : null;
      if (body.op === "translate") {
        if (!mem || !mem.tr || M.view(f, x, "").memories.find((z) => z.id === mem.id)?.hush) throw M.bad("Whoever wrote this hasn't allowed translations.", "Quien escribió esto no ha permitido traducciones.", 403);
        if (!M.LANGS.includes(body.to)) throw new HttpError(400, "Bad request."); if (mem.said?.[body.to]) return { said: mem.said[body.to] };
        q = A.clean({ what: "translate", lang: body.to, title: mem.title, text: mem.text || mem.spoken });
      } else { M.adds(x); q = A.clean({ lang: es, ...body, what: body.what === "polish" ? "polish" : "ask" }); }
      await limit(s, `n/${d}/help/${tag("help", ip)}`, 60);
      await change(s, "cap/help/" + d.slice(0, 7), () => ({ n: 0 }), (c) => { if (++c.n > A.MONTH) throw M.bad("The helper is resting until next month. Your own words are perfect.", "El ayudante descansa hasta el próximo mes. Tus propias palabras están perfectas.", 429); });
      const said = await A.help(q);
      if (mem) await change(s, key, null, (y) => { const z = y.memories.find((k) => k.id === mem.id); if (z && z.text === mem.text && z.title === mem.title && z.spoken === mem.spoken) (z.said ||= {})[body.to] = said; });
      return { said };
    }

    // ---- Bringing a Homfetti letter: only by whoever sent it, and it arrives as private ----
    case "bring": {
      const f = await load(); M.adds(me(f)); await limit(s, `n/${d}/bring/${tag("bring", ip)}`, 30);
      const store = letterStore(), l = await read(store, body.letter); L.canOwn(l, body.owner);
      if (l.state !== "sealed" || l.exp < now) throw M.bad("That letter is no longer available.", "Esa carta ya no está disponible.", 404);
      const told = (l.pages || []).filter((p) => p.say !== null && p.say !== undefined), rest = (l.pages || []).filter((p) => !told.includes(p)), base = { kind: "letter", lang: l.lang, share: false, agreed: body.agreed, adult: body.adult };
      const one = (o, files) => ({ body: { ...base, ...o }, files });
      const photosOf = (ps) => ps.map((p) => p.photo).filter((n) => Number.isInteger(n)).slice(0, MEDIA.photos), parts = l.video ? Array.from({ length: l.video.parts }, (_, i) => "v" + i) : [];
      const main = photosOf(rest), voice = l.template === "voice" ? parts : l.rec?.read ? ["r0"] : l.rec?.hello ? ["h0"] : [];
      const title = l.book || M.LANGS.includes(l.lang) && { en: `Letter for ${l.to}`, es: `Carta para ${l.to}`, fr: `Lettre pour ${l.to}` }[l.lang];
      const jobs = [one({ title, text: [...rest.map((p) => [p.title, p.text].filter(Boolean).join("\n")), l.message].filter(Boolean).join("\n\n"), photos: main.length, voice: voice.length ? { parts: voice.length, type: l.template === "voice" ? l.video.type : l.rec.type, secs: 0 } : null, film: l.template === "video" ? { parts: parts.length, type: l.video.type, secs: 0 } : null },
        [...main.map((n, i) => ["p" + n, "p" + i]), ...voice.map((v, i) => [v, "v" + i]), ...(l.template === "video" ? parts.map((v, i) => [v, "f" + i]) : [])])];
      // A page told in its own recording becomes a memory of its own, so no voice is lost.
      for (const p of told) jobs.push(one({ title: p.title || title, text: p.text, place: p.place, photos: Number.isInteger(p.photo) ? 1 : 0, voice: { parts: 1, type: l.rec.type, secs: 0 } }, [...(Number.isInteger(p.photo) ? [["p" + p.photo, "p0"]] : []), ["s" + p.say, "v0"]]));
      if (jobs.length > 1 && !jobs[0].files.length && !jobs[0].body.text) jobs.shift();
      let last, n = 0;
      for (const j of jobs) {
        const { out: x } = await act((y, z) => M.add(y, z, j.body, now)), have = [];
        for (const [from, to] of j.files) { const buf = await store.get(`lm/${l.id}/${from}`, { type: "arrayBuffer" }); if (!buf) continue; checkPiece(to, buf); await s.set(`fm/${body.id}/${x.id}-${to}`, buf); have.push(to); }
        last = (await act((y, z) => M.finish(y, z, x.id, have, now))).f; n++;
      }
      return { ...(await show(last)), brought: n };
    }

    // ---- Paying: only the organizer. The practice page is shared with the books. ----
    case "checkout": { const f = await load(); M.organizer(me(f)); return { url: await checkout(books, "memory", f, body, { m: mode, country, back, now }) }; }
    case "confirm": { const f = await load(); M.organizer(me(f)); const order = await confirm(books, "memory", f, body.order); return { ...(await show(await load())), order }; }
    default: throw new HttpError(400, "Unknown request.");
  }
}

// Which stored file someone may have: null when it isn't theirs to see.
function allowed(f, u, key) {
  const [a, b, c] = key.split("."), part = u.searchParams.get("part") || "", mid = u.searchParams.get("m") || "";
  if (a === "v") { const v = M.visiting(f, b, c), i = M.visitView(f, v).items.find((x) => x.id === mid); return i && M.wants(i).includes(part) ? `${i.id}-${part}` : null; }
  const me = M.who(f, a, b);
  if (u.searchParams.has("game")) { const { g, r, m } = M.roundOf(f, u.searchParams.get("game"), u.searchParams.get("round")); if (g.type === "baby") return part === "p0" ? `${m.id}-p${r.p}` : null; return part[0] === "v" && M.wants(m).includes(part) ? `${m.id}-${part}` : null; }
  const m = f.memories.find((x) => x.id === mid); return m && M.sees(f, me, m) && M.wants(m).includes(part) ? `${m.id}-${part}` : null;
}

export default async (req, context) => {
  const u = new URL(req.url), { s: books, isPublic } = shop(context), s = memoryStore(books.side);
  let ui = u.searchParams.get("ui");
  try {
    if (req.method === "POST") {
      const t = await req.text(); if (t.length > 60000) throw new HttpError(413, "That's too much text.");
      let body; try { body = JSON.parse(t || "{}"); } catch { throw new HttpError(400, "Bad request."); }
      if (!body || typeof body !== "object" || Array.isArray(body)) throw new HttpError(400, "Bad request.");
      ui = body.ui;
      return json(200, await post({ books, s, back: (isPublic ? "https://hommely.co" : u.origin) + "/homfetti/", m: P.mode(isPublic) }, body, context?.ip || "local", context?.geo?.country?.code || ""));
    }
    const f = await spaceOf(s, u.searchParams.get("id")), key = req.headers.get("x-memory-key") || "", part = u.searchParams.get("part") || "", missing = () => M.bad("That piece is missing.", "Falta esa parte.", 404);
    if (!f) throw missing(); if (!PIECE.test(part)) throw new HttpError(400, "Bad request.");
    if (req.method === "PUT") {
      const [a, b] = key.split("."), x = M.own(f, M.who(f, a, b), u.searchParams.get("m")); if (x.state !== "draft" || !M.wants(x).includes(part)) throw new HttpError(400, "That memory is already finished.");
      if (Number(req.headers.get("content-length") || 0) > MEDIA.pieceBytes) throw M.bad("That file is too big.", "Ese archivo es demasiado grande.", 413);
      const buf = await req.arrayBuffer(); checkPiece(part, buf); await s.set(`fm/${f.id}/${x.id}-${part}`, buf); return json(200, { ok: true });
    }
    if (req.method === "GET") {
      const at = allowed(f, u, key), buf = at && (await s.get(`fm/${f.id}/${at}`, { type: "arrayBuffer" })); if (!buf) throw missing();
      return new Response(buf, { headers: { ...HEAD, "content-type": "application/octet-stream" } });
    }
    return json(405, { error: "Not allowed." });
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: ui === "es" && e.es ? e.es : e.message });
    console.error("homfetti-memory", e); return json(500, { error: ui === "es" ? "Algo falló de nuestro lado. Inténtalo otra vez." : "Something went wrong on our side. Please try again." });
  }
};
