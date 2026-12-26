// The story quiz, /api/homfetti-write: POST { from, to, relation, age, say, memory, place, people, tone, lang, photos: [captions] } -> { book, pages, last }
import { HttpError, hash } from "../lib/homfetti-core.mjs";
import { day } from "../lib/homfetti-letters.mjs";
import * as W from "../lib/homfetti-writer.mjs";
import { letterStore, change, count } from "../lib/homfetti-letter-store.mjs";
export const config = { path: "/api/homfetti-write" };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
export default async (req, context) => {
  if (req.method !== "POST") return json(405, { error: "Use POST." });
  try {
    const text = await req.text(); if (text.length > 9000) throw new HttpError(413, "That's too much text.");
    let body; try { body = JSON.parse(text); } catch { throw new HttpError(400, "Bad request."); }
    const q = W.cleanQuiz(body);
    if (!W.writerOn()) throw new HttpError(503, "The story writer isn't ready yet.");
    const s = letterStore(), d = day(Date.now());
    await count(s, `n/${d}/write/${hash("write:" + d + (context?.ip || "")).slice(0, 24)}`, 12);
    let n = 0; await change(s, "nv/write/" + d.slice(0, 7), () => ({ n: 0 }), (c) => { if (c.n >= W.MONTH) throw new HttpError(429, "The story writer has written all it can this month."); n = ++c.n; });
    return json(200, await W.writeStory(q, n <= W.FINE_MONTH));
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: e.message });
    console.error("homfetti-write", e); return json(500, { error: "Something went wrong on our side. Please try again." });
  }
};
