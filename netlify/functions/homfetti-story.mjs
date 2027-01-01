// "Story time" voice, /api/homfetti-story: POST { op: "speak", lang, text } to listen, or with { id, owner, n } to put it in a letter.
// Long lines take a while: it works for about 15 seconds, keeps what's ready, and answers { more: true } so the page asks again
// (Netlify cuts any answer that takes 30). { op: "wake" } gets the voice ready before it's needed.
// { op: "voices", lang } says which narrators there are; who: "man" picks the second one.
import { HttpError, hash } from "../lib/homfetti-core.mjs";
import * as L from "../lib/homfetti-letters.mjs";
import * as S from "../lib/homfetti-story.mjs";
import { cleanText, monthly, monthlyGoogle, warm } from "../lib/homfetti-voice.mjs";
import { letterStore, read, change, count } from "../lib/homfetti-letter-store.mjs";
export const config = { path: "/api/homfetti-story" };
const HEAD = { "cache-control": "no-store", "x-robots-tag": "noindex", "x-content-type-options": "nosniff" };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...HEAD, "content-type": "application/json; charset=utf-8" } });
const HALF = Number(process.env.HOMFETTI_STORY_MS) || 15000; // one sentence can add 10 seconds more
// Work that isn't finished in time goes on, and the next request picks it up.
const making = new Map(), LATE = Symbol("late");
function within(work, t0) {
  let clock; const late = new Promise((ok) => { clock = setTimeout(ok, Math.max(0, HALF - (Date.now() - t0)), LATE); });
  return Promise.race([work, late]).finally(() => clearTimeout(clock));
}
async function wake(s, ip) {
  if (!S.storyOn()) return json(200, { ok: true });
  const t0 = Date.now(); await count(s, `n/${L.day(t0)}/tell/${hash("wake:" + L.day(t0) + ip).slice(0, 24)}`, 200);
  return (await within(S.ready(), t0)) === LATE ? json(202, { more: true }) : json(200, { ok: true });
}

async function speak(s, body, ip) {
  if (!S.storyOn()) throw new HttpError(503, "The story voice is resting. Choose another voice.");
  const t0 = Date.now(), d = L.day(t0), end = L.day(t0 + 3 * 864e5);
  let l = null;
  if (body.id) { l = await read(s, body.id); L.canOwn(l, body.owner); if (l.state !== "draft" || !Number.isInteger(body.n) || body.n < 0 || body.n > 98) throw new HttpError(400, "That part can't be added."); }
  await count(s, `n/${d}/tell/${body.id ? body.id : hash("tell:" + d + ip).slice(0, 24)}`, body.id ? 260 : 1000);
  cleanText(body.text);
  const text = body.text.split(/\n+/).map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n"), calm = body.calm === true, key = S.storyKey(body.lang, body.who) + (calm ? "|calm|" : "|"), h = hash(key + text);
  let out = await s.get("tv/" + h, { type: "arrayBuffer" });
  if (!out) {
    const parts = S.breaths(text), done = [];
    if (!parts.length) throw new HttpError(400, "That part can't be read aloud.");
    for (const p of parts) {
      const k = hash(key + (p.tone || "") + "|" + p.text) + "-b"; // a sentence heard once is ready for the next listener, too
      let b = await s.get("tv/" + k, { type: "arrayBuffer" });
      if (!b) {
        if (done.fresh && Date.now() - t0 > HALF) return json(202, { more: true });
        let job = making.get(k);
        if (!job) {
          await change(s, (S.narrator() ? "nv/narrator/" : warm() ? "nv/google/" : "nv/story/") + d.slice(0, 7), () => ({ n: 0 }), (c) => { if (c.n + p.text.length > (S.narrator() ? monthly() : warm() ? monthlyGoogle() : S.storyMonthly())) throw new HttpError(429, "The story voice has read all it can this month. Choose My own voice, or Music and words."); c.n += p.text.length; });
          job = S.tell(p.text, body.lang, body.who, p.tone, calm).then(async (pcm) => { await s.set("tv/" + k, pcm.buffer); await s.setJSON(`y/${end}/${k}`, 1); return pcm.buffer; }).finally(() => making.delete(k));
          job.catch(() => {}); making.set(k, job);
        }
        b = await within(job, t0); if (b === LATE) return json(202, { more: true });
        done.fresh = true;
      }
      done.push({ pcm: new Int16Array(b), pause: p.pause });
    }
    out = await S.mp3(done);
    await s.set("tv/" + h, out); await s.setJSON(`y/${end}/${h}`, 1);
  }
  if (!l) return new Response(out, { headers: { ...HEAD, "content-type": "application/octet-stream" } });
  await s.set(`lm/${body.id}/a${body.n}`, out);
  return json(200, { ok: true });
}
export default async (req, context) => {
  if (req.method !== "POST") return json(405, { error: "Use POST." });
  try {
    const text = await req.text(); if (text.length > 8000) throw new HttpError(413, "That's too much text.");
    let body; try { body = JSON.parse(text); } catch { throw new HttpError(400, "Bad request."); }
    if (body?.op === "wake") return await wake(letterStore(), context?.ip || "");
    if (body?.op === "voices") return json(200, { voices: S.voices(body.lang) });
    if (body?.op !== "speak") throw new HttpError(400, "Bad request.");
    return await speak(letterStore(), body, context?.ip || "");
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: e.message });
    console.error("homfetti-story", e);
    return json(500, { error: "The story voice couldn't finish. Try again, or choose another voice." });
  }
};
