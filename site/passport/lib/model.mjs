// Home Passport record model. Pure functions, shared by the browser and the server
// (netlify/functions/passport.mjs imports this file, so the server always re-checks what the browser sends).
// Nothing here talks to the network or storage.

export const KINDS = ["property", "item", "document", "policy", "protection", "task", "reminder", "claim", "account", "card"];
// Home bills and documents kept with a property. Insurance is a policy, so it isn't repeated here.
export const HOME_KINDS = ["mortgage", "tax", "water", "gas", "hydro", "wifi", "condo"];
export const CARD_USES = ["household", "travel", "both"], CARD_NETWORKS = ["Visa", "Mastercard", "Amex", "Discover", "Debit", "Other"];
export const HOME_POLICIES = ["home", "tenant", "condo"];
export const HOME_DOCS = ["utility_bill", "mortgage", "property_tax"];
export const CATEGORIES = ["electronics", "computer", "phone", "appliance", "small_appliance", "furniture", "finish", "jewellery", "bicycle", "vehicle", "tool", "clothing", "art", "sentimental", "outdoor", "other"];
export const CURRENCIES = ["CAD", "USD", "EUR", "GBP", "MXN", "COP", "ARS", "CLP", "PEN", "BRL", "AUD", "NZD", "CHF", "JPY", "CNY", "INR", "OTHER"];
export const DOC_KINDS = ["receipt", "invoice", "warranty", "manual", "insurance_policy", "endorsement", "product_photo", "damage_photo", "estimate", "correspondence", "installation", "utility_bill", "mortgage", "property_tax", "card_benefits", "claim_letter", "other"];
export const PROTECTION_KINDS = ["product", "installation", "extended", "card", "other"];
export const PREMIUM_FREQS = ["monthly", "quarterly", "yearly"];
export const POLICY_TYPES = ["home", "tenant", "condo", "vehicle", "travel", "other"];
export const REMINDER_KINDS = ["warranty", "renewal", "return", "maintenance", "appointment", "claim", "other"];
export const ORIGINS = ["extracted", "user", "unverified", "email"];
export const LIMITS = { items: 2000, docs: 4000, props: 30, list: 200, text: 4000, name: 140 };

// ---------- small cleaners ----------
export const str = (v, n = LIMITS.name) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n) : "");
export const text = (v, n = LIMITS.text) => str(v, n);
export const isId = (v) => typeof v === "string" && /^[a-z0-9]{8,24}$/.test(v);
export const ids = (v, n = LIMITS.list) => (Array.isArray(v) ? [...new Set(v.filter(isId))].slice(0, n) : []);
export const bool = (v) => v === true;
export function date(v) {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return "";
  const [y, m, d] = v.split("-").map(Number), t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d && y > 1900 && y < 2200 ? v : "";
}
export const time = (v) => (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : "");
export function money(v) {
  if (!v || typeof v !== "object") return null;
  const a = typeof v.amount === "number" ? v.amount : Number(String(v.amount ?? "").replace(/[^\d.-]/g, ""));
  if (!Number.isFinite(a) || a < 0 || a > 1e10 || !/\d/.test(String(v.amount ?? ""))) return null;
  return { amount: Math.round(a * 100) / 100, cur: CURRENCIES.includes(v.cur) ? v.cur : "OTHER" };
}
const pick = (v, list, d) => (list.includes(v) ? v : d);
const url = (v) => { const s = str(v, 500); return /^https:\/\/[^\s<>"']+$/i.test(s) ? s : ""; };
const phone = (v) => str(v, 40).replace(/[^\d+()\-.\s]/g, "");
export function tz(v) {
  if (typeof v !== "string" || v.length > 60) return "UTC";
  try { new Intl.DateTimeFormat("en", { timeZone: v }); return v; } catch { return "UTC"; }
}
export const lang = (v) => (v === "es" ? "es" : "en");

export function newId(n = 14) {
  const a = "abcdefghijklmnopqrstuvwxyz0123456789", b = new Uint8Array(n);
  globalThis.crypto.getRandomValues(b);
  return [...b].map((x) => a[x % 36]).join("");
}

// Who said a value: "extracted" (read from a document, then confirmed), "user" (typed), "unverified" (suggested, not confirmed), "email".
function prov(v) {
  const out = {};
  if (!v || typeof v !== "object") return out;
  for (const [k, p] of Object.entries(v).slice(0, 60)) {
    if (!/^[a-zA-Z.]{1,30}$/.test(k) || !p || typeof p !== "object") continue;
    out[k] = { o: pick(p.o, ORIGINS, "user"), doc: isId(p.doc) ? p.doc : "", page: Number.isInteger(p.page) && p.page > 0 && p.page < 2000 ? p.page : 0, ex: str(p.ex, 300) };
  }
  return out;
}
function contact(c) {
  if (!c || typeof c !== "object") return null;
  const o = { label: str(c.label, 60), name: str(c.name, 100), phone: phone(c.phone), url: url(c.url), email: str(c.email, 120), source: url(c.source) || str(c.source, 200), verifiedAt: date(c.verifiedAt), note: str(c.note, 300) };
  return o.name || o.phone || o.url || o.email ? o : null;
}
const contacts = (v) => (Array.isArray(v) ? v.map(contact).filter(Boolean).slice(0, 20) : []);

// ---------- records ----------
// Anything that looks like a full card number is cut to its last 4 digits before it is stored, wherever it was typed.
const noPan = (s) => s.replace(/\d(?:[ .-]?\d){12,18}/g, (m) => "•••• " + m.replace(/\D/g, "").slice(-4));
const CLEAN = {
  card(r) {
    return { name: noPan(str(r.name, 80)), network: pick(r.network, CARD_NETWORKS, "Other"), last4: /^\d{4}$/.test(r.last4 || "") ? r.last4 : "", issuer: noPan(str(r.issuer, 80)), use: pick(r.use, CARD_USES, "household"), phone: /\d{13}/.test(String(r.phone || "").replace(/\D/g, "")) ? "" : phone(r.phone), url: url(r.url), benefits: noPan(text(r.benefits, 2000)), notes: noPan(text(r.notes, 1000)), docIds: ids(r.docIds, 50) };
  },
  account(r) {
    const bills = (Array.isArray(r.bills) ? r.bills : []).map((b) => { const use = Number(b?.usage); return { id: isId(b?.id) ? b.id : newId(), month: /^(19|20|21)\d\d-(0[1-9]|1[0-2])$/.test(b?.month || "") ? b.month : "", amount: money(b?.amount), usage: b?.usage !== "" && b?.usage != null && Number.isFinite(use) && use >= 0 ? use : null, unit: str(b?.unit, 12), docId: isId(b?.docId) ? b.docId : "" }; }).filter((b) => b.month && b.amount);
    return { kind: pick(r.kind, HOME_KINDS, "water"), propertyId: isId(r.propertyId) ? r.propertyId : "", provider: str(r.provider, 120), accountNo: str(r.accountNo, 60), phone: phone(r.phone), url: url(r.url), notes: text(r.notes, 1000), docIds: ids(r.docIds, 300), bills: bills.sort((a, b) => a.month.localeCompare(b.month)).slice(-360), limit: money(r.limit), usageLimit: r.usageLimit !== "" && r.usageLimit != null && Number.isFinite(Number(r.usageLimit)) && Number(r.usageLimit) >= 0 ? Number(r.usageLimit) : null };
  },
  property(r) {
    const sub = (v) => (Array.isArray(v) ? v.map((x) => ({ id: isId(x?.id) ? x.id : newId(), name: str(x?.name, 80) })).filter((x) => x.name).slice(0, 60) : []);
    return { name: str(r.name, 80) || "Home", kind: pick(r.kind, ["house", "apartment", "condo", "cottage", "rental", "land", "other"], "house"), country: str(r.country, 60), city: str(r.city, 80), address: str(r.address, 200), rooms: sub(r.rooms), projects: sub(r.projects), notes: text(r.notes, 1000) };
  },
  item(r) {
    const hist = Array.isArray(r.history) ? r.history.slice(0, 300).map((h) => ({ id: isId(h?.id) ? h.id : newId(), date: date(h?.date), kind: pick(h?.kind, ["repair", "maintenance", "part", "correspondence", "note", "purchase", "replacement"], "note"), text: text(h?.text, 2000), cost: money(h?.cost), docIds: ids(h?.docIds, 40), by: str(h?.by, 100) })).filter((h) => h.text || h.docIds.length) : [];
    const parts = Array.isArray(r.parts) ? r.parts.slice(0, 100).map((p) => ({ id: isId(p?.id) ? p.id : newId(), name: str(p?.name, 140), partNo: str(p?.partNo, 80), source: url(p?.source) || str(p?.source, 200), region: str(p?.region, 40), verifiedAt: date(p?.verifiedAt), verified: bool(p?.verified) && !!(p?.source && date(p?.verifiedAt)), userReplaceable: pick(p?.userReplaceable, ["yes", "no", "unknown"], "unknown"), price: money(p?.price), priceKind: pick(p?.priceKind, ["quote", "estimate"], "estimate") })).filter((p) => p.name) : [];
    return {
      name: str(r.name) || "", category: pick(r.category, CATEGORIES, "other"), personal: bool(r.personal),
      propertyId: isId(r.propertyId) ? r.propertyId : "", roomId: isId(r.roomId) ? r.roomId : "", projectId: isId(r.projectId) ? r.projectId : "",
      photos: ids(r.photos, 30), docIds: ids(r.docIds, 200),
      brand: str(r.brand, 80), model: str(r.model, 80), serial: str(r.serial, 80), details: text(r.details, 1000),
      seller: str(r.seller, 120), purchaseDate: date(r.purchaseDate), price: money(r.price), orderNo: str(r.orderNo, 80), returnBy: date(r.returnBy),
      dims: str(r.dims, 120), fabric: str(r.fabric, 120), finish: str(r.finish, 120), colour: str(r.colour, 80), batch: str(r.batch, 80),
      installer: contact(r.installer), installDate: date(r.installDate), care: text(r.care, 2000), notes: text(r.notes, 4000),
      contacts: contacts(r.contacts), history: hist, parts, policyIds: ids(r.policyIds, 20),
      replaces: isId(r.replaces) ? r.replaces : "", replacedBy: isId(r.replacedBy) ? r.replacedBy : "",
      status: pick(r.status, ["active", "replaced", "disposed", "sold", "lost"], "active"), prov: prov(r.prov), incomplete: false,
    };
  },
  document(r) {
    return { name: str(r.name, 160) || "Document", kind: pick(r.kind, DOC_KINDS, "other"), itemIds: ids(r.itemIds, 100), note: text(r.note, 1000), versionOf: isId(r.versionOf) ? r.versionOf : "" };
  },
  policy(r) {
    const lim = Array.isArray(r.limits) ? r.limits.slice(0, 40).map((l) => ({ label: str(l?.label, 100), money: money(l?.money), src: prov({ x: l?.src }).x || null })).filter((l) => l.label) : [];
    const vers = Array.isArray(r.versions) ? r.versions.slice(0, 60).map((v) => ({ docId: isId(v?.docId) ? v.docId : "", kind: pick(v?.kind, ["policy", "endorsement", "renewal", "declarations", "other"], "policy"), effective: date(v?.effective), note: str(v?.note, 300) })).filter((v) => v.docId || v.note) : [];
    const sub = r.subject && typeof r.subject === "object" ? r.subject : {};
    return {
      type: pick(r.type, POLICY_TYPES, "home"), insurer: str(r.insurer, 120), policyNo: str(r.policyNo, 80),
      subject: { kind: pick(sub.kind, ["property", "person", "items", "vehicle", "trip"], "property"), propertyId: isId(sub.propertyId) ? sub.propertyId : "", person: str(sub.person, 100), itemIds: ids(sub.itemIds, 200), text: str(sub.text, 200) },
      effective: date(r.effective), expiry: date(r.expiry), renewal: date(r.renewal), deductible: money(r.deductible), limits: lim,
      premium: money(r.premium), premiumFreq: pick(r.premiumFreq, PREMIUM_FREQS, "yearly"),
      claimsPhone: phone(r.claimsPhone), claimsUrl: url(r.claimsUrl), claimsEmail: str(r.claimsEmail, 120), broker: contact(r.broker),
      docIds: ids(r.docIds, 100), versions: vers, notes: text(r.notes, 4000), prov: prov(r.prov),
      summary: Array.isArray(r.summary) ? r.summary.slice(0, 40).map((s) => ({ text: str(s?.text, 400), doc: isId(s?.doc) ? s.doc : "", page: Number.isInteger(s?.page) ? s.page : 0, ex: str(s?.ex, 300), uncertain: s?.uncertain !== false })).filter((s) => s.text && s.doc) : [],
    };
  },
  protection(r) {
    return {
      kind: pick(r.kind, PROTECTION_KINDS, "product"), provider: str(r.provider, 120), itemIds: ids(r.itemIds, 100), propertyId: isId(r.propertyId) ? r.propertyId : "",
      start: date(r.start), end: date(r.end), terms: text(r.terms, 4000), docIds: ids(r.docIds, 50),
      status: r.status === "confirmed" && (date(r.end) || r.lifetime === true) ? "confirmed" : "needs", lifetime: bool(r.lifetime),
      registerUrl: url(r.registerUrl), contacts: contacts(r.contacts), prov: prov(r.prov), prev: Array.isArray(r.prev) ? r.prev.slice(-20) : [],
    };
  },
  task(r) {
    const src = r.source && typeof r.source === "object" ? r.source : {};
    const log = Array.isArray(r.log) ? r.log.slice(-200).map((l) => ({ date: date(l?.date), cost: money(l?.cost), notes: text(l?.notes, 1000), docIds: ids(l?.docIds, 20), usage: Number.isFinite(Number(l?.usage)) && l?.usage !== "" && l?.usage != null ? Number(l.usage) : null })).filter((l) => l.date) : [];
    const mode = pick(r.mode, ["once", "recurring", "usage"], "once");
    const u = r.usage && typeof r.usage === "object" ? r.usage : {};
    const num = (v) => (v === "" || v == null || !Number.isFinite(Number(v)) || Number(v) < 0 ? null : Number(v));
    return {
      title: str(r.title, 140), itemId: isId(r.itemId) ? r.itemId : "", propertyId: isId(r.propertyId) ? r.propertyId : "",
      source: { kind: pick(src.kind, ["user", "manual", "suggested"], "user"), docId: isId(src.docId) ? src.docId : "", page: Number.isInteger(src.page) ? src.page : 0, ex: str(src.ex, 300) },
      confirmed: src.kind === "suggested" ? bool(r.confirmed) : true,
      mode, due: date(r.due), every: Math.min(Math.max(parseInt(r.every) || 0, 0), 1000), unit: pick(r.unit, ["days", "weeks", "months", "years"], "months"),
      usage: { unit: str(u.unit, 30), threshold: num(u.threshold), current: num(u.current), since: num(u.since) ?? 0, updated: date(u.updated) },
      last: date(r.last), provider: contact(r.provider), notes: text(r.notes, 2000), log,
    };
  },
  reminder(r) {
    const lead = Array.isArray(r.lead) ? [...new Set(r.lead.map((n) => parseInt(n)).filter((n) => n >= 0 && n <= 365))].slice(0, 5) : [0];
    return {
      kind: pick(r.kind, REMINDER_KINDS, "other"), title: str(r.title, 140), refKind: pick(r.refKind, ["item", "policy", "protection", "task", "claim", "property", ""], ""), refId: isId(r.refId) ? r.refId : "",
      date: date(r.date), time: time(r.time) || "09:00", tz: tz(r.tz), lead: lead.length ? lead : [0], lang: lang(r.lang),
      channels: (Array.isArray(r.channels) ? r.channels : ["email"]).filter((c) => c === "email" || c === "app").slice(0, 2),
      deadlineSource: str(r.deadlineSource, 300), confirmedBy: pick(r.confirmedBy, ["user", "provider", "none"], "none"), paused: bool(r.paused),
      occ: Array.isArray(r.occ) ? r.occ : [],
    };
  },
  claim(r) {
    const amt = Array.isArray(r.amounts) ? r.amounts.slice(0, 100).map((a) => ({ id: isId(a?.id) ? a.id : newId(), label: str(a?.label, 160), money: money(a?.money), kind: pick(a?.kind, ["receipt", "quote", "invoice", "estimate"], "estimate"), docId: isId(a?.docId) ? a.docId : "", itemId: isId(a?.itemId) ? a.itemId : "" })).filter((a) => a.label && a.money) : [];
    const tl = Array.isArray(r.timeline) ? r.timeline.slice(0, 200).map((t) => ({ id: isId(t?.id) ? t.id : newId(), date: date(t?.date), time: time(t?.time), text: text(t?.text, 1000), docId: isId(t?.docId) ? t.docId : "", confirmed: t?.confirmed !== false })).filter((t) => t.text) : [];
    const reqs = Array.isArray(r.requirements) ? r.requirements.slice(0, 60).map((q) => ({ id: isId(q?.id) ? q.id : newId(), text: str(q?.text, 300), source: str(q?.source, 300), done: bool(q?.done), docId: isId(q?.docId) ? q.docId : "" })).filter((q) => q.text) : [];
    const dl = Array.isArray(r.deadlines) ? r.deadlines.slice(0, 20).map((d) => ({ label: str(d?.label, 140), date: date(d?.date), source: str(d?.source, 300), confirmedBy: pick(d?.confirmedBy, ["user", "provider", "none"], "none") })).filter((d) => d.label && d.date) : [];
    const fu = Array.isArray(r.followUps) ? r.followUps.slice(0, 60).map((f) => ({ id: isId(f?.id) ? f.id : newId(), text: str(f?.text, 300), due: date(f?.due), done: bool(f?.done) })).filter((f) => f.text) : [];
    return {
      type: pick(r.type, ["warranty", "insurance"], "warranty"), title: str(r.title, 140), lang: lang(r.lang),
      incidentDate: date(r.incidentDate), discoveredDate: date(r.discoveredDate), what: text(r.what, 4000), where: str(r.where, 200),
      itemIds: ids(r.itemIds, 100), propertyId: isId(r.propertyId) ? r.propertyId : "", policyId: isId(r.policyId) ? r.policyId : "", protectionId: isId(r.protectionId) ? r.protectionId : "",
      provider: str(r.provider, 120), reference: str(r.reference, 80), status: pick(r.status, ["draft", "notified", "submitted", "in_review", "closed"], "draft"),
      notifiedDate: date(r.notifiedDate), docIds: ids(r.docIds, 200), amounts: amt, timeline: tl, requirements: reqs, deadlines: dl, followUps: fu,
      claimant: str(r.claimant, 120), contactLine: str(r.contactLine, 200), notes: text(r.notes, 4000),
    };
  },
};

// Clean one record of a kind. Keeps id and timestamps; unknown fields are dropped.
export function clean(kind, r, now = new Date().toISOString()) {
  if (!KINDS.includes(kind) || !r || typeof r !== "object") throw new Error("bad kind");
  const out = CLEAN[kind](r);
  out.id = isId(r.id) ? r.id : newId();
  out.created = typeof r.created === "string" && r.created.length < 40 ? r.created : now;
  out.updated = now;
  if (kind === "item") out.incomplete = missing(out).length > 0;
  return out;
}

// What an item record still lacks (nothing here is required to save).
export function missing(item) {
  const m = [];
  if (!item.name) m.push("name");
  if (!item.photos.length) m.push("photo");
  if (!item.purchaseDate) m.push("purchaseDate");
  if (!item.seller) m.push("seller");
  if (!item.docIds.length) m.push("receipt");
  return m;
}

// ---------- home bills ----------
const mainCur = (bills) => { const n = {}; for (const b of bills) n[b.amount.cur] = (n[b.amount.cur] || 0) + 1; return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || ""; };
const byMonth = (bills) => { const m = new Map(); for (const b of bills) { const r = m.get(b.month) || { month: b.month, amount: 0, usage: 0, unit: "" }; r.amount = Math.round((r.amount + b.amount.amount) * 100) / 100; if (b.usage != null) { r.usage = Math.round((r.usage + b.usage) * 1000) / 1000; r.unit = b.unit; } m.set(b.month, r); } return [...m.values()].sort((a, b) => b.month.localeCompare(a.month)); };
const monthBack = (m, n) => { const d = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)) - 1 - n, 1)); return d.toISOString().slice(0, 7); };
// One account: newest month, the calendar month before it (only if there is one) and the same month last year.
export function billCompare(account) {
  const cur = mainCur(account.bills || []); if (!cur) return null;
  const rows = byMonth(account.bills.filter((b) => b.amount.cur === cur)), last = rows[0];
  return { cur, rows, last, prev: rows.find((r) => r.month === monthBack(last.month, 1)) || null, yearAgo: rows.find((r) => r.month === monthBack(last.month, 12)) || null };
}
// Every account of one home, added up by month in its main currency. Currencies are never mixed.
export function homeTotals(accounts) {
  const bills = accounts.flatMap((a) => a.bills || []), cur = mainCur(bills);
  return { cur, rows: byMonth(bills.filter((b) => b.amount.cur === cur)), mixed: bills.some((b) => b.amount.cur !== cur) };
}

// ---------- where each paper belongs ----------
// What a paper is linked to decides its section. Not linked to anything yet: "sort".
export function sortDocs(v) {
  const where = new Map(), set = (ids, s) => { for (const id of ids || []) if (id && !where.has(id)) where.set(id, s); };
  for (const c of v.claim) set([...c.docIds, ...(c.timeline || []).map((x) => x.docId)], "claims");
  for (const a of v.account || []) set([...a.docIds, ...a.bills.map((b) => b.docId)], "home");
  for (const c of v.card || []) set(c.docIds, c.use === "travel" ? "travelCards" : "cards");
  for (const p of v.policy) set([...p.docIds, ...(p.versions || []).map((x) => x.docId)], p.type === "travel" ? "travelIns" : HOME_POLICIES.includes(p.type) ? "home" : "insurance");
  for (const i of v.item) set([...i.docIds, ...i.photos, ...i.history.flatMap((h) => h.docIds)], "belongings");
  for (const p of v.protection) set(p.docIds, "belongings");
  const out = { belongings: [], home: [], cards: [], travelCards: [], travelIns: [], insurance: [], claims: [], sort: [] };
  for (const d of v.document) out[where.get(d.id) || (d.itemIds.length ? "belongings" : "sort")].push(d);
  return out;
}

// ---------- the vault ----------
export const emptyVault = () => ({ v: 1, rev: 0, profile: { lang: "en", tz: "UTC", name: "", notifyEmail: "", emailReminders: false, onboarded: false }, property: [], item: [], document: [], policy: [], protection: [], task: [], reminder: [], claim: [], account: [], card: [], inbox: [], audit: [] });
export function cleanProfile(p = {}) {
  const e = str(p.notifyEmail, 200).toLowerCase();
  return { lang: lang(p.lang), tz: tz(p.tz), name: str(p.name, 100), notifyEmail: /^[^\s@<>,;:"()[\]\\]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(e) ? e : "", emailReminders: bool(p.emailReminders), onboarded: bool(p.onboarded) };
}
export function put(vault, kind, record, now) {
  const rec = clean(kind, record, now), list = vault[kind], i = list.findIndex((x) => x.id === rec.id);
  if (i >= 0) {
    rec.created = list[i].created;
    if (kind === "document") Object.assign(rec, { mime: list[i].mime, size: list[i].size, sha: list[i].sha, pages: list[i].pages, extraction: list[i].extraction, uploaded: list[i].uploaded });
    if (kind === "protection") rec.prev = protectionHistory(list[i], rec);
    if (kind === "reminder") rec.occ = list[i].occ || [];
    list[i] = rec;
  } else {
    if (kind === "document") throw new Error("documents are created by upload");
    const cap = kind === "item" ? LIMITS.items : kind === "property" ? LIMITS.props : 1000;
    if (list.length >= cap) throw new Error("too many");
    rec.prev = kind === "protection" ? [] : rec.prev; if (kind === "reminder") rec.occ = [];
    list.push(rec);
  }
  if (kind === "reminder") planOccurrences(rec, Date.parse(now || new Date().toISOString()));
  return rec;
}
// A protection's earlier terms stay on record when they change.
function protectionHistory(old, neu) {
  const prev = Array.isArray(old.prev) ? old.prev.slice(-19) : [];
  const keyOf = (p) => JSON.stringify([p.kind, p.provider, p.start, p.end, p.terms, p.status, p.docIds]);
  if (keyOf(old) !== keyOf(neu)) prev.push({ at: old.updated, kind: old.kind, provider: old.provider, start: old.start, end: old.end, terms: old.terms, status: old.status, docIds: old.docIds });
  return prev;
}
// Removing something also removes links to it; documents and history stay unless they are removed themselves.
export function remove(vault, kind, id) {
  const list = vault[kind], i = list.findIndex((x) => x.id === id);
  if (i < 0) return false;
  list.splice(i, 1);
  const drop = (arr) => (Array.isArray(arr) ? arr.filter((x) => x !== id) : arr);
  for (const it of vault.item) { it.docIds = drop(it.docIds); it.photos = drop(it.photos); it.policyIds = drop(it.policyIds); if (it.replacedBy === id) it.replacedBy = ""; if (it.replaces === id) it.replaces = ""; if (kind === "property" && it.propertyId === id) { it.propertyId = ""; it.roomId = ""; } }
  for (const p of vault.policy) { p.docIds = drop(p.docIds); p.subject.itemIds = drop(p.subject.itemIds); }
  for (const p of vault.protection) { p.docIds = drop(p.docIds); p.itemIds = drop(p.itemIds); }
  for (const c of vault.claim) { c.docIds = drop(c.docIds); c.itemIds = drop(c.itemIds); }
  for (const d of vault.document) d.itemIds = drop(d.itemIds);
  for (const a of vault.account || []) { a.docIds = drop(a.docIds); for (const b of a.bills) if (b.docId === id) b.docId = ""; }
  for (const c of vault.card || []) c.docIds = drop(c.docIds);
  if (kind === "property") vault.account = (vault.account || []).filter((a) => a.propertyId !== id);
  if (kind === "item" || kind === "policy" || kind === "protection" || kind === "task" || kind === "claim") vault.reminder = vault.reminder.filter((r) => r.refId !== id);
  return true;
}

// Record a replacement without losing the old item's history.
export function replaceItem(vault, oldId, newRecord, now) {
  const old = vault.item.find((x) => x.id === oldId);
  if (!old) throw new Error("not found");
  const rec = put(vault, "item", { ...newRecord, replaces: oldId, propertyId: newRecord.propertyId || old.propertyId, roomId: newRecord.roomId || old.roomId, category: newRecord.category || old.category }, now);
  old.replacedBy = rec.id; old.status = "replaced"; old.updated = now;
  old.history.push({ id: newId(), date: (now || new Date().toISOString()).slice(0, 10), kind: "replacement", text: "Replaced by " + (rec.name || "a new item"), cost: null, docIds: [], by: "" });
  return rec;
}

// Merge two items the person says are the same: keeps the first, fills blanks from the second, joins documents and history.
export function mergeItems(vault, keepId, dropId, now) {
  const a = vault.item.find((x) => x.id === keepId), b = vault.item.find((x) => x.id === dropId);
  if (!a || !b || a === b) throw new Error("not found");
  for (const k of ["name", "brand", "model", "serial", "details", "seller", "purchaseDate", "orderNo", "returnBy", "dims", "fabric", "finish", "colour", "batch", "care", "propertyId", "roomId", "installDate"]) if (!a[k] && b[k]) { a[k] = b[k]; if (b.prov[k]) a.prov[k] = b.prov[k]; }
  if (!a.price && b.price) a.price = b.price;
  if (!a.installer && b.installer) a.installer = b.installer;
  a.photos = [...new Set([...a.photos, ...b.photos])]; a.docIds = [...new Set([...a.docIds, ...b.docIds])]; a.policyIds = [...new Set([...a.policyIds, ...b.policyIds])];
  a.history = [...a.history, ...b.history]; a.contacts = [...a.contacts, ...b.contacts].slice(0, 20); a.parts = [...a.parts, ...b.parts];
  if (b.notes) a.notes = (a.notes ? a.notes + "\n\n" : "") + b.notes;
  for (const list of [vault.document, vault.protection]) for (const x of list) if (x.itemIds.includes(dropId)) x.itemIds = [...new Set(x.itemIds.map((i) => (i === dropId ? keepId : i)))];
  for (const c of vault.claim) if (c.itemIds.includes(dropId)) c.itemIds = [...new Set(c.itemIds.map((i) => (i === dropId ? keepId : i)))];
  for (const t of vault.task) if (t.itemId === dropId) t.itemId = keepId;
  for (const r of vault.reminder) if (r.refId === dropId) r.refId = keepId;
  for (const p of vault.policy) if (p.subject.itemIds.includes(dropId)) p.subject.itemIds = [...new Set(p.subject.itemIds.map((i) => (i === dropId ? keepId : i)))];
  vault.item = vault.item.filter((x) => x.id !== dropId);
  a.updated = now; a.incomplete = missing(a).length > 0;
  return a;
}

// ---------- duplicates ----------
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
function sim(a, b) {
  a = norm(a); b = norm(b); if (!a || !b) return 0; if (a === b) return 1;
  const A = new Set(a.split(" ")), B = new Set(b.split(" ")); let n = 0; for (const w of A) if (B.has(w)) n++;
  return n / Math.max(A.size, B.size);
}
// Possible duplicates for an item (never merged automatically). Returns [{id, why}].
export function itemDuplicates(vault, item) {
  const out = [];
  for (const o of vault.item) {
    if (o.id === item.id || o.status === "replaced") continue;
    const why = [];
    if (item.serial && o.serial && norm(item.serial) === norm(o.serial)) why.push("serial");
    if (item.model && o.model && norm(item.model) === norm(o.model) && norm(item.brand) === norm(o.brand) && (!item.purchaseDate || !o.purchaseDate || item.purchaseDate === o.purchaseDate)) why.push("model");
    if (item.orderNo && o.orderNo && norm(item.orderNo) === norm(o.orderNo) && sim(item.name, o.name) >= 0.5) why.push("order");
    if (!why.length && sim(item.name, o.name) >= 0.8 && (item.purchaseDate && item.purchaseDate === o.purchaseDate)) why.push("name");
    if (why.length) out.push({ id: o.id, why });
  }
  return out;
}
export const docDuplicate = (vault, sha, exceptId) => vault.document.find((d) => d.sha === sha && d.id !== exceptId) || null;

// ---------- dates and time zones ----------
export function tzOffset(t, zone) { // ms that the zone is ahead of UTC at instant t
  const f = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const p = Object.fromEntries(f.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - Math.floor(t / 1000) * 1000;
}
// The UTC instant of a wall-clock date and time in a zone (gaps at DST move forward, overlaps take the first).
export function zonedToUtc(d, t, zone) {
  const [y, m, day] = d.split("-").map(Number), [hh, mm] = (t || "09:00").split(":").map(Number);
  const guess = Date.UTC(y, m - 1, day, hh, mm);
  const at1 = guess - tzOffset(guess, zone), o2 = tzOffset(at1, zone), at2 = guess - o2;
  return tzOffset(at2, zone) === o2 ? at2 : Math.max(at1, at2); // a time skipped by DST moves forward
}
export const addDays = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
export function addPeriod(d, every, unit) {
  if (!d || !every) return "";
  if (unit === "days") return addDays(d, every);
  if (unit === "weeks") return addDays(d, every * 7);
  const [y, m, day] = d.split("-").map(Number), months = unit === "years" ? every * 12 : every;
  const ty = y + Math.floor((m - 1 + months) / 12), tm = (m - 1 + months) % 12, last = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  return `${ty}-${String(tm + 1).padStart(2, "0")}-${String(Math.min(day, last)).padStart(2, "0")}`;
}
export const today = (zone = "UTC", now = Date.now()) => new Date(now + tzOffset(now, zone)).toISOString().slice(0, 10);

// ---------- reminders ----------
// Each reminder fires once per lead time ("30 days before", "on the day"). Occurrences keep their own status:
// scheduled, sending, sent, failed or cancelled. Sent and failed ones stay as history; a changed date makes new ones.
export function planOccurrences(r, now = Date.now()) {
  const keep = (r.occ || []).filter((o) => o.status === "sent" || o.status === "failed");
  const had = new Map((r.occ || []).map((o) => [o.key, o]));
  const next = [];
  if (r.date && !r.paused) {
    for (const lead of r.lead) {
      const day = addDays(r.date, -lead), at = zonedToUtc(day, r.time, r.tz), key = `${r.id}:${new Date(at).toISOString()}`;
      const old = had.get(key);
      if (old && (old.status === "sent" || old.status === "failed")) continue; // already in keep
      if (old) { next.push(old); continue; }
      if (at < now - 864e5) continue; // more than a day in the past when set: not sent
      next.push({ key, at: new Date(at).toISOString(), lead, status: "scheduled", tries: 0, err: "", sentAt: "" });
    }
  }
  r.occ = [...keep, ...next].sort((a, b) => a.at.localeCompare(b.at)).slice(-40);
  return r.occ;
}
export function nextDue(vault) {
  let n = "";
  for (const r of vault.reminder) for (const o of r.occ || []) if ((o.status === "scheduled" || o.status === "sending") && (!n || (o.retryAt || o.at) < n)) n = o.retryAt || o.at;
  return n;
}
// Occurrences the server should send now. An occurrence "sending" for over 10 minutes is tried again with the same key.
export function dueOccurrences(vault, now = Date.now()) {
  const out = [];
  for (const r of vault.reminder) for (const o of r.occ || []) {
    const when = Date.parse(o.retryAt || o.at);
    if (o.status === "scheduled" && when <= now) out.push({ r, o });
    else if (o.status === "sending" && now - Date.parse(o.lockedAt || o.at) > 10 * 60e3) out.push({ r, o });
  }
  return out;
}
export const MAX_TRIES = 4;
export function markResult(o, ok, err, now = Date.now()) {
  if (ok) { o.status = "sent"; o.sentAt = new Date(now).toISOString(); o.err = ""; delete o.retryAt; return o; }
  o.tries = (o.tries || 0) + 1; o.err = String(err || "").slice(0, 200);
  if (o.tries >= MAX_TRIES) { o.status = "failed"; delete o.retryAt; }
  else { o.status = "scheduled"; o.retryAt = new Date(now + 15 * 60e3 * 2 ** (o.tries - 1)).toISOString(); }
  return o;
}

// ---------- maintenance ----------
export function taskNext(t) {
  if (t.mode === "once") return { due: t.last ? "" : t.due, done: !!t.last };
  if (t.mode === "recurring") return { due: t.last ? addPeriod(t.last, t.every, t.unit) : t.due, done: false };
  // usage: only with real numbers from the person (or an integration)
  const u = t.usage;
  if (u.threshold == null || u.current == null) return { due: "", usageLeft: null, needsUsage: true };
  const left = u.threshold - (u.current - (u.since || 0));
  return { due: "", usageLeft: left, overdue: left <= 0 };
}
export function completeTask(t, { date: d, cost, notes, docIds, usage } = {}) {
  const when = date(d) || new Date().toISOString().slice(0, 10);
  t.log.push({ date: when, cost: money(cost), notes: text(notes, 1000), docIds: ids(docIds, 20), usage: Number.isFinite(Number(usage)) && usage !== "" && usage != null ? Number(usage) : null });
  t.last = when;
  if (t.mode === "usage") { if (Number.isFinite(Number(usage)) && usage !== "" && usage != null) t.usage.current = Number(usage); t.usage.since = t.usage.current ?? 0; }
  return taskNext(t);
}

// ---------- protection and insurance on a date ----------
// Says what the records show for a given date. "unknown" whenever a needed date is missing. Never a coverage promise.
export function statusOn(rec, day) {
  const start = rec.start || rec.effective || "", end = rec.end || rec.expiry || "";
  if (rec.lifetime && (!start || start <= day)) return rec.status === "confirmed" ? "active" : "unconfirmed";
  if (!start && !end) return "unknown";
  if (start && day < start) return "not_started";
  if (end && day > end) return "ended";
  if (!end || !start) return "unknown";
  return rec.status === "needs" ? "unconfirmed" : "active";
}
export function protectionsFor(vault, itemIds, day) {
  const set = new Set(itemIds), out = [];
  for (const p of vault.protection) if (p.itemIds.some((i) => set.has(i))) out.push({ kind: "protection", rec: p, on: statusOn(p, day) });
  for (const p of vault.policy) {
    const linked = p.subject.itemIds.some((i) => set.has(i)) || vault.item.some((it) => set.has(it.id) && (it.policyIds.includes(p.id) || (p.subject.kind === "property" && it.propertyId && it.propertyId === p.subject.propertyId)));
    if (linked) out.push({ kind: "policy", rec: p, on: statusOn({ start: p.effective, end: p.expiry, status: "confirmed" }, day) });
  }
  return out;
}
