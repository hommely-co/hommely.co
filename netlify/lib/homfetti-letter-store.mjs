// Where letters are kept: Netlify Blobs store "homfetti-letters" (in memory when testing with HOMFETTI_MEMORY=1).
import { getStore } from "@netlify/blobs";
import { HttpError } from "./homfetti-core.mjs";
import { isId } from "./homfetti-letters.mjs";

const mem = new Map(); let n = 0;
export function letterStore(name = "homfetti-letters") {
  if (!process.env.HOMFETTI_MEMORY) return getStore({ name, consistency: "strong" });
  return {
    async getWithMetadata(k) { const v = mem.get(k); return v ? { data: JSON.parse(v.d), etag: v.e } : null; },
    async setJSON(k, d, o = {}) {
      const c = mem.get(k);
      if ((o.onlyIfNew && c) || (o.onlyIfMatch && c?.e !== o.onlyIfMatch)) return { modified: false };
      mem.set(k, { d: JSON.stringify(d), e: String(++n) }); return { modified: true };
    },
    async set(k, d) { mem.set(k, { d, e: String(++n) }); },
    async get(k) { return mem.get(k)?.d ?? null; },
    async delete(k) { mem.delete(k); },
    async list({ prefix }) { return { blobs: [...mem.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; },
  };
}
export const names = async (s, id) => (await s.list({ prefix: `lm/${id}/` })).blobs.map((b) => b.key.split("/").pop());
export async function wipe(s, id) {
  for (const p of await names(s, id)) await s.delete(`lm/${id}/${p}`);
  await s.delete("lt/" + id);
}

export const read = async (s, id) => (isId(id) ? (await s.getWithMetadata("lt/" + id, { type: "json" }))?.data || null : null);
export async function change(s, key, make, fn) {
  for (let i = 0; i < 6; i++) {
    const r = await s.getWithMetadata(key, { type: "json" });
    if (!r && !make) throw new HttpError(404, "We couldn't find that letter.");
    const d = r?.data || make(), out = await fn(d);
    if ((await s.setJSON(key, d, r ? { onlyIfMatch: r.etag } : { onlyIfNew: true })).modified) return out;
    await new Promise((ok) => setTimeout(ok, 30 + Math.random() * 90));
  }
  throw new HttpError(409, "Please try again.");
}
export const count = (s, key, max) => change(s, key, () => ({ n: 0 }), (c) => { if (++c.n > max) throw new HttpError(429, "That's a lot of letters for one day. Please try again tomorrow."); });
