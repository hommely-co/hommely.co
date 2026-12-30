// Interactive invitations: ten designs, replies, guest messages and what's kept after the party (no storage code here).
// "owner" stays with the organizer. The guest key is made from it, so the link can be turned off or replaced.
// The server only keeps hashes. What a guest sends is seen by other guests only after the organizer says yes.
import { HttpError, id, hash } from "./homfetti-core.mjs";
import { MEDIA, AUDIO, VIDEO } from "./homfetti-media.mjs";

const DAY = 864e5;
export const LANGS = ["en", "es"];
// kind: what it celebrates. kids: about a baby or child, so a parent has to agree first. news: an announcement, no date needed.
export const DESIGNS = {
  adventure: { kind: "birthday" }, candles: { kind: "birthday" },
  mobile: { kind: "newborn", kids: true, news: true }, star: { kind: "newborn", kids: true, news: true },
  bear: { kind: "shower" }, bloom: { kind: "shower" },
  romance: { kind: "wedding" }, modern: { kind: "wedding" },
  years: { kind: "anniversary" }, golden: { kind: "anniversary" },
  // A gift card presents something bought elsewhere. Homfetti sells nothing here and holds no money.
  present: { kind: "gift", news: true, gift: true },
};
export const FONTS = ["playful", "elegant", "script", "modern", "classic", "hand"];
export const TUNES = ["", "party", "birthday", "canon", "garden", "film"];
export const EXTRAS = ["wishes", "photos", "voices", "films"];
// The offers. all: every design (free has the ones in FREE). photos: the organizer's. guests: people who can reply.
export const FREE = ["adventure", "present"];
export const PLANS = {
  free: { all: false, guests: 25, photos: 2, voice: false, music: false, two: false, questions: 1, extras: [], games: false, album: false, days: 90 },
  ipremium: { all: true, guests: 100, photos: 8, voice: true, music: true, two: true, questions: 6, extras: [], games: false, album: false, days: 365 },
  iparty: { all: true, guests: 200, photos: 8, voice: true, music: true, two: true, questions: 6, extras: ["wishes", "photos", "voices"], games: false, album: false, days: 365 },
  ifull: { all: true, guests: 400, photos: 8, voice: true, music: true, two: true, questions: 6, extras: EXTRAS, games: true, album: true, days: 1095 },
};
export const ORDER = Object.keys(PLANS);
export const PRICES = { base: "cad", prices: { cad: { ipremium: 900, iparty: 1900, ifull: 3900 } } };
export const NAMES = { en: { ipremium: "Premium invitation", iparty: "Interactive celebration invitation", ifull: "Full event package" }, es: { ipremium: "Invitación premium", iparty: "Invitación con celebración interactiva", ifull: "Paquete completo para tu evento" } };
export const MAX = { adds: 400, news: 40, moments: 8, narration: 180, voice: 120, film: 60, draftDays: 60, after: 365 };

export const bad = (en, es, status = 400) => Object.assign(new HttpError(status, en), { es });
const line = (v, n) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, n) : "");
const long = (v, n) => (typeof v === "string" ? v.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, n) : "");
const one = (v, list, or = list[0]) => (list.includes(v) ? v : or);
const int = (v, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; };
const list = (v, n) => (Array.isArray(v) ? v : []).filter((x) => x && typeof x === "object").slice(0, n);
const date = (v) => (typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v + "T00:00:00Z")) && new Date(v + "T00:00:00Z").toISOString().startsWith(v) ? v : "");
const time = (v) => (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : "");
const colour = (v) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : "");
export const zone = (v) => { try { return typeof v === "string" && v && v.length < 60 && new Intl.DateTimeFormat("en", { timeZone: v }) ? v : ""; } catch { return ""; } };
const web = (v) => { const s = line(v, 500); if (!s) return ""; try { const u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s); return u.protocol === "https:" && u.hostname.includes(".") ? u.href : ""; } catch { return ""; } };
const gone = () => bad("We couldn't find that invitation. It may have been deleted, or the link is missing a piece.", "No encontramos esa invitación. Puede que la hayan borrado, o que al enlace le falte una parte.", 404);
const lost = () => bad("We couldn't find that.", "No lo encontramos.", 404);

export const isInvite = (v) => typeof v === "string" && /^[a-z0-9]{12}$/.test(v);
export const guestKey = (owner, n) => hash(`invite|${n}|${owner}`).slice(0, 24);
const is = (h, v) => typeof v === "string" && v.length >= 16 && h === hash(v);

export function newInvite(body, now = Date.now()) {
  if (!Object.hasOwn(DESIGNS, String(body.design))) throw bad("Pick a design.", "Elige un diseño.");
  const owner = id(28);
  const v = { v: 1, id: id(12), oh: hash(owner), n: 0, gh: hash(guestKey(owner, 0)), open: true, live: false, album: false, at: now, exp: now + MAX.draftDays * DAY, design: body.design, opens: 0, replies: [], adds: [], news: [], orders: {} };
  edit(v, { ...body, rsvp: !DESIGNS[body.design].news, gather: !DESIGNS[body.design].news }, now);
  return { invite: v, owner };
}

const WORDS = { title: 90, message: 900, dress: 160, note: 300, gift: 200, thanks: 600 };
// Everything the organizer can change. The whole form comes back each time.
export function edit(v, b, now = Date.now()) {
  if (Object.hasOwn(DESIGNS, String(b.design))) v.design = b.design;
  const langs = LANGS.filter((l) => Array.isArray(b.langs) && b.langs.includes(l)), first = one(b.lang, LANGS);
  v.langs = [first, ...langs.filter((l) => l !== first)];
  v.words = Object.fromEntries(v.langs.map((l) => [l, Object.fromEntries(Object.entries(WORDS).map(([k, n]) => [k, long(b.words?.[l]?.[k], n)]))]));
  const names = line(b.names, 80), host = line(b.host, 80);
  if (!names) throw bad("Who is it for? Add the names.", "¿Para quién es? Escribe los nombres.");
  if (!host) throw bad("Who is inviting? Add the host's name.", "¿Quién invita? Escribe el nombre.");
  Object.assign(v, { names, host });
  v.pal = int(b.pal, 0, 3); v.accent = colour(b.accent); v.font = one(b.font, ["", ...FONTS]); v.tune = one(b.tune, TUNES);
  const gift = !!DESIGNS[v.design].gift, g = (gift && b.present && typeof b.present === "object" && b.present) || {};
  v.gather = !gift && (b.gather !== false || !DESIGNS[v.design].news);
  v.present = { what: line(g.what, 120), code: line(g.code, 80), pin: line(g.pin, 40), link: web(g.link), until: date(g.until), note: long(g.note, 240) };
  Object.assign(v, { date: date(b.date), time: time(b.time), end: time(b.end), zone: zone(b.zone) || "UTC", venue: line(b.venue, 120), address: line(b.address, 240), online: web(b.online) });
  const f = b.facts || {}; v.facts = { born: date(f.born), hour: time(f.hour), weight: line(f.weight, 30), length: line(f.length, 30) };
  const r = b.rsvp && typeof b.rsvp === "object" ? b.rsvp : { on: b.rsvp !== false };
  v.rsvp = { on: r.on === true && v.gather, by: date(r.by), plus: int(r.plus, 0, 10), kids: r.kids !== false, who: r.who === true };
  v.questions = list(b.questions, 6).map((q) => ({ id: /^[a-z0-9]{6}$/.test(q.id || "") ? q.id : id(6), q: line(q.q, 140), opts: (Array.isArray(q.opts) ? q.opts : []).map((o) => line(o, 60)).filter(Boolean).slice(0, 8) })).filter((q) => q.q);
  v.moments = list(b.moments, MAX.moments).map((m) => ({ when: line(m.when, 30), title: line(m.title, 60), text: long(m.text, 240), photo: slot(m.photo) })).filter((m) => m.title || m.text || m.photo !== null);
  const seen = new Set(); v.photos = list(b.photos, MEDIA.photos).map((p) => ({ n: slot(p.n), alt: line(p.alt, 120) })).filter((p) => p.n !== null && !seen.has(p.n) && seen.add(p.n));
  v.moments.forEach((m) => { if (!seen.has(m.photo)) m.photo = null; });
  v.narr = b.narr ? { ...pieces(b.narr, AUDIO, MAX.narration), ai: b.narr.ai === true, lang: one(b.narr.lang, LANGS) } : null;
  v.extras = EXTRAS.filter((k) => Array.isArray(b.extras) && b.extras.includes(k));
  v.parent = b.parent === true ? (v.parent || now) : null;
  if (gift) Object.assign(v, { questions: [], moments: [], extras: [] });
  if (v.live) { ready(v); keep(v, now); } // nothing is saved when this refuses
  return v;
}
const slot = (n) => (Number.isInteger(n) && n >= 0 && n < MEDIA.photos ? n : null);
function pieces(p, types, max) {
  const parts = Number(p.parts), secs = Math.ceil(Number(p.secs));
  if (!Number.isInteger(parts) || parts < 1 || parts > MEDIA.pieces || !types.includes(p.type) || !(secs >= 0)) throw bad("That recording can't be used. Try another one.", "Esa grabación no se puede usar. Prueba con otra.");
  if (secs > max + 2) throw bad(`That's too long. The limit is ${max} seconds.`, `Es muy larga. El límite es de ${max} segundos.`);
  return { parts, type: p.type, secs };
}

// ---- Who is asking ----
export function asOwner(v, owner, now = Date.now()) { if (!v || v.exp < now || !is(v.oh, owner)) throw gone(); return v; }
export function asGuest(v, key, now = Date.now()) {
  if (!v || v.exp < now || !v.open || !v.live || !is(v.gh, key)) throw gone();
  if (!fits(v)) throw bad("This invitation is resting for now. Please ask the person who sent it.", "Esta invitación está en pausa. Pregúntale a quien te la envió.", 409);
  return v;
}
export function link(v, owner, { on, renew }) { if (renew) { v.n++; v.gh = hash(guestKey(owner, v.n)); v.open = true; } else v.open = on === true; }

// ---- Plans ----
export const planOf = (v) => Object.values(v.orders).reduce((best, o) => (ORDER.indexOf(o.plan) > ORDER.indexOf(best) ? o.plan : best), "free");
export const heads = (v) => v.replies.filter((r) => r.answer === "yes").reduce((n, r) => n + r.adults + r.kids, 0);
export function whys(v, plan) { // what this invitation uses that the plan doesn't have
  const p = PLANS[plan], w = [];
  if (!p.all && !FREE.includes(v.design)) w.push("design");
  if (v.photos.length > p.photos) w.push("more"); if (v.narr && !p.voice) w.push("voice"); if (v.tune && !p.music) w.push("music");
  if (v.langs.length > 1 && !p.two) w.push("two"); if (v.questions.length > p.questions) w.push("questions");
  for (const k of v.extras) if (!p.extras.includes(k)) w.push(k);
  if (v.group && !p.games) w.push("games"); if (v.album && !p.album) w.push("album");
  return w;
}
export const needs = (v) => ORDER.find((k) => !whys(v, k).length);
export const fits = (v) => ORDER.indexOf(planOf(v)) >= ORDER.indexOf(needs(v));
export function ready(v) {
  if (!v.words[v.lang || v.langs[0]].title) throw bad("Add a title for the invitation.", "Escribe un título para la invitación.");
  if (DESIGNS[v.design].gift && !v.present?.what) throw bad("Write what the gift is.", "Escribe cuál es el regalo.");
  if (v.gather && !v.date) throw bad("Add the date of the celebration.", "Agrega la fecha de la celebración.");
  if (DESIGNS[v.design].kids && !v.parent) throw bad("Please confirm that you're the baby's parent or guardian, or have their OK.", "Confirma que eres mamá, papá o tutor del bebé, o que tienes su permiso.");
  if (!fits(v)) throw Object.assign(bad("This needs a bigger plan. Nothing changed for your guests.", "Esto necesita un plan más grande. Nada cambió para tus invitados.", 402), { need: { needs: needs(v), why: whys(v, planOf(v)) } });
}
// Kept until the plan's time is over, and never less than two months after the party.
function keep(v, now) { const party = v.date ? Date.parse(v.date + "T00:00:00Z") + 60 * DAY : 0; v.exp = Math.max(v.exp, now + Math.max(PLANS[planOf(v)].days, DESIGNS[v.design].gift ? 365 : 0) * DAY, Math.min(party, now + 800 * DAY)); }
export const paid = (v, now = Date.now()) => { v.exp = Math.max(v.exp, now + PLANS[planOf(v)].days * DAY); };
export function live(v, on, now = Date.now()) { if (!on) { v.live = false; return; } ready(v); v.live = true; keep(v, now); }
// After the party the same link opens the memory collection.
export function album(v, on, now = Date.now()) {
  v.album = on === true; if (!v.album) return;
  if (!fits(v)) { v.album = false; throw bad("The memory collection is part of the full event package. Nothing changed for your guests.", "La colección de recuerdos es parte del paquete completo. Nada cambió para tus invitados.", 402); }
  if (!v.live) { v.album = false; throw bad("Open the invitation to your guests first.", "Primero abre la invitación a tus invitados."); }
  keep(v, now);
}
export function group(v, gid) {
  if (gid && !/^[a-z0-9]{6,16}$/.test(gid)) throw lost();
  const was = v.group; v.group = gid || ""; if (v.live && !fits(v)) { v.group = was; throw bad("Party games are part of the full event package. Nothing changed for your guests.", "Los juegos son parte del paquete completo. Nada cambió para tus invitados.", 402); }
}

// ---- Replies ----
const ANSWERS = ["yes", "maybe", "no"];
export function reply(v, b, { host, today = new Date().toISOString().slice(0, 10), now = Date.now() } = {}) {
  if (!v.rsvp.on) throw bad("This invitation doesn't ask for a reply.", "Esta invitación no pide respuesta.");
  if (!host && v.rsvp.by && today > next(v.rsvp.by)) throw bad("The time to reply is over. Please write to the host.", "El plazo para responder terminó. Escríbele a quien te invitó.");
  if (!ANSWERS.includes(b.answer)) throw bad("Pick yes, maybe or no.", "Elige sí, tal vez o no.");
  const name = line(b.name, 60); if (!name) throw bad("Add your name, so the host knows who's coming.", "Escribe tu nombre, para que sepan quién viene.");
  let r = null, key;
  if (b.reply) { r = v.replies.find((x) => x.id === b.reply); if (!r || !(host || is(r.h, b.secret))) throw lost(); }
  const coming = b.answer === "yes", yes = b.answer !== "no", adults = yes ? int(b.adults, 1, 1 + (host ? 20 : v.rsvp.plus)) : 0, kids = yes && (v.rsvp.kids || host) ? int(b.kids, 0, 10) : 0;
  const others = v.replies.filter((x) => x !== r), room = PLANS[planOf(v)].guests;
  if (coming && heads({ replies: others }) + adults + kids > room) throw bad("The guest list is full. Please write to the host.", "La lista de invitados está llena. Escríbele a quien te invitó.", 409);
  if (!r && others.length >= room * 2) throw bad("The guest list is full. Please write to the host.", "La lista de invitados está llena. Escríbele a quien te invitó.", 409);
  if (!r) { key = id(20); r = { id: id(8), h: hash(key), host: !!host, at: now }; v.replies.push(r); }
  const said = b.said && typeof b.said === "object" ? b.said : {};
  Object.assign(r, { name, answer: b.answer, adults, kids, with: adults > 1 || kids ? line(b.with, 160) : "", said: Object.fromEntries(v.questions.filter((q) => typeof said[q.id] === "string").map((q) => [q.id, q.opts.length ? one(said[q.id], ["", ...q.opts]) : line(said[q.id], 240)]).filter((x) => x[1])), note: line(b.note, 300), upd: now });
  return { reply: r.id, ...(key ? { secret: key } : {}) };
}
const next = (d) => new Date(Date.parse(d + "T00:00:00Z") + DAY).toISOString().slice(0, 10); // a day's grace, for every time zone
export const replyOf = (v, rid, key) => { const r = v.replies.find((x) => x.id === rid); return r && is(r.h, key) ? r : null; };
export function dropReply(v, rid) { const n = v.replies.length; v.replies = v.replies.filter((r) => r.id !== rid); if (n === v.replies.length) throw lost(); }

// ---- What guests add ----
export function add(v, b, mine, now = Date.now()) {
  if (b.agreed !== true) throw bad("Please confirm the permission first.", "Primero confirma el permiso.");
  v.adds = v.adds.filter((m) => m.ok || now - m.at < 36e5);
  if (v.adds.length >= MAX.adds) throw bad("This collection is full.", "Esta colección está llena.");
  const by = line(b.by, 40); if (!by) throw bad("Add your name.", "Escribe tu nombre.");
  const can = (k) => mine || v.extras.includes(k) || v.album, no = () => bad("The host didn't open that for this invitation.", "Eso no está abierto en esta invitación.");
  const text = long(b.text, 600), photo = b.photo === true, voice = b.voice ? pieces(b.voice, AUDIO, MAX.voice) : null, film = b.film ? pieces(b.film, VIDEO, MAX.film) : null;
  if (!text && !photo && !voice && !film) throw bad("Add a few words, a photo or a recording.", "Agrega unas palabras, una foto o una grabación.");
  if ((photo && !can("photos")) || (voice && !can("voices")) || (film && !can("films")) || (text && !EXTRAS.some(can))) throw no();
  const m = { id: id(8), by, text, photo, voice, film, look: int(b.look, 0, 5), when: line(b.when, 30), mine: !!mine, at: now, agreed: now, keep: b.keep !== false, ok: false, on: false }, key = id(20);
  m.h = hash(key); v.adds.push(m);
  return { add: m.id, secret: key };
}
export function addOf(v, mid, key) { const m = v.adds.find((x) => x.id === mid); if (!m || !is(m.h, key)) throw lost(); return m; }
export const wants = (m) => [...Array.from({ length: m.voice?.parts || 0 }, (_, i) => "v" + i), ...Array.from({ length: m.film?.parts || 0 }, (_, i) => "f" + i), ...(m.photo ? ["p0"] : [])];
export const hostParts = (v) => [...v.photos.map((p) => "p" + p.n), ...Array.from({ length: v.narr?.parts || 0 }, (_, i) => "v" + i)];
export function finish(v, mid, key, have) {
  const m = addOf(v, mid, key);
  if (wants(m).some((p) => !have.includes(p))) throw bad("Something didn't finish uploading. Please try again.", "Algo no terminó de subir. Inténtalo otra vez.");
  if (!m.ok) { m.ok = true; m.on = m.mine; }
  return m;
}
export function allow(v, mid, on) { const m = v.adds.find((x) => x.id === mid && x.ok); if (!m) throw lost(); m.on = on === true; }
export function dropAdd(v, mid) { const n = v.adds.length; v.adds = v.adds.filter((m) => m.id !== mid); if (n === v.adds.length) throw lost(); }

export function tell(v, text, now = Date.now()) { const t = long(text, 500); if (!t) throw bad("Write the update first.", "Primero escribe la novedad."); if (v.news.length >= MAX.news) v.news.shift(); v.news.push({ id: id(6), text: t, at: now }); }
export const untell = (v, nid) => { v.news = v.news.filter((n) => n.id !== nid); };

// ---- What each person can see ----
const card = (v) => Object.fromEntries(["id", "design", "langs", "words", "names", "host", "pal", "accent", "font", "tune", "gather", "date", "time", "end", "zone", "venue", "address", "online", "facts", "rsvp", "questions", "moments", "photos", "narr", "extras", "album", "news", "present"].map((k) => [k, v[k]]).concat([["lang", v.langs[0]], ["group", v.group || ""], ["kind", DESIGNS[v.design].kind], ["kids", !!DESIGNS[v.design].kids]]));
const face = (m) => ({ id: m.id, by: m.by, text: m.text, photo: m.photo, voice: m.voice, film: m.film, look: m.look, when: m.when, at: m.at });
export const shown = (v) => v.adds.filter((m) => m.ok && m.on);
export const ownerView = (v, owner) => ({ ...card(v), key: guestKey(owner, v.n), open: v.open, live: v.live, at: v.at, exp: v.exp, opens: v.opens, parent: !!v.parent, plan: planOf(v), needs: needs(v), fits: fits(v), why: whys(v, planOf(v)), heads: heads(v), room: PLANS[planOf(v)].guests,
  replies: v.replies.map(({ h, ...r }) => r), adds: v.adds.filter((m) => m.ok).map((m) => ({ ...face(m), on: m.on, mine: m.mine, keep: m.keep, agreed: m.agreed })) });
export function guestView(v, seen) {
  const mine = seen?.reply ? replyOf(v, seen.reply, seen.secret) : null;
  return { ...card(v), adds: shown(v).map(face), going: v.rsvp.on && v.rsvp.who ? v.replies.filter((r) => r.answer === "yes").map((r) => r.name.split(" ")[0]) : null, reply: mine ? (({ h, ...r }) => r)(mine) : null };
}
