// Where invitations are kept: Netlify Blobs store "homfetti-invites" ("-preview" outside the public site).
//   "i/<id>" an invitation, "im/<id>/<msg>-<part>" its photos and recordings (msg "host" is the organizer's), "x/<day>/<id>" when to clean up
import { letterStore } from "./homfetti-letter-store.mjs";
import { isInvite } from "./homfetti-invites.mjs";
export const STORES = ["homfetti-invites", "homfetti-invites-preview"];
export const invites = (side) => letterStore(STORES[0] + side);
export const inviteOf = async (s, id) => (isInvite(id) ? (await s.getWithMetadata("i/" + id, { type: "json" }))?.data || null : null);
export const partsOf = async (s, id, msg) => (await s.list({ prefix: `im/${id}/${msg}-` })).blobs.map((b) => b.key);
export const clear = async (s, id, msg) => { for (const k of await partsOf(s, id, msg)) await s.delete(k); };
export async function wipeInvite(s, id) { for (const { key } of (await s.list({ prefix: `im/${id}/` })).blobs) await s.delete(key); await s.delete("i/" + id); }
