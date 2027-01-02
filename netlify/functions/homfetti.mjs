// Homfetti API: POST /api/homfetti with JSON { op, ... }.
//   PUT ?g=<group>&as=own|upload   the organizer's own invitation picture   GET ?g=<group>&pic=<id>   show it
// Groups are stored in Netlify Blobs (store "homfetti"), one JSON document per group; pictures are "i/<group>/<id>".
import { getStore } from "@netlify/blobs";
import { createGroup, joinGroup, auth, view, act, HttpError, id, lookOf, setPicture, checkPicture, PICTURE } from "../lib/homfetti-core.mjs";
import { newPlay, due, tick, playAct, playView, inkKey, newInk, inkAct, inkView } from "../lib/homfetti-games.mjs";
import * as acc from "../lib/homfetti-account.mjs";
import { birdOn, birdDay, birdSend, birdCheck } from "../lib/homfetti-bird.mjs";

export const config = { path: "/api/homfetti" };

const memory = (globalThis.__homfettiMemory ||= new Map()); // shared with Passport when testing locally
let etagN = 0;
// Local testing (HOMFETTI_MEMORY=1) keeps groups in memory instead of Netlify Blobs.
function store() {
  if (process.env.HOMFETTI_MEMORY) {
    return {
      async getWithMetadata(k) { const v = memory.get(k); return v ? { data: JSON.parse(v.s), etag: v.e } : null; },
      async get(k) { return memory.get(k)?.b || null; },
      async set(k, b) { memory.set(k, { b }); },
      async delete(k) { memory.delete(k); },
      async setJSON(k, data, o = {}) {
        const cur = memory.get(k);
        if (o.onlyIfNew && cur) return { modified: false };
        if (o.onlyIfMatch && (!cur || cur.e !== o.onlyIfMatch)) return { modified: false };
        const e = String(++etagN); memory.set(k, { s: JSON.stringify(data), e }); return { modified: true, etag: e };
      },
    };
  }
  return getStore({ name: "homfetti", consistency: "strong" });
}

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" },
  });

async function load(s, gid) {
  if (typeof gid !== "string" || !/^[a-z0-9]{6,16}$/.test(gid)) throw new HttpError(404, "We couldn't find that group.");
  const r = await s.getWithMetadata("g/" + gid, { type: "json" });
  if (!r || !r.data) throw new HttpError(404, "We couldn't find that group. Check the link.");
  return r;
}

// Read, change, write back only if nobody else wrote in between (retry a few times).
async function update(s, gid, fn) {
  for (let i = 0; i < 6; i++) {
    const { data, etag } = await load(s, gid);
    const out = fn(data);
    const w = await s.setJSON("g/" + gid, data, { onlyIfMatch: etag });
    if (w.modified) return { group: data, out };
    await new Promise((r) => setTimeout(r, 40 + Math.random() * 120));
  }
  throw new HttpError(409, "Lots of people are updating at once. Please try again.");
}

// ---- Family games: "p/<group>" is the game, "k/<group>" is the drawing on the board ----
async function loadPlay(s, gid) {
  const r = await s.getWithMetadata("p/" + gid, { type: "json" });
  return r && r.data ? { d: r.data, etag: r.etag } : { d: newPlay(), etag: null };
}
// Many phones answer at the same second, so retry patiently. fn returns nothing when there's nothing to save.
async function changePlay(s, gid, fn) {
  for (let i = 0; i < 12; i++) {
    const { d, etag } = await loadPlay(s, gid);
    const before = d.rev;
    const out = fn(d);
    if (d.rev === before) return { d, out };
    const w = await s.setJSON("p/" + gid, d, etag ? { onlyIfMatch: etag } : { onlyIfNew: true });
    if (w.modified) return { d, out };
    await new Promise((r) => setTimeout(r, 30 + Math.random() * 90 * (i + 1)));
  }
  throw new HttpError(409, "Everyone answered at once! Please tap again.");
}
async function withInk(s, gid, d, me, have, out) {
  const g = d.game;
  if (!g || g.kind !== "draw" || !["draw", "reveal"].includes(g.phase)) return out;
  const r = await s.getWithMetadata("k/" + gid, { type: "json" });
  const key = inkKey(g);
  out.ink = inkView(r?.data?.key === key ? r.data : newInk(key), have);
  return out;
}

// ---- Optional sign-in: "x/pepper", "l/<id>" codes, "a/<id>" accounts, "n/..." counters ----
async function change(s, key, make, fn) {
  for (let i = 0; i < 8; i++) {
    const r = await s.getWithMetadata(key, { type: "json" });
    const d = r?.data || make();
    const out = fn(d);
    const w = await s.setJSON(key, d, r ? { onlyIfMatch: r.etag } : { onlyIfNew: true });
    if (w.modified) return { d, out };
    await new Promise((ok) => setTimeout(ok, 30 + Math.random() * 90));
  }
  throw new HttpError(409, "Please try again.");
}
async function pepper(s) {
  const r = await s.getWithMetadata("x/pepper", { type: "json" });
  if (r?.data) return r.data;
  await s.setJSON("x/pepper", acc.newPepper(), { onlyIfNew: true });
  return (await s.getWithMetadata("x/pepper", { type: "json" })).data;
}
// Forgive spaces, line breaks or quotes picked up while copying the key, and the name with an S that is in Netlify.
const mailKey = () => (process.env.RESEND_API_KEY || process.env.RESEND_API_KEYS || "").replace(/[\s"']/g, "");
const canEmail = () => !!(birdOn() || mailKey() || process.env.HOMFETTI_MEMORY);
async function sendCode(email, code, app, lang) {
  if (birdOn()) return birdSend(email); // Bird makes its own code; ours is never used
  if (process.env.HOMFETTI_MEMORY) { console.log("code for", email, code); return; }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: "Bearer " + mailKey(), "content-type": "application/json", "user-agent": "homfetti/1.0" },
    // Until HOMFETTI_FROM is set to an address on a verified domain, Resend only delivers to the owner's own email.
    body: JSON.stringify({ from: acc.codeFrom(app), to: [email], ...acc.codeEmail(code, app, lang) }),
  });
  if (!r.ok) {
    const why = (await r.text()).slice(0, 300);
    console.error("homfetti email", r.status, why);
    if (r.status === 401 || /api key/i.test(why)) throw new HttpError(503, "The email key isn't working yet. (For the site owner: copy a new Resend key into Netlify, code " + r.status + ".)"); if (r.status === 403 && !process.env.HOMFETTI_FROM) throw new HttpError(503, "Sign-in isn't open to everyone yet. You can still join and play without it."); 
    throw new HttpError(502, "We couldn't send the email. Please try again later. (Code " + r.status + ")");
  }
}
const isAcct = (v) => { if (typeof v !== "string" || !/^[a-f0-9]{64}$/.test(v)) throw new HttpError(401, "Please sign in again."); return "a/" + v; };
async function account(s, body, ip) {
  if (body.op === "signinInfo") return { ready: canEmail(), from: birdOn() ? "Bird Verify" : "" };
  if (body.op === "signinStart") {
    if (!canEmail()) throw new HttpError(503, "Sign-in isn't ready yet.");
    const email = acc.cleanEmail(body.email), key = await pepper(s), now = new Date().toISOString();
    await change(s, "n/ip/" + now.slice(0, 13) + "/" + acc.accountId("ip:" + ip, key).slice(0, 24), () => ({}), (c) => acc.count(c, acc.LIMITS.perIpHour, "Too many tries. Please wait an hour."));
    const { out: code } = await change(s, "l/" + acc.accountId(email, key), acc.newLogin, (l) => acc.makeCode(l));
    await change(s, "n/day/" + now.slice(0, 10), () => ({}), (c) => acc.count(c, birdOn() ? birdDay() : acc.LIMITS.allDay, "Sign-in is very busy today. Please try again tomorrow."));
    const app = body.app === "passport" ? "passport" : "homfetti", lang = body.lang === "es" ? "es" : "en";
    try { await sendCode(email, code, app, lang); }
    catch (e) { await change(s, "l/" + acc.accountId(email, key), acc.newLogin, (l) => { l.sent.pop(); l.hash = ""; }); throw e; }
    return { sent: true };
  }
  if (body.op === "signinCheck") {
    const aid = acc.accountId(acc.cleanEmail(body.email), await pepper(s));
    const l = await s.getWithMetadata("l/" + aid, { type: "json" });
    if (!l?.data) throw new HttpError(400, "Ask for a new code first.");
    let { out } = await change(s, "l/" + aid, acc.newLogin, (x) => birdOn() ? acc.useTry(x) : acc.checkCode(x, body.code));
    if (birdOn() && out === "try") {
      out = await birdCheck(acc.cleanEmail(body.email), body.code);
      if (out === "ok") await change(s, "l/" + aid, acc.newLogin, (x) => { x.hash = ""; });
    }
    if (out === "wrong") throw new HttpError(400, "That code isn't right. Check the newest email.");
    if (out !== "ok") throw new HttpError(400, "That code no longer works. Ask for a new one.");
    const { d, out: token } = await change(s, "a/" + aid, acc.newAccount, (a) => { acc.merge(a, body); acc.mergeLetters(a, body); acc.mergeBooks(a, body); acc.mergeHomes(a, body); acc.mergeFamilies(a, body); return acc.openSession(a); });
    return { acct: aid, token, groups: d.groups, letters: d.letters, books: d.books, homes: d.homes, families: d.families };
  }
  // Save link: an account with no email. keyStart makes one; keyOpen opens it on another phone or browser.
  const mergeAll = (a) => { acc.merge(a, body); acc.mergeLetters(a, body); acc.mergeBooks(a, body); acc.mergeHomes(a, body); acc.mergeFamilies(a, body); };
  const giveBack = (aid, d, token, extra) => ({ acct: aid, token, groups: d.groups, letters: d.letters, books: d.books, homes: d.homes, families: d.families, ...extra });
  if (body.op === "keyStart" || body.op === "keyOpen") {
    const pk = await pepper(s), hour = new Date().toISOString().slice(0, 13);
    await change(s, "n/key/" + hour + "/" + acc.accountId("ip:" + ip, pk).slice(0, 24), () => ({}), (c) => acc.count(c, body.op === "keyStart" ? 10 : 30, "Too many tries. Please wait an hour."));
    if (body.op === "keyStart") {
      const sk = acc.newSaveKey();
      const { d, out: token } = await change(s, "a/" + sk.acct, acc.newAccount, (a) => { a.keyHash = acc.saveKeyHash(sk.key); a.byLink = true; mergeAll(a); return acc.openSession(a); });
      return giveBack(sk.acct, d, token, { key: sk.key });
    }
    const k = isAcct(body.acct), got = await s.getWithMetadata(k, { type: "json" });
    if (!acc.saveKeyFits(got?.data, body.key)) throw new HttpError(400, "This save link doesn't work. Check that you copied all of it.");
    const { d, out: token } = await change(s, k, acc.newAccount, (a) => { if (!acc.saveKeyFits(a, body.key)) throw new HttpError(400, "This save link doesn't work."); mergeAll(a); return acc.openSession(a); });
    return giveBack(body.acct, d, token);
  }
  const key = isAcct(body.acct);
  const cur = await s.getWithMetadata(key, { type: "json" });
  acc.checkSession(cur?.data, body.token);
  if (body.op === "keyMake") { // a new save link for this account; the old one stops working
    const sk = acc.newSaveKey(); await change(s, key, acc.newAccount, (a) => { acc.checkSession(a, body.token); a.keyHash = acc.saveKeyHash(sk.key); });
    return { key: sk.key };
  }
  if (body.op === "signout") { await change(s, key, acc.newAccount, (a) => acc.closeSession(a, body.token)); return { ok: true }; }
  // "sync": save only when something changed
  const all = (x) => JSON.stringify([x.groups, x.gone, x.letters, x.lettersGone, x.books, x.booksGone, x.homes, x.homesGone, x.families, x.familiesGone]), before = all(cur.data);
  acc.merge(cur.data, body); acc.mergeLetters(cur.data, body); acc.mergeBooks(cur.data, body); acc.mergeHomes(cur.data, body); acc.mergeFamilies(cur.data, body);
  if (all(cur.data) === before) return { groups: cur.data.groups, letters: cur.data.letters, books: cur.data.books, homes: cur.data.homes, families: cur.data.families };
  const { d } = await change(s, key, acc.newAccount, (a) => { acc.checkSession(a, body.token); acc.merge(a, body); acc.mergeLetters(a, body); acc.mergeBooks(a, body); acc.mergeHomes(a, body); acc.mergeFamilies(a, body); });
  return { groups: d.groups, letters: d.letters, books: d.books, homes: d.homes, families: d.families };
}

// The organizer's own invitation picture. Anyone with the event's link can see the one in use, like the rest of the invitation.
async function picture(req, context) {
  const q = new URL(req.url).searchParams, s = store(), gid = q.get("g");
  try {
    if (req.method === "GET") {
      const { data: g } = await load(s, gid), pid = q.get("pic");
      const b = pid && Object.values(g.pics || {}).includes(pid) ? await s.get(`i/${gid}/${pid}`, { type: "arrayBuffer" }) : null;
      if (!b) throw new HttpError(404, "We couldn't find that picture.");
      return new Response(b, { headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=86400", "x-robots-tag": "noindex", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
    }
    const [mid, key] = (req.headers.get("x-hf-member") || "").split("."), as = q.get("as");
    const { data: g } = await load(s, gid);
    setPicture(g, auth(g, mid, key), as, "check"); // may this person add one? (nothing is saved here)
    if (Number(req.headers.get("content-length")) > PICTURE.bytes) throw new HttpError(413, "That picture is too big.");
    const b = new Uint8Array(await req.arrayBuffer());
    checkPicture(b);
    const ip = acc.accountId("ip:" + (context?.ip || "local"), await pepper(s)).slice(0, 24);
    await change(s, "n/pic/" + new Date().toISOString().slice(0, 10) + "/" + ip, () => ({}), (c) => acc.count(c, PICTURE.perIpDay, "That's a lot of pictures for one day. Please try again tomorrow."));
    const pid = id(16);
    await s.set(`i/${gid}/${pid}`, b.buffer);
    let r;
    try { r = await update(s, gid, (x) => setPicture(x, auth(x, mid, key), as, pid)); }
    catch (e) { await s.delete(`i/${gid}/${pid}`); throw e; }
    if (r.out) await s.delete(`i/${gid}/${r.out}`);
    return json(200, { view: view(r.group, r.group.members.find((m) => m.id === mid)) });
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: e.message });
    console.error("homfetti picture", e);
    return json(500, { error: "Something went wrong on our side. Please try again." });
  }
}

export default async (req, context) => {
  if (req.method === "PUT" || (req.method === "GET" && new URL(req.url).searchParams.has("pic"))) return picture(req, context);
  if (req.method !== "POST") return json(405, { error: "Use POST." });
  let body;
  try {
    const text = await req.text();
    if (text.length > 80000 || (text.length > 20000 && !/"op":"(sync|signinCheck|keyStart|keyOpen)"/.test(text))) return json(413, { error: "That's too much text." });
    body = JSON.parse(text || "{}");
  } catch { return json(400, { error: "Bad request." }); }

  const s = store();
  try {
    switch (body.op) {
      case "create": {
        const { group, memberId, key } = createGroup(body);
        const w = await s.setJSON("g/" + group.id, group, { onlyIfNew: true });
        if (!w.modified) throw new HttpError(409, "Please try again.");
        return json(200, { groupId: group.id, memberId, key, view: view(group, group.members[0]) });
      }
      case "peek": {
        // What someone sees on the invitation before joining: no names of who drew whom, no lists.
        const { data: g } = await load(s, body.groupId);
        return json(200, {
          group: { id: g.id, type: g.type, name: g.name, date: g.date, budget: g.budget, currency: g.currency, note: g.note, place: g.place, ...lookOf(g), drawn: !!g.draw, gifts: g.gifts !== false },
          organizer: g.members.find((m) => m.admin)?.name || "",
          count: g.members.length,
        });
      }
      case "join": {
        const { group, out } = await update(s, body.groupId, (g) => joinGroup(g, body));
        const me = group.members.find((m) => m.id === out.memberId);
        return json(200, { ...out, view: view(group, me) });
      }
      case "view": {
        const { data: g } = await load(s, body.groupId);
        return json(200, { view: view(g, auth(g, body.memberId, body.key)) });
      }
      case "act": {
        let gone = "";
        const { group, out } = await update(s, body.groupId, (g) => { const had = g.pics?.own, r = act(g, auth(g, body.memberId, body.key), body); gone = had && !g.pics?.own ? had : ""; return r; });
        if (gone) await s.delete(`i/${group.id}/${gone}`);
        const me = group.members.find((m) => m.id === body.memberId);
        return json(200, { ...out, view: view(group, me) });
      }
      case "play": {
        const { data: g } = await load(s, body.groupId);
        const me = auth(g, body.memberId, body.key);
        let { d } = await loadPlay(s, g.id);
        if (due(d)) ({ d } = await changePlay(s, g.id, (x) => { tick(x); }));
        return json(200, await withInk(s, g.id, d, me, body.ink, playView(d, g, me)));
      }
      case "playAct": {
        const { data: g } = await load(s, body.groupId);
        const me = auth(g, body.memberId, body.key);
        const { d, out } = await changePlay(s, g.id, (x) => playAct(x, g, me, body));
        return json(200, await withInk(s, g.id, d, me, body.ink, { ...playView(d, g, me), result: out }));
      }
      case "ink": {
        // Only the person drawing writes here, one request at a time.
        const { data: g } = await load(s, body.groupId);
        const me = auth(g, body.memberId, body.key);
        const { d } = await loadPlay(s, g.id);
        const p = d.game;
        if (!p || p.phase !== "draw" || p.cur.drawer !== me.id || p.turn !== body.turn) return json(200, { ok: false });
        const r = await s.getWithMetadata("k/" + g.id, { type: "json" });
        const ink = r?.data?.key === inkKey(p) ? r.data : newInk(inkKey(p));
        await s.setJSON("k/" + g.id, inkAct(ink, body));
        return json(200, { ok: true });
      }
      case "signinInfo": case "signinStart": case "signinCheck": case "sync": case "signout": case "keyStart": case "keyOpen": case "keyMake":
        return json(200, await account(s, body, context?.ip || "local"));
      default:
        return json(400, { error: "Unknown request." });
    }
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: e.message });
    console.error("homfetti", e);
    return json(500, { error: "Something went wrong on our side. Please try again." });
  }
};
