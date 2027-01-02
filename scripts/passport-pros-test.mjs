// Knook Hub "Find a pro nearby": node scripts/passport-pros-test.mjs (in memory, fake ratings service; no network).
process.env.HOMFETTI_MEMORY = "1";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { newAccount, openSession } from "../netlify/lib/homfetti-account.mjs";
import { handle } from "../netlify/lib/passport-api.mjs";
import { rank, tradeFor, areaOf, mapsSearchUrl, cleanArea } from "../site/passport/lib/pros.mjs";
const ids = globalThis.__homfettiMemory ||= new Map();
function person() { const acct = randomBytes(32).toString("hex"), a = newAccount(), token = openSession(a); ids.set("a/" + acct, { s: JSON.stringify(a), e: "1" }); return { acct, token }; }
const A = person();
const api = (who, body) => handle({ ...who, lang: "en", ...body });
let pass = 0; const ok = () => pass++;

// Ranking: many good reviews beat a handful of perfect ones; unrated last; closed dropped.
const r = rank([{ name: "Few", rating: 5, count: 3 }, { name: "Many", rating: 4.7, count: 420 }, { name: "None", rating: null, count: 0 }, { name: "Gone", rating: 4.9, count: 900, status: "CLOSED_PERMANENTLY" }]);
assert.deepEqual(r.map((p) => p.name), ["Many", "Few", "None"]); assert.equal(r[0].top, true); assert.equal(r[1].top, false); ok();
assert.equal(tradeFor({ category: "appliance" }), "appliance"); assert.equal(tradeFor({ category: "sentimental" }), "handyman"); ok();
assert.equal(areaOf({ city: "Toronto", country: "Canada", address: "12 Secret St" }), "Toronto, Canada"); ok();
assert.equal(mapsSearchUrl("plumber", "Toronto", "en"), "https://www.google.com/maps/search/?api=1&query=plumber%20near%20Toronto"); ok();
assert.equal(cleanArea('Toronto"}<script>'), "Toronto script"); ok();

// Without a key: says so, instead of inventing anything.
assert.equal((await api({}, { op: "status" })).places, false);
await assert.rejects(api(A, { op: "findPros", trade: "plumber", area: "Toronto" }), (e) => e.code === "PLACES_NOT_CONFIGURED"); ok();

// With the service: only the kind of work and the area are sent; results are ranked and never stored.
const sentQueries = [];
globalThis.__passportFakePlaces = async (q) => { sentQueries.push(q); return [{ id: "p1", name: "Drip Fix", rating: 4.2, count: 12, maps: "https://maps.google.com/?cid=1" }, { id: "p2", name: "North Plumbing", rating: 4.8, count: 310, maps: "https://maps.google.com/?cid=2", phone: "+1 416 555 0100" }]; };
await api(A, { op: "put", kind: "item", record: { name: "Kitchen sink", serial: "SECRET-SN-123", notes: "private note" } });
const before = (await api(A, { op: "load" })).vault.rev;
const res = await api(A, { op: "findPros", trade: "plumber", area: "Toronto, Canada" });
assert.deepEqual(sentQueries, ["plumber in Toronto, Canada"]); ok();
assert.deepEqual(res.pros.map((p) => p.name), ["North Plumbing", "Drip Fix"]); assert.equal(res.source, "Google Maps"); ok();
assert.equal((await api(A, { op: "load" })).vault.rev, before); ok();
assert.ok(![...globalThis.__passportMemory.values()].some((v) => JSON.stringify(v).includes("North Plumbing"))); ok();
const es = await handle({ ...A, lang: "es", op: "findPros", trade: "electrician", area: "Medellín" });
assert.equal(sentQueries.at(-1), "electricista en Medellín"); assert.ok(es.pros.length); ok();
await assert.rejects(api(A, { op: "findPros", trade: "plumber", area: "" }), (e) => e.code === "BAD_REQUEST"); ok();
// A daily limit per customer keeps the bill predictable.
for (let i = 0; i < 18; i++) await api(A, { op: "findPros", trade: "plumber", area: "Toronto" });
await assert.rejects(api(A, { op: "findPros", trade: "plumber", area: "Toronto" }), (e) => e.code === "LIMIT"); ok();
console.log(`knook find a pro: ${pass} checks ok`);
