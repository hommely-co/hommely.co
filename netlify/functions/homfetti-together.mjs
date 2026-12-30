// Together, Anywhere API, /api/homfetti-together
//   POST { op }   PUT ?id&file one piece of a file (the secret goes in x-tg-key)   GET ?id&file&t=<ticket> a file, whole, by range or by piece (&n=)
import { HttpError, hash } from "../lib/homfetti-core.mjs";
import * as T from "../lib/homfetti-together.mjs";
import * as S from "../lib/homfetti-together-store.mjs";
import * as P from "../lib/homfetti-pay.mjs";
import * as W from "../lib/homfetti-writer.mjs";
import { translate } from "../lib/homfetti-translate.mjs";
import { day } from "../lib/homfetti-letters.mjs";
import { count, change } from "../lib/homfetti-letter-store.mjs";
import { shop, prices } from "../lib/homfetti-book-store.mjs";
import { checkout, confirm, receipts } from "../lib/homfetti-checkout.mjs";

export const config = { path: "/api/homfetti-together" };
const HEAD = { "cache-control": "private, no-store", "x-robots-tag": "noindex", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...HEAD, "content-type": "application/json; charset=utf-8" } });
const who = (what, ip) => hash(what + day(Date.now()) + ip).slice(0, 24);
const DAILY_MB = Number(process.env.HOMFETTI_TOGETHER_DAILY_MB) || 6000; // everything everyone can send in one day, so a bad day can't empty the hosting credits
const FILMS = Number(process.env.HOMFETTI_TOGETHER_FILMS) || 150; // films in one day

async function manage({ s, m, money }, b, owner) { return { it: T.ownerView(b, owner), orders: await receipts(money, b), work: await S.idle(s, b), t: S.ticket(b, "all"), mode: m, ai: W.writerOn() }; }
const kick = (b, name) => ({ id: b.id, job: name, sig: S.jobSig(b, name) });
async function weigh(s, mb) { await change(s, `n/${day(Date.now())}/mb`, () => ({ n: 0 }), (c) => { if (c.n + mb > DAILY_MB) throw T.bad("Homfetti is very busy today. Please send your video tomorrow.", "Homfetti está muy ocupado hoy. Envía tu video mañana.", 429); c.n += mb; }); }

async function post(at, body, ip, country) {
  const { s, m, money, back } = at, now = Date.now(), d = day(now), mine = async () => T.asOwner(await S.load(s, body.id), body.owner);
  switch (body.op) {
    case "plans": { const c = await prices(money, P.KINDS.tg); return { mode: m, currency: body.currency && c.prices[body.currency] ? body.currency : P.currencyFor(c, country), prices: c.prices, plans: T.PLANS }; }
    case "create": {
      const { b, owner } = T.make(body, now);
      await count(s, `n/${d}/new/${who("tg", ip)}`, T.MAX.perDay); await count(s, `n/${d}/newall`, 500);
      await s.setJSON("b/" + b.id, b, { onlyIfNew: true }); await S.due(s, b); await S.tally(s, { created: 1 });
      return { id: b.id, owner };
    }
    case "mine": {
      const out = {};
      for (const q of (Array.isArray(body.list) ? body.list : []).slice(0, 40)) { if (!T.isId(q?.id)) continue; try { const b = T.asOwner(await S.load(s, q.id), q.owner); out[q.id] = { kind: b.kind, to: b.to, title: b.title, state: b.state, pieces: T.ready(b).length, wait: T.ready(b).filter((p) => p.see === "new").length, openAt: b.openAt, opened: b.opened }; } catch { out[q.id] = { gone: true }; } }
      return { list: out };
    }
    case "manage": return manage(at, await mine(), body.owner);
    case "edit": case "order": case "touch": case "reopen": case "send": case "relink": {
      await mine(); let first = false;
      const b = await S.alter(s, body.id, (x) => {
        if (body.op === "edit") T.edit(x, body); else if (body.op === "order") T.arrange(x, body.pieces); else if (body.op === "touch") T.touch(x, body.piece, body); else if (body.op === "reopen") T.reopen(x);
        else if (body.op === "relink") T.relink(x, body.owner, body.which); else { first = !x.sentAt; T.send(x); }
        return x;
      });
      if (body.op === "send") { await S.due(s, b); if (first) await S.tally(s, { sent: 1 }); }
      return manage(at, b, body.owner);
    }
    case "drop": { await mine(); const b = await S.alter(s, body.id, (x) => { T.dropPiece(x, body.piece); return x; }); await forget(s, b, body.piece); return manage(at, b, body.owner); }
    case "delete": { const b = await mine(); await S.wipe(s, b.id); return { ok: true }; }

    // ---- Relatives and friends: no account, only the link ----
    case "invited": return { it: T.guestView(T.asGuest(await S.load(s, body.id), body.invite)) };
    case "add": {
      const b = await S.load(s, body.id), own = !!body.owner; if (own) T.asOwner(b, body.owner); else T.asGuest(b, body.invite);
      await count(s, `n/${d}/add/${b.id}`, 150); await count(s, `n/${d}/addip/${who("add", ip)}`, 60);
      let old = []; const out = await S.alter(s, b.id, (x) => { const was = x.pieces.map((p) => p.id), r = T.addPiece(x, body, own); old = was.filter((k) => !x.pieces.some((p) => p.id === k)); return r; });
      for (const k of old) await S.drop(s, b.id, await S.files(s, b.id, k)); // sent halfway and left
      if (body.video?.size) await weigh(s, Math.ceil(body.video.size / 1e6));
      return out;
    }
    case "have": { T.pieceOf(await S.load(s, body.id), body.piece, body.secret); return { have: (await S.files(s, body.id, body.piece + "-")).map((n) => n.slice(9)) }; } // to go on after the connection dropped
    case "done": {
      T.pieceOf(await S.load(s, body.id), body.piece, body.secret);
      const have = await S.files(s, body.id, body.piece + "-");
      let fresh = false; const p = await S.alter(s, body.id, (x) => { fresh = !x.pieces.find((q) => q.id === body.piece)?.ok; return T.finish(x, body.piece, body.secret, have); }), b = await S.load(s, body.id);
      if (fresh) { if (p.prep) await S.newJob(s, b, p.id); await S.tally(s, { pieces: 1, up: (p.bytes || 0) / 1e6 }); }
      return { ok: true, work: p.prep === "wait" ? [kick(b, p.id)] : [] };
    }
    case "piece": { const b = await S.load(s, body.id), p = T.pieceOf(b, body.piece, body.secret); return { prep: p.prep, see: p.see, work: p.prep === "wait" ? (await S.idle(s, b)).filter((j) => j.job === p.id) : [] }; }
    case "undo": { // whoever sent it can take it back at any time, also after it was shared. A film with it inside goes too.
      T.pieceOf(await S.load(s, body.id), body.piece, body.secret);
      const b = await S.alter(s, body.id, (x) => { T.dropPiece(x, body.piece); return x; }); await forget(s, b, body.piece); return { ok: true };
    }

    // ---- The person it's for ----
    case "open": {
      const b = T.asReader(await S.load(s, body.id), body.key), v = T.readerView(b);
      if (!v.locked && !body.mine) await S.tally(s, { opens: 1 }); return { it: v, t: v.locked ? "" : S.ticket(b, "see") };
    }
    case "opened": case "react": {
      const b = T.asReader(await S.load(s, body.id), body.key); if (T.readerView(b).locked) throw T.bad("It's not time yet.", "Todavía no es la hora.");
      if (body.op === "react" && !T.REACTIONS.includes(body.kind)) throw T.bad("Pick one.", "Elige uno.");
      if (body.op === "opened" && b.opened) return { ok: true };
      await S.alter(s, b.id, (x) => { if (body.op === "react") x.reaction = body.kind; x.opened ||= now; }); return { ok: true };
    }

    // ---- The film ----
    case "arts": { await mine(); const have = new Set(await S.files(s, body.id, "art-")); return { need: (Array.isArray(body.arts) ? body.arts : []).slice(0, 90).filter((a) => /^[a-f0-9]{20}$/.test(a) && !have.has("art-" + a)) }; }
    case "film": {
      const b0 = await mine(), spec = T.plan(b0, body, now), have = new Set(await S.files(s, b0.id, "art-"));
      const wants = [spec.bg, spec.bits, ...(spec.tune && spec.tune !== "song" ? [spec.tune] : []), ...spec.segs.flatMap((q) => [q.art, ...(q.top ? [q.top] : [])])];
      if (wants.some((a) => !have.has("art-" + a))) throw T.bad("A picture is missing. Please try again.", "Falta una imagen. Inténtalo otra vez.");
      await count(s, `n/${d}/film/${b0.id}`, T.MAX.remakes); await count(s, `n/${d}/films`, FILMS);
      const b = await S.alter(s, b0.id, (x) => { if (T.looks(x) !== spec.sig) throw T.bad("Something changed while the film was starting. Please try again.", "Algo cambió mientras empezaba la película. Inténtalo otra vez.", 409); x.filmN = (x.filmN || 0) + 1; x.film = { state: "making", v: x.filmN, of: spec.segs.length, sig: spec.sig, has: spec.has, at: now }; return x; });
      await S.newJob(s, b, "film", { spec, v: b.film.v });
      const keep = new Set(wants.map((a) => "art-" + a)); await S.drop(s, b.id, [...have].filter((n) => !keep.has(n)));
      return { ...(await manage(at, b, body.owner)), work: [kick(b, "film")] };
    }
    case "filmAt": { const b = await mine(), j = b.film?.state === "making" ? await S.jobOf(s, b.id, "film") : null; return { film: b.film ? { state: b.film.state, step: j?.step || 0, of: b.film.of } : null, work: await S.idle(s, b) }; }
    case "song": { // a song the organizer owns or may use
      await mine(); if (body.rights !== true) throw T.bad("Please confirm that you may use this song.", "Confirma que puedes usar esta canción.");
      const size = Number(body.size); if (!(size > 1000 && size <= T.MAX.music)) throw T.bad("Pick a song under 12 MB.", "Elige una canción de menos de 12 MB.", 413);
      const n = Math.ceil(size / T.MAX.chunk);
      if (body.done) {
        const have = await S.files(s, body.id, "songu"); if (Array.from({ length: n }, (_, i) => "songu" + i).some((x) => !have.includes(x))) throw T.bad("The song didn't finish uploading. Please try again.", "La canción no terminó de subir. Inténtalo otra vez.");
        const b = await S.alter(s, body.id, (x) => { x.songRaw = n; x.song = { name: String(body.name || "").slice(0, 60), rights: now, at: now, prep: "wait" }; x.tune = "own"; return x; });
        await S.newJob(s, b, "song"); return { ...(await manage(at, b, body.owner)), work: [kick(b, "song")] };
      }
      await S.drop(s, body.id, await S.files(s, body.id, "songu")); return { n, chunk: T.MAX.chunk };
    }
    case "translate": {
      const b = await mine(); if (!W.writerOn()) throw T.bad("Translations aren't available right now.", "Las traducciones no están disponibles en este momento.", 503);
      const list = T.ready(b).filter((p) => p.yes?.ai && (p.text || p.sub || p.title || p.ask) && !p.tr); if (!list.length) return manage(at, b, body.owner);
      await count(s, `n/${d}/tr/${b.id}`, 6); await change(s, "nv/tr/" + d.slice(0, 7), () => ({ n: 0 }), (c) => { if (c.n >= 600) throw T.bad("No more translations this month.", "No hay más traducciones este mes.", 429); c.n++; });
      const got = await translate(list.slice(0, 20).map((p) => ({ id: p.id, title: p.title, text: p.text, sub: p.sub, ask: p.ask })), T.UI); await S.tally(s, { translations: 1 });
      return manage(at, await S.alter(s, b.id, (x) => { for (const p of x.pieces) if (got[p.id]) p.tr = got[p.id]; return x; }), body.owner);
    }

    // ---- Paying: only the organizer. The practice page and refunds are in homfetti-books.mjs ----
    case "checkout": { const url = await checkout(money, "tg", await mine(), body, { m, country, back, now }); await S.tally(s, { checkout: 1 }); return { url }; }
    case "confirm": { const order = await confirm(money, "tg", await mine(), body.order); return { ...(await manage(at, await S.load(s, body.id), body.owner)), order }; }
    default: throw new HttpError(400, "Unknown request.");
  }
}
async function forget(s, b, pid) { // everything of one person's message, and any film it was in
  await S.drop(s, b.id, await S.files(s, b.id, pid + "-")); await s.delete(`q/${b.id}/${pid}`); await s.delete(`j/${b.id}/${pid}`);
  if (!b.film) { await S.drop(s, b.id, [...(await S.files(s, b.id, "film-")), ...(await S.files(s, b.id, "seg-")), ...(await S.files(s, b.id, "art-"))]); await s.delete(`q/${b.id}/film`); }
}

// ---- Files ----
async function put(s, req, u) {
  const id = u.searchParams.get("id"), name = u.searchParams.get("file") || "", key = req.headers.get("x-tg-key") || "", b = await S.load(s, id); if (!b) throw T.gone();
  if (Number(req.headers.get("content-length") || 0) > 2.7e6) throw T.bad("That file is too big.", "Ese archivo es demasiado grande.", 413);
  const q = /^([a-z0-9]{8})-(photo|rawv|u(\d{1,2}))$/.exec(name), a = /^art-([a-f0-9]{20})$/.exec(name), g = /^songu(\d)$/.exec(name); let what, n = 0;
  if (q) { const p = T.pieceOf(b, q[1], key); n = q[3] === undefined ? 0 : Number(q[3]); what = q[2][0] === "u" ? "u" : q[2]; if (p.ok || (what === "photo" && !p.photo) || (what === "rawv" && !p.voice) || (what === "u" && n >= p.video)) throw new HttpError(400, "That message is already finished."); }
  else if (a || g) { T.asOwner(b, key); what = a ? "art" : "song"; n = g ? Number(g[1]) : 0; if (g && n > 5) throw new HttpError(400, "Bad request."); await count(s, `n/${day(Date.now())}/art/${id}`, 900); }
  else throw new HttpError(400, "Bad request.");
  const buf = await req.arrayBuffer(); T.checkFile(what, n, buf); if (a && T.sha(buf) !== a[1]) throw new HttpError(400, "That picture arrived damaged.");
  await s.set(`tm/${id}/${name}`, buf); return json(200, { ok: true });
}
const TYPE = { photo: "image/jpeg", thumb: "image/jpeg", clip: "video/mp4", voice: "audio/mp4", film: "video/mp4", song: "audio/mp4" };
async function get(s, req, u) {
  const id = u.searchParams.get("id"), b = await S.load(s, id), role = S.ticketFor(b, u.searchParams.get("t")); if (!role || b.exp < Date.now()) throw T.gone();
  if (role === "see" && (T.readerView(b).locked || !T.covered(b))) throw T.gone();
  const m = /^(?:([a-z0-9]{8})-(photo|thumb|clip|voice)|(film|song))$/.exec(u.searchParams.get("file") || ""); if (!m || (m[3] === "song" && role !== "all")) throw T.gone();
  const p = m[1] && (role === "all" ? T.ready(b) : T.shown(b)).find((x) => x.id === m[1]), what = m[2] || m[3], size = p ? p.size : what === "film" ? b.film?.size : b.song?.size;
  if ((m[1] && !p) || (what === "film" && b.film?.state !== "done")) throw T.gone();
  const head = { ...HEAD, "cache-control": "private, max-age=3600", "content-type": TYPE[what], "content-security-policy": "sandbox; default-src 'none'" };
  if (what === "photo" || what === "thumb") { const buf = await s.get(`tm/${id}/${m[1]}-${what}`, { type: "arrayBuffer" }); if (!buf) throw T.gone(); return new Response(buf, { headers: head }); }
  const base = `tm/${id}/${p ? `${p.id}-${what}` : what === "film" ? "film-" + b.film.v : "song"}~`, piece = async (n) => { const x = await s.get(base + n, { type: "arrayBuffer" }); if (!x) throw T.gone(); return x; };
  if (!size) throw T.gone();
  if (Math.random() < .1) await S.tally(s, { out: S.PIECE * 10 / 1e6 }); // one answer in ten is counted, for all ten: an estimate that costs almost nothing
  const n = u.searchParams.get("n"); if (n !== null) { if (!/^\d{1,3}$/.test(n)) throw T.gone(); const x = await piece(Number(n)); return new Response(x, { headers: { ...head, "x-size": String(size) } }); }
  // Phones ask for a video bit by bit. Each answer stays inside one stored piece.
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") || ""); let a = 0, z = size - 1;
  if (r) { if (r[1] === "") a = Math.max(0, size - Number(r[2])); else { a = Number(r[1]); if (r[2] !== "") z = Math.min(z, Number(r[2])); } }
  if (a > z) return new Response(null, { status: 416, headers: { ...head, "content-range": `bytes */${size}` } });
  const i = Math.floor(a / S.PIECE), from = i * S.PIECE, buf = (await piece(i)).slice(a - from, z + 1 - from);
  if (!r && buf.byteLength === size) return new Response(buf, { headers: { ...head, "accept-ranges": "bytes" } });
  return new Response(buf, { status: 206, headers: { ...head, "accept-ranges": "bytes", "content-range": `bytes ${a}-${a + buf.byteLength - 1}/${size}` } });
}

export default async (req, context) => {
  const u = new URL(req.url), s = S.vault(S.sideOf(context)); let ui = u.searchParams.get("ui");
  try {
    if (req.method === "POST") {
      const t = await req.text(); if (t.length > 60000) throw new HttpError(413, "That's too much text.");
      let body; try { body = JSON.parse(t || "{}"); } catch { throw new HttpError(400, "Bad request."); } if (!body || typeof body !== "object") throw new HttpError(400, "Bad request.");
      ui = body.ui; const { s: money, isPublic } = shop(context);
      return json(200, await post({ s, money, m: P.mode(isPublic), back: (isPublic ? "https://hommely.co" : u.origin) + "/homfetti/" }, body, context?.ip || "local", context?.geo?.country?.code || ""));
    }
    if (req.method === "PUT") return await put(s, req, u);
    if (req.method === "GET") return await get(s, req, u);
    return json(405, { error: "Not allowed." });
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: ui === "es" && e.es ? e.es : e.message });
    console.error("homfetti-together", e); return json(500, { error: ui === "es" ? "Algo falló de nuestro lado. Inténtalo otra vez." : "Something went wrong on our side. Please try again." });
  }
};
