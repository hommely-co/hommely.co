// Homfetti letters: what a letter is and what's allowed in it (no storage code here, so it can be tested on its own).
// A letter has two secrets: "key" is in the link and opens it, "owner" stays with the sender and can check or delete it.
import { HttpError, id, hash } from "./homfetti-core.mjs";

export const TEMPLATES = ["card", "classic", "voice", "video", "reel", "album", "chronicle"];
export const COLORS = ["rose", "night", "sunny", "lilac", "ivory", "navy", "black", "sage", "kraft", "airmail", "garden", "holly"];
export const SCENES = ["winter", "garden", "birthday", "beach", "stars", "fireworks"];
export const TUNES = ["ride", "hommely", "bus", "bunny", "hop", "saints", "susanna", "happy", "party", "birthday", "mozart", "elise", "canon", "winter", "garden", "none"]; // music the sender picks for a card, reel or album
export const SPOTS = ["house", "apartment", "town", "backyard", "farm", "sea", "kitchen", "park", "night", "snow", "party"];
export const READERS = ["quiet", "pip", "own", "flit", "spark", "woman", "man", "story", "me"];
export const LANGS = ["en", "es", "fr"];
export const REACTIONS = ["love", "laugh", "tears", "hug"];
export const LIMIT = { photos: 12, videoParts: 16, photoBytes: 1.6e6, partBytes: 2.6e6, pages: 12, text: 3000, days: 90, draftDays: 1, perIpDay: 15, allDay: 250 };
const bad = (m) => new HttpError(400, m);
const line = (v, n) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, n) : "");
const long = (v, n) => (typeof v === "string" ? v.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, n) : "");
export const day = (t) => new Date(t).toISOString().slice(0, 10);

export function newLetter(now = Date.now()) {
  const key = id(20), owner = id(24);
  return { letter: { v: 1, id: id(10), kh: hash(key), oh: hash(owner), state: "draft", at: now, exp: now + LIMIT.draftDays * 864e5, opened: null }, key, owner };
}
export const isId = (v) => typeof v === "string" && /^[a-z0-9]{10}$/.test(v);
const gone = () => new HttpError(404, "We couldn't find that letter. It may have been deleted, or the link is missing a piece.");
export function canOpen(l, key, now = Date.now()) { if (!l || l.state !== "sealed" || l.exp < now || l.kh !== hash(key)) throw gone(); }
export function canOwn(l, owner) { if (!l || l.oh !== hash(owner)) throw gone(); }

// Media names: p0..p11 photos, v0..v15 pieces of one video or voice letter, and the sender's own voice:
// h0 the hello, r0 reading the letter, s0..s11 reading each page.
export const PART = /^([pvhrs])(\d{1,2})$/;
// a0..a98: lines read by the owner's cloned voice. Only the server makes these (see homfetti-voice.mjs).
export const READABLE = /^[pvhrsa]\d{1,2}$/;
export function checkPart(name, bytes) {
  const m = PART.exec(name || ""), n = m && Number(m[2]), b = new Uint8Array(bytes);
  if (!m || n >= { p: LIMIT.photos, v: LIMIT.videoParts, h: 1, r: 1, s: LIMIT.pages }[m[1]]) throw bad("That file can't be added.");
  if (!b.length || b.length > (m[1] === "p" ? LIMIT.photoBytes : LIMIT.partBytes)) throw new HttpError(413, "That file is too big.");
  if (m[1] === "p" && !(b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff)) throw bad("That photo can't be used. Try another one.");
  if (name === "v0" || "hrs".includes(m[1])) {
    const tag = String.fromCharCode(...b.slice(4, 8)), webm = b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3;
    if (!webm && !["ftyp", "moov", "wide", "mdat", "free"].includes(tag)) throw bad(m[1] === "v" ? "That video can't be used. Try another one." : "That recording can't be used. Please record it again.");
  }
}

// have: names of the media already uploaded.
export function seal(l, body, have, now = Date.now()) {
  if (l.state === "sealed") return l;
  const has = new Set(have), t = body.template;
  if (!TEMPLATES.includes(t)) throw bad("Pick a letter template.");
  const to = line(body.to, 40), from = line(body.from, 40);
  if (!to) throw bad("Who is the letter for? Add their name.");
  if (!from) throw bad("Add your name, so they know who wrote it.");
  const message = long(body.message, LIMIT.text), needed = new Set();
  const photo = (n) => { if (!Number.isInteger(n)) return null; if (!has.has("p" + n)) throw bad("A photo didn't finish uploading. Please try again."); needed.add("p" + n); return n; };
  const voice = (name, want) => { if (!want) return false; if (!has.has(name)) throw bad("A recording didn't finish uploading. Please try again."); return true; };
  const pages = (Array.isArray(body.pages) ? body.pages : []).slice(0, LIMIT.pages)
    .map((p) => ({ title: line(p?.title, 80), when: line(p?.when, 40), place: line(p?.place, 60), spot: SPOTS.includes(p?.spot) ? p.spot : "", text: long(p?.text, 700), photo: photo(p?.photo), say: Number.isInteger(p?.say) && voice("s" + p.say, true) ? p.say : null }))
    .filter((p) => p.title || p.text || p.photo !== null || p.say !== null);
  let video = null;
  if (t === "video" || t === "voice") {
    const parts = Number(body.video?.parts);
    if (!Number.isInteger(parts) || parts < 1 || parts > LIMIT.videoParts) throw bad(t === "voice" ? "Record your voice first." : "Add a video first.");
    for (let i = 0; i < parts; i++) if (!has.has("v" + i)) throw bad("The recording didn't finish uploading. Please try again.");
    video = { parts, type: (t === "voice" ? /^audio\/(mp4|webm)$/ : /^video\/(mp4|quicktime|webm)$/).test(body.video.type) ? body.video.type : (t === "voice" ? "audio" : "video") + "/mp4" };
  }
  const rec = { hello: voice("h0", body.rec?.hello), read: voice("r0", body.rec?.read), type: body.rec?.type === "audio/webm" ? "audio/webm" : "audio/mp4" };
  if (t === "classic" && !message && !rec.read) throw bad("Write something in your letter first.");
  if ((t === "album" || t === "reel") && !pages.some((p) => p.photo !== null)) throw bad("Add at least one photo.");
  if (t === "chronicle" && !pages.length) throw bad("Write at least one chapter.");
  Object.assign(l, {
    state: "sealed", easy: body.easy === true && t !== "card", template: t, lang: LANGS.includes(body.lang) ? body.lang : "en", color: COLORS.includes(body.color) ? body.color : "rose",
    to, from, message, rec, reader: READERS.includes(body.reader) ? body.reader : "quiet", said: (Array.isArray(body.said) ? body.said : []).slice(0, 99).map((q, n) => (has.has("a" + n) ? long(q, 800) : "")), scene: t === "card" ? (SCENES.includes(body.scene) ? body.scene : "winter") : "", greeting: t === "card" ? line(body.greeting, 60) : "", tune: ["card", "reel", "album"].includes(t) && TUNES.includes(body.tune) ? body.tune : "", book: t === "chronicle" ? line(body.book, 60) : "", pages: ["reel", "album", "chronicle"].includes(t) ? pages : [], video, at: now, exp: now + LIMIT.days * 864e5,
  });
  return l;
}
export function letterView(l) {
  const { id, easy, template, lang, color, to, from, message, rec, reader, said, scene, tune, greeting, book, pages, video, at, exp } = l;
  return { id, easy: !!easy, template, lang, color, to, from, message, rec: rec || {}, reader: reader || "quiet", said: said || [], scene, tune: tune || "", greeting, book: book || "", pages, video, at, exp };
}
