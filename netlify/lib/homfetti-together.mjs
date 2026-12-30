// Together, Anywhere: relatives in different countries make one thing together (no storage code here).
//   film: a group video   memories: a family timeline   chronicle: a child's storybook   capsule: a message for a future day
// "owner" stays with the organizer. The invite link (add only) and the opening link (see only) are made from it, each with a
// number, so either link can be changed without touching the other. The server keeps only hashes.
import { createHash } from "node:crypto";
import { HttpError, id, hash } from "./homfetti-core.mjs";

export const KINDS = ["film", "memories", "chronicle", "capsule"];
export const THEMES = ["confetti", "post", "stars", "story"]; // the opening, and the colours of everything after it
export const TUNES = ["", "party", "road", "lull", "own"]; // our own tunes, or a file the organizer has the rights to
export const SPOTS = ["", "house", "apartment", "town", "backyard", "farm", "sea", "kitchen", "park", "night", "snow", "party"];
export const OCCASIONS = ["birthday", "anniversary", "wedding", "baby", "graduation", "farewell", "retirement", "getwell", "thanks", "love", "holiday", "bedtime", "other"];
export const REACTIONS = ["love", "laugh", "tears", "hug"];
export const TONGUES = ["en", "es", "fr", "pt", "it", "de", "nl", "pl", "uk", "ar", "hi", "tl", "zh", "ja", "ko", "other"];
export const UI = ["en", "es"]; // the languages Homfetti itself speaks, and translates into
export const MAX = { held: 80, text: 700, sub: 700, clipSecs: 120, raw: 160e6, chunk: 2.4e6, photo: 1.6e6, voice: 2.4e6, art: 2.6e6, music: 12e6, draftDays: 90, perDay: 12, remakes: 12 };
// What each plan can send. Prices live in homfetti-pay.mjs, because the owner can change them. "ahead": how far off the opening day can be.
export const PLANS = {
  free: { pieces: 3, videos: 1, minutes: 3, ahead: 60, days: 90, bytes: 400e6 },
  voices: { pieces: 20, videos: 1, minutes: 8, ahead: 60, days: 365, bytes: 1e9 },
  capsule: { pieces: 20, videos: 20, minutes: 10, ahead: 730, days: 365, bytes: 2e9 },
  film: { pieces: 40, videos: 40, minutes: 15, ahead: 730, days: 365, bytes: 4e9 },
  chronicle: { pieces: 60, videos: 60, minutes: 15, ahead: 730, days: 730, bytes: 6e9 },
};
export const ORDER = Object.keys(PLANS);
export const PRICES = { base: "cad", prices: { cad: { voices: 900, capsule: 1900, film: 2900, chronicle: 3900 } } }; // to test: the owner changes them
export const NAMES = { en: { voices: "Voice collection", capsule: "Future memory capsule", film: "Group celebration video", chronicle: "Family chronicle" }, es: { voices: "Colección de voces", capsule: "Cápsula de recuerdos", film: "Video de celebración en grupo", chronicle: "Crónica familiar" } };
export const paid = (b, now) => { if (b.state === "draft") b.exp = Math.max(b.exp, now + 365 * 864e5); };
const DAY = 864e5;
export const bad = (en, es, status = 400) => Object.assign(new HttpError(status, en), { es });
const line = (v, n) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, n) : "");
const long = (v, n) => (typeof v === "string" ? v.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, n) : "");
const one = (list, v, or) => (list.includes(v) ? v : or);
export const gone = () => bad("We couldn't find this. It may have been deleted, the link may have changed, or a piece of it is missing.", "No lo encontramos. Puede que lo hayan borrado, que el enlace haya cambiado o que le falte una parte.", 404);

export const isId = (v) => typeof v === "string" && /^[a-z0-9]{12}$/.test(v);
export const isPiece = (v) => typeof v === "string" && /^[a-z0-9]{8}$/.test(v);
const from = (owner, what) => hash(what + "|" + owner).slice(0, 24);
export const inviteOf = (b, owner) => from(owner, "tg-add" + b.iv);
export const keyOf = (b, owner) => from(owner, "tg-open" + b.kv);
const is = (h, secret) => typeof secret === "string" && secret.length >= 16 && h === hash(secret);

export function make(body, now = Date.now()) {
  const owner = id(28), kind = one(KINDS, body.kind, "film");
  if (kind === "chronicle" && body.guardian !== true) throw bad("A child's chronicle can only be made by their parent or guardian, or with their permission.", "La crónica de un niño solo puede hacerla su mamá, su papá o su tutor, o alguien con su permiso.");
  const b = { v: 1, id: id(12), kind, oh: hash(owner), iv: 1, kv: 1, ms: id(28), state: "draft", at: now, exp: now + MAX.draftDays * DAY, pieces: [], orders: {}, film: null, opened: null, reaction: null, bytes: 0 };
  if (kind === "chronicle") b.guardian = now;
  links(b, owner); edit(b, body, now);
  return { b, owner };
}
export function links(b, owner) { b.ih = hash(inviteOf(b, owner)); b.kh = hash(keyOf(b, owner)); }
export function relink(b, owner, which) { if (which === "invite") b.iv++; else b.kv++; links(b, owner); }

export const locked = (b, now = Date.now()) => !!(b.openAt && b.openAt > now);
export function asOwner(b, owner, now = Date.now()) { if (!b || b.exp < now || !is(b.oh, owner)) throw gone(); return b; }
export function asGuest(b, invite, now = Date.now()) { if (!b || b.exp < now || !is(b.ih, invite)) throw gone(); return b; }
export function asReader(b, key, now = Date.now()) {
  if (!b || b.exp < now || !is(b.kh, key) || !b.sentAt) throw gone();
  if (b.state === "sent" && !covered(b)) throw bad("This is on pause. Ask the person who sent it.", "Esto está en pausa. Pregúntale a quien te lo envió.", 402);
  return b;
}
// Can the organizer still change things? Until it's sent, or, when it waits for a day, until that day. A timeline never closes.
export const canChange = (b, now = Date.now()) => b.state === "draft" || b.kind === "memories";
export const takes = (b, now = Date.now()) => canChange(b) && !(b.due && b.due < now);

const moment = (v, now, en, es, days) => { if (v === null || v === undefined || v === "") return null; const n = Number(v); if (!(n > now - 6e4 && n < now + days * DAY)) throw bad(en, es); return n; };
export function edit(b, body, now = Date.now()) {
  if (!canChange(b)) throw bad("This was already sent.", "Esto ya se envió.");
  const to = line(body.to, 40), by = line(body.from, 60);
  if (!to) throw bad("Who is it for? Add their name.", "¿Para quién es? Escribe su nombre.");
  if (!by) throw bad("Who is it from? For example: the whole family.", "¿De parte de quién? Por ejemplo: toda la familia.");
  const far = "Pick a date from now up to two years ahead.", lejos = "Elige una fecha desde hoy hasta dentro de dos años.";
  const openAt = b.openAt && Number(body.openAt) === b.openAt ? b.openAt : moment(body.openAt, now, far, lejos, 731);
  const due = b.due && Number(body.due) === b.due ? b.due : moment(body.due, now, far, lejos, 731);
  const tune = one(TUNES, body.tune, "party");
  if (tune === "own" && !b.song) throw bad("Add your song first.", "Agrega tu canción primero.");
  Object.assign(b, {
    to, from: by, occasion: one(OCCASIONS, body.occasion, "other"), lang: one(UI, body.lang, "en"), theme: one(THEMES, body.theme, "confetti"), tune, openAt, due,
    zone: line(body.zone, 60), ask: long(body.ask, 400), title: line(body.title, 60), last: long(body.last, 400),
  });
  return b;
}

// ---- Pieces: what each person adds ----
export const ready = (b) => b.pieces.filter((p) => p.ok);
export const shown = (b) => b.pieces.filter((p) => p.ok && p.see === "yes");
const whenOf = (v) => { const m = /^(1[89]\d\d|20\d\d)(-(0[1-9]|1[0-2]))?$/.exec(line(v, 7)); return m ? m[0] : ""; };
export function addPiece(b, body, mine, now = Date.now()) {
  if (!takes(b, now) && !(mine && canChange(b))) throw bad("This isn't taking new messages any more.", "Ya no se reciben más mensajes.");
  b.pieces = b.pieces.filter((p) => { if (p.ok || now - p.at < 6 * 36e5) return true; b.bytes = Math.max(0, b.bytes - (p.bytes || 0)); return false; });
  if (b.pieces.length >= MAX.held) throw bad("There's no more room here.", "Ya no hay más espacio.");
  if (body.agree !== true) throw bad("Please tick the box to say it's OK to keep and share this.", "Marca la casilla para decir que podemos guardarlo y compartirlo.");
  const v = body.video && typeof body.video === "object" ? { size: Number(body.video.size), n: Math.ceil(Number(body.video.size) / MAX.chunk) } : null;
  if (v && !(Number.isInteger(v.size) && v.size > 1000)) throw bad("That video can't be used. Try another one.", "Ese video no se puede usar. Prueba con otro.");
  if (v && v.size > MAX.raw) throw bad("That video is too big. Pick one under 160 MB, or record it here.", "Ese video es demasiado grande. Elige uno de menos de 160 MB o grábalo aquí.", 413);
  const p = {
    id: id(8), by: line(body.by, 40), place: line(body.place, 50), when: whenOf(body.when), title: line(body.title, 70), text: long(body.text, MAX.text), sub: long(body.sub, MAX.sub), ask: line(body.ask, 140),
    tongue: one(TONGUES, body.tongue, b.lang), spot: one(SPOTS, body.spot, ""), photo: !!body.photo, voice: !v && !!body.voice, video: v ? v.n : 0, bytes: v ? v.size : 0,
    at: now, ok: false, see: mine ? "yes" : "new", mine: !!mine, yes: { at: now, ai: body.ai === true },
  };
  if (!p.by) throw bad("Add your name, so they know who it's from.", "Escribe tu nombre, para que sepan de quién es.");
  if (!p.text && !p.photo && !p.voice && !p.video) throw bad("Record something, add a photo or write a few words.", "Graba algo, agrega una foto o escribe unas palabras.");
  const limit = PLANS[planOf(b)].bytes; if (b.bytes + p.bytes > limit) throw bad("There's no more room for videos here. Ask the organizer.", "Ya no hay espacio para más videos. Pregúntale a quien organiza.", 413);
  const secret = id(20); p.h = hash(secret); b.bytes += p.bytes; b.pieces.push(p);
  return { piece: p.id, secret, chunk: MAX.chunk };
}
export function pieceOf(b, pid, secret) { const p = b?.pieces.find((x) => x.id === pid); if (!p || !is(p.h, secret)) throw bad("We couldn't find that message.", "No encontramos ese mensaje.", 404); return p; }
export function finish(b, pid, secret, have) {
  const p = pieceOf(b, pid, secret); if (p.ok) return p;
  const miss = (p.photo && !have.includes(pid + "-photo")) || (p.voice && !have.includes(pid + "-rawv")) || Array.from({ length: p.video }, (_, n) => n).some((n) => !have.includes(`${pid}-u${n}`));
  if (miss) throw bad("Something didn't finish uploading. Please try again.", "Algo no terminó de subir. Inténtalo otra vez.");
  p.ok = true; p.prep = p.video || p.voice ? "wait" : "";
  return p;
}
export function dropPiece(b, pid) {
  const p = b.pieces.find((x) => x.id === pid); if (!p) throw bad("We couldn't find that message.", "No encontramos ese mensaje.", 404);
  b.pieces = b.pieces.filter((x) => x !== p); b.bytes = Math.max(0, b.bytes - (p.bytes || 0));
  const inFilm = !!b.film?.has?.includes(pid); if (inFilm) b.film = null; // a finished film never keeps someone who took their message back
  return inFilm;
}
export function touch(b, pid, body) { // the organizer's changes: approve, words, trimming. Never someone else's consent.
  if (!canChange(b)) throw bad("This was already sent.", "Esto ya se envió.");
  const p = b.pieces.find((x) => x.id === pid && x.ok); if (!p) throw bad("We couldn't find that message.", "No encontramos ese mensaje.", 404);
  if (body.see !== undefined) p.see = one(["new", "yes", "no"], body.see, p.see);
  if (body.spot !== undefined) p.spot = one(SPOTS, body.spot, p.spot);
  if (body.title !== undefined) p.title = line(body.title, 70);
  if (body.when !== undefined) p.when = whenOf(body.when);
  if (body.cut !== undefined) {
    if (body.cut === null) p.cut = null;
    else { const [a, z] = (Array.isArray(body.cut) ? body.cut : []).map(Number), max = p.secs || 0; if (!(a >= 0 && z <= max + .5 && z - a >= 1)) throw bad("Keep at least one second.", "Deja al menos un segundo."); p.cut = [Math.round(a * 10) / 10, Math.round(Math.min(z, max) * 10) / 10]; }
  }
  return p;
}
export function arrange(b, ids) { if (!canChange(b)) throw bad("This was already sent.", "Esto ya se envió."); if (!Array.isArray(ids)) return; const at = (p) => { const i = ids.indexOf(p.id); return i < 0 ? 999 : i; }; b.pieces.sort((p, q) => at(p) - at(q)); }
export const lasts = (p) => (p.secs ? (p.cut ? p.cut[1] - p.cut[0] : p.secs) : 0);

// ---- Plans ----
export function fits(plan, b, now = Date.now()) {
  const p = PLANS[plan], list = shown(b);
  return !!p && list.length <= p.pieces && list.filter((x) => x.video).length <= p.videos && (!b.openAt || b.openAt <= (b.sentAt || now) + p.ahead * DAY + 36e5);
}
export const planOf = (b) => Object.values(b.orders).reduce((best, o) => (ORDER.indexOf(o.plan) > ORDER.indexOf(best) ? o.plan : best), "free");
export const covered = (b, now) => fits(planOf(b), b, now);
export const choices = (b, now) => ORDER.slice(ORDER.indexOf(planOf(b)) + 1).filter((k) => fits(k, b, now));

export function send(b, now = Date.now()) {
  if (b.state === "sent") return b;
  const list = shown(b);
  if (!list.length) throw bad("Approve at least one message first.", "Aprueba al menos un mensaje primero.");
  if (list.some((p) => p.prep === "wait")) throw bad("A recording is still being prepared. Try again in a minute.", "Todavía se está preparando una grabación. Inténtalo en un minuto.", 409);
  if (b.kind === "capsule" && !b.openAt && !b.sentAt) throw bad("Choose the day it opens first.", "Elige primero el día en que se abre.");
  if (!covered({ ...b, sentAt: 0 }, now)) throw bad("This needs a plan before it can be sent.", "Esto necesita un plan para poder enviarse.", 402);
  b.state = "sent"; b.sentAt = now; b.exp = Math.max(now, b.openAt || 0) + PLANS[planOf(b)].days * DAY;
  return b;
}
export function reopen(b, now = Date.now()) { // only while the opening day hasn't come: whoever has the link keeps seeing the countdown
  if (b.state !== "sent" || !locked(b, now)) throw bad("It has already opened, so it can't be changed.", "Ya se abrió y no se puede cambiar.");
  b.state = "draft"; return b;
}

// ---- What each person can see ----
const face = (b) => ({ id: b.id, kind: b.kind, to: b.to, from: b.from, occasion: b.occasion, lang: b.lang, theme: b.theme, title: b.title, openAt: b.openAt, zone: b.zone });
const pieceView = (p) => ({ id: p.id, by: p.by, place: p.place, when: p.when, title: p.title, text: p.text, sub: p.sub, ask: p.ask, tongue: p.tongue, spot: p.spot, photo: p.photo, voice: p.voice, video: !!p.video, secs: p.secs || 0, wide: p.wide || 0, high: p.high || 0, size: p.size || 0, cut: p.cut || null, tr: p.tr || null, prep: p.prep || "", quiet: !p.yes?.ai }); // quiet: no AI voice may read their words
const filmView = (f) => (f ? { state: f.state, at: f.at, secs: f.secs || 0, size: f.size || 0, step: f.step || 0, of: f.of || 0, why: f.why || "" } : null);
export function ownerView(b, owner, now = Date.now()) {
  return { ...face(b), state: b.state, tune: b.tune, song: b.song ? { name: b.song.name } : null, due: b.due, ask: b.ask, last: b.last, at: b.at, exp: b.exp, sentAt: b.sentAt || null, opened: b.opened, reaction: b.reaction, locked: locked(b, now), can: canChange(b),
    pieces: ready(b).map((p) => ({ ...pieceView(p), see: p.see, mine: p.mine, ai: !!p.yes?.ai, bytes: p.bytes || 0 })), film: filmView(b.film), stale: !!(b.film?.state === "done" && b.film.sig !== looks(b)),
    plan: planOf(b), covered: covered(b.state === "sent" ? b : { ...b, sentAt: 0 }, now), choices: choices({ ...b, sentAt: 0 }, now), minutes: PLANS[planOf(b)].minutes, invite: inviteOf(b, owner), key: keyOf(b, owner) };
}
// What a finished film depends on. When it changes, the organizer is told that the film is out of date.
export const looks = (b) => hash(JSON.stringify([b.to, b.from, b.title, b.last, b.theme, b.tune, b.song?.at || 0, b.lang, b.occasion, shown(b).map((p) => [p.id, p.cut || 0, p.title, p.when, p.spot, p.secs || 0])])).slice(0, 16);
export function guestView(b, now = Date.now()) { return { id: b.id, kind: b.kind, to: b.to, from: b.from, occasion: b.occasion, lang: b.lang, theme: b.theme, ask: b.ask, due: b.due, count: ready(b).length, places: [...new Set(ready(b).map((p) => p.place).filter(Boolean))].length, closed: !takes(b, now) }; }
export function readerView(b, now = Date.now()) {
  if (locked(b, now)) return { id: b.id, kind: b.kind, to: b.to, from: b.from, lang: b.lang, theme: b.theme, openAt: b.openAt, zone: b.zone, locked: true, now }; // nothing from inside leaves the server early
  if (b.state !== "sent") return { id: b.id, kind: b.kind, to: b.to, from: b.from, lang: b.lang, theme: b.theme, locked: true, late: true, now }; // the day came while the organizer was still changing it
  return { ...face(b), locked: false, last: b.last, pieces: shown(b).map(pieceView), film: b.film?.state === "done" ? filmView(b.film) : null, exp: b.exp };
}

// ---- Files ----
export const sha = (buf) => createHash("sha256").update(Buffer.from(buf)).digest("hex").slice(0, 20);
const tag = (b, a, z) => String.fromCharCode(...b.slice(a, z));
export function kindOf(b) { // what a file really is, from its first bytes. Nothing else is ever handed to the video program.
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "matroska";
  if (["ftyp", "moov", "wide", "mdat", "free", "skip"].includes(tag(b, 4, 8))) return "mov";
  if (tag(b, 0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2)) return "mp3";
  if (tag(b, 0, 4) === "RIFF" && tag(b, 8, 12) === "WAVE") return "wav";
  if (tag(b, 0, 4) === "OggS") return "ogg";
  return "";
}
export function checkFile(what, n, buf) {
  const b = new Uint8Array(buf), top = { photo: MAX.photo, rawv: MAX.voice, u: MAX.chunk, art: MAX.art, song: MAX.chunk }[what];
  if (!b.length || b.length > top) throw bad("That file is too big.", "Ese archivo es demasiado grande.", 413);
  if (what === "photo" && !(b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff)) throw bad("That photo can't be used. Try another one.", "Esa foto no se puede usar. Prueba con otra.");
  if (what === "art" && !(b[0] === 0xff && b[1] === 0xd8) && !(b[0] === 0x89 && tag(b, 1, 4) === "PNG") && kindOf(b) !== "wav") throw bad("That picture can't be used.", "Esa imagen no se puede usar.");
  if (what === "rawv" && !kindOf(b)) throw bad("That recording can't be used. Please record it again.", "Esa grabación no se puede usar. Grábala otra vez.");
  if (what === "u" && n === 0 && !["mov", "matroska"].includes(kindOf(b))) throw bad("That video can't be used. Try another one.", "Ese video no se puede usar. Prueba con otro.");
  if (what === "song" && n === 0 && !kindOf(b)) throw bad("That song can't be used. Try an MP3 or M4A file.", "Esa canción no se puede usar. Prueba con un archivo MP3 o M4A.");
}

// ---- The film: a list of short parts, each made once and kept, then joined ----
const isArt = (v) => typeof v === "string" && /^[a-f0-9]{20}$/.test(v);
export const FRAME = { w: 1280, h: 720 };
export function plan(b, body, now = Date.now()) {
  if (!canChange(b)) throw bad("This was already sent.", "Esto ya se envió.");
  const list = shown(b); if (!list.length) throw bad("Approve at least one message first.", "Aprueba al menos un mensaje primero.");
  if (list.some((p) => p.prep === "wait")) throw bad("A recording is still being prepared. Try again in a minute.", "Todavía se está preparando una grabación. Inténtalo en un minuto.", 409);
  if (!covered({ ...b, sentAt: 0 }, now)) throw bad("This needs a plan before its film can be made.", "Esto necesita un plan para poder hacer su película.", 402);
  const a = body.art || {}, art = (v) => { if (!isArt(v)) throw bad("A picture is missing. Please try again.", "Falta una imagen. Inténtalo otra vez."); return v; };
  const segs = [{ kind: "open", art: art(a.open), top: art(a.crew), secs: 6 }];
  for (const p of list) {
    const q = (Array.isArray(body.pieces) ? body.pieces : []).find((x) => x?.id === p.id); if (!q) throw bad("Something changed while the film was starting. Please try again.", "Algo cambió mientras empezaba la película. Inténtalo otra vez.", 409);
    const s = { kind: p.video ? "clip" : "still", piece: p.id, art: art(q.art), secs: 0 };
    if (p.prep === "bad") throw bad("One recording couldn't be used. Take it out first.", "Una grabación no se pudo usar. Quítala primero.");
    if (p.video) { const [x, y, w, h] = (Array.isArray(q.box) ? q.box : []).map((n) => Math.round(Number(n) / 2) * 2); if (!(x >= 0 && y >= 0 && w >= 100 && h >= 100 && x + w <= FRAME.w && y + h <= FRAME.h)) throw bad("A picture is missing. Please try again.", "Falta una imagen. Inténtalo otra vez."); Object.assign(s, { box: [x, y, w, h], cut: p.cut || [0, p.secs], secs: lasts(p) }); }
    else if (p.voice) Object.assign(s, { voice: true, cut: p.cut || [0, p.secs], secs: lasts(p) + 1.4 });
    else s.secs = Math.min(14, Math.max(5, 3 + p.text.length / 15));
    segs.push(s);
  }
  segs.push({ kind: "end", art: art(a.end), top: art(a.crew), secs: 5 });
  const secs = segs.reduce((n, s) => n + s.secs, 0), most = PLANS[planOf(b)].minutes;
  if (secs > most * 60) throw bad(`The film can be up to ${most} minutes long. Trim or leave out some messages.`, `La película puede durar hasta ${most} minutos. Recorta o quita algunos mensajes.`);
  const base = { bg: art(a.bg), bits: art(a.bits) };
  for (const s of segs) s.key = hash(JSON.stringify([3, base, s])).slice(0, 20); // the same part is never made twice
  return { ...base, segs, secs: Math.round(secs), tune: b.tune === "own" ? "song" : b.tune ? art(a.tune) : "", sig: looks(b), has: list.map((p) => p.id) };
}
