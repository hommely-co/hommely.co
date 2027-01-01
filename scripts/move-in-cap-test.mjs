import assert from "node:assert/strict";
import { take, DAILY_TOTAL } from "../netlify/lib/daily-cap.mjs";
const fake = () => { const m = new Map(); let e = 0; const nap = () => new Promise((r) => setTimeout(r, Math.random() * 3)); return { m,
  async getWithMetadata(k) { await nap(); const c = m.get(k); return c ? { data: c.v, etag: c.e } : null; },
  async set(k, v, o = {}) { await nap(); const c = m.get(k); if ((o.onlyIfNew && c) || (o.onlyIfMatch && c?.e !== o.onlyIfMatch)) return { modified: false }; m.set(k, { v, e: "e" + ++e }); return { modified: true }; } }; };
assert.equal(DAILY_TOTAL, 200);
let s = fake(), yes = 0;
for (let i = 0; i < 205; i++) if (await take(s, "2027-01-01")) yes++;
assert.equal(yes, 200); assert.equal(await take(s, "2027-01-02"), true);
s = fake(); const all = await Promise.allSettled(Array.from({ length: 30 }, () => take(s, "d", 10, 200)));
assert.equal(all.filter((r) => r.value === true).length, 10); assert.equal(s.m.get("total/d").v, "10");
await assert.rejects(take({ getWithMetadata: async () => null, set: async () => ({ modified: false }) }, "d", 5, 2));
console.log("move-in daily cap: ok");
