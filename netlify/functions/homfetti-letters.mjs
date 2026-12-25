// Homfetti letters API, /api/homfetti-letters
//   POST { op: start | seal | open | opened | react | status | delete }   PUT one photo or video piece   GET one back
// Netlify Blobs store "homfetti-letters": "lt/<id>" the letter, "lm/<id>/<part>" its media, "x/<day>/<id>" when to clean up.
import { HttpError, hash } from "../lib/homfetti-core.mjs";
import * as L from "../lib/homfetti-letters.mjs";
import * as V from "../lib/homfetti-voice.mjs";
import { letterStore, names, wipe } from "../lib/homfetti-letter-store.mjs";

export const config = { path: "/api/homfetti-letters" };

const HEAD = { "cache-control": "no-store", "x-robots-tag": "noindex", "x-content-type-options": "nosniff" };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...HEAD, "content-type": "application/json; charset=utf-8" } });

const read = async (s, id) => (L.isId(id) ? (await s.getWithMetadata("lt/" + id, { type: "json" }))?.data || null : null);
async function change(s, key, make, fn) {
  for (let i = 0; i < 6; i++) {
    const r = await s.getWithMetadata(key, { type: "json" });
    if (!r && !make) throw new HttpError(404, "We couldn't find that letter.");
    const d = r?.data || make(), out = await fn(d);
    if ((await s.setJSON(key, d, r ? { onlyIfMatch: r.etag } : { onlyIfNew: true })).modified) return out;
    await new Promise((ok) => setTimeout(ok, 30 + Math.random() * 90));
  }
  throw new HttpError(409, "Please try again.");
}
const count = (s, key, max) => change(s, key, () => ({ n: 0 }), (c) => { if (++c.n > max) throw new HttpError(429, "That's a lot of letters for one day. Please try again tomorrow."); });

// The secret words, with few tries, so nobody can guess their way to someone's voice.
async function unlock(s, code, ip) {
  if (!V.ready()) throw new HttpError(503, "This voice isn't ready yet.");
  if (V.codeOk(code)) return;
  const d = L.day(Date.now());
  await change(s, `n/${d}/code/${hash("code:" + d + ip).slice(0, 24)}`, () => ({ n: 0 }), (c) => { if (++c.n > 8) throw new HttpError(429, "Too many tries. Please try again tomorrow."); });
  throw new HttpError(403, "Those aren't the right secret words.");
}

async function post(s, body, ip) {
  switch (body.op) {
    case "start": {
      const now = Date.now(), d = L.day(now);
      await count(s, `n/${d}/ip/${hash("letters:" + d + ip).slice(0, 24)}`, L.LIMIT.perIpDay);
      await count(s, `n/${d}/all`, L.LIMIT.allDay);
      const { letter, key, owner } = L.newLetter(now);
      await s.setJSON("lt/" + letter.id, letter, { onlyIfNew: true });
      await s.setJSON(`x/${L.day(letter.exp + 864e5)}/${letter.id}`, 1);
      return { id: letter.id, key, owner };
    }
    case "voiceInfo": return { ready: V.ready(), name: V.ready() ? V.voiceName() : "", natural: V.natural() };
    case "voiceUnlock": { await unlock(s, body.code, ip); return { ok: true, name: V.voiceName() }; }
    case "speak": {
      // One line at a time. With id and owner it goes into the letter; without them it comes back to listen to first.
      const mine = body.as === "me", now = Date.now(), month = L.day(now).slice(0, 7);
      if (mine) await unlock(s, body.code, ip);
      else if (!V.natural() || !V.crew(body.as)) throw new HttpError(503, "This voice isn't ready yet.");
      let l = null;
      if (body.id) { l = await read(s, body.id); L.canOwn(l, body.owner); }
      await count(s, `n/${L.day(now)}/say/${body.id && L.isId(body.id) ? body.id : hash("say:" + L.day(now) + ip).slice(0, 24)}`, body.id ? 130 : 300);
      const text = V.cleanText(body.text), voice = mine ? await V.voiceId() : V.crewKey(body.as, body.lang), key = "tv/" + hash(voice + "|" + text);
      let mp3 = await s.get(key, { type: "arrayBuffer" });
      if (!mp3) {
        await change(s, (mine ? "nv/" : "nv/google/") + month, () => ({ n: 0 }), (c) => { if (c.n + text.length > (mine ? V.monthly() : V.monthlyGoogle())) throw new HttpError(429, "The voice has reached this month's limit."); c.n += text.length; });
        mp3 = mine ? await V.read(text, voice) : await V.readCrew(text, body.as, body.lang);
        await s.set(key, mp3); await s.setJSON(`y/${L.day(now + 3 * 864e5)}/${key.slice(3)}`, 1);
      }
      if (!body.id) return new Response(mp3, { headers: { ...HEAD, "content-type": "application/octet-stream" } });
      if (l.state !== "draft" || !Number.isInteger(body.n) || body.n < 0 || body.n > 98) throw new HttpError(400, "That part can't be added.");
      await s.set(`lm/${body.id}/a${body.n}`, mp3);
      return { ok: true };
    }
    case "seal": {
      L.canOwn(await read(s, body.id), body.owner);
      const have = await names(s, body.id);
      const exp = await change(s, "lt/" + body.id, null, (l) => L.seal(l, body, have).exp);
      await s.setJSON(`x/${L.day(exp + 864e5)}/${body.id}`, 1);
      return { ok: true, exp };
    }
    case "open": { const l = await read(s, body.id); L.canOpen(l, body.key); return { letter: L.letterView(l) }; }
    case "opened": {
      const l = await read(s, body.id); L.canOpen(l, body.key);
      if (!l.opened) await change(s, "lt/" + body.id, null, (x) => { x.opened ||= Date.now(); });
      return { ok: true };
    }
    case "react": {
      if (!L.REACTIONS.includes(body.kind)) throw new HttpError(400, "Pick one.");
      L.canOpen(await read(s, body.id), body.key);
      await change(s, "lt/" + body.id, null, (x) => { x.reaction = body.kind; x.opened ||= Date.now(); });
      return { ok: true };
    }
    case "status": {
      const out = {};
      for (const q of (Array.isArray(body.letters) ? body.letters : []).slice(0, 40)) {
        const l = await read(s, q?.id);
        if (L.isId(q?.id)) out[q.id] = l && l.oh === hash(q.owner) && l.exp > Date.now() ? { opened: l.opened, reaction: l.reaction || null } : { gone: true };
      }
      return { letters: out };
    }
    case "delete": { L.canOwn(await read(s, body.id), body.owner); await wipe(s, body.id); return { ok: true }; }
    default: throw new HttpError(400, "Unknown request.");
  }
}

export default async (req, context) => {
  const s = letterStore();
  try {
    if (req.method === "POST") {
      const t = await req.text();
      if (t.length > 60000) throw new HttpError(413, "That's too much text.");
      let body; try { body = JSON.parse(t || "{}"); } catch { throw new HttpError(400, "Bad request."); }
      const out = await post(s, body, context?.ip || "local");
      return out instanceof Response ? out : json(200, out);
    }
    const u = new URL(req.url), lid = u.searchParams.get("id"), part = u.searchParams.get("part"), secret = req.headers.get("x-letter-key") || "";
    const l = await read(s, lid);
    if (req.method === "PUT") {
      L.canOwn(l, secret);
      if (l.state !== "draft") throw new HttpError(400, "This letter is already sealed.");
      if (Number(req.headers.get("content-length") || 0) > L.LIMIT.partBytes) throw new HttpError(413, "That file is too big.");
      const buf = await req.arrayBuffer();
      L.checkPart(part, buf);
      await s.set(`lm/${lid}/${part}`, buf);
      return json(200, { ok: true });
    }
    if (req.method === "GET") {
      L.canOpen(l, secret);
      const buf = L.READABLE.test(part || "") ? await s.get(`lm/${lid}/${part}`, { type: "arrayBuffer" }) : null;
      if (!buf) throw new HttpError(404, "That piece of the letter is missing.");
      // Never as an image or video page: only the letter screen puts the pieces together.
      return new Response(buf, { headers: { ...HEAD, "content-type": "application/octet-stream" } });
    }
    return json(405, { error: "Not allowed." });
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: e.message });
    console.error("homfetti-letters", e);
    return json(500, { error: "Something went wrong on our side. Please try again." });
  }
};
