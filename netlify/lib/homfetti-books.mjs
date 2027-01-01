// Celebration Books: one book for one person, with a page from each relative or friend (no storage code here).
// Secrets: "owner" stays with the organizer; the link for the recipient and the link for guests are made from it,
// so an organizer who signs in on another phone gets both links back. The server only keeps hashes.
import { HttpError, id, hash } from "./homfetti-core.mjs";
import { COLORS } from "./homfetti-letters.mjs"; // the same envelopes as the letters

export const OCCASIONS = ["birthday", "anniversary", "wedding", "baby", "graduation", "farewell", "retirement", "getwell", "thanks", "love", "holiday", "other"];
export { COLORS };
export const REACTIONS = ["love", "laugh", "tears", "hug"];
export const MAX = { pages: 60, held: 90, text: 600, draftDays: 60, ahead: 370 };
// What each plan can send. Prices live apart (homfetti-pay.mjs) because the owner can change them.
export const PLANS = {
  free: { pages: 3, gift: false, date: false, game: false, days: 90 },
  card: { pages: 8, gift: true, date: true, game: false, days: 365 },
  party: { pages: 20, gift: true, date: true, game: true, days: 365 },
  group: { pages: 60, gift: true, date: true, game: true, days: 730 },
};
export const ORDER = ["free", "card", "party", "group"];
const DAY = 864e5;
// Every message has its Spanish twin; the API picks one.
export const bad = (en, es, status = 400) => Object.assign(new HttpError(status, en), { es });
const line = (v, n) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, n) : "");
const long = (v, n) => (typeof v === "string" ? v.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, n) : "");
const gone = () => bad("We couldn't find that book. It may have been deleted, or the link is missing a piece.", "No encontramos ese libro. Puede que lo hayan borrado, o que al enlace le falte una parte.", 404);

export const isBook = (v) => typeof v === "string" && /^[a-z0-9]{12}$/.test(v);
const from = (owner, what) => hash(what + "|" + owner).slice(0, 24);
export const keyOf = (owner) => from(owner, "open");
export const inviteOf = (owner) => from(owner, "invite");
export function newBook(body, now = Date.now()) {
  const owner = id(28);
  const b = { v: 1, id: id(12), oh: hash(owner), kh: hash(keyOf(owner)), ih: hash(inviteOf(owner)), state: "draft", at: now, exp: now + MAX.draftDays * DAY, pages: [], orders: {}, opened: null, reaction: null };
  edit(b, body, now);
  return { book: b, owner };
}
const is = (h, secret) => typeof secret === "string" && secret.length >= 16 && h === hash(secret);
export function asOwner(b, owner, now = Date.now()) { if (!b || b.exp < now || !is(b.oh, owner)) throw gone(); return b; }
export function asGuest(b, invite, now = Date.now()) { if (!b || b.exp < now || !is(b.ih, invite)) throw gone(); return b; }
export function asReader(b, key, now = Date.now()) {
  if (!b || b.state !== "sent" || b.exp < now || !is(b.kh, key)) throw gone();
  if (!fits(b)) throw bad("This book is on pause. Ask the person who sent it.", "Este libro está en pausa. Pregúntale a quien te lo envió.", 402);
  return b;
}
export const locked = (b, now = Date.now()) => !!(b.openAt && b.openAt > now);

const safeLink = (v) => { const s = line(v, 500); if (!s) return ""; try { const u = new URL(s); if (u.protocol === "https:" && !u.username) return u.href; } catch { /* below */ } throw bad("The gift link must start with https://", "El enlace del regalo debe empezar con https://"); };
export function edit(b, body, now = Date.now()) {
  if (b.state !== "draft") throw bad("This book was already sent.", "Este libro ya se envió.");
  const to = line(body.to, 40), by = line(body.from, 60);
  if (!to) throw bad("Who is the book for? Add their name.", "¿Para quién es el libro? Escribe su nombre.");
  if (!by) throw bad("Who is it from? For example: the whole family.", "¿De parte de quién? Por ejemplo: toda la familia.");
  const at = body.openAt === null || body.openAt === undefined || body.openAt === "" ? null : Number(body.openAt);
  if (at !== null && !(at > now - 6e4 && at < now + MAX.ahead * DAY)) throw bad("Pick a date from now up to one year ahead.", "Elige una fecha desde hoy hasta dentro de un año.");
  const g = body.gift || {}, gift = { title: line(g.title, 80), text: long(g.text, 400), link: safeLink(g.link) };
  Object.assign(b, {
    to, from: by, occasion: OCCASIONS.includes(body.occasion) ? body.occasion : "other", lang: body.lang === "es" ? "es" : "en",
    color: COLORS.includes(body.color) ? body.color : "rose", openAt: at, zone: line(body.zone, 60), game: !!body.game,
    gift: gift.title || gift.text || gift.link ? gift : null, ask: long(body.ask, 300),
  });
  return b;
}

// ---- Pages ----
export const ready = (b) => b.pages.filter((p) => p.ok);
export function addPage(b, body, now = Date.now()) {
  if (b.state !== "draft") throw bad("This book was already sent, so it can't take more pages.", "Este libro ya se envió y no puede recibir más páginas.");
  b.pages = b.pages.filter((p) => p.ok || now - p.at < 36e5);
  if (ready(b).length >= MAX.pages || b.pages.length >= MAX.held) throw bad("This book is full.", "Este libro está lleno.");
  const p = { id: id(8), by: line(body.by, 40), text: long(body.text, MAX.text), photo: !!body.photo, voice: body.voice === "audio/webm" || body.voice === "audio/mp4" ? body.voice : "", at: now, ok: false };
  if (!p.by) throw bad("Add your name, so they know who wrote it.", "Escribe tu nombre, para que sepan de quién es.");
  if (!p.text && !p.photo && !p.voice) throw bad("Add some words, a photo or your voice.", "Agrega unas palabras, una foto o tu voz.");
  const secret = id(20); p.h = hash(secret); b.pages.push(p);
  return { page: p.id, secret };
}
export function pageOf(b, pid, secret) { const p = b.pages.find((x) => x.id === pid); if (!p || !is(p.h, secret)) throw bad("We couldn't find that page.", "No encontramos esa página.", 404); return p; }
export function finish(b, pid, secret, have) {
  const p = pageOf(b, pid, secret);
  if ((p.photo && !have.includes(pid + "-photo")) || (p.voice && !have.includes(pid + "-voice"))) throw bad("Something didn't finish uploading. Please try again.", "Algo no terminó de subir. Inténtalo otra vez.");
  p.ok = true;
}
export function dropPage(b, pid) { const n = b.pages.length; b.pages = b.pages.filter((p) => p.id !== pid); if (b.pages.length === n) throw bad("We couldn't find that page.", "No encontramos esa página.", 404); }
export function arrange(b, ids) { if (!Array.isArray(ids)) return; const at = (p) => { const i = ids.indexOf(p.id); return i < 0 ? 999 : i; }; b.pages.sort((p, q) => at(p) - at(q)); }

// ---- Plans ----
export function planOf(b) { return Object.values(b.orders).reduce((best, o) => (ORDER.indexOf(o.plan) > ORDER.indexOf(best) ? o.plan : best), "free"); }
export function needs(b) { // the smallest plan that can send the book as it is now
  const n = ready(b).length;
  return ORDER.find((k) => { const p = PLANS[k]; return n <= p.pages && (p.gift || !b.gift) && (p.date || !b.openAt) && (p.game || !b.game); });
}
export const fits = (b) => ORDER.indexOf(planOf(b)) >= ORDER.indexOf(needs(b));
export function send(b, now = Date.now()) {
  if (b.state === "sent") return b;
  if (!ready(b).length) throw bad("Add at least one page first.", "Agrega al menos una página primero.");
  if (!fits(b)) throw bad("This book needs a bigger plan before it can be sent.", "Este libro necesita un plan más grande para poder enviarse.", 402);
  b.pages = ready(b); b.state = "sent"; b.sentAt = now;
  b.exp = Math.max(now, b.openAt || 0) + PLANS[planOf(b)].days * DAY;
  return b;
}

// ---- What each person can see ----
export function ownerView(b, owner) {
  return { id: b.id, state: b.state, to: b.to, from: b.from, occasion: b.occasion, lang: b.lang, color: b.color, openAt: b.openAt, zone: b.zone, game: b.game, gift: b.gift, ask: b.ask, at: b.at, exp: b.exp, opened: b.opened, reaction: b.reaction,
    pages: ready(b).map((p) => ({ id: p.id, by: p.by, text: p.text, photo: p.photo, voice: p.voice })), plan: planOf(b), needs: needs(b), key: keyOf(owner), invite: inviteOf(owner) };
}
export function guestView(b) { return { id: b.id, to: b.to, from: b.from, occasion: b.occasion, lang: b.lang, color: b.color, ask: b.ask, count: ready(b).length, closed: b.state !== "draft" }; }
export function readerView(b, now = Date.now()) {
  const face = { id: b.id, to: b.to, from: b.from, occasion: b.occasion, lang: b.lang, color: b.color, openAt: b.openAt, zone: b.zone };
  if (locked(b, now)) return { ...face, locked: true, now }; // nothing from inside the book leaves the server early
  return { ...face, locked: false, game: b.game, gift: b.gift, pages: b.pages.map((p) => ({ id: p.id, by: p.by, text: p.text, photo: p.photo, voice: p.voice })) };
}
