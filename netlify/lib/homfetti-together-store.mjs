// Where Together, Anywhere is kept (Netlify Blobs store "homfetti-together", another one for previews) and the list of video jobs.
//   "b/<id>" the thing itself     "tm/<id>/<file>" its files     "x/<day>/<id>" when to clean up     "m/<day>" totals of the day
//   "j/<id>/<job>" a video job: one recording to prepare, or "film"      "q/<id>/<job>" jobs still to do, for the sweeper
import { hash } from "./homfetti-core.mjs";
import * as T from "./homfetti-together.mjs";
import { letterStore, change } from "./homfetti-letter-store.mjs";
import { day } from "./homfetti-letters.mjs";

// Anything that isn't clearly a preview counts as the public site, the strict one.
export const sideOf = (context) => ((process.env.HOMFETTI_MEMORY ? process.env.HOMFETTI_CONTEXT || "dev" : context?.deploy?.context || "production") === "production" ? "" : "-preview");
export const vault = (side) => letterStore("homfetti-together" + side);
const json = async (s, k) => (await s.getWithMetadata(k, { type: "json" }))?.data || null;
export const load = async (s, id) => (T.isId(id) ? json(s, "b/" + id) : null);
export const alter = (s, id, fn) => change(s, "b/" + id, null, fn);
export const due = (s, b) => s.setJSON(`x/${day(b.exp + 864e5)}/${b.id}`, 1);
export async function tally(s, what) { try { await change(s, "m/" + day(Date.now()), () => ({}), (c) => { for (const [k, n] of Object.entries(what)) c[k] = Math.round(((c[k] || 0) + n) * 1000) / 1000; }); } catch { /* a missed count is fine */ } }
export const files = async (s, id, start = "") => (await s.list({ prefix: `tm/${id}/${start}` })).blobs.map((x) => x.key.slice(id.length + 4));
export const drop = async (s, id, names) => { for (let i = 0; i < names.length; i += 20) await Promise.all(names.slice(i, i + 20).map((n) => s.delete(`tm/${id}/${n}`))); };
export async function wipe(s, id) { await drop(s, id, await files(s, id)); for (const p of [`j/${id}/`, `q/${id}/`]) for (const { key } of (await s.list({ prefix: p })).blobs) await s.delete(key); await s.delete("b/" + id); }

// A file bigger than one piece is kept as <name>~0, <name>~1...
export const PIECE = 2.4e6;
export async function putBig(s, id, name, buf) { let n = 0; for (let at = 0; at < buf.length; at += PIECE) { const part = buf.subarray(at, at + PIECE); await s.set(`tm/${id}/${name}~${n++}`, part.buffer.slice(part.byteOffset, part.byteOffset + part.length)); } return n; }

// ---- Jobs. A job belongs to whoever holds its lease; if that copy dies, the lease runs out and another one goes on from there. ----
export const LEASE = 4 * 6e4, TRIES = 4;
export const jobSig = (b, name) => hash(`job|${b.ms}|${name}`).slice(0, 24);
export async function newJob(s, b, name, more = {}) {
  await s.setJSON(`j/${b.id}/${name}`, { state: "wait", tries: 0, lease: 0, at: Date.now(), step: 0, ...more }); await s.setJSON(`q/${b.id}/${name}`, 1);
}
export const jobOf = (s, id, name) => json(s, `j/${id}/${name}`);
export async function claim(s, id, name, me, now = Date.now()) {
  if (!(await jobOf(s, id, name))) return null;
  return change(s, `j/${id}/${name}`, null, (j) => {
    if (j.state !== "wait" && j.state !== "run") return null;
    if (j.state === "run" && j.lease > now) return null;
    if (j.tries >= TRIES) { j.state = "bad"; j.why ||= "gave up"; return j; }
    Object.assign(j, { state: "run", lease: now + LEASE, me, tries: j.tries + 1 }); return j;
  });
}
// Says "still here". Throws when another copy took over or the film was asked for again, so an old copy never writes over a new one.
export const beat = (s, id, name, me, more = {}) => change(s, `j/${id}/${name}`, null, (j) => { if (j.me !== me || j.state !== "run") throw Object.assign(new Error("lost the job"), { lost: true }); Object.assign(j, { lease: Date.now() + LEASE }, more); return j; });
export async function endJob(s, id, name, me, state, more = {}) { const j = await beat(s, id, name, me, { ...more, state, lease: 0 }); if (state !== "wait") await s.delete(`q/${id}/${name}`); return j; }
// Jobs nobody is working on, with what's needed to start them again.
export async function idle(s, b) {
  const out = [];
  for (const { key } of (await s.list({ prefix: `q/${b.id}/` })).blobs) {
    const name = key.split("/")[2], j = await jobOf(s, b.id, name);
    if (j && ((j.state === "wait" && Date.now() - j.at > -1) || (j.state === "run" && j.lease < Date.now()))) out.push({ id: b.id, job: name, sig: jobSig(b, name) });
  }
  return out;
}

// ---- A short-lived ticket to see files, so the real secrets are never in an address. "all": the organizer. "see": what's approved. ----
const HOURS = 6 * 36e5;
export const ticket = (b, who, now = Date.now()) => { const end = Math.ceil(now / HOURS + 1) * HOURS; return `${who}.${end}.${hash(`see|${b.ms}|${who}|${end}|${b.kv}`).slice(0, 32)}`; };
export function ticketFor(b, v, now = Date.now()) { const [who, end, sig] = String(v || "").split("."); return b && (who === "all" || who === "see") && Number(end) > now && sig === hash(`see|${b.ms}|${who}|${end}|${b.kv}`).slice(0, 32) ? who : ""; }

// ---- What it costs to run, for the owner page. Netlify's published rates: 10 credits for a gigabyte-hour, 20 for a gigabyte sent, and 500 credits for US$5. ----
const RATE = { hour: Number(process.env.HOMFETTI_CREDITS_HOUR) || 10, sent: Number(process.env.HOMFETTI_CREDITS_GB) || 20, usd: Number(process.env.HOMFETTI_CREDIT_USD) || 0.01 };
export async function costs(side, days = 30) {
  const s = vault(side ?? "-preview"), t = {}, from = day(Date.now() - days * 864e5);
  for (const { key } of (await s.list({ prefix: "m/" })).blobs) if (key.slice(2) >= from) for (const [k, n] of Object.entries((await json(s, key)) || {})) t[k] = (t[k] || 0) + n;
  const credits = ((t.seconds || 0) / 3600) * RATE.hour + ((t.out || 0) / 1000) * RATE.sent;
  return { created: 0, pieces: 0, sent: 0, opens: 0, films: 0, filmed: 0, seconds: 0, up: 0, out: 0, stored: 0, translations: 0, ...t, credits: Math.round(credits * 10) / 10, usd: Math.round(credits * RATE.usd * 100) / 100 };
}
