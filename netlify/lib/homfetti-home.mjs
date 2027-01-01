// A Voice from Home: a private collection of voices for one person (no storage code here).
// "owner" stays with the organizer. Three links are made from it, and each can be turned off or replaced on its own:
//   listen: the person it's for   helper: someone they trust, who presses Play for them   invite: relatives who add a message
// The server only keeps hashes. A relative's message is heard only after the organizer says yes.
import { HttpError, id, hash } from "./homfetti-core.mjs";
import { MEDIA, AUDIO, VIDEO } from "./homfetti-media.mjs";

const DAY = 864e5;
export const LANGS = ["en", "es", "fr"], LINKS = ["listen", "helper", "invite"];
// The offers. msgs: messages that can be heard. secs: length of one recording. photos: in one message. films: in the whole
// collection. wall: choose a message by its picture. days: how long it's kept. Prices are changed on the owner page.
export const PLANS = {
  free: { msgs: 1, secs: 60, photos: 0, films: 0, music: false, wall: false, days: 90 },
  letter: { msgs: 1, secs: 300, photos: 8, films: 1, music: true, wall: false, days: 365 },
  family: { msgs: 20, secs: 300, photos: 8, films: 5, music: true, wall: false, days: 730 },
  memory: { msgs: 60, secs: 300, photos: 8, films: 15, music: true, wall: true, days: 1095 },
};
export const ORDER = Object.keys(PLANS);
export const PRICES = { base: "cad", prices: { cad: { letter: 900, family: 1900, memory: 2900 } } };
export const NAMES = { en: { letter: "Premium audio letter", family: "Family voice collection", memory: "Interactive family memories" }, es: { letter: "Carta de voz premium", family: "Colección de voces de la familia", memory: "Recuerdos interactivos de la familia" } };
export const MAX = { held: 100, text: 3000, secs: 300, film: 90, caps: 60, draftDays: 60 };

export const bad = (en, es, status = 400) => Object.assign(new HttpError(status, en), { es });
const line = (v, n) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, n) : "");
const long = (v, n) => (typeof v === "string" ? v.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, n) : "");
const lang = (v, or = "en") => (LANGS.includes(v) ? v : or);
const gone = () => bad("We couldn't find that. It may have been deleted, or the link is missing a piece.", "No lo encontramos. Puede que lo hayan borrado, o que al enlace le falte una parte.", 404);
const lost = () => bad("We couldn't find that message.", "No encontramos ese mensaje.", 404);

export const isHome = (v) => typeof v === "string" && /^[a-z0-9]{12}$/.test(v);
const secret = (owner, what, n) => hash(`home|${what}|${n}|${owner}`).slice(0, 24);
const is = (h, v) => typeof v === "string" && v.length >= 16 && h === hash(v);

export function newHome(body, now = Date.now()) {
  const owner = id(28);
  const h = { v: 1, id: id(12), oh: hash(owner), links: {}, live: false, at: now, agreed: body.agreed === true ? now : 0, exp: now + MAX.draftDays * DAY, msgs: [], orders: {}, faves: [], opened: null };
  for (const k of LINKS) h.links[k] = { n: 0, h: hash(secret(owner, k, 0)), on: k !== "helper" };
  edit(h, body);
  return { home: h, owner };
}
export function edit(h, body) {
  const to = line(body.to, 40), from = line(body.from, 60);
  if (!to) throw bad("Who is it for? Add their name.", "¿Para quién es? Escribe su nombre.");
  if (!from) throw bad("Who is it from? For example: the family.", "¿De parte de quién? Por ejemplo: la familia.");
  Object.assign(h, { to, from, lang: lang(body.lang), intro: body.intro !== false, flow: body.flow === true, wall: body.wall === true });
  if (h.live) keepsFitting(h);
  return h;
}

// ---- Who is asking ----
export function asOwner(h, owner, now = Date.now()) { if (!h || h.exp < now || !is(h.oh, owner)) throw gone(); return h; }
const opens = (h, k, v) => h.links[k].on && is(h.links[k].h, v);
export function asGuest(h, key, now = Date.now()) { if (!h || h.exp < now || !opens(h, "invite", key)) throw gone(); return h; }
export function asListener(h, key, now = Date.now()) {
  if (!h || !h.live || h.exp < now || !(opens(h, "listen", key) || opens(h, "helper", key))) throw gone();
  if (!fits(h)) throw bad("This is resting for now. Please ask the person who sent it.", "Esto está en pausa. Pregúntale a quien te lo envió.", 409);
  return h;
}
export function link(h, owner, what, { on, renew }) {
  const l = Object.hasOwn(h.links, String(what)) ? h.links[what] : null; if (!l) throw bad("Unknown link.", "Enlace desconocido.");
  if (renew) { l.n++; l.h = hash(secret(owner, what, l.n)); l.on = true; } else l.on = on === true;
}

// ---- Messages ----
export const heard = (h) => h.msgs.filter((m) => m.ok && m.on);
const pieces = (v, types, max, en, es) => {
  if (!v) return null;
  const parts = Number(v.parts), secs = Math.ceil(Number(v.secs));
  if (!Number.isInteger(parts) || parts < 1 || parts > MEDIA.pieces || !types.includes(v.type) || !(secs >= 0)) throw bad("That recording can't be used. Try another one.", "Esa grabación no se puede usar. Prueba con otra.");
  if (secs > max + 2) throw bad(en, es);
  return { parts, type: v.type, secs };
};
export function addMsg(h, body, mine, now = Date.now()) {
  if (body.agreed !== true) throw bad("Please confirm the permission first.", "Primero confirma el permiso.");
  h.msgs = h.msgs.filter((m) => m.ok || now - m.at < 36e5);
  if (h.msgs.length >= MAX.held) throw bad("This collection is full.", "Esta colección está llena.");
  const by = line(body.by, 40); if (!by) throw bad("Add your name, so they know who it's from.", "Escribe tu nombre, para que sepan de quién es.");
  const voice = pieces(body.voice, AUDIO, MAX.secs, "Recordings can be up to 5 minutes long.", "Las grabaciones pueden durar hasta 5 minutos.");
  const film = pieces(body.film, VIDEO, MAX.film, "Videos can be up to a minute and a half long.", "Los videos pueden durar hasta un minuto y medio.");
  if (!voice && !film) throw bad("Add your voice, words for the narrator, or a video.", "Agrega tu voz, palabras para la narradora o un video.");
  const photos = Number(body.photos) || 0; if (!Number.isInteger(photos) || photos < 0 || photos > MEDIA.photos) throw bad("Up to 8 photos in each message.", "Hasta 8 fotos en cada mensaje.");
  if (voice) {
    voice.ai = body.voice.ai === true; // always shown to the organizer: a narrator is never passed off as a relative
    let t = 0; voice.caps = (Array.isArray(body.voice.caps) ? body.voice.caps : []).slice(0, MAX.caps).map((c) => ({ t: (t = Math.max(t, Math.min(MAX.secs, Number(c?.t) || 0))), text: line(c?.text, 400) })).filter((c) => c.text);
  }
  const m = { id: id(8), by, rel: line(body.rel, 60), title: line(body.title, 60), text: long(body.text, MAX.text), lang: lang(body.lang, h.lang), voice, film, photos, alts: Array.from({ length: photos }, (_, i) => line(Array.isArray(body.alts) ? body.alts[i] : "", 140)), intro: body.intro === true, music: body.music === true, mine: !!mine, at: now, agreed: now, ok: false, on: false };
  const key = id(20); m.h = hash(key); h.msgs.push(m);
  return { msg: m.id, secret: key };
}
export function msgOf(h, mid, key) { const m = h.msgs.find((x) => x.id === mid); if (!m || !is(m.h, key)) throw lost(); return m; }
export const wants = (m) => [...Array.from({ length: m.voice?.parts || 0 }, (_, i) => "v" + i), ...Array.from({ length: m.film?.parts || 0 }, (_, i) => "f" + i), ...Array.from({ length: m.photos }, (_, i) => "p" + i), ...(m.intro ? ["i0"] : [])];
export function finish(h, mid, key, have) {
  const m = msgOf(h, mid, key);
  if (wants(m).some((p) => !have.includes(p))) throw bad("Something didn't finish uploading. Please try again.", "Algo no terminó de subir. Inténtalo otra vez.");
  if (m.ok) return m;
  m.ok = true;
  // The organizer's own messages are heard right away, when the plan has room. Everyone else's wait for a yes.
  if (m.mine) { m.on = true; if (h.live && !fits(h)) m.on = false; }
  return m;
}
export function allow(h, mid, on) {
  const m = h.msgs.find((x) => x.id === mid && x.ok); if (!m) throw lost();
  const was = m.on; m.on = on === true;
  if (h.live && m.on && !was) try { keepsFitting(h); } catch (e) { m.on = was; throw e; }
}
export function drop(h, mid) { const n = h.msgs.length; h.msgs = h.msgs.filter((m) => m.id !== mid); h.faves = h.faves.filter((x) => x !== mid); if (h.msgs.length === n) throw lost(); }
export function arrange(h, ids) { if (!Array.isArray(ids)) return; const at = (m) => { const i = ids.indexOf(m.id); return i < 0 ? 999 : i; }; h.msgs.sort((a, b) => at(a) - at(b)); }
export function fave(h, mid, on) { if (!heard(h).some((m) => m.id === mid)) throw lost(); h.faves = h.faves.filter((x) => x !== mid); if (on === true) h.faves.push(mid); }

// ---- Plans ----
export const planOf = (h) => Object.values(h.orders).reduce((best, o) => (ORDER.indexOf(o.plan) > ORDER.indexOf(best) ? o.plan : best), "free");
export function needs(h) { // the smallest plan for what can be heard now
  const ms = heard(h), films = ms.filter((m) => m.film).length, secs = Math.max(0, ...ms.map((m) => m.voice?.secs || 0)), photos = Math.max(0, ...ms.map((m) => m.photos)), music = ms.some((m) => m.music);
  return ORDER.find((k) => { const p = PLANS[k]; return ms.length <= p.msgs && secs <= p.secs + 2 && photos <= p.photos && films <= p.films && (p.music || !music) && (p.wall || !h.wall); }) || "";
}
export const fits = (h) => { const n = needs(h); return !!n && ORDER.indexOf(planOf(h)) >= ORDER.indexOf(n); };
function keepsFitting(h) {
  if (fits(h)) return;
  throw needs(h) ? bad("This needs a bigger plan. Nothing changed for the person listening.", "Esto necesita un plan más grande. Nada cambió para quien escucha.", 402) : bad("That's more than the biggest plan can hold.", "Es más de lo que cabe en el plan más grande.");
}
export const paid = (h, now = Date.now()) => { h.exp = Math.max(h.exp, now + PLANS[planOf(h)].days * DAY); };
// Anyone can start a collection and fill it, alone and with no hurry. The person's permission is needed before it reaches them.
export function live(h, on, agreed, now = Date.now()) {
  if (!on) { h.live = false; return; }
  if (!h.agreed && agreed !== true) throw bad("Please confirm that they'd like to receive this.", "Confirma que esa persona quiere recibirlo.");
  if (!heard(h).length) throw bad("Add at least one message first.", "Agrega al menos un mensaje primero.");
  keepsFitting(h); h.live = true; h.agreed = h.agreed || now; h.exp = Math.max(h.exp, now + PLANS[planOf(h)].days * DAY);
}

// ---- What each person can see ----
const face = (m) => ({ id: m.id, by: m.by, rel: m.rel, title: m.title, text: m.text, lang: m.lang, voice: m.voice, film: m.film, photos: m.photos, alts: m.alts || [], intro: m.intro, music: m.music });
export function ownerView(h, owner) {
  const links = Object.fromEntries(LINKS.map((k) => [k, { key: secret(owner, k, h.links[k].n), on: h.links[k].on }]));
  return { id: h.id, to: h.to, from: h.from, lang: h.lang, intro: h.intro, flow: h.flow, wall: h.wall, live: h.live, agreed: !!h.agreed, at: h.at, exp: h.exp, opened: h.opened, links, plan: planOf(h), needs: needs(h), fits: fits(h),
    msgs: h.msgs.filter((m) => m.ok).map((m) => ({ ...face(m), on: m.on, mine: m.mine, at: m.at, agreed: m.agreed, fave: h.faves.includes(m.id) })) };
}
export const guestView = (h) => ({ id: h.id, to: h.to, from: h.from, lang: h.lang });
export const listenerView = (h) => ({ id: h.id, to: h.to, from: h.from, lang: h.lang, intro: h.intro, flow: h.flow, wall: h.wall, faves: h.faves, msgs: heard(h).map(face) });
