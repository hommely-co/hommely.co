// Together, Anywhere: node scripts/homfetti-together-test.mjs   (add FILMS=1 to also make real videos with ffmpeg)
process.env.HOMFETTI_MEMORY = "1";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import * as T from "../netlify/lib/homfetti-together.mjs";
import * as S from "../netlify/lib/homfetti-together-store.mjs";
import { readBack } from "../netlify/lib/homfetti-translate.mjs";
import { change } from "../netlify/lib/homfetti-letter-store.mjs";
const { default: api } = await import("../netlify/functions/homfetti-together.mjs"), { default: books } = await import("../netlify/functions/homfetti-books.mjs");
let ip = 1; const ctx = () => ({ ip: String(ip), geo: { country: { code: "CA" } } }), s = S.vault("-preview"), URL1 = "http://l/api/homfetti-together";
const call = async (f, b) => { const r = await f(new Request(URL1, { method: "POST", body: JSON.stringify(b) }), ctx()); return { st: r.status, ...(await r.json()) }; }, post = (b) => call(api, b);
const put = async (id, file, key, bytes) => (await api(new Request(`${URL1}?id=${id}&file=${file}`, { method: "PUT", headers: { "x-tg-key": key }, body: bytes }), ctx())).status;
const get = (id, file, t, h = {}, n = "") => api(new Request(`${URL1}?id=${id}&file=${file}&t=${t}${n}`, { headers: h }), ctx());
const JPG = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3]), base = { kind: "film", to: "Rosa", from: "The whole family", occasion: "birthday", lang: "en", theme: "post", tune: "road" };
const make = async (more = {}) => { ip++; const c = await post({ op: "create", ...base, ...more }); assert.equal(c.st, 200, c.error); const m = await post({ op: "manage", ...c }); return { id: c.id, owner: c.owner, invite: m.it.invite, key: m.it.key }; };
const add = async (g, by, more = {}, as = {}) => { ip++; const a = await post({ op: "add", id: g.id, ...(as.owner ? as : { invite: g.invite }), by, text: "Hello from " + by, agree: true, ...more }); assert.equal(a.st, 200, a.error); if (more.photo) assert.equal(await put(g.id, a.piece + "-photo", a.secret, JPG), 200); const d = await post({ op: "done", id: g.id, piece: a.piece, secret: a.secret }); assert.equal(d.st, 200, d.error); return a; };
const yes = (g, piece, more = { see: "yes" }) => post({ op: "touch", id: g.id, owner: g.owner, piece, ...more });

// Making one, and who can do what
assert.equal((await post({ op: "create", ...base, kind: "chronicle" })).st, 400, "a child's chronicle needs a guardian"); await make({ kind: "chronicle", guardian: true });
let g = await make(); assert.equal((await post({ op: "add", id: g.id, invite: g.invite, by: "Luis", text: "hi" })).st, 400, "no consent, no message");
assert.equal((await post({ op: "manage", id: g.id, owner: g.invite })).st, 404); assert.equal((await post({ op: "open", id: g.id, key: g.key })).st, 404, "nothing to see before it's sent"); assert.equal((await post({ op: "add", id: g.id, invite: g.key, by: "x", text: "x", agree: true })).st, 404);
const a1 = await add(g, "Grandma", { place: "Medellín", tongue: "es", photo: true }), a2 = await add(g, "Luis", { place: "Toronto" });
let m = await post({ op: "manage", ...g }); assert.equal(m.it.pieces.length, 2); assert.ok(m.it.pieces.every((p) => p.see === "new"), "the organizer approves first"); assert.ok(!JSON.stringify(m).includes(a1.secret));
const inv = await post({ op: "invited", id: g.id, invite: g.invite }); assert.equal(inv.it.count, 2); assert.equal(inv.it.pieces, undefined, "guests don't see each other's messages");
assert.equal((await post({ op: "send", ...g })).st, 400, "nothing approved"); await yes(g, a1.piece);
assert.equal((await post({ op: "send", ...g })).st, 200); let o = await post({ op: "open", id: g.id, key: g.key }); assert.deepEqual(o.it.pieces.map((p) => p.by), ["Grandma"], "only what was approved"); assert.equal(o.it.pieces[0].see, undefined); assert.ok(!JSON.stringify(o).includes(g.invite));
assert.equal((await get(g.id, a1.piece + "-photo", o.t)).status, 200); assert.equal((await get(g.id, a2.piece + "-photo", o.t)).status, 404); assert.equal((await get(g.id, a1.piece + "-photo", "all" + o.t.slice(3))).status, 404, "a ticket can't be changed"); assert.equal((await get(g.id, a1.piece + "-photo", "")).status, 404);
assert.equal((await post({ op: "add", id: g.id, invite: g.invite, by: "Late", text: "x", agree: true })).st, 400); assert.equal((await yes(g, a2.piece)).st, 400, "sent is sent"); assert.equal((await post({ op: "react", id: g.id, key: g.key, kind: "hug" })).st, 200);
// Taking it back works after sharing too, and the file is gone
assert.equal((await post({ op: "undo", id: g.id, piece: a1.piece, secret: a2.secret })).st, 404); assert.equal((await post({ op: "undo", id: g.id, piece: a1.piece, secret: a1.secret })).st, 200); assert.equal((await S.files(s, g.id, a1.piece)).length, 0); assert.equal((await get(g.id, a1.piece + "-photo", o.t)).status, 404);

// New links make the old ones stop, each on its own
g = await make({ kind: "memories" }); const p1 = await add(g, "Ana", { when: "1978", photo: true }); await yes(g, p1.piece); await post({ op: "send", ...g }); o = await post({ op: "open", id: g.id, key: g.key });
let r = await post({ op: "relink", ...g, which: "key" }); assert.notEqual(r.it.key, g.key); assert.equal(r.it.invite, g.invite); assert.equal((await post({ op: "open", id: g.id, key: g.key })).st, 404); assert.equal((await get(g.id, p1.piece + "-photo", o.t)).status, 404, "old tickets stop too"); g.key = r.it.key;
const p2 = await add(g, "Tom", { when: "1965-07" }); await yes(g, p2.piece); assert.equal((await post({ op: "open", id: g.id, key: g.key })).it.pieces.length, 2, "a family collection keeps growing"); r = await post({ op: "relink", ...g, which: "invite" }); assert.equal((await post({ op: "invited", id: g.id, invite: g.invite })).st, 404);

// A capsule: sealed until its moment, changeable until then
g = await make({ kind: "capsule" }); const c1 = await add(g, "Dad"); await yes(g, c1.piece); assert.equal((await post({ op: "send", ...g })).st, 400, "needs a day"); const at = Date.now() + 40 * 864e5;
assert.equal((await post({ op: "edit", ...g, ...base, openAt: Date.now() + 900 * 864e5 })).st, 400); assert.equal((await post({ op: "edit", ...g, ...base, openAt: at, zone: "America/Bogota" })).st, 200); assert.equal((await post({ op: "send", ...g })).st, 200);
o = await post({ op: "open", id: g.id, key: g.key }); assert.equal(o.it.locked, true); assert.equal(o.it.pieces, undefined); assert.equal(o.t, ""); assert.equal((await post({ op: "opened", id: g.id, key: g.key })).st, 400);
const early = S.ticket(await S.load(s, g.id), "see"); assert.equal((await get(g.id, c1.piece + "-photo", early)).status, 404);
assert.equal((await post({ op: "reopen", ...g })).st, 200); assert.equal((await post({ op: "open", id: g.id, key: g.key })).it.locked, true, "still a countdown while it's being changed"); const c2 = await add(g, "Mom"); await yes(g, c2.piece); assert.equal((await post({ op: "send", ...g })).st, 200);
await change(s, "b/" + g.id, null, (b) => { b.openAt = Date.now() - 1000; }); o = await post({ op: "open", id: g.id, key: g.key }); assert.equal(o.it.pieces.length, 2); assert.equal((await post({ op: "reopen", ...g })).st, 400, "too late to change");

// Plans: more than the free three needs one, and only a confirmed payment unlocks it
g = await make(); for (let i = 0; i < 4; i++) await yes(g, (await add(g, "P" + i)).piece); m = await post({ op: "manage", ...g }); assert.equal(m.it.covered, false); assert.equal(m.it.choices[0], "voices"); assert.equal((await post({ op: "send", ...g })).st, 402);
r = await post({ op: "checkout", ...g, plan: "voices" }); assert.equal(r.st, 200, r.error); const oid = r.url.split("/").pop(); assert.equal((await post({ op: "confirm", ...g, order: oid })).order.status, "pending"); assert.equal((await post({ op: "send", ...g })).st, 402);
r = await call(books, { op: "practicePay", order: oid }); assert.equal(r.st, 200, r.error); r = await post({ op: "confirm", ...g, order: oid }); assert.equal(r.order.status, "paid"); assert.equal(r.it.plan, "voices"); assert.equal((await post({ op: "send", ...g })).st, 200);
assert.equal((await post({ op: "checkout", ...(await make()), owner: g.owner, plan: "film" })).st, 404);
r = await call(books, { op: "boss", key: "preview", what: "refund", order: oid }); assert.equal(r.st, 200, r.error); assert.equal((await post({ op: "open", id: g.id, key: g.key })).st, 402, "paused after a refund");
r = await call(books, { op: "boss", key: "preview" }); assert.ok(r.tg.prices.prices.cad.film); assert.ok(r.tg.cost.pieces >= 4);

// Files are checked for what they are
g = await make(); ip++; let v = await post({ op: "add", id: g.id, invite: g.invite, by: "Eve", agree: true, video: { size: 5e6, type: "video/mp4" } }); assert.equal(await put(g.id, v.piece + "-u0", v.secret, new TextEncoder().encode("#EXTM3U\nfile:///etc/passwd")), 400, "no playlists"); assert.equal(await put(g.id, v.piece + "-u9", v.secret, JPG), 400); assert.equal((await post({ op: "done", id: g.id, piece: v.piece, secret: v.secret })).st, 400, "not finished"); assert.equal((await post({ op: "add", id: g.id, invite: g.invite, by: "Eve", agree: true, video: { size: 5e8 } })).st, 413); assert.equal(await put(g.id, "art-" + "a".repeat(20), g.owner, JPG), 400, "its name is its content");
assert.deepEqual(readBack('ok {"abc":{"en":{"text":"Hi","ask":"x"},"xx":{}}}', [{ id: "abc", text: "Hola" }], ["en", "es"]), { abc: { en: { title: "", text: "Hi", sub: "", ask: "" } } });

// Jobs: one copy at a time, and another goes on when it dies
const b = await S.load(s, g.id); await S.newJob(s, b, "film"); const j1 = await S.claim(s, b.id, "film", "A"); assert.equal(j1.state, "run"); assert.equal(await S.claim(s, b.id, "film", "B"), null); assert.equal((await S.idle(s, b)).length, 0);
const later = Date.now() + S.LEASE + 1; assert.equal((await S.claim(s, b.id, "film", "B", later)).me, "B"); await assert.rejects(S.beat(s, b.id, "film", "A"), /lost/); await S.endJob(s, b.id, "film", "B", "done"); assert.equal((await s.list({ prefix: "q/" + b.id })).blobs.length, 0);
await post({ op: "delete", ...g }); assert.equal((await s.list({ prefix: "tm/" + g.id })).blobs.length, 0); assert.equal((await post({ op: "manage", ...g })).st, 404);
console.log("homfetti: together, anywhere ok");

if (process.env.FILMS) {
  const { work, look } = await import("../netlify/lib/homfetti-film.mjs"), dir = mkdtempSync("/tmp/tgt-"), ff = (a) => execFileSync("node_modules/ffmpeg-static/ffmpeg", ["-y", "-v", "error", ...a]), C = T.MAX.chunk;
  ff(["-f", "lavfi", "-i", "testsrc2=s=720x1280:r=30:d=6", "-f", "lavfi", "-i", "sine=440:d=6", "-c:v", "libx264", "-c:a", "aac", "-metadata", "location=+43.65-079.38/", dir + "/a.mp4"]);
  ff(["-f", "lavfi", "-i", "testsrc=s=640x480:r=25:d=5", "-f", "lavfi", "-i", "sine=300:d=5", "-c:v", "libvpx", "-b:v", "1M", "-c:a", "libopus", dir + "/b.webm"]); ff(["-f", "lavfi", "-i", "sine=500:d=4", "-c:a", "libopus", dir + "/v.webm"]);
  ff(["-f", "lavfi", "-i", "color=orange:s=1280x720", "-frames:v", "1", dir + "/bg.jpg"]); ff(["-f", "lavfi", "-i", "color=black@0:s=1280x1440,format=rgba", "-frames:v", "1", dir + "/bits.png"]); ff(["-f", "lavfi", "-i", "color=white@0.3:s=1280x720,format=rgba", "-frames:v", "1", dir + "/art.png"]); ff(["-f", "lavfi", "-i", "sine=200:d=3", dir + "/t.wav"]);
  g = await make(); const send = async (by, file, voice) => { ip++; const buf = readFileSync(dir + "/" + file), a = await post({ op: "add", id: g.id, owner: g.owner, by, agree: true, ...(voice ? { voice: true } : { video: { size: buf.length } }) }); assert.equal(a.st, 200, a.error); if (voice) assert.equal(await put(g.id, a.piece + "-rawv", a.secret, buf), 200); else for (let n = 0; n * C < buf.length; n++) assert.equal(await put(g.id, `${a.piece}-u${n}`, a.secret, buf.subarray(n * C, (n + 1) * C)), 200); const d = await post({ op: "done", id: g.id, piece: a.piece, secret: a.secret }); assert.equal(d.work.length, 1); assert.equal(await work(s, g.id, a.piece, "me"), "done"); return a; };
  await change(s, "b/" + g.id, null, (x) => { x.orders.t = { plan: "film", amount: 0, currency: "cad" }; });
  const x1 = await send("Tall", "a.mp4"), x2 = await send("Wide", "b.webm"), x3 = await send("Voice", "v.webm", true); m = await post({ op: "manage", ...g }); assert.ok(m.it.pieces.every((p) => p.prep === "done" && p.secs > 3 && p.size > 1000), JSON.stringify(m.it.pieces)); assert.deepEqual([m.it.pieces[0].wide, m.it.pieces[0].high], [720, 1280]);
  assert.equal((await S.files(s, g.id, x1.piece + "-u")).length, 0, "the original is gone"); const clip = Buffer.from(await (await get(g.id, x1.piece + "-clip", m.t)).arrayBuffer()); assert.ok(!clip.includes("+43.65")); writeFileSync(dir + "/clip.mp4", clip); assert.ok((await look(dir + "/clip.mp4", "mov")).video);
  assert.equal((await yes(g, x1.piece, { cut: [1, 4] })).st, 200); const art = {}; for (const [k, f] of [["bg", "bg.jpg"], ["bits", "bits.png"], ["open", "art.png"], ["end", "art.png"], ["crew", "art.png"]]) { const buf = readFileSync(dir + "/" + f); art[k] = T.sha(buf); assert.equal(await put(g.id, "art-" + art[k], g.owner, buf), 200); }
  const wav = readFileSync(dir + "/t.wav"); process.env.X = ""; art.tune = T.sha(wav); await s.set(`tm/${g.id}/art-${art.tune}`, wav.buffer.slice(wav.byteOffset, wav.byteOffset + wav.length));
  const film = { op: "film", ...g, art, pieces: [{ id: x1.piece, art: art.open, box: [100, 60, 338, 600] }, { id: x2.piece, art: art.open, box: [200, 60, 800, 600] }, { id: x3.piece, art: art.open }] }; r = await post(film); assert.equal(r.st, 200, r.error);
  let t0 = Date.now(); assert.equal(await work(s, g.id, "film", "me"), "done"); console.log("film made in", Date.now() - t0, "ms"); m = await post({ op: "manage", ...g }); assert.equal(m.it.film.state, "done"); assert.ok(Math.abs(m.it.film.secs - (6 + 3 + 5 + 5.4 + 5)) < 2, "length " + m.it.film.secs); assert.equal(m.it.stale, false);
  let whole = []; for (let at = 0; at < m.it.film.size;) { const q = await get(g.id, "film", m.t, { range: `bytes=${at}-` }); assert.equal(q.status, 206); const z = Buffer.from(await q.arrayBuffer()); whole.push(z); at += z.length; } writeFileSync("/tmp/together-film.mp4", Buffer.concat(whole)); assert.ok((await look("/tmp/together-film.mp4", "mov")).audio);
  // A small change: only that part is made again
  await yes(g, x2.piece, { cut: [0, 2] }); assert.equal((await post({ op: "manage", ...g })).it.stale, true); await post(film); t0 = Date.now(); assert.equal(await work(s, g.id, "film", "me"), "done"); console.log("changed film in", Date.now() - t0, "ms");
  // Someone takes their message back: the film with it goes
  await post({ op: "undo", id: g.id, piece: x3.piece, secret: x3.secret }); m = await post({ op: "manage", ...g }); assert.equal(m.it.film, null); assert.equal((await S.files(s, g.id, "film-")).length, 0); assert.equal((await get(g.id, "film", m.t)).status, 404);
  console.log("homfetti: films ok");
}
