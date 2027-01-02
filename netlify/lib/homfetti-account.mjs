// Homfetti sign-in (optional): an emailed 6-digit code, no password. Signing in only keeps a person's
// list of groups the same in every browser; guests never need it.
// Accounts are filed under a keyed hash of the email, so the address itself isn't kept here.
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { HttpError } from "./homfetti-core.mjs";

const MIN = 60e3, DAY = 864e5;
export const LIMITS = { codeLife: 10 * MIN, tries: 5, gap: 30e3, perEmailDay: 6, perIpHour: 12, allDay: 90 };
export const sha = (v) => createHash("sha256").update(String(v)).digest("hex");
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function cleanEmail(v) {
  const e = typeof v === "string" ? v.trim().toLowerCase() : "";
  if (e.length > 200 || !/^[^\s@<>,;:"()[\]\\]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(e)) throw new HttpError(400, "That email doesn't look right. Check it and try again.");
  return e;
}
export const newPepper = () => ({ k: randomBytes(32).toString("hex") });
export const accountId = (email, pepper) => createHmac("sha256", pepper.k).update(email).digest("hex");

// ---- Codes ----
export const newLogin = () => ({ sent: [], hash: "", exp: 0, tries: 0 });
export function makeCode(l, now = Date.now()) {
  l.sent = l.sent.filter((t) => now - t < DAY);
  if (l.sent.length && now - l.sent.at(-1) < LIMITS.gap) throw new HttpError(429, "We just sent you a code. Check your email, or wait half a minute.");
  if (l.sent.length >= LIMITS.perEmailDay) throw new HttpError(429, "That's a lot of codes for one day. Please try again tomorrow.");
  const code = String(randomInt(0, 1e6)).padStart(6, "0"), salt = randomBytes(8).toString("hex");
  l.sent.push(now); l.salt = salt; l.hash = sha(salt + code); l.exp = now + LIMITS.codeLife; l.tries = 0;
  return code;
}
// Says "ok", "wrong" or "expired" and always uses up a try, so the caller must save the result.
export function checkCode(l, code, now = Date.now()) {
  if (!l.hash || now > l.exp || l.tries >= LIMITS.tries) return "expired";
  l.tries++;
  if (!same(sha(l.salt + String(code ?? "").replace(/\D/g, "")), l.hash)) return l.tries >= LIMITS.tries ? "expired" : "wrong";
  l.hash = ""; // works once
  return "ok";
}
// When another service checks the code: only counts the try.
export function useTry(l, now = Date.now()) {
  if (!l.hash || now > l.exp || l.tries >= LIMITS.tries) return "expired";
  l.tries++;
  return "try";
}
// Simple counters: per visitor per hour, and everyone per day (the free email plan stops at 100).
export function count(c, max, message) {
  c.n = (c.n || 0) + 1;
  if (c.n > max) throw new HttpError(429, message);
}

// ---- Account: sessions and the list of groups ----
export const newAccount = () => ({ v: 1, sessions: [], groups: {}, gone: {} });
export function openSession(a, now = Date.now()) {
  const token = randomBytes(24).toString("hex");
  a.sessions = [...a.sessions, { h: sha(token), at: now }].slice(-20);
  return token;
}
export function checkSession(a, token) {
  if (!a || typeof token !== "string" || !a.sessions.some((s) => same(s.h, sha(token)))) throw new HttpError(401, "Please sign in again.");
}
export const closeSession = (a, token) => { a.sessions = a.sessions.filter((s) => s.h !== sha(String(token))); };

const s = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
function cleanGroup(g) {
  if (!g || !/^[a-z0-9]{4,16}$/.test(g.memberId) || !/^[a-z0-9]{16,40}$/.test(g.key)) return null;
  return { memberId: g.memberId, key: g.key, name: s(g.name, 70), type: s(g.type, 20), date: s(g.date, 10), me: s(g.me, 40), admin: !!g.admin, seen: Number(g.seen) || 0 };
}
// Bring together what this browser has and what the account has.
// gone: groups removed here ({ id: key }). back: groups just joined or reopened here, which win over the past.
export function merge(a, { groups, gone, back } = {}) {
  const isId = (k) => /^[a-z0-9]{6,16}$/.test(k), obj = (o) => (o && typeof o === "object" ? Object.entries(o).filter(([k]) => isId(k)).slice(0, 200) : []);
  for (const [id, key] of obj(gone)) {
    if (a.groups[id]?.key === key) delete a.groups[id];
    a.gone[id] = String(key).slice(0, 40);
  }
  for (const [id, raw] of obj(groups)) {
    const g = cleanGroup(raw); if (!g) continue;
    const old = a.groups[id], isBack = !!(back && back[id]);
    if (!isBack && a.gone[id] === g.key) continue;
    // Two identities in one group: keep the one that can organize, otherwise what the account already had.
    if (old && old.key !== g.key && ((old.admin && !g.admin && old.memberId !== g.memberId) || (!isBack && !(g.admin && !old.admin)))) continue;
    if (!old && Object.keys(a.groups).length >= 200) continue;
    a.groups[id] = old && old.key === g.key && old.seen > g.seen ? old : g;
    if (a.gone[id] === g.key) delete a.gone[id];
  }
  a.gone = Object.fromEntries(Object.entries(a.gone).slice(-300));
  return a.groups;
}

// The letters this person sent: { id: { key, owner, to, template, at } }. lettersGone: ids deleted on one of their devices.
export function mergeLetters(a, { letters, lettersGone } = {}, now = Date.now()) {
  a.letters ||= {}; a.lettersGone ||= [];
  const isL = (k) => /^[a-z0-9]{10}$/.test(k);
  for (const id of (Array.isArray(lettersGone) ? lettersGone : []).filter((k) => typeof k === "string" && isL(k)).slice(0, 100)) { delete a.letters[id]; if (!a.lettersGone.includes(id)) a.lettersGone.push(id); }
  for (const [id, x] of (letters && typeof letters === "object" ? Object.entries(letters) : []).slice(0, 100)) {
    if (!isL(id) || a.letters[id] || a.lettersGone.includes(id) || !x || !/^[a-z0-9]{20}$/.test(x.key) || !/^[a-z0-9]{24}$/.test(x.owner)) continue;
    a.letters[id] = { key: x.key, owner: x.owner, to: s(x.to, 40), template: s(x.template, 12), at: Math.min(Number(x.at) || now, now) };
  }
  a.letters = Object.fromEntries(Object.entries(a.letters).filter(([, x]) => now - x.at < 91 * DAY).sort((p, q) => q[1].at - p[1].at).slice(0, 100));
  a.lettersGone = a.lettersGone.slice(-200);
  return a.letters;
}

// The celebration books and voice collections this person started: { id: { owner, to, at } }. The owner secret brings back every link.
function mergeOwned(a, body, name, now) {
  const lost = name + "Gone", list = body?.[name], drops = body?.[lost]; a[name] ||= {}; a[lost] ||= [];
  const isB = (k) => typeof k === "string" && /^[a-z0-9]{12}$/.test(k);
  for (const id of (Array.isArray(drops) ? drops : []).filter(isB).slice(0, 100)) { delete a[name][id]; if (!a[lost].includes(id)) a[lost].push(id); }
  for (const [id, x] of (list && typeof list === "object" ? Object.entries(list) : []).slice(0, 100)) {
    if (!isB(id) || a[name][id] || a[lost].includes(id) || !x || !/^[a-z0-9]{28}$/.test(x.owner)) continue;
    a[name][id] = { owner: x.owner, to: s(x.to, 40), at: Math.min(Number(x.at) || now, now) };
  }
  a[name] = Object.fromEntries(Object.entries(a[name]).filter(([, x]) => now - x.at < 1200 * DAY).sort((p, q) => q[1].at - p[1].at).slice(0, 100));
  a[lost] = a[lost].slice(-200);
  return a[name];
}
export const mergeBooks = (a, body, now = Date.now()) => mergeOwned(a, body, "books", now);
export const mergeHomes = (a, body, now = Date.now()) => mergeOwned(a, body, "homes", now);

// The family spaces this person belongs to (Memory Lane): { id: { member, key, name, at } }.
export function mergeFamilies(a, { families, familiesGone } = {}, now = Date.now()) {
  a.families ||= {}; a.familiesGone ||= [];
  const isF = (k) => typeof k === "string" && /^[a-z0-9]{12}$/.test(k);
  for (const id of (Array.isArray(familiesGone) ? familiesGone : []).filter(isF).slice(0, 100)) { delete a.families[id]; if (!a.familiesGone.includes(id)) a.familiesGone.push(id); }
  for (const [id, x] of (families && typeof families === "object" ? Object.entries(families) : []).slice(0, 60)) {
    if (!isF(id) || a.families[id] || a.familiesGone.includes(id) || !x || !/^[a-z0-9]{8}$/.test(x.member) || !/^[a-z0-9]{24,28}$/.test(x.key)) continue;
    a.families[id] = { member: x.member, key: x.key, name: s(x.name, 60), at: Math.min(Number(x.at) || now, now) };
  }
  a.families = Object.fromEntries(Object.entries(a.families).slice(-60)); a.familiesGone = a.familiesGone.slice(-200);
  return a.families;
}

// Nook, the Knook Hub character, is Home Passport's face in its emails. PNG, because many mail apps block SVG.
export const NOOK_IMG = `<img src="https://hommely.co/passport/img/icon-192.png" width="88" height="88" alt="Nook" style="display:block;margin:0 auto 12px;border:0">`;
export function codeEmail(code, app = "homfetti", lang = "en") {
  if (app === "passport") {
    const es = lang === "es";
    const name = es ? "Pasaporte del Hogar de Hommely" : "Hommely Home Passport";
    const lines = es
      ? { subject: `${code} es tu código de ${name}`, title: `Tu código de ${name}`, use: "Escríbelo en la página de Pasaporte del Hogar. Sirve durante 10 minutos.", ignore: "¿No lo pediste? Puedes ignorar este correo." }
      : { subject: `${code} is your ${name} code`, title: `Your ${name} code`, use: "Type it on the Home Passport page. It works for 10 minutes.", ignore: "Didn't ask for it? You can ignore this email." };
    return {
      subject: lines.subject,
      text: `${lines.title}: ${code}\n\n${lines.use}\n\n${lines.ignore}`,
      html: `<div style="font-family:Arial,sans-serif;background:#f7f1e3;padding:32px 16px;color:#1f3d36;text-align:center">${NOOK_IMG}<p style="font-size:14px;font-weight:bold;letter-spacing:2px;color:#2f5d50;margin:0 0 8px">HOMMELY</p><h1 style="font-size:24px;margin:0 0 12px">${lines.title}</h1><p style="font-size:40px;font-weight:bold;letter-spacing:8px;margin:16px 0">${code}</p><p style="font-size:16px">${lines.use}</p><p style="font-size:14px;color:#5b6b66">${lines.ignore}</p></div>`,
    };
  }
  return {
    subject: `${code} is your Homfetti code`,
    text: `Your Homfetti sign-in code is ${code}\n\nType it on the Homfetti page. It works for 10 minutes.\n\nDidn't ask for it? You can ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;background:#fff8ea;padding:32px 16px;color:#2c2433;text-align:center"><h1 style="font-size:24px;margin:0 0 12px">Your Homfetti code</h1><p style="font-size:40px;font-weight:bold;letter-spacing:8px;margin:16px 0">${code}</p><p style="font-size:16px">Type it on the Homfetti page. It works for 10 minutes.</p><p style="font-size:14px;color:#6d6274">Didn't ask for it? You can ignore this email.</p></div>`,
  };
}

// Sender for sign-in codes. Passport keeps Homfetti's verified address but shows its own name, unless PASSPORT_FROM is set.
export function codeFrom(app, env = process.env) {
  const base = env.HOMFETTI_FROM || "Homfetti <onboarding@resend.dev>";
  if (app !== "passport") return base;
  if (env.PASSPORT_FROM) return env.PASSPORT_FROM;
  const m = base.match(/<([^>]+)>/);
  return `Hommely Home Passport <${m ? m[1] : base.trim()}>`;
}

// A save link: signing in without email. The link holds a random key; only its hash is kept here.
export const newSaveKey = () => ({ acct: randomBytes(32).toString("hex"), key: randomBytes(24).toString("base64url") });
export const saveKeyHash = (key) => sha("savekey:" + String(key));
export function saveKeyFits(a, key) {
  if (!a || !a.keyHash || typeof key !== "string" || !/^[A-Za-z0-9_-]{20,64}$/.test(key)) return false;
  const x = Buffer.from(a.keyHash), y = Buffer.from(saveKeyHash(key));
  return x.length === y.length && timingSafeEqual(x, y);
}
