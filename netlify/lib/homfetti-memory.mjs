// Memory Lane: a private family space with photos, voices, letters and stories (no storage code here).
// The organizer holds the "owner" secret. Invitation links and visit links are made from it, and each can be replaced or
// turned off on its own. Everyone who joins gets a key of their own. The server only keeps hashes.
// Nothing here recognizes faces or voices: who is in a photo is only ever what a relative wrote.
import { HttpError, id, hash } from "./homfetti-core.mjs";
import { MEDIA, AUDIO, VIDEO } from "./homfetti-media.mjs";

const DAY = 864e5;
export const LANGS = ["en", "es", "fr"];
// organizer: everything. keeper: approves and arranges, too. family: adds, reacts and plays. viewer: looks, listens and plays.
export const ROLES = ["organizer", "keeper", "family", "viewer"];
export const KINDS = ["photo", "voice", "video", "letter", "story", "date"];
export const OCCASIONS = ["birthday", "wedding", "baby", "holiday", "trip", "school", "home", "everyday", "remember", "other"];
export const REACTIONS = ["love", "laugh", "tears", "hug"];
// Proposed plans. memories, films, members, games and visits are the most a space can hold; days is how long it's kept.
// Limits only ever stop something new from being added: whatever is there can always be seen, heard, saved and deleted.
export const PLANS = {
  free: { memories: 12, films: 0, members: 6, games: 1, visits: 1, album: false, days: 180 },
  lane: { memories: 80, films: 10, members: 15, games: 10, visits: 5, album: false, days: 365 },
  laneplus: { memories: 300, films: 40, members: 60, games: 50, visits: 20, album: true, days: 1095 },
};
export const ORDER = Object.keys(PLANS);
export const PRICES = { base: "cad", prices: { cad: { lane: 1900, laneplus: 3900 } } };
export const NAMES = { en: { lane: "Memory Lane", laneplus: "Family Memories" }, es: { lane: "Memory Lane", laneplus: "Recuerdos de la familia" } };
export const MAX = { text: 4000, note: 1500, secs: 300, film: 90, people: 120, inviteDays: 30, inviteUses: 40, rounds: 12, options: 6 };

export const bad = (en, es, status = 400) => Object.assign(new HttpError(status, en), { es });
const line = (v, n) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, n) : "");
const long = (v, n) => (typeof v === "string" ? v.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, n) : "");
const list = (v, n) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string"))].slice(0, n) : []);
const gone = () => bad("We couldn't find that. It may have been deleted, or the link is missing a piece.", "No lo encontramos. Puede que lo hayan borrado, o que al enlace le falte una parte.", 404);
const lost = () => bad("We couldn't find that memory.", "No encontramos ese recuerdo.", 404);
const notYours = () => bad("Only the family organizer can do that.", "Solo quien organiza la familia puede hacer eso.", 403);
const full = () => bad("Your family space is full for this plan. Everything in it stays open.", "El espacio de tu familia está lleno para este plan. Todo lo que tiene sigue abierto.", 402);
const zone = (v) => { try { return new Intl.DateTimeFormat("en", { timeZone: line(v, 60) || "x" }) && line(v, 60); } catch { return ""; } };

export const isSpace = (v) => typeof v === "string" && /^[a-z0-9]{12}$/.test(v);
const secret = (owner, what, x) => hash(`memory|${what}|${x.id}|${x.n}|${owner}`).slice(0, 24);
const is = (h, v) => typeof v === "string" && v.length >= 16 && h === hash(v);

export function newSpace(body, now = Date.now()) {
  const owner = id(28), me = line(body.me, 40);
  if (!me) throw bad("Add your name, so your family knows it's you.", "Escribe tu nombre, para que tu familia sepa que eres tú.");
  if (body.agreed !== true) throw bad("Please confirm that you're an adult and will ask before sharing other people's photos and voices.", "Confirma que eres una persona adulta y que pedirás permiso antes de compartir fotos y voces de otras personas.");
  const s = { v: 1, id: id(12), at: now, exp: now + PLANS.free.days * DAY, orders: {}, people: [], memories: [], games: [], visits: [], invites: [],
    members: [{ id: id(8), h: hash(owner), name: me, role: "organizer", zone: zone(body.zone), at: now, seen: now, agreed: now }] };
  edit(s, body); return { space: s, owner };
}
export function edit(s, body) {
  const name = line(body.name, 60); if (!name) throw bad("Give your family space a name.", "Ponle un nombre al espacio de tu familia.");
  s.name = name; s.lang = LANGS.includes(body.lang) ? body.lang : "en";
}

// ---- Who is asking ----
export function who(s, mid, key, now = Date.now()) {
  const m = s && s.exp > now && s.members.find((x) => x.id === mid);
  if (!m || !is(m.h, key)) throw gone(); return m;
}
export const keeps = (m) => m.role === "organizer" || m.role === "keeper";
export const organizer = (m) => { if (m.role !== "organizer") throw notYours(); return m; };
export const keeper = (m) => { if (!keeps(m)) throw notYours(); return m; };
export const adds = (m) => { if (m.role === "viewer") throw bad("Your link is for looking and listening. Ask the organizer if you'd like to add memories.", "Tu enlace es para ver y escuchar. Pídele a quien organiza que te deje agregar recuerdos.", 403); return m; };

// ---- Plans ----
export const planOf = (s) => Object.values(s.orders).reduce((best, o) => (ORDER.indexOf(o.plan) > ORDER.indexOf(best) ? o.plan : best), "free");
export const used = (s) => { const live = s.memories.filter((m) => m.state !== "draft"); return { memories: live.length, films: live.filter((m) => m.film).length, members: s.members.length, games: s.games.length, visits: s.visits.length }; };
const room = (s, what) => { if (used(s)[what] >= PLANS[planOf(s)][what]) throw full(); };
export const paid = (s, now = Date.now()) => { s.exp = Math.max(s.exp, now + PLANS[planOf(s)].days * DAY); };
// A free space stays as long as the family keeps coming back.
export const stale = (s, now = Date.now()) => planOf(s) === "free" && s.exp < now + (PLANS.free.days - 7) * DAY;
export const refresh = (s, now = Date.now()) => { if (stale(s, now)) s.exp = now + PLANS.free.days * DAY; };

// ---- Invitations and people who joined ----
export function invite(s, owner, body, now = Date.now()) {
  if (!["keeper", "family", "viewer"].includes(body.role)) throw bad("Choose what they can do.", "Elige qué podrán hacer.");
  s.invites = s.invites.filter((x) => x.exp > now - 7 * DAY);
  if (s.invites.length >= 40) throw bad("That's a lot of invitations. Turn off an old one first.", "Son muchas invitaciones. Apaga una antigua primero.");
  const v = { id: id(6), n: 0, role: body.role, label: line(body.label, 40), on: true, uses: 0, at: now, exp: now + MAX.inviteDays * DAY };
  v.h = hash(secret(owner, "invite", v)); s.invites.push(v); return v.id;
}
export function invited(s, iid, key, now = Date.now()) {
  const v = s && s.exp > now && s.invites.find((x) => x.id === iid);
  if (!v || !v.on || v.exp < now || v.uses >= MAX.inviteUses || !is(v.h, key)) throw bad("This invitation doesn't work anymore. Ask your family for a new one.", "Esta invitación ya no funciona. Pídele una nueva a tu familia.", 404);
  return v;
}
export function join(s, body, now = Date.now()) {
  const v = invited(s, body.invite, body.key, now), name = line(body.name, 40);
  if (!name) throw bad("Write your name, so your family knows it's you.", "Escribe tu nombre, para que tu familia sepa que eres tú.");
  if (body.agreed !== true) throw bad("Please confirm to join.", "Confirma para entrar.");
  room(s, "members"); const key = id(24), m = { id: id(8), h: hash(key), name, role: v.role, zone: zone(body.zone), at: now, seen: now, agreed: now };
  s.members.push(m); v.uses++; return { member: m.id, key };
}
export function setMember(s, me, body) {
  const m = s.members.find((x) => x.id === body.member); if (!m) throw gone();
  if (m.id === me.id) { m.name = line(body.name, 40) || m.name; m.zone = zone(body.zone) || m.zone; return; }
  organizer(me); if (["keeper", "family", "viewer"].includes(body.role)) m.role = body.role;
}
// Someone leaves or is removed. What only they could see goes with them. What they shared stays, unless they take it back.
export function part(s, me, mid, all) {
  const m = s.members.find((x) => x.id === mid); if (!m) throw gone();
  if (m.role === "organizer") throw bad("The organizer can delete the whole space, but not leave it.", "Quien organiza puede borrar todo el espacio, pero no salirse.");
  if (m.id !== me.id) organizer(me);
  const out = s.memories.filter((x) => x.by === mid && ((all && m.id === me.id) || x.state === "draft" || x.state === "private")).flatMap((x) => drop(s, x.id, true));
  s.members = s.members.filter((x) => x.id !== mid); for (const p of s.people) if (p.guard === mid) p.guard = "";
  s.memories.forEach((x) => { x.name ||= x.by === mid ? m.name : ""; settle(s, x); }); return out;
}

// ---- The people in the memories (not accounts: names a relative wrote) ----
export function person(s, me, body) {
  adds(me); let p = body.person && s.people.find((x) => x.id === body.person);
  if (body.person && !p) throw gone();
  if (body.drop) {
    keeper(me); if (s.memories.some((m) => m.people.includes(p.id) || m.voiceOf === p.id) || s.games.some((g) => g.rounds.some((r) => r.options.includes(p.id)))) throw bad("This name is used in a memory or a game. Take it out there first.", "Este nombre está en un recuerdo o en un juego. Quítalo de ahí primero.");
    s.people = s.people.filter((x) => x !== p); return "";
  }
  const name = line(body.name, 40); if (!name) throw bad("Write their name.", "Escribe su nombre.");
  if (p && p.by !== me.id) keeper(me);
  if (!p) { if (s.people.length >= MAX.people) throw full(); p = { id: id(6), by: me.id, guard: "", child: false }; s.people.push(p); }
  p.name = name;
  // Taking away a child's protection, or choosing who gives permission, is only for whoever organizes.
  if (body.child !== undefined && (body.child === true || keeps(me))) p.child = body.child === true;
  if (body.guard !== undefined && p.child && keeps(me)) p.guard = s.members.some((m) => m.id === body.guard && m.role !== "viewer") ? body.guard : "";
  s.memories.forEach((m) => settle(s, m)); return p.id;
}

// ---- Memories ----
// A date as people remember it: a day, a month, a year, "around 1962" or "the 1960s". Never filled in for them.
export function when(v) {
  if (!v || typeof v !== "object") return null;
  const n = (x, lo, hi) => { const k = Number(x); return Number.isInteger(k) && k >= lo && k <= hi ? k : null; };
  const y = n(v.y, 1800, new Date().getUTCFullYear() + 1), m = n(v.m, 1, 12), d = m ? n(v.d, 1, 31) : null;
  if (d && new Date(Date.UTC(y || 2024, m - 1, d)).getUTCMonth() !== m - 1) throw bad("That day doesn't exist. Check the date.", "Ese día no existe. Revisa la fecha.");
  if (!y && !d) return null;
  if (y && v.decade === true) return { y: y - (y % 10), m: null, d: null, about: true, decade: true };
  return { y, m, d, about: v.about === true, decade: false };
}
const pieces = (v, types, max) => {
  if (!v) return null; const parts = Number(v.parts), secs = Math.ceil(Number(v.secs));
  if (!Number.isInteger(parts) || parts < 1 || parts > MEDIA.pieces || !types.includes(v.type) || !(secs >= 0)) throw bad("That recording can't be used. Try another one.", "Esa grabación no se puede usar. Prueba con otra.");
  if (secs > max + 2) throw types === AUDIO ? bad("Recordings can be up to 5 minutes long.", "Las grabaciones pueden durar hasta 5 minutos.") : bad("Videos can be up to a minute and a half long.", "Los videos pueden durar hasta un minuto y medio.");
  return { parts, type: v.type, secs };
};
const kids = (s, m) => s.people.filter((p) => p.child && (m.people.includes(p.id) || m.voiceOf === p.id));
const guardOf = (s, p) => s.members.find((m) => m.id === p.guard) || s.members[0];
// What still needs a yes: the organizer's (or a keeper's), and that of the adult in charge of each child in it.
export const waits = (s, m) => (m.state !== "asked" && m.state !== "shared" ? [] : [...(m.okBy ? [] : ["family"]), ...new Set(kids(s, m).map((p) => guardOf(s, p).id).filter((g) => !m.kidOk.includes(g)))]);
const settle = (s, m) => { if (m.state === "asked" || m.state === "shared") m.state = waits(s, m).length ? "asked" : "shared"; };
function words(s, me, m, body) {
  const people = list(body.people, 30).filter((p) => s.people.some((x) => x.id === p));
  Object.assign(m, { kind: KINDS.includes(body.kind) ? body.kind : "story", title: line(body.title, 90), text: long(body.text, m.on ? MAX.note : MAX.text), spoken: long(body.spoken, MAX.text), people, occasion: OCCASIONS.includes(body.occasion) ? body.occasion : "",
    when: when(body.when), place: line(body.place, 80), there: line(body.there, 200), unsure: body.unsure === true, lang: LANGS.includes(body.lang) ? body.lang : s.lang, tr: body.tr === true, ai: body.ai === true,
    from: keeps(me) ? line(body.from, 40) : m.from || "" });
  m.voiceOf = m.voice && s.people.some((p) => p.id === body.voiceOf) ? body.voiceOf : "";
  m.said = {}; // translations belong to the old words
}
export function add(s, me, body, now = Date.now()) {
  adds(me);
  if (body.agreed !== true) throw bad("Please confirm the permission first.", "Primero confirma el permiso.");
  const on = body.on ? s.memories.find((x) => x.id === body.on && x.state === "shared" && !x.on) : null; if (body.on && !on) throw lost();
  room(s, "memories"); if (s.memories.filter((m) => m.state === "draft").length >= 60) throw bad("Please try again in a while.", "Inténtalo otra vez en un rato.", 429);
  const photos = Number(body.photos) || 0; if (!Number.isInteger(photos) || photos < 0 || photos > MEDIA.photos) throw bad("Up to 8 photos in each memory.", "Hasta 8 fotos en cada recuerdo.");
  const m = { id: id(8), by: me.id, on: on ? on.id : "", at: now, agreed: now, state: "draft", photos, voice: pieces(body.voice, AUDIO, MAX.secs), film: pieces(body.film, VIDEO, MAX.film), okBy: "", kidOk: [], react: {}, go: body.share === false ? "private" : "asked" };
  if (m.film) room(s, "films");
  words(s, me, m, body);
  if (!m.title && !m.text && !m.photos && !m.voice && !m.film && !m.there && !m.place) throw bad("Add a photo, your voice or some words.", "Agrega una foto, tu voz o unas palabras.");
  if (m.kind === "date" && !m.when) throw bad("Add the date.", "Agrega la fecha.");
  if (kids(s, m).length && body.adult !== true) throw bad("There's a child in this memory. Please confirm that you're their parent, or have the parent's permission.", "Hay un niño o una niña en este recuerdo. Confirma que eres su mamá o su papá, o que tienes su permiso.");
  s.memories.push(m); return m;
}
export const wants = (m) => [...Array.from({ length: m.photos }, (_, i) => "p" + i), ...Array.from({ length: m.voice?.parts || 0 }, (_, i) => "v" + i), ...Array.from({ length: m.film?.parts || 0 }, (_, i) => "f" + i)];
export function own(s, me, mid) { const m = s.memories.find((x) => x.id === mid && x.by === me.id); if (!m) throw lost(); return m; }
function yes(s, me, m) { if (keeps(me)) m.okBy ||= me.id; if (kids(s, m).some((p) => guardOf(s, p).id === me.id) && !m.kidOk.includes(me.id)) m.kidOk.push(me.id); }
export function finish(s, me, mid, have, now = Date.now()) {
  const m = own(s, me, mid); if (m.state !== "draft") return m;
  if (wants(m).some((p) => !have.includes(p))) throw bad("Something didn't finish uploading. Please try again.", "Algo no terminó de subir. Inténtalo otra vez.");
  room(s, "memories"); if (m.film) room(s, "films");
  m.state = m.go; delete m.go; m.at = now; if (m.state === "asked") { yes(s, me, m); settle(s, m); } return m;
}
export function change(s, me, body) {
  const m = s.memories.find((x) => x.id === body.memory && x.state !== "draft"); if (!m || !sees(s, me, m)) throw lost();
  if (m.by === me.id) {
    adds(me); const was = JSON.stringify([m.title, m.text, m.spoken, m.people, m.voiceOf]); words(s, me, m, { ...m, ...body, on: undefined });
    // New words are looked at again before the family sees them.
    if (m.state !== "private" && was !== JSON.stringify([m.title, m.text, m.spoken, m.people, m.voiceOf])) { m.okBy = ""; m.kidOk = []; yes(s, me, m); settle(s, m); }
  } else { // a keeper arranges, but never rewrites someone else's words
    keeper(me); if (body.occasion !== undefined) m.occasion = OCCASIONS.includes(body.occasion) ? body.occasion : ""; if (body.when !== undefined) m.when = when(body.when);
    if (body.people !== undefined) m.people = list(body.people, 30).filter((p) => s.people.some((x) => x.id === p)); settle(s, m);
  }
  if (kids(s, m).length && body.people !== undefined && m.by === me.id && body.adult !== true) throw bad("There's a child in this memory. Please confirm that you're their parent, or have the parent's permission.", "Hay un niño o una niña en este recuerdo. Confirma que eres su mamá o su papá, o que tienes su permiso.");
}
export function share(s, me, mid, on) {
  const m = own(s, me, mid); if (m.state === "draft") throw lost();
  if (on) { if (m.state === "private") { m.state = "asked"; yes(s, me, m); settle(s, m); } } else { m.state = "private"; m.okBy = ""; m.kidOk = []; }
}
export function approve(s, me, mid) {
  const m = s.memories.find((x) => x.id === mid && x.state === "asked"); if (!m) throw lost();
  if (!keeps(me) && !kids(s, m).some((p) => guardOf(s, p).id === me.id)) throw notYours();
  yes(s, me, m); settle(s, m);
}
// Gives back the ids whose files have to be deleted. The author, a keeper, or the adult in charge of a child in it.
export function drop(s, mid, force, me) {
  const m = s.memories.find((x) => x.id === mid); if (!m) throw lost();
  if (!force && m.by !== me.id && !(sees(s, me, m) && (keeps(me) || kids(s, m).some((p) => guardOf(s, p).id === me.id)))) throw m.state === "private" || m.state === "draft" ? lost() : notYours();
  const ids = [m.id, ...s.memories.filter((x) => x.on === m.id).map((x) => x.id)];
  s.memories = s.memories.filter((x) => !ids.includes(x.id)); s.visits.forEach((v) => { v.items = v.items.filter((i) => !ids.includes(i.m)); });
  return ids;
}
export function react(s, me, mid, kind) {
  const m = s.memories.find((x) => x.id === mid && x.state === "shared"); if (!m) throw lost();
  if (!kind) delete m.react[me.id]; else if (REACTIONS.includes(kind)) m.react[me.id] = kind; else throw bad("Pick one.", "Elige uno.");
}
export const drafts = (s, now = Date.now()) => s.memories.filter((m) => m.state === "draft" && now - m.at > DAY).map((m) => m.id);
export function sees(s, me, m) {
  if (m.state === "draft") return false;
  if (m.by === me.id) return true;
  if (m.state === "private") return false;
  if (m.on && !s.memories.some((x) => x.id === m.on && x.state === "shared")) return false;
  return m.state === "shared" || keeps(me) || kids(s, m).some((p) => guardOf(s, p).id === me.id);
}

// ---- Games: Who's This Baby? and Whose Voice Is This? ----
// The answer is always something a relative wrote on the memory: who is in the photo, or whose voice it is.
const shared = (s, mid) => s.memories.find((m) => m.id === mid && m.state === "shared");
const subject = (s, g, r) => { const m = shared(s, r.m); return m && (g.type === "baby" ? m.photos > r.p && m.people.includes(r.answer) : m.voice && m.voiceOf === r.answer) && s.people.some((p) => p.id === r.answer) ? m : null; };
export const rounds = (s, g) => g.rounds.map((r, i) => ({ ...r, i })).filter((r) => subject(s, g, r));
export function newGame(s, me, body, now = Date.now()) {
  adds(me); room(s, "games"); const type = body.type === "voice" ? "voice" : "baby", g = { id: id(6), type, by: me.id, title: line(body.title, 60), at: now, rounds: [], guesses: {} };
  for (const q of (Array.isArray(body.rounds) ? body.rounds : []).slice(0, MAX.rounds)) {
    const m = shared(s, q?.m), r = { m: q?.m, p: Number.isInteger(q?.p) && q.p > 0 ? q.p : 0, answer: String(q?.answer || "") };
    if (!m || !subject(s, g, r)) throw type === "baby" ? bad("Choose a shared photo, and mark who is in it.", "Elige una foto compartida y marca quién está en ella.") : bad("Choose a shared recording, and mark whose voice it is.", "Elige una grabación compartida y marca de quién es la voz.");
    const others = list(q.options, 40).filter((p) => p !== r.answer && s.people.some((x) => x.id === p)).slice(0, MAX.options - 1);
    if (!others.length) throw bad("A guess needs at least two names. Add someone else from the family.", "Para adivinar hacen falta al menos dos nombres. Agrega a alguien más de la familia.");
    r.options = [r.answer, ...others].sort((a, b) => (hash(g.id + a) < hash(g.id + b) ? -1 : 1));
    const now1 = shared(s, q.now), v = shared(s, q.voice), t = shared(s, q.story);
    r.now = now1 && now1.photos ? now1.id : ""; r.voice = v && v.voice ? v.id : ""; r.story = t ? t.id : ""; g.rounds.push(r);
  }
  if (!g.rounds.length) throw bad("Add at least one photo or voice to guess.", "Agrega al menos una foto o una voz para adivinar.");
  s.games.push(g); return g.id;
}
export function dropGame(s, me, gid) { const g = s.games.find((x) => x.id === gid); if (!g) throw gone(); if (g.by !== me.id) keeper(me); s.games = s.games.filter((x) => x !== g); }
export function roundOf(s, gid, i) { const g = s.games.find((x) => x.id === gid), r = g && rounds(s, g).find((x) => x.i === Number(i)); if (!r) throw gone(); return { g, r, m: subject(s, g, r) }; }
const knows = (g, me, i) => g.by === me.id || g.guesses[me.id]?.[i] !== undefined;
export function guess(s, me, body) {
  const { g, r, m } = roundOf(s, body.game, body.round);
  if (body.pick && !r.options.includes(body.pick)) throw bad("Pick one of the names.", "Elige uno de los nombres.");
  const mine = (g.guesses[me.id] ||= {}); if (mine[r.i] === undefined) mine[r.i] = body.pick || ""; // "" means: just show me
  const t = r.story && shared(s, r.story), name = (p) => s.people.find((x) => x.id === p)?.name || "";
  return { answer: { id: r.answer, name: name(r.answer) }, right: mine[r.i] === r.answer, memory: m.id, now: r.now && shared(s, r.now) ? r.now : "", voice: r.voice && shared(s, r.voice)?.voice ? r.voice : "", story: t ? t.id : m.text || m.title ? m.id : "",
    family: Object.entries(g.guesses).filter(([k, x]) => k !== me.id && x[r.i]).map(([k, x]) => ({ by: s.members.find((z) => z.id === k)?.name, pick: name(x[r.i]) })).filter((x) => x.by) };
}

// ---- A Little Visit From Home: a few chosen memories behind one link, only to look and listen ----
export function visit(s, me, body, owner, now = Date.now()) {
  organizer(me); let v = body.visit && s.visits.find((x) => x.id === body.visit); if (body.visit && !v) throw gone();
  const to = line(body.to, 40), items = (Array.isArray(body.items) ? body.items : []).filter((x, i, a) => x && shared(s, x.m) && a.findIndex((y) => y?.m === x.m) === i).slice(0, 40).map((x) => ({ m: x.m, who: line(x.who, 80) }));
  if (!to) throw bad("Who is this visit for?", "¿Para quién es esta visita?");
  if (!items.length) throw bad("Choose at least one memory.", "Elige al menos un recuerdo.");
  if (!v) { if (body.agreed !== true) throw bad("Please confirm that they'd like to receive this.", "Confirma que esa persona quiere recibirla."); room(s, "visits"); v = { id: id(6), n: 0, on: true, at: now, opened: null, agreed: now }; v.h = hash(secret(owner, "visit", v)); s.visits.push(v); }
  Object.assign(v, { to, from: line(body.from, 60) || s.name, lang: LANGS.includes(body.lang) ? body.lang : s.lang, intro: body.intro !== false, flow: body.flow === true, read: body.read !== false, items }); return v.id;
}
export function visitLink(s, me, owner, body) {
  organizer(me); const v = s[body.what === "invite" ? "invites" : "visits"].find((x) => x.id === body.link); if (!v) throw gone();
  if (body.renew === true) { v.n++; v.h = hash(secret(owner, body.what === "invite" ? "invite" : "visit", v)); v.on = true; if (body.what === "invite") { v.uses = 0; v.exp = Date.now() + MAX.inviteDays * DAY; } } else v.on = body.on === true;
}
export function dropVisit(s, me, vid) { organizer(me); s.visits = s.visits.filter((v) => v.id !== vid); }
export function visiting(s, vid, key, now = Date.now()) { const v = s && s.exp > now && s.visits.find((x) => x.id === vid); if (!v || !v.on || !is(v.h, key)) throw gone(); return v; }
export function visitView(s, v) {
  const by = (m) => m.from || s.members.find((x) => x.id === m.by)?.name || m.name || "";
  return { id: v.id, to: v.to, from: v.from, lang: v.lang, intro: v.intro, flow: v.flow, read: v.read !== false, items: v.items.map((i) => [i, shared(s, i.m)]).filter(([, m]) => m).map(([i, m]) => ({ id: m.id, by: by(m), rel: i.who, lang: m.lang, title: m.title, text: m.text, spoken: m.spoken, photos: m.photos, voice: m.voice, film: m.film })) };
}

// ---- What each member can see ----
export function view(s, me, owner) {
  // A photo or voice someone hasn't guessed yet keeps its secret, so opening the album doesn't spoil the game.
  const hush = new Set(keeps(me) ? [] : s.games.flatMap((g) => rounds(s, g).filter((r) => !knows(g, me, r.i)).map((r) => r.m)));
  const name = (m) => m.from || s.members.find((x) => x.id === m.by)?.name || m.name || "";
  const face = (m) => {
    const h = hush.has(m.id) && m.by !== me.id, k = m.react;
    return { id: m.id, by: name(m), mine: m.by === me.id, on: m.on, at: m.at, state: m.state, kind: m.kind, photos: m.photos, voice: m.voice, film: m.film, lang: m.lang, occasion: m.occasion, when: m.when, unsure: m.unsure, hush: h, tr: m.tr, ai: m.ai,
      ...(h ? { title: "", text: "", spoken: "", people: [], voiceOf: "", place: "", there: "", from: "" } : { title: m.title, text: m.text, spoken: m.spoken, people: m.people, voiceOf: m.voiceOf, place: m.place, there: m.there, from: m.from }),
      waits: m.state === "asked" ? waits(s, m).map((w) => (w === "family" ? "" : s.members.find((x) => x.id === w)?.name || "")) : [], canSay: m.state === "asked" && ((keeps(me) && !m.okBy) || (kids(s, m).some((p) => guardOf(s, p).id === me.id) && !m.kidOk.includes(me.id))),
      canDrop: m.by === me.id || keeps(me) || kids(s, m).some((p) => guardOf(s, p).id === me.id), react: Object.values(k).reduce((o, x) => ({ ...o, [x]: (o[x] || 0) + 1 }), {}), my: k[me.id] || "" };
  };
  const boss = me.role === "organizer", links = (x, what) => ({ key: secret(owner, what, x), on: x.on });
  return { id: s.id, name: s.name, lang: s.lang, at: s.at, exp: s.exp, plan: planOf(s), used: used(s), limits: PLANS[planOf(s)], me: { id: me.id, name: me.name, role: me.role, seen: me.seen, zone: me.zone },
    members: s.members.map((m) => ({ id: m.id, name: m.name, role: m.role, zone: m.zone })), people: s.people.map((p) => ({ id: p.id, name: p.name, child: p.child, guard: p.guard, mine: p.by === me.id })),
    memories: s.memories.filter((m) => sees(s, me, m) && !(m.on && hush.has(m.on) && m.by !== me.id)).map(face),
    games: s.games.map((g) => ({ id: g.id, type: g.type, title: g.title, mine: g.by === me.id, by: s.members.find((x) => x.id === g.by)?.name || "", rounds: rounds(s, g).map((r) => ({ i: r.i, p: r.p, ...(g.type === "voice" ? { voice: subject(s, g, r).voice } : {}), options: r.options, done: g.guesses[me.id]?.[r.i] !== undefined })) })).filter((g) => g.rounds.length || g.mine || keeps(me)),
    visits: boss ? s.visits.map((v) => ({ id: v.id, to: v.to, from: v.from, lang: v.lang, intro: v.intro, flow: v.flow, read: v.read !== false, items: v.items, opened: v.opened, ...links(v, "visit") })) : [],
    invites: boss ? s.invites.map((v) => ({ id: v.id, role: v.role, label: v.label, uses: v.uses, exp: v.exp, ...links(v, "invite") })) : [] };
}
