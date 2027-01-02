// Home Passport private storage.
// - Netlify Blobs store "passport": v/<acct> vault, f/<acct>/<id> files, o/<acct>/<provider> email tokens, q/<acct> reminder queue, s/<state> OAuth states.
// - Everything in it is encrypted with AES-256-GCM before it is written, using a key derived per account from
//   PASSPORT_VAULT_KEY (a Netlify environment variable, never in the repository). Without that key the vault refuses to open.
// - Sign-in is the Hommely emailed-code account (the same one Homfetti and the Move-In Kit use): the session token is
//   checked on the server against store "homfetti" for every request, and the account id decides which vault opens.
// Local testing (HOMFETTI_MEMORY=1) keeps everything in memory with a throwaway key.
import { getStore } from "@netlify/blobs";
import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";
import { emptyVault } from "../../site/passport/lib/model.mjs";

export class HttpError extends Error { constructor(status, message, code) { super(message); this.status = status; this.code = code || ""; } }
const mem = () => process.env.HOMFETTI_MEMORY;

// ---------- stores ----------
function memStore(map) {
  let n = 0;
  return {
    async getWithMetadata(k) { const v = map.get(k); return v && v.s != null ? { data: JSON.parse(v.s), etag: v.e } : null; },
    async get(k, o = {}) { const v = map.get(k); if (!v) return null; if (o.type === "json") return JSON.parse(v.s); if (o.type === "arrayBuffer") return v.b.buffer.slice(v.b.byteOffset, v.b.byteOffset + v.b.byteLength); return v.s ?? null; },
    async set(k, b) { map.set(k, typeof b === "string" ? { s: b, e: "m" + ++n } : { b: new Uint8Array(b instanceof ArrayBuffer ? b : b.buffer ? b : b), e: "m" + ++n }); return { modified: true }; },
    async setJSON(k, d, o = {}) {
      const c = map.get(k);
      if ((o.onlyIfNew && c) || (o.onlyIfMatch && c?.e !== o.onlyIfMatch)) return { modified: false };
      const e = "m" + Date.now().toString(36) + ++n; map.set(k, { s: JSON.stringify(d), e }); return { modified: true, etag: e };
    },
    async delete(k) { map.delete(k); },
    async list({ prefix = "" } = {}) { return { blobs: [...map.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; },
  };
}
export function store() {
  if (mem()) return memStore((globalThis.__passportMemory ||= new Map()));
  return getStore({ name: "passport", consistency: "strong" });
}
function identity() {
  if (mem()) return memStore((globalThis.__homfettiMemory ||= new Map()));
  return getStore({ name: "homfetti", consistency: "strong" });
}

// ---------- keys ----------
let master = null;
function masterKey() {
  if (master) return master;
  const raw = (process.env.PASSPORT_VAULT_KEY || "").trim();
  if (!raw) {
    if (mem()) return (master = createHash("sha256").update("passport-local-test-only").digest());
    throw new HttpError(503, "Passport storage isn't configured yet.", "VAULT_NOT_CONFIGURED");
  }
  const b = /^[0-9a-f]{64}$/i.test(raw) ? Buffer.from(raw, "hex") : Buffer.from(raw, "base64");
  if (b.length !== 32) throw new HttpError(503, "Passport storage key is the wrong length.", "VAULT_NOT_CONFIGURED");
  return (master = b);
}
export const vaultReady = () => { try { masterKey(); return true; } catch { return false; } };
const keyFor = (acct, purpose) => Buffer.from(hkdfSync("sha256", masterKey(), Buffer.from("hommely-passport-v1"), Buffer.from(purpose + ":" + acct), 32));

export function seal(acct, aad, plain) {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", keyFor(acct, "data"), iv);
  c.setAAD(Buffer.from(aad));
  const body = Buffer.concat([c.update(plain), c.final()]);
  return Buffer.concat([Buffer.from([1]), iv, c.getAuthTag(), body]);
}
export function open(acct, aad, sealed) {
  const b = Buffer.from(sealed);
  if (b[0] !== 1) throw new Error("unknown format");
  const d = createDecipheriv("aes-256-gcm", keyFor(acct, "data"), b.subarray(1, 13));
  d.setAAD(Buffer.from(aad)); d.setAuthTag(b.subarray(13, 29));
  return Buffer.concat([d.update(b.subarray(29)), d.final()]);
}
const sealJSON = (acct, aad, obj) => ({ e: 1, d: seal(acct, aad, Buffer.from(JSON.stringify(obj))).toString("base64") });
const openJSON = (acct, aad, rec) => JSON.parse(open(acct, aad, Buffer.from(rec.d, "base64")).toString("utf8"));

// ---------- sign-in check ----------
const sha = (v) => createHash("sha256").update(String(v)).digest("hex");
export async function authorize(acct, token) {
  if (typeof acct !== "string" || !/^[a-f0-9]{64}$/.test(acct) || typeof token !== "string" || !/^[a-f0-9]{32,96}$/.test(token)) throw new HttpError(401, "Please sign in.", "SIGN_IN");
  const a = (await identity().getWithMetadata("a/" + acct, { type: "json" }))?.data;
  const h = Buffer.from(sha(token));
  if (!a || !Array.isArray(a.sessions) || !a.sessions.some((s) => typeof s.h === "string" && s.h.length === 64 && timingSafeEqual(Buffer.from(s.h), h))) throw new HttpError(401, "Your session ended. Please sign in again.", "SIGN_IN");
  return acct;
}

// ---------- vault ----------
export async function loadVault(acct) {
  const r = await store().getWithMetadata("v/" + acct, { type: "json" });
  if (!r?.data) return { vault: emptyVault(), etag: null };
  return { vault: { ...emptyVault(), ...openJSON(acct, "v/" + acct, r.data) }, etag: r.etag }; // older vaults get any list added since
}
// Read, change, write back only if nobody else wrote in between.
export async function changeVault(acct, fn) {
  const s = store();
  for (let i = 0; i < 6; i++) {
    const { vault, etag } = await loadVault(acct);
    const out = await fn(vault);
    vault.rev = (vault.rev || 0) + 1;
    const w = await s.setJSON("v/" + acct, sealJSON(acct, "v/" + acct, vault), etag ? { onlyIfMatch: etag } : { onlyIfNew: true });
    if (w.modified) return { vault, out };
    await new Promise((ok) => setTimeout(ok, 40 + Math.random() * 120));
  }
  throw new HttpError(409, "Your Passport changed on another device. Please try again.");
}
// The scheduler's list: only the account id and the next time, nothing about what is in the vault.
export async function setQueue(acct, next) {
  const s = store();
  if (next) await s.setJSON("q/" + acct, { next }); else await s.delete("q/" + acct);
}

// ---------- files ----------
export async function putFile(acct, id, bytes) { const b = seal(acct, `f/${acct}/${id}`, bytes); await store().set(`f/${acct}/${id}`, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }
export async function getFile(acct, id) {
  const b = await store().get(`f/${acct}/${id}`, { type: "arrayBuffer" });
  return b ? open(acct, `f/${acct}/${id}`, Buffer.from(b)) : null;
}
export const deleteFile = (acct, id) => store().delete(`f/${acct}/${id}`);

// ---------- short-lived download links ----------
const linkKey = () => Buffer.from(hkdfSync("sha256", masterKey(), Buffer.from("hommely-passport-v1"), Buffer.from("links"), 32));
export function signLink(acct, fileId, ttl = 5 * 60e3, now = Date.now()) {
  const exp = Math.floor((now + ttl) / 1000), body = `${acct}.${fileId}.${exp}`;
  return `${acct}.${fileId}.${exp}.${createHmac("sha256", linkKey()).update(body).digest("hex")}`;
}
export function checkLink(t, now = Date.now()) {
  const m = /^([a-f0-9]{64})\.([a-z0-9]{8,24})\.(\d{10})\.([a-f0-9]{64})$/.exec(String(t || ""));
  if (!m) throw new HttpError(403, "This link doesn't work.");
  const want = createHmac("sha256", linkKey()).update(`${m[1]}.${m[2]}.${m[3]}`).digest("hex");
  if (!timingSafeEqual(Buffer.from(want), Buffer.from(m[4]))) throw new HttpError(403, "This link doesn't work.");
  if (Number(m[3]) * 1000 < now) throw new HttpError(403, "This link has expired. Open the file again from your Passport.");
  return { acct: m[1], fileId: m[2] };
}

// ---------- email tokens ----------
export async function putToken(acct, provider, tok) { await store().setJSON(`o/${acct}/${provider}`, sealJSON(acct, `o/${acct}/${provider}`, tok)); }
export async function getToken(acct, provider) { const r = await store().getWithMetadata(`o/${acct}/${provider}`, { type: "json" }); return r?.data ? openJSON(acct, `o/${acct}/${provider}`, r.data) : null; }
export const deleteToken = (acct, provider) => store().delete(`o/${acct}/${provider}`);

// ---------- everything for one account ----------
export async function wipeAccount(acct) {
  const s = store();
  for (const prefix of [`f/${acct}/`, `o/${acct}/`]) for (const b of (await s.list({ prefix })).blobs) await s.delete(b.key);
  await s.delete("q/" + acct); await s.delete("v/" + acct);
}
