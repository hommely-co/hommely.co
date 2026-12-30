// Where Memory Lane is kept: Netlify Blobs store "homfetti-memory" ("-preview" outside the public site).
import { letterStore } from "./homfetti-letter-store.mjs";
import { isSpace } from "./homfetti-memory.mjs";
export const memoryStore = (side) => letterStore("homfetti-memory" + side);
export const spaceOf = async (s, id) => (isSpace(id) ? (await s.getWithMetadata("f/" + id, { type: "json" }))?.data || null : null);
export const piecesOf = async (s, id, m) => (typeof m === "string" && /^[a-z0-9]{8}$/.test(m) ? (await s.list({ prefix: `fm/${id}/${m}-` })).blobs.map((b) => b.key) : []);
export const clearMemory = async (s, id, m) => { for (const k of await piecesOf(s, id, m)) await s.delete(k); };
// The words go first, so nobody can open a space while its files are being deleted.
export async function wipeSpace(s, id) { await s.delete("f/" + id); for (const { key } of (await s.list({ prefix: `fm/${id}/` })).blobs) await s.delete(key); }
