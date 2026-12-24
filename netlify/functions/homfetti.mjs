// Homfetti API: POST /api/homfetti with JSON { op, ... }.
// Groups are stored in Netlify Blobs (store "homfetti"), one JSON document per group.
import { getStore } from "@netlify/blobs";
import { createGroup, joinGroup, auth, view, act, HttpError } from "../lib/homfetti-core.mjs";
import { newPlay, due, tick, playAct, playView, inkKey, newInk, inkAct, inkView } from "../lib/homfetti-games.mjs";

export const config = { path: "/api/homfetti" };

const memory = new Map();
let etagN = 0;
// Local testing (HOMFETTI_MEMORY=1) keeps groups in memory instead of Netlify Blobs.
function store() {
  if (process.env.HOMFETTI_MEMORY) {
    return {
      async getWithMetadata(k) { const v = memory.get(k); return v ? { data: JSON.parse(v.s), etag: v.e } : null; },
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

export default async (req) => {
  if (req.method !== "POST") return json(405, { error: "Use POST." });
  let body;
  try {
    const text = await req.text();
    if (text.length > 20000) return json(413, { error: "That's too much text." });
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
          group: { id: g.id, type: g.type, name: g.name, date: g.date, budget: g.budget, currency: g.currency, note: g.note, place: g.place, drawn: !!g.draw, gifts: g.gifts !== false },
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
        const { group, out } = await update(s, body.groupId, (g) => act(g, auth(g, body.memberId, body.key), body));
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
      default:
        return json(400, { error: "Unknown request." });
    }
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: e.message });
    console.error("homfetti", e);
    return json(500, { error: "Something went wrong on our side. Please try again." });
  }
};
