// Homfetti: the logic behind gift groups (no storage code here, so it can be tested on its own).
// A group is one JSON document. Nobody has a password: each person gets a private key in their
// own link, and the server only keeps a hash of it.
import { createHash, randomBytes } from "node:crypto";

// How the invitation card looks. Events made before this was added have none, and keep the playful card.
export const LOOKS = ["gold", "navy", "leaves", "modern", "blush", "black", "winter", "playful"];
// "Create your own invitation": "own" starts blank (colours, lettering, maybe a photo), "upload" is a finished design as a picture.
export const OWN_LOOKS = ["own", "upload"];
const HEX = /^#[0-9a-f]{6}$/i, oneOf = (v, list) => (list.includes(v) ? v : list[0]);
const ownCard = (o) => {
  o = o && typeof o === "object" ? o : {};
  return {
    top: str(o.top, 80), paper: HEX.test(o.paper) ? o.paper : "#ffffff", ink: HEX.test(o.ink) ? o.ink : "#1b1b1f",
    font: oneOf(o.font, ["classic", "modern", "hand", "round"]), frame: oneOf(o.frame, ["line", "double", "none"]),
    side: oneOf(o.side, ["center", "left"]), details: o.details !== false,
  };
};
export const PICTURE = { bytes: 1.6e6, perEvent: 60, perIpDay: 40 };
// Saves the name of a picture that was just stored, and gives back the one it replaces.
export function setPicture(group, me, slot, pid) {
  if (!me.admin) throw new HttpError(403, "Only the organizer can do that.");
  if (!OWN_LOOKS.includes(slot)) throw bad("That picture can't be added.");
  group.picN = (group.picN || 0) + 1;
  if (group.picN > PICTURE.perEvent) throw new HttpError(429, "This event has changed its picture too many times.");
  const old = group.pics?.[slot] || "";
  group.pics = { ...group.pics, [slot]: pid };
  group.look = slot;
  if (slot === "own") group.own ||= ownCard();
  return old;
}
export function checkPicture(b) {
  if (!b.length || b.length > PICTURE.bytes) throw new HttpError(413, "That picture is too big.");
  if (!(b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff)) throw bad("That picture can't be used. Try another one.");
}
// What the invitation looks like, for anyone who can see it. Only the picture in use is given out.
export const lookOf = (g) => ({ look: g.look || "playful", own: g.look === "own" ? g.own : undefined, pic: (OWN_LOOKS.includes(g.look) && g.pics?.[g.look]) || undefined });
export const EVENT_TYPES = {
  "secret-santa": { draw: true },
  "secret-friend": { draw: true },
  "valentines": { draw: true },
  "white-elephant": { draw: false, order: true },
  "nino-dios": { draw: false, kids: true },
  "santa-letter": { draw: false, kids: true },
  "christmas-family": { draw: false },
  "family": { draw: false },
  "birthday": { draw: false, honoree: true },
  "baby-shower": { draw: false, honoree: true },
  "wedding": { draw: false, honoree: true },
  "new-home": { draw: false, honoree: true },
  "new-years-eve": { draw: false },
  "game-night": { draw: false },
  "get-together": { draw: false },
  "work-event": { draw: false },
  "other": { draw: false },
};
const KINDS = ["gift", "favor", "chore", "experience"];
const MAX_MEMBERS = 150;
const MAX_ITEMS = 1500;
const UPDATE_KINDS = ["news", "dress", "food", "time", "place"];
const MAX_UPDATES = 100;
const MAX_BRING = 200;

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const bad = (m) => new HttpError(400, m);

export const id = (n = 10) => {
  const abc = "abcdefghijkmnpqrstuvwxyz23456789";
  const b = randomBytes(n);
  let s = "";
  for (let i = 0; i < n; i++) s += abc[b[i] % abc.length];
  return s;
};
export const hash = (k) => createHash("sha256").update(String(k)).digest("hex");

const str = (v, max, required = false, label = "text") => {
  const s = typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
  if (required && !s) throw bad(`Please add a ${label}.`);
  return s.slice(0, max);
};
const longStr = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v, max = 1e9) => {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : null;
};
const url = (v) => {
  const s = str(v, 1000);
  if (!s) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
  } catch { return ""; }
};
const date = (v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");

function newMember(name, extra = {}) {
  const key = id(24);
  const m = {
    id: id(8), name: str(name, 40, true, "name"), keyHash: hash(key), joinedAt: Date.now(),
    rsvp: "yes", inDraw: true, honoree: false, kid: false, parentId: null, about: {}, ...extra,
  };
  return { member: m, key };
}

// ---- Who is asking -------------------------------------------------------
export function auth(group, memberId, key) {
  const me = group.members.find((m) => m.id === memberId);
  if (!me || !key || me.keyHash !== hash(key)) throw new HttpError(403, "This link isn't valid for this group.");
  return me;
}
// A parent may act for their kids.
function actor(group, me, asId) {
  if (!asId || asId === me.id) return me;
  const kid = group.members.find((m) => m.id === asId && m.kid && m.parentId === me.id);
  if (!kid && !me.admin) throw new HttpError(403, "You can only manage your own kids' lists.");
  return kid || group.members.find((m) => m.id === asId) || me;
}

// ---- Create & join ------------------------------------------------------
export function createGroup(body) {
  const type = EVENT_TYPES[body.type] ? body.type : "other";
  const { member, key } = newMember(body.organizer, { admin: true });
  const group = {
    v: 1, id: id(10), type, createdAt: Date.now(),
    name: str(body.name, 70, true, "group name"),
    date: date(body.date), budget: num(body.budget, 1e6), currency: str(body.currency, 4) || "$",
    note: longStr(body.note, 600), place: str(body.place, 120), look: LOOKS.includes(body.look) || body.look === "own" ? body.look : "playful",
    ...(body.look === "own" ? { own: ownCard(body.own) } : {}),
    // false = just information: invitation, updates and who brings what, no wish lists or budget.
    gifts: EVENT_TYPES[type].draw || EVENT_TYPES[type].honoree || EVENT_TYPES[type].kids || EVENT_TYPES[type].order ? true : body.gifts !== false,
    members: [member], exclusions: [], draw: null, items: [], questions: [], updates: [], bring: [],
  };
  if (EVENT_TYPES[type].honoree && body.honoree === "me") member.honoree = true;
  return { group, memberId: member.id, key };
}

export function joinGroup(group, body) {
  if (group.members.length >= MAX_MEMBERS) throw bad("This group is full.");
  const name = str(body.name, 40, true, "name");
  if (group.members.some((m) => m.name.toLowerCase() === name.toLowerCase()))
    throw bad("Someone with that name already joined. Add a last name or initial.");
  const { member, key } = newMember(name);
  if (group.draw) member.inDraw = false; // joined after the draw
  group.members.push(member);
  return { memberId: member.id, key };
}

// ---- What each person may see ---------------------------------------------
export function view(group, me) {
  const isAdmin = !!me.admin;
  const myKids = group.members.filter((m) => m.kid && m.parentId === me.id).map((m) => m.id);
  const mine = new Set([me.id, ...myKids]);
  const pairs = group.draw?.pairs || {};
  const giftees = {};
  for (const gid of mine) if (pairs[gid]) giftees[gid] = pairs[gid];

  const items = group.items.map((it) => {
    const own = mine.has(it.ownerId);
    const taken = it.claims.reduce((a, c) => a + c.qty, 0);
    const out = {
      id: it.id, ownerId: it.ownerId, title: it.title, url: it.url, price: it.price, note: it.note,
      kind: it.kind, qty: it.qty, mustHave: it.mustHave, addedBy: it.addedById === it.ownerId ? null : nameOf(group, it.addedById),
      createdAt: it.createdAt,
    };
    // Surprises stay surprises: owners never learn what was bought from their own list.
    if (!own) {
      out.taken = taken;
      out.myClaim = it.claims.filter((c) => c.by === me.id).reduce((a, c) => a + c.qty, 0);
    }
    // Items someone else added as a secret idea for this person are hidden from the owner.
    if (own && it.secret) return null;
    out.secret = !!it.secret;
    return out;
  }).filter(Boolean);

  const questions = group.questions
    .filter((q) => mine.has(q.from) || mine.has(q.to))
    .map((q) => ({
      id: q.id, to: q.to, q: q.q, a: q.a, at: q.at,
      mineAsked: mine.has(q.from), // the asker stays anonymous to the person asked
      asker: mine.has(q.from) ? q.from : null,
    }));

  return {
    me: { id: me.id, name: me.name, admin: isAdmin, kids: myKids },
    group: {
      id: group.id, type: group.type, name: group.name, date: group.date, budget: group.budget,
      currency: group.currency, note: group.note, place: group.place, ...lookOf(group), createdAt: group.createdAt,
      gifts: group.gifts !== false,
      draw: group.draw ? { at: group.draw.at, count: Object.keys(pairs).length } : null,
      exclusions: isAdmin ? group.exclusions : [],
    },
    members: group.members.map((m) => ({
      id: m.id, name: m.name, kid: m.kid, parentId: m.parentId, honoree: m.honoree, admin: !!m.admin,
      rsvp: m.rsvp, inDraw: m.inDraw, about: m.about || {},
    })),
    order: group.order || null,
    giftees, items, questions,
    // Event updates from the organizer (what to wear, food to bring, time changes...), newest first.
    updates: (group.updates || []).slice().reverse().map((u) => ({ id: u.id, kind: u.kind, text: u.text, at: u.at })),
    // Who brings what: not a secret, everyone sees who said "I'll bring it".
    bring: (group.bring || []).map((b) => ({
      id: b.id, title: b.title, qty: b.qty, note: b.note,
      takers: b.claims.map((c) => ({ id: c.by, name: nameOf(group, c.by), qty: c.qty })),
    })),
  };
}
const nameOf = (g, mid) => g.members.find((m) => m.id === mid)?.name || "Someone";

// ---- Changes ------------------------------------------------------------
export function act(group, me, body) {
  const a = body.action;
  const admin = () => { if (!me.admin) throw new HttpError(403, "Only the organizer can do that."); };
  const findItem = () => {
    const it = group.items.find((i) => i.id === body.itemId);
    if (!it) throw new HttpError(404, "That item was removed.");
    return it;
  };
  const myIds = () => new Set([me.id, ...group.members.filter((m) => m.kid && m.parentId === me.id).map((m) => m.id)]);

  switch (a) {
    case "addItem": {
      if (group.items.length >= MAX_ITEMS) throw bad("This group has too many items.");
      const owner = body.ownerId ? group.members.find((m) => m.id === body.ownerId) : me;
      if (!owner) throw bad("Who is this for?");
      const forSomeoneElse = !myIds().has(owner.id);
      const it = {
        id: id(8), ownerId: owner.id, addedById: me.id, createdAt: Date.now(),
        title: str(body.title, 120, true, "gift name"), url: url(body.url), price: num(body.price),
        note: longStr(body.note, 400), kind: KINDS.includes(body.kind) ? body.kind : "gift",
        qty: Math.max(1, Math.min(99, Math.round(num(body.qty) || 1))), mustHave: !!body.mustHave,
        secret: forSomeoneElse, claims: [],
      };
      group.items.push(it);
      return { itemId: it.id };
    }
    case "editItem": {
      const it = findItem();
      if (!myIds().has(it.ownerId) && it.addedById !== me.id && !me.admin) throw new HttpError(403, "You can only edit your own list.");
      if (body.title !== undefined) it.title = str(body.title, 120, true, "gift name");
      if (body.url !== undefined) it.url = url(body.url);
      if (body.price !== undefined) it.price = num(body.price);
      if (body.note !== undefined) it.note = longStr(body.note, 400);
      if (body.kind !== undefined && KINDS.includes(body.kind)) it.kind = body.kind;
      if (body.qty !== undefined) it.qty = Math.max(1, Math.min(99, Math.round(num(body.qty) || 1)));
      if (body.mustHave !== undefined) it.mustHave = !!body.mustHave;
      return {};
    }
    case "deleteItem": {
      const it = findItem();
      if (!myIds().has(it.ownerId) && it.addedById !== me.id && !me.admin) throw new HttpError(403, "You can only remove items from your own list.");
      group.items = group.items.filter((i) => i !== it);
      return {};
    }
    case "claim": {
      const it = findItem();
      if (myIds().has(it.ownerId)) throw bad("That's on your own list. No peeking!");
      const left = it.qty - it.claims.reduce((s, c) => s + c.qty, 0);
      if (left <= 0) throw bad("Someone already got this one.");
      const q = Math.max(1, Math.min(left, Math.round(num(body.qty) || 1)));
      const c = it.claims.find((c) => c.by === me.id);
      if (c) c.qty += q; else it.claims.push({ by: me.id, qty: q, at: Date.now() });
      return {};
    }
    case "unclaim": {
      const it = findItem();
      it.claims = it.claims.filter((c) => c.by !== me.id);
      return {};
    }
    case "rsvp": {
      const who = actor(group, me, body.memberId);
      if (!["yes", "no", "maybe"].includes(body.rsvp)) throw bad("Pick yes, no or maybe.");
      who.rsvp = body.rsvp;
      return {};
    }
    case "about": {
      // Secret Santa questionnaire: favourites, sizes, likes and no-thank-yous.
      const who = actor(group, me, body.memberId);
      const a = body.about && typeof body.about === "object" ? body.about : {};
      const out = {};
      for (const k of ["likes", "dislikes", "colours", "sizes", "stores", "hobbies", "treats"]) out[k] = str(a[k], 200);
      who.about = out;
      return {};
    }
    case "drawOrder": {
      // White elephant / Yankee swap: a fair random turn order for everyone who's coming.
      admin();
      const ids = group.members.filter((m) => m.rsvp !== "no").map((m) => m.id);
      if (ids.length < 2) throw bad("You need at least 2 people.");
      for (let i = ids.length - 1; i > 0; i--) { const j = randomBytes(4).readUInt32BE(0) % (i + 1); [ids[i], ids[j]] = [ids[j], ids[i]]; }
      group.order = { at: Date.now(), ids };
      return {};
    }
    case "rename": {
      const who = actor(group, me, body.memberId);
      const name = str(body.name, 40, true, "name");
      if (group.members.some((m) => m !== who && m.name.toLowerCase() === name.toLowerCase())) throw bad("That name is taken in this group.");
      who.name = name;
      return {};
    }
    case "addKid": {
      if (group.members.length >= MAX_MEMBERS) throw bad("This group is full.");
      const name = str(body.name, 40, true, "name");
      if (group.members.some((m) => m.name.toLowerCase() === name.toLowerCase())) throw bad("That name is taken in this group. Add an initial.");
      const { member, key } = newMember(name, { kid: true, parentId: me.id, inDraw: !group.draw && !!body.inDraw });
      group.members.push(member);
      return { memberId: member.id, key };
    }
    case "addPerson": {
      // The organizer adds an adult (Mom, a coworker...) and sends them their own personal link.
      admin();
      if (group.members.length >= MAX_MEMBERS) throw bad("This group is full.");
      const name = str(body.name, 40, true, "name");
      if (group.members.some((m) => m.name.toLowerCase() === name.toLowerCase())) throw bad("That name is taken in this group. Add a last name or initial.");
      const { member, key } = newMember(name, { inDraw: !group.draw && body.inDraw !== false });
      if (group.draw) member.inDraw = false;
      group.members.push(member);
      return { memberId: member.id, key };
    }
    case "kidLink": {
      // A parent can make a fresh personal link for their kid's own phone or tablet.
      const kid = group.members.find((m) => m.id === body.memberId && m.kid && m.parentId === me.id);
      if (!kid) throw new HttpError(403, "You can only do this for your own kids.");
      const key = id(24);
      kid.keyHash = hash(key);
      return { memberId: kid.id, key };
    }
    case "ask": {
      const to = group.draw?.pairs?.[me.id];
      const asker = body.asId && myIds().has(body.asId) ? body.asId : me.id;
      const target = group.draw?.pairs?.[asker] || to;
      if (!target) throw bad("You can ask once the names are drawn.");
      const q = str(body.q, 300, true, "question");
      group.questions.push({ id: id(8), from: asker, to: target, q, a: "", at: Date.now() });
      if (group.questions.length > 2000) group.questions.shift();
      return {};
    }
    case "answer": {
      const q = group.questions.find((x) => x.id === body.questionId);
      if (!q || !myIds().has(q.to)) throw new HttpError(404, "Question not found.");
      q.a = str(body.a, 300, true, "answer");
      return {};
    }
    // ---- Who brings what ----
    case "addBring": {
      const list = (group.bring ||= []);
      if (list.length >= MAX_BRING) throw bad("This list is full.");
      // The organizer sets the list; guests can add what they offer to bring.
      const b = { id: id(8), addedById: me.id, title: str(body.title, 120, true, "dish or item"), qty: Math.max(1, Math.min(99, Math.round(num(body.qty) || 1))), note: str(body.note, 200), claims: [] };
      if (!me.admin) b.claims.push({ by: me.id, qty: b.qty, at: Date.now() });
      list.push(b);
      return { bringId: b.id };
    }
    case "takeBring": {
      const b = (group.bring || []).find((x) => x.id === body.bringId);
      if (!b) throw new HttpError(404, "That was removed from the list.");
      const left = b.qty - b.claims.reduce((s, c) => s + c.qty, 0);
      if (left <= 0) throw bad("Someone is already bringing that.");
      const c = b.claims.find((c) => c.by === me.id);
      if (c) c.qty += 1; else b.claims.push({ by: me.id, qty: 1, at: Date.now() });
      return {};
    }
    case "untakeBring": {
      const b = (group.bring || []).find((x) => x.id === body.bringId);
      if (b) b.claims = b.claims.filter((c) => c.by !== me.id);
      return {};
    }
    case "deleteBring": {
      const b = (group.bring || []).find((x) => x.id === body.bringId);
      if (!b) return {};
      if (!me.admin && b.addedById !== me.id) throw new HttpError(403, "Only the organizer can remove that.");
      group.bring = group.bring.filter((x) => x !== b);
      return {};
    }
    // ---- Organizer ----
    case "postUpdate": {
      admin();
      const list = (group.updates ||= []);
      const u = { id: id(8), kind: UPDATE_KINDS.includes(body.kind) ? body.kind : "news", text: longStr(body.text, 600), at: Date.now() };
      if (!u.text) throw bad("Please write the update.");
      list.push(u);
      if (list.length > MAX_UPDATES) list.shift();
      return { updateId: u.id };
    }
    case "deleteUpdate": {
      admin();
      group.updates = (group.updates || []).filter((u) => u.id !== body.updateId);
      return {};
    }
    case "editGroup": {
      admin();
      if (body.name !== undefined) group.name = str(body.name, 70, true, "group name");
      if (body.date !== undefined) group.date = date(body.date);
      if (body.budget !== undefined) group.budget = num(body.budget, 1e6);
      if (body.note !== undefined) group.note = longStr(body.note, 600);
      if (body.place !== undefined) group.place = str(body.place, 120);
      if (LOOKS.includes(body.look) || body.look === "own" || (body.look === "upload" && group.pics?.upload)) group.look = body.look;
      if (body.own !== undefined || (group.look === "own" && !group.own)) group.own = ownCard(body.own);
      if (body.dropPic === true && group.pics?.own) delete group.pics.own;
      if (body.currency !== undefined) group.currency = str(body.currency, 4) || "$";
      if (body.gifts !== undefined && !EVENT_TYPES[group.type].draw) group.gifts = !!body.gifts;
      return {};
    }
    case "setMember": {
      admin();
      const m = group.members.find((x) => x.id === body.memberId);
      if (!m) throw new HttpError(404, "Person not found.");
      if (body.inDraw !== undefined) { if (group.draw) throw bad("Undo the draw before changing who's in it."); m.inDraw = !!body.inDraw; }
      if (body.honoree !== undefined) m.honoree = !!body.honoree;
      return {};
    }
    case "newLink": {
      // Lost link: the organizer makes a fresh one; the old link stops working.
      admin();
      const m = group.members.find((x) => x.id === body.memberId);
      if (!m) throw new HttpError(404, "Person not found.");
      const key = id(24);
      m.keyHash = hash(key);
      return { memberId: m.id, key };
    }
    case "removeMember": {
      admin();
      const m = group.members.find((x) => x.id === body.memberId);
      if (!m || m.admin) throw bad("You can't remove the organizer.");
      if (group.draw && group.draw.pairs[m.id]) throw bad("Undo the draw before removing someone who's in it.");
      const gone = new Set([m.id, ...group.members.filter((k) => k.parentId === m.id).map((k) => k.id)]);
      group.members = group.members.filter((x) => !gone.has(x.id));
      group.items = group.items.filter((i) => !gone.has(i.ownerId));
      group.items.forEach((i) => (i.claims = i.claims.filter((c) => !gone.has(c.by))));
      (group.bring || []).forEach((b) => (b.claims = b.claims.filter((c) => !gone.has(c.by))));
      group.exclusions = group.exclusions.filter(([x, y]) => !gone.has(x) && !gone.has(y));
      if (group.order) group.order.ids = group.order.ids.filter((x) => !gone.has(x));
      return {};
    }
    case "setExclusions": {
      admin();
      if (group.draw) throw bad("Undo the draw before changing who can't draw whom.");
      const ids = new Set(group.members.map((m) => m.id));
      const list = Array.isArray(body.exclusions) ? body.exclusions : [];
      group.exclusions = list
        .filter((p) => Array.isArray(p) && p.length === 2 && ids.has(p[0]) && ids.has(p[1]) && p[0] !== p[1])
        .slice(0, 300);
      return {};
    }
    case "draw": {
      admin();
      if (group.draw) throw bad("Names are already drawn.");
      const people = group.members.filter((m) => m.inDraw && m.rsvp !== "no").map((m) => m.id);
      if (people.length < 3) throw bad("You need at least 3 people in the draw.");
      const pairs = drawNames(people, group.exclusions);
      if (!pairs) throw bad("With these rules nobody can be matched. Remove a rule or add people.");
      group.draw = { at: Date.now(), pairs };
      return {};
    }
    case "undoDraw": {
      admin();
      group.draw = null;
      group.questions = [];
      return {};
    }
    default:
      throw bad("Unknown action.");
  }
}

// Secret draw: everyone gives to exactly one person and gets from exactly one, never themselves
// and never someone on their "can't draw" list (exclusions go both ways, e.g. couples).
const fairRandom = () => randomBytes(4).readUInt32BE(0) / 4294967296;
export function drawNames(people, exclusions = [], rand = fairRandom) {
  const no = new Set();
  for (const [a, b] of exclusions) { no.add(a + ">" + b); no.add(b + ">" + a); }
  const ok = (g, r) => g !== r && !no.has(g + ">" + r);
  const shuffle = (arr) => {
    const x = arr.slice();
    for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
    return x;
  };
  // Try a random single loop first (feels nicest: nobody swaps with each other in pairs).
  for (let t = 0; t < 200; t++) {
    const order = shuffle(people);
    if (order.every((g, i) => ok(g, order[(i + 1) % order.length]))) {
      const pairs = {};
      order.forEach((g, i) => (pairs[g] = order[(i + 1) % order.length]));
      return pairs;
    }
  }
  // Otherwise, find any valid matching by backtracking (most constrained giver first).
  const givers = shuffle(people).sort((a, b) => people.filter((r) => ok(a, r)).length - people.filter((r) => ok(b, r)).length);
  const used = new Set();
  const pairs = {};
  let steps = 0;
  const go = (i) => {
    if (i === givers.length) return true;
    if (++steps > 200000) return false;
    for (const r of shuffle(people)) {
      if (used.has(r) || !ok(givers[i], r)) continue;
      used.add(r); pairs[givers[i]] = r;
      if (go(i + 1)) return true;
      used.delete(r); delete pairs[givers[i]];
    }
    return false;
  };
  return go(0) ? pairs : null;
}
