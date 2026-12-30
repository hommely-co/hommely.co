// Memory Lane: node scripts/homfetti-memory-test.mjs
process.env.HOMFETTI_MEMORY = "1";
import assert from "node:assert/strict";
import * as acc from "../netlify/lib/homfetti-account.mjs";
import * as M from "../netlify/lib/homfetti-memory.mjs";
import { memoryStore } from "../netlify/lib/homfetti-memory-store.mjs";
import { letterStore } from "../netlify/lib/homfetti-letter-store.mjs";
const { default: api } = await import("../netlify/functions/homfetti-memory.mjs"), { default: books } = await import("../netlify/functions/homfetti-books.mjs"), { default: clean } = await import("../netlify/functions/homfetti-memory-clean.mjs"), { default: letters } = await import("../netlify/functions/homfetti-letters.mjs");
let ip = 1; const ctx = () => ({ ip: String(ip), geo: { country: { code: "CA" } } });
const call = (fn) => async (b) => { const r = await fn(new Request("http://l/api", { method: "POST", body: JSON.stringify(b) }), ctx()); return { st: r.status, ...(await r.json()) }; };
const post = call(api), pay = call(books), ok = async (b) => { const r = await post(b); assert.equal(r.st, 200, b.op + ": " + r.error); return r; };
const get = async (w, q) => api(new Request("http://l/x?" + new URLSearchParams({ id: w.id, ...q }), { headers: { "x-memory-key": w.visit ? `v.${w.visit}.${w.key}` : `${w.member}.${w.key}` } }), ctx());
const JPG = [0xff, 0xd8, 0xff, 1, 2, 3], WEBM = [0x1a, 0x45, 0xdf, 0xa3, 9, 9], voice = { parts: 1, type: "audio/webm", secs: 9 };
const put = async (w, m, part, bytes) => (await api(new Request("http://l/x?" + new URLSearchParams({ id: w.id, m, part }), { method: "PUT", headers: { "x-memory-key": `${w.member}.${w.key}` }, body: new Uint8Array(bytes) }), ctx())).status;
const add = async (w, b) => { const a = await ok({ op: "add", ...w, agreed: true, ...b }); for (let i = 0; i < (b.photos || 0); i++) assert.equal(await put(w, a.memory, "p" + i, [...JPG, i]), 200); if (b.voice) assert.equal(await put(w, a.memory, "v0", WEBM), 200); return { id: a.memory, ...(await ok({ op: "done", ...w, memory: a.memory })) }; };
const joined = async (w, role, name) => { ip++; const v = (await ok({ op: "invite", ...w, role })).family.invites.at(-1), j = await ok({ op: "join", id: w.id, invite: v.id, key: v.key, name, agreed: true, zone: "America/Bogota" }); return { id: w.id, member: j.member, key: j.key }; };
const see = async (w, m) => (await ok({ op: "view", ...w })).family.memories.find((x) => x.id === m);

// 1. An organizer creates a family space
assert.equal((await post({ op: "create", name: "The Ruiz family", me: "Ana" })).st, 400, "consent first");
const c = await ok({ op: "create", name: "The Ruiz family", me: "Ana", agreed: true, lang: "en", zone: "America/Toronto" }), ana = { id: c.id, member: c.member, key: c.key };
assert.match((await post({ op: "view", ...ana, key: "x".repeat(28), ui: "es" })).error, /No lo encontramos/); assert.equal((await post({ op: "view", id: "nope" })).st, 404);
const who = {}; for (const n of ["Rosa", "Leo", "Marta"]) who[n] = (await ok({ op: "person", ...ana, name: n })).person;
// 2. and uploads a childhood photo
const baby = (await add(ana, { kind: "photo", photos: 1, people: [who.Rosa], title: "Rosa in the garden", text: "She loved that blanket.", when: { y: 1962, about: true } })).id;
let m = await see(ana, baby); assert.equal(m.state, "shared"); assert.deepEqual(m.when, { y: 1962, m: null, d: null, about: true, decade: false });
// 3. A relative adds a voice, which waits for a yes
const leo = await joined(ana, "family", "Leo"), rec = (await add(leo, { kind: "voice", voice, voiceOf: who.Leo, title: "Leo says hello" })).id;
assert.equal((await see(leo, rec)).state, "asked"); assert.deepEqual((await see(ana, rec)).waits, [""]);
const eva = await joined(ana, "viewer", "Eva"); assert.equal(await see(eva, rec), undefined, "not before the yes"); assert.equal((await get(eva, { m: rec, part: "v0" })).status, 404);
assert.equal((await post({ op: "approve", ...leo, memory: rec })).st, 403); await ok({ op: "approve", ...ana, memory: rec }); assert.equal((await see(eva, rec)).state, "shared");
assert.equal((await post({ op: "add", ...eva, agreed: true, text: "hi" })).st, 403, "viewers only look");
// 4. The game. The answer has to be something the family wrote.
assert.equal((await post({ op: "game", ...ana, type: "baby", rounds: [{ m: baby, answer: who.Leo, options: [who.Rosa] }] })).st, 400); assert.equal((await post({ op: "game", ...ana, type: "baby", rounds: [{ m: baby, answer: who.Rosa, options: [] }] })).st, 400);
const game = (await ok({ op: "game", ...ana, type: "baby", rounds: [{ m: baby, answer: who.Rosa, options: [who.Leo, who.Marta], voice: rec }] })).game;
// 5-7. Someone joins by link, guesses, and sees and hears the reveal
let v = await ok({ op: "view", ...eva }); m = v.family.memories.find((x) => x.id === baby); assert.equal(m.hush, true); assert.equal(m.title + m.text + m.people.length, "0", "the album doesn't spoil the game");
assert.ok(!/answer|garden|blanket/.test(JSON.stringify(v.family.games)) && v.family.games[0].rounds[0].options.length === 3); assert.equal(v.orders, undefined); assert.deepEqual(v.family.visits.concat(v.family.invites), []);
assert.equal((await get(eva, { game, round: 0, part: "p0" })).status, 200); assert.equal((await post({ op: "guess", ...eva, game, round: 0, pick: "zzzzzz" })).st, 400);
let g = await ok({ op: "guess", ...eva, game, round: 0, pick: who.Leo }); assert.equal(g.told.answer.name, "Rosa"); assert.equal(g.told.right, false); assert.equal(g.told.voice, rec); assert.equal(g.family.memories.find((x) => x.id === baby).title, "Rosa in the garden");
g = await ok({ op: "guess", ...eva, game, round: 0, pick: who.Rosa }); assert.equal(g.told.right, false, "the first guess is the one that stays"); assert.equal((await get(eva, { m: rec, part: "v0" })).status, 200);
g = await ok({ op: "guess", ...leo, game, round: 0 }); assert.deepEqual(g.told.family, [{ by: "Eva", pick: "Leo" }]); await ok({ op: "react", ...eva, memory: rec, kind: "hug" }); assert.deepEqual((await see(ana, rec)).react, { hug: 1 });
// Remember this moment: different versions live side by side
const note = (await add(leo, { on: baby, text: "I think it was 1964, at the lake.", unsure: true, when: { y: 1964 } })).id; await ok({ op: "approve", ...ana, memory: note }); assert.equal((await see(eva, note)).on, baby); assert.equal((await see(eva, baby)).when.y, 1962);
// 9. A little visit: one link, no account, only what was chosen
assert.equal((await post({ op: "visit", ...leo, to: "Rosa", items: [{ m: rec }], agreed: true })).st, 403); assert.equal((await post({ op: "visit", ...ana, to: "Rosa", items: [{ m: rec }] })).st, 400, "they have to want it");
const z = (await ok({ op: "visit", ...ana, to: "Rosa", agreed: true, items: [{ m: rec, who: "Your grandson Leo" }] })).family.visits[0], rosa = { id: ana.id, visit: z.id, key: z.key };
let o = await ok({ op: "open", ...rosa }); assert.equal(o.visit.items.length, 1); assert.equal(o.visit.items[0].rel, "Your grandson Leo"); assert.equal((await get(rosa, { m: rec, part: "v0" })).status, 200); assert.equal((await get(rosa, { m: baby, part: "p0" })).status, 404, "nothing else opens with it");
assert.equal((await post({ op: "open", ...rosa, key: "y".repeat(24) })).st, 404); await ok({ op: "opened", ...rosa }); assert.ok((await ok({ op: "view", ...ana })).family.visits[0].opened);
await ok({ op: "link", ...ana, what: "visit", link: z.id, on: false }); assert.equal((await post({ op: "open", ...rosa })).st, 404); const n = (await ok({ op: "link", ...ana, what: "visit", link: z.id, renew: true })).family.visits[0]; assert.notEqual(n.key, z.key); assert.equal((await post({ op: "open", ...rosa })).st, 404, "the old link is dead"); rosa.key = n.key; await ok({ op: "open", ...rosa });

// Private stays private, even from the organizer
const mine = (await add(leo, { text: "Only for me", photos: 1, share: false })).id; assert.equal(await see(ana, mine), undefined); assert.equal((await get(ana, { m: mine, part: "p0" })).status, 404); assert.equal((await post({ op: "drop", ...ana, memory: mine })).st, 404); assert.equal((await post({ op: "react", ...ana, memory: mine, kind: "love" })).st, 404);
await ok({ op: "share", ...leo, memory: mine, on: true }); assert.equal((await see(ana, mine)).state, "asked"); await ok({ op: "approve", ...ana, memory: mine }); await ok({ op: "change", ...leo, memory: mine, text: "New words" }); assert.equal((await see(ana, mine)).state, "asked", "new words are looked at again"); assert.equal((await post({ op: "change", ...eva, memory: rec, title: "x" })).st, 403);
await ok({ op: "change", ...ana, memory: rec, title: "Ana's words", occasion: "holiday" }); m = await see(leo, rec); assert.equal(m.title, "Leo says hello", "nobody rewrites someone else's words"); assert.equal(m.occasion, "holiday");
// Children: the adult in charge says yes, too
const luz = await joined(ana, "family", "Luz"), kid = (await ok({ op: "person", ...luz, name: "Tito", child: true })).person; await ok({ op: "person", ...ana, person: kid, name: "Tito", child: true, guard: luz.member });
assert.equal((await post({ op: "add", ...leo, agreed: true, text: "Tito's first steps", people: [kid] })).st, 400); const step = (await add(leo, { text: "Tito's first steps", people: [kid], adult: true })).id;
await ok({ op: "approve", ...ana, memory: step }); assert.deepEqual((await see(ana, step)).waits, ["Luz"]); assert.equal(await see(eva, step), undefined); await ok({ op: "approve", ...luz, memory: step }); assert.equal((await see(eva, step)).state, "shared"); assert.equal((await post({ op: "person", ...luz, person: kid, name: "Tito", child: false })).st, 200); assert.equal((await ok({ op: "view", ...ana })).family.people.find((p) => p.id === kid).child, true, "only the organizer takes that protection away");
await ok({ op: "drop", ...luz, memory: step }); assert.equal(await see(leo, step), undefined, "and can take it down");
// Dates stay as people remember them
assert.equal(M.when({}), null); assert.deepEqual(M.when({ y: 1967, decade: true }), { y: 1960, m: null, d: null, about: true, decade: true }); assert.throws(() => M.when({ y: 2001, m: 2, d: 30 })); assert.equal(M.when({ m: 5, d: 3 }).y, null);
// Files: only what they say they are, and only by whoever adds them
const f0 = await ok({ op: "add", ...leo, agreed: true, photos: 1 }); assert.equal(await put(leo, f0.memory, "p0", [1, 2, 3]), 400); assert.equal(await put(ana, f0.memory, "p0", JPG), 404); assert.equal(await put(leo, f0.memory, "p1", JPG), 400); assert.equal((await post({ op: "done", ...leo, memory: f0.memory })).st, 400);
// Invitations can be turned off
const inv = (await ok({ op: "invite", ...ana, role: "family" })).family.invites.at(-1); assert.equal((await ok({ op: "peek", id: ana.id, invite: inv.id, key: inv.key })).name, "The Ruiz family"); await ok({ op: "link", ...ana, what: "invite", link: inv.id, on: false }); assert.equal((await post({ op: "join", id: ana.id, invite: inv.id, key: inv.key, name: "X", agreed: true })).st, 404); assert.equal((await post({ op: "invite", ...leo, role: "keeper" })).st, 403); assert.equal((await post({ op: "invite", ...ana, role: "organizer" })).st, 400);

// Plans: the free one fills up, a practice payment makes room, and nothing already there is ever locked
assert.equal((await post({ op: "game", ...ana, type: "baby", rounds: [{ m: baby, answer: who.Rosa, options: [who.Leo] }] })).st, 402); assert.equal((await post({ op: "checkout", ...leo, plan: "lane" })).st, 403);
let url = (await ok({ op: "checkout", ...ana, plan: "lane", amount: 1 })).url, oid = url.split("/pay/")[1]; assert.equal((await ok({ op: "confirm", ...ana, order: oid })).family.plan, "free"); let p = await pay({ op: "practicePay", order: oid }); assert.equal(p.order.amount, 1900); assert.equal(p.back, "family");
o = await ok({ op: "confirm", ...ana, order: oid }); assert.equal(o.family.plan, "lane"); assert.equal(o.order.status, "paid"); url = (await ok({ op: "checkout", ...ana, plan: "laneplus" })).url; assert.equal((await pay({ op: "practice", order: url.split("/pay/")[1] })).order.amount, 2000, "an upgrade costs the difference");
assert.ok((await ok({ op: "game", ...ana, type: "baby", rounds: [{ m: baby, answer: who.Rosa, options: [who.Leo] }] })).game);
assert.ok((await ok({ op: "game", ...leo, type: "voice", rounds: [{ m: rec, answer: who.Leo, options: [who.Rosa] }] })).game);

// The helper: the family's words in, a suggestion out, nothing saved
assert.equal((await post({ op: "help", ...leo, what: "polish", text: "hi" })).st, 503); process.env.ANTHROPIC_API_KEY = "k"; process.env.ANTHROPIC_BASE_URL = "http://gw"; const asked = [];
globalThis.fetch = async (u, q) => { asked.push(JSON.parse(q.body)); return Response.json({ content: [{ type: "text", text: '{"title":"Our garden","text":"We were in the garden."}' }] }); };
assert.equal((await ok({ op: "help", ...leo, what: "polish", text: "we was in garden" })).said.text, "We were in the garden."); assert.match(asked[0].messages[0].content, /we was in garden/); assert.match(asked[0].system, /Never add a name/); assert.equal((await post({ op: "help", ...eva, what: "ask" })).st, 403); assert.equal((await post({ op: "help", ...leo, what: "polish" })).st, 400);
assert.equal((await post({ op: "translate", ...eva, memory: rec, to: "es" })).st, 403, "only if the writer allows it"); await ok({ op: "change", ...leo, memory: rec, tr: true }); assert.equal((await post({ op: "translate", ...eva, memory: rec, to: "es" })).st, 403, "nor before the guess"); { const vg = (await ok({ op: "view", ...eva })).family.games.find((x) => x.type === "voice"); assert.equal((await get(eva, { game: vg.id, round: 0, part: "v0" })).status, 200); assert.equal((await ok({ op: "guess", ...eva, game: vg.id, round: 0, pick: who.Leo })).told.right, true); } await ok({ op: "translate", ...eva, memory: rec, to: "es" }); const calls = asked.length; await ok({ op: "translate", ...leo, memory: rec, to: "es" }); assert.equal(asked.length, calls, "kept, so it's asked only once");

// Bringing a letter: only its sender, and it arrives private
const lp = call(letters), st = await lp({ op: "start" }); assert.equal(st.st, 200, st.error); const lk = Object.fromEntries(Object.entries(st).filter(([k]) => k !== "st"));
const lput = async (part, b) => (await letters(new Request(`http://l/x?id=${st.id}&part=${part}`, { method: "PUT", headers: { "x-letter-key": st.owner, "x-letter-owner": st.owner }, body: new Uint8Array(b) }), ctx())).status; assert.equal(await lput("p0", JPG), 200); assert.equal(await lput("s0", WEBM), 200);
const sealed = await lp({ op: "seal", ...lk, template: "album", to: "Rosa", from: "Leo", message: "With love", rec: { type: "audio/webm" }, pages: [{ text: "The lake", photo: 0, say: 0 }, { text: "The house" }] }); assert.equal(sealed.st, 200, sealed.error);
assert.equal((await post({ op: "bring", ...leo, letter: st.id, owner: st.key, agreed: true })).st, 404, "being able to open it isn't enough"); const br = await ok({ op: "bring", ...leo, letter: st.id, owner: st.owner, agreed: true }); assert.equal(br.brought, 2); const got = br.family.memories.filter((x) => x.kind === "letter"); assert.ok(got.every((x) => x.state === "private")); assert.ok(got.some((x) => x.voice && x.photos === 1 && x.text === "The lake")); assert.equal(await see(ana, got[0].id), undefined);

// Leaving takes private things along; deleting takes everything
await ok({ op: "part", ...leo, who: leo.member }); assert.equal((await post({ op: "view", ...leo })).st, 404); assert.equal((await see(ana, rec)).by, "Leo", "what was shared keeps its name"); assert.equal((await post({ op: "part", ...ana, who: ana.member })).st, 400);
const s = memoryStore("-preview"); assert.ok(!(await s.list({ prefix: `fm/${ana.id}/${got[0].id}` })).blobs.length); assert.ok(!JSON.stringify((await s.getWithMetadata("f/" + ana.id)).data).includes(ana.key), "secrets are never stored");
assert.equal((await post({ op: "delete", ...eva })).st, 403); await ok({ op: "delete", ...ana }); assert.equal((await post({ op: "view", ...ana })).st, 404); assert.equal((await post({ op: "open", ...rosa })).st, 404); assert.ok(!(await s.list({ prefix: "fm/" + ana.id })).blobs.length);
// Time's up
ip = 500; const t = await ok({ op: "create", name: "Old", me: "A", agreed: true }), tk = "f/" + t.id, td = (await s.getWithMetadata(tk)).data; td.exp = Date.now() - 1; await s.setJSON(tk, td); await s.setJSON("x/2020-01-01/" + t.id, 1); await clean(); assert.equal(await s.getWithMetadata(tk), null);
const ac = acc.newAccount(), fam = { member: "a".repeat(8), key: "b".repeat(28), name: "Us", at: 5e12 }; acc.mergeFamilies(ac, { families: { abcdefghijk2: fam } }); assert.equal(ac.families.abcdefghijk2.key, fam.key); acc.mergeFamilies(ac, { familiesGone: ["abcdefghijk2"], families: { abcdefghijk2: fam } }); assert.deepEqual(ac.families, {});
void letterStore; console.log("homfetti: memory lane ok");
