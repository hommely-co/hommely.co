// Home Passport checks: node scripts/passport-test.mjs (runs fully in memory; no network, no real accounts).
process.env.HOMFETTI_MEMORY = "1";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { newAccount, openSession, codeEmail, codeFrom } from "../netlify/lib/homfetti-account.mjs";
import { handle, upload } from "../netlify/lib/passport-api.mjs";
import fileFn from "../netlify/functions/passport-file.mjs";
import apiFn from "../netlify/functions/passport.mjs";
import { runReminders } from "../netlify/lib/passport-scheduler.mjs";
import { sent } from "../netlify/lib/passport-notify.mjs";
import { vet } from "../netlify/lib/passport-ai.mjs";
import { checkFile } from "../netlify/lib/passport-files.mjs";
import { gmailMessage } from "../netlify/lib/passport-mail.mjs";
import * as M from "../site/passport/lib/model.mjs";
import { buildPackage, packageText, fmtMoney } from "../site/passport/lib/claim.mjs";
import { claimPdf } from "../site/passport/lib/pdf.mjs";
import { makeZip, readZip } from "../site/passport/lib/zip.mjs";
import { candidates, gmailQuery, findAmount, findOrder } from "../site/passport/lib/match.mjs";
import { ERR } from "../site/passport/lib/errors.mjs";

const ids = globalThis.__homfettiMemory ||= new Map();
function person() { const acct = randomBytes(32).toString("hex"), a = newAccount(), token = openSession(a); ids.set("a/" + acct, { s: JSON.stringify(a), e: "1" }); return { acct, token }; }
const A = person(), B = person();
const api = (who, body) => handle({ ...who, lang: "en", ...body });
const jpeg = (n = 0) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from("JFIF photo " + n + " ".repeat(40)), Buffer.from([0xff, 0xd9])]);
const pdf = (body = "Receipt") => Buffer.from(`%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n2 0 obj << /Type /Page >> endobj\n(${body})\n%%EOF`);
let pass = 0; const ok = (name) => { pass++; if (process.env.VERBOSE) console.log("  ✓", name); };

// ---------- sign-in and ownership ----------
await assert.rejects(api({ acct: A.acct, token: "f".repeat(48) }, { op: "load" }), (e) => e.code === "SIGN_IN"); ok("wrong token refused");
await assert.rejects(handle({ op: "load" }), (e) => e.code === "SIGN_IN"); ok("no token refused");
assert.equal((await api({}, { op: "status" })).vault, true); ok("status open");

const up = await upload(pdf("BestBuy receipt total 1299.99"), { acct: A.acct, token: A.token, name: "receipt.pdf", kind: "receipt" });
assert.ok(up.document?.id); assert.equal(up.document.mime, "application/pdf"); assert.equal(up.document.pages, 1); ok("upload pdf");
const docA = up.document.id;
// B cannot see or link A's document, even knowing its id.
await assert.rejects(api(B, { op: "fileLink", docId: docA }), (e) => e.code === "NOT_FOUND"); ok("cross-account link denied");
await assert.rejects(api(B, { op: "extract", docId: docA }), (e) => e.code === "NOT_FOUND"); ok("cross-account extract denied");
await assert.rejects(api(B, { op: "remove", kind: "document", id: docA }), (e) => e.code === "NOT_FOUND"); ok("cross-account delete denied");
assert.equal((await api(B, { op: "load" })).vault.document.length, 0); ok("B's vault is empty");
// A's signed link works; a forged link for B's account, or a tampered one, doesn't.
const link = (await api(A, { op: "fileLink", docId: docA })).links[docA];
let res = await fileFn(new Request("https://x.test" + link));
assert.equal(res.status, 200); assert.equal(res.headers.get("content-type"), "application/pdf"); assert.match(res.headers.get("content-security-policy"), /sandbox/);
assert.deepEqual(Buffer.from(await res.arrayBuffer()), pdf("BestBuy receipt total 1299.99")); ok("original bytes returned exactly");
const t = new URL("https://x.test" + link).searchParams.get("t");
const forged = t.replace(A.acct, B.acct);
assert.equal((await fileFn(new Request("https://x.test/api/passport-file?t=" + forged))).status, 403); ok("forged link refused");
assert.equal((await fileFn(new Request("https://x.test/api/passport-file?t=" + t.slice(0, -1) + (t.endsWith("a") ? "b" : "a")))).status, 403); ok("tampered link refused");
const { signLink, store } = await import("../netlify/lib/passport-store.mjs");
const old = signLink(A.acct, docA, 1000, Date.now() - 10 * 60e3);
assert.equal((await fileFn(new Request("https://x.test/api/passport-file?t=" + old))).status, 403); ok("expired link refused");
// Stored bytes are encrypted, not the original.
const raw = globalThis.__passportMemory.get(`f/${A.acct}/${docA}`).b;
assert.ok(!Buffer.from(raw).toString("latin1").includes("BestBuy")); ok("file encrypted at rest");
assert.ok(!globalThis.__passportMemory.get("v/" + A.acct).s.includes("receipt.pdf")); ok("vault encrypted at rest");
// Someone swapping A's ciphertext into B's slot can't read it.
globalThis.__passportMemory.set(`f/${B.acct}/${docA}`, globalThis.__passportMemory.get(`f/${A.acct}/${docA}`));
const { getFile } = await import("../netlify/lib/passport-store.mjs");
await assert.rejects(getFile(B.acct, docA)); globalThis.__passportMemory.delete(`f/${B.acct}/${docA}`); ok("ciphertext bound to its account");
// Originals persist: loading again (as after a reload) still has the document and the same bytes.
assert.equal((await api(A, { op: "load" })).vault.document[0].sha, up.document.sha);
res = await fileFn(new Request("https://x.test" + (await api(A, { op: "fileLink", docId: docA })).links[docA]));
assert.equal((await res.arrayBuffer()).byteLength, pdf("BestBuy receipt total 1299.99").length); ok("original persists after reload");

// ---------- upload validation ----------
await assert.rejects(upload(Buffer.from("<html><script>alert(1)</script></html>"), { ...A, name: "x.pdf" }), (e) => e.code === "FILE_TYPE"); ok("html refused");
await assert.rejects(upload(Buffer.from("<svg onload=alert(1)>"), { ...A, name: "x.svg" }), (e) => e.code === "FILE_TYPE"); ok("svg refused");
await assert.rejects(upload(Buffer.from("%PDF-1.4 /OpenAction << /S /JavaScript /JS (app.alert(1)) >>"), { ...A, name: "x.pdf" }), (e) => e.code === "FILE_UNSAFE"); ok("pdf with script refused");
await assert.rejects(upload(Buffer.concat([jpeg(), Buffer.alloc(4.2e6)]), { ...A, name: "big.jpg" }), (e) => e.code === "TOO_BIG"); ok("oversize refused");
await assert.rejects(upload(jpeg(), { ...A, name: "p.pdf", mime: "application/pdf" }), (e) => e.code === "FILE_TYPE"); ok("mismatched type refused");
{ const r = await upload(Buffer.concat([jpeg(), Buffer.from("mislabelled")]), { ...A, name: "phone.webp", mime: "image/webp" }); assert.equal((r.document || r.duplicateOf).mime, "image/jpeg"); if (r.document) await api(A, { op: "remove", kind: "document", id: r.document.id }); ok("a phone photo with the wrong label is still accepted"); }
assert.equal(checkFile(Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypheic"), Buffer.alloc(20)])).mime, "image/heic"); ok("heic accepted");
// Duplicate documents are caught and the person chooses.
const dup = await upload(pdf("BestBuy receipt total 1299.99"), { ...A, name: "again.pdf" });
assert.equal(dup.duplicateOf?.id, docA); ok("duplicate document detected");
const kept = await upload(pdf("BestBuy receipt total 1299.99"), { ...A, name: "again.pdf", dup: "keep" });
assert.ok(kept.document.id && kept.document.id !== docA); ok("keep both works");
await api(A, { op: "remove", kind: "document", id: kept.document.id });
assert.equal(globalThis.__passportMemory.has(`f/${A.acct}/${kept.document.id}`), false); ok("removing a document deletes its file");

// ---------- extraction: not configured, failure, and vetting ----------
let ex = await api(A, { op: "extract", docId: docA });
assert.equal(ex.document.extraction.status, "unavailable"); assert.equal(ex.document.extraction.code, "AI_NOT_CONFIGURED"); ok("AI not configured is honest");
const v1 = vet({ docKind: "receipt", readable: true, summary: "Best Buy receipt", possibleIdentity: "", fields: [
  { key: "seller", value: "Best Buy", confidence: "high", page: 1, excerpt: "BEST BUY #123" },
  { key: "model", value: "QN65Q80C", confidence: "high", page: 1, excerpt: "Samsung 65in QN65Q80C" },
  { key: "serial", value: "QN65Q80C", confidence: "high", page: 1, excerpt: "Model QN65Q80C" },
  { key: "purchaseDate", value: "2024-02-30", confidence: "high", page: 1, excerpt: "Feb 30 2024" },
  { key: "price", value: "1,299.99", confidence: "high", page: 1, excerpt: "TOTAL $1,299.99" },
  { key: "currency", value: "CAD", confidence: "low", page: 1, excerpt: "$" },
  { key: "warrantyEnd", value: "2026-02-01", confidence: "medium", page: 1, excerpt: "" },
  { key: "orderNo", value: "ORD-999", confidence: "high", page: 1, excerpt: "Order 12345" },
], lines: [{ name: "Samsung TV", brand: "Samsung", model: "QN65Q80C", serial: "QN65Q80C", quantity: 1, price: "1299.99", page: 1, excerpt: "Samsung 65in QN65Q80C 1299.99", confidence: "high" }, { name: "HDMI cable", brand: "", model: "", serial: "", quantity: 2, price: "19.99", page: 1, excerpt: "HDMI cable x2 19.99", confidence: "medium" }], maintenance: [{ title: "Clean filter", every: 3, unit: "months", page: 4, excerpt: "" }], coverage: [] });
assert.equal(v1.fields.seller.value, "Best Buy");
assert.equal(v1.fields.serial, undefined, "model number never becomes a serial");
assert.equal(v1.fields.purchaseDate, undefined, "impossible date dropped");
assert.equal(v1.fields.warrantyEnd, undefined, "warranty date without source dropped");
assert.equal(v1.fields.orderNo, undefined, "order number not in its excerpt dropped");
assert.equal(v1.fields.price.value, "1299.99"); assert.equal(v1.fields.currency.review, true, "uncertain currency flagged");
assert.equal(v1.lines.length, 2); assert.equal(v1.lines[0].serial, "", "line serial that is the model dropped");
assert.equal(v1.maintenance.length, 0, "maintenance without quote dropped"); ok("extraction vetting");
const v2 = vet({ docKind: "product_photo", readable: true, summary: "", possibleIdentity: "Looks like a Dyson hair dryer", fields: [{ key: "name", value: "Hair dryer", confidence: "medium", page: 1, excerpt: "" }, { key: "model", value: "HD07", confidence: "low", page: 1, excerpt: "" }, { key: "serial", value: "X1", confidence: "low", page: 1, excerpt: "" }], lines: [], maintenance: [], coverage: [] });
assert.equal(v2.fields.name.origin, "unverified"); assert.equal(v2.fields.model, undefined); assert.equal(v2.fields.serial, undefined); assert.match(v2.possibleIdentity, /Dyson/); ok("photo only suggests");
const v3 = vet({ docKind: "receipt", fields: [{ key: "serial", value: "SN778812", confidence: "high", page: 1, excerpt: "S/N: SN778812" }, { key: "purchaseDate", value: "2025-03-04", confidence: "low", page: 1, excerpt: "03/04/2025" }], lines: [], maintenance: [], coverage: [] });
assert.equal(v3.fields.serial.value, "SN778812"); assert.equal(v3.fields.purchaseDate.review, true); ok("labelled serial kept, ambiguous date flagged");
// AI failure path: a configured but failing gateway keeps a manual route.
process.env.ANTHROPIC_API_KEY = "k"; process.env.ANTHROPIC_BASE_URL = "http://127.0.0.1:9";
ex = await api(A, { op: "extract", docId: docA });
assert.equal(ex.document.extraction.status, "failed"); assert.ok(["AI_TIMEOUT", "AI_BUSY", "AI_BAD"].includes(ex.document.extraction.code)); assert.ok(ex.document.extraction.message); ok("AI failure keeps manual route");
delete process.env.ANTHROPIC_API_KEY; delete process.env.ANTHROPIC_BASE_URL;

// ---------- records ----------
const home = (await api(A, { op: "put", kind: "property", record: { name: "Loretto house", country: "Canada", rooms: [{ name: "Living room" }] } })).record;
const casa = (await api(A, { op: "put", kind: "property", record: { name: "Casa Medellín", country: "Colombia" } })).record;
assert.equal(home.rooms.length, 1); assert.notEqual(home.id, casa.id); ok("multiple properties in different countries");
const bare = (await api(A, { op: "put", kind: "item", record: { name: "" } })).record;
assert.equal(bare.incomplete, true); ok("incomplete item saves with nothing required");
const tv = (await api(A, { op: "put", kind: "item", record: { name: "Samsung TV", category: "electronics", brand: "Samsung", model: "QN65Q80C", serial: "SN778812", seller: "Best Buy", purchaseDate: "2024-11-29", price: { amount: 1299.99, cur: "CAD" }, propertyId: home.id, roomId: home.rooms[0].id, docIds: [docA], prov: { price: { o: "extracted", doc: docA, page: 1, ex: "TOTAL $1,299.99" }, serial: { o: "user" } } } })).record;
assert.equal(tv.prov.price.o, "extracted"); ok("provenance kept");
assert.deepEqual((await api(A, { op: "load" })).vault.document.find((d) => d.id === docA).itemIds, [tv.id]); ok("document linked back to item");
const tv2 = await api(A, { op: "put", kind: "item", record: { name: "TV living room", brand: "samsung", model: "qn65q80c", purchaseDate: "2024-11-29" } });
assert.equal(tv2.duplicates[0]?.id, tv.id); ok("possible duplicate item detected");
const merged = (await api(A, { op: "merge", keepId: tv.id, dropId: tv2.record.id })).record;
assert.equal(merged.id, tv.id); assert.equal((await api(A, { op: "load" })).vault.item.filter((i) => i.name.includes("TV")).length, 1); ok("merge");
const sofa = (await api(A, { op: "put", kind: "item", record: { name: "Sofa", category: "furniture", dims: "220 x 95 x 85 cm", fabric: "Bouclé", colour: "Oat", batch: "B-2291" } })).record;
assert.equal(sofa.batch, "B-2291"); ok("furniture fields");
// Replacement keeps history.
const newTv = (await api(A, { op: "replace", oldId: tv.id, record: { name: "LG OLED" } })).record;
const vault1 = (await api(A, { op: "load" })).vault, oldTv = vault1.item.find((i) => i.id === tv.id);
assert.equal(oldTv.status, "replaced"); assert.equal(oldTv.replacedBy, newTv.id); assert.equal(newTv.replaces, tv.id); assert.equal(oldTv.docIds[0], docA); assert.equal(newTv.propertyId, home.id); ok("replacement keeps old history");
// Protection versions.
let prot = (await api(A, { op: "put", kind: "protection", record: { kind: "product", provider: "Samsung", itemIds: [tv.id], start: "2024-11-29", end: "2025-11-29", status: "confirmed", docIds: [docA] } })).record;
prot = (await api(A, { op: "put", kind: "protection", record: { ...prot, kind: "extended", end: "2027-11-29" } })).record;
assert.equal(prot.prev.length, 1); assert.equal(prot.prev[0].end, "2025-11-29"); ok("protection versions kept");
const unconf = (await api(A, { op: "put", kind: "protection", record: { kind: "card", provider: "Visa", itemIds: [tv.id], status: "confirmed" } })).record;
assert.equal(unconf.status, "needs"); ok("protection without dates needs confirmation");
assert.equal(M.statusOn(prot, "2026-05-01"), "active"); assert.equal(M.statusOn({ ...prot, end: "2025-11-29" }, "2026-05-01"), "ended"); assert.equal(M.statusOn(unconf, "2026-05-01"), "unknown"); ok("status judged on the incident date");
const pol = (await api(A, { op: "put", kind: "policy", record: { type: "home", insurer: "Maple Mutual", policyNo: "HM-1", subject: { kind: "property", propertyId: home.id }, effective: "2025-06-01", expiry: "2026-06-01", deductible: { amount: 1000, cur: "CAD" }, versions: [{ docId: docA, kind: "endorsement", effective: "2025-09-01", note: "Added sewer backup" }] } })).record;
const onDay = M.protectionsFor((await api(A, { op: "load" })).vault, [tv.id], "2025-07-01");
assert.ok(onDay.some((p) => p.kind === "policy" && p.on === "active")); assert.equal(M.protectionsFor((await api(A, { op: "load" })).vault, [tv.id], "2026-07-01").find((p) => p.kind === "policy").on, "ended"); ok("policy judged on incident date");
assert.equal(pol.versions[0].kind, "endorsement"); ok("policy versions and endorsements");

// ---------- maintenance ----------
let task = (await api(A, { op: "put", kind: "task", record: { title: "Replace furnace filter", propertyId: home.id, mode: "recurring", every: 3, unit: "months", due: "2026-01-15" } })).record;
let done = await api(A, { op: "completeTask", id: task.id, date: "2026-01-20", cost: { amount: 25, cur: "CAD" } });
assert.equal(done.next.due, "2026-04-20"); ok("recurring next due");
const usage = (await api(A, { op: "put", kind: "task", record: { title: "Service generator", mode: "usage", usage: { unit: "hours", threshold: 100 } } })).record;
assert.equal(M.taskNext(usage).needsUsage, true); ok("usage reminder needs real usage");
const u2 = await api(A, { op: "usage", id: usage.id, current: 120 });
assert.equal(u2.next.overdue, true); ok("usage threshold");
assert.equal(M.addPeriod("2026-01-31", 1, "months"), "2026-02-28"); ok("month ends");
const sug = (await api(A, { op: "put", kind: "task", record: { title: "Descale", mode: "recurring", every: 6, unit: "months", source: { kind: "suggested", docId: docA, page: 3, ex: "Descale every 6 months" } } })).record;
assert.equal(sug.confirmed, false); ok("suggested tasks wait for confirmation");

// ---------- reminders: time zones, changes, duplicates, retries ----------
await api(A, { op: "profile", profile: { tz: "America/Toronto", lang: "en", notifyEmail: "owner@example.com", emailReminders: true } });
const at = M.zonedToUtc("2026-03-08", "09:00", "America/Toronto"); assert.equal(new Date(at).toISOString(), "2026-03-08T13:00:00.000Z"); // DST starts that day in Toronto
assert.equal(new Date(M.zonedToUtc("2026-01-10", "09:00", "America/Toronto")).toISOString(), "2026-01-10T14:00:00.000Z");
assert.equal(new Date(M.zonedToUtc("2026-06-01", "08:30", "America/Bogota")).toISOString(), "2026-06-01T13:30:00.000Z");
assert.equal(new Date(M.zonedToUtc("2026-03-08", "02:30", "America/Toronto")).toISOString(), "2026-03-08T07:30:00.000Z"); ok("time zones and DST");
const NOW = Date.parse("2026-05-01T12:00:00Z");
const realNow = Date.now; Date.now = () => NOW;
let rem = (await api(A, { op: "put", kind: "reminder", record: { kind: "warranty", title: "TV warranty ends", refKind: "protection", refId: prot.id, date: "2026-05-10", time: "09:00", lead: [7, 0] } })).record;
assert.equal(rem.tz, "America/Toronto"); assert.equal(rem.occ.length, 2); assert.equal(rem.occ[0].at, "2026-05-03T13:00:00.000Z"); ok("reminder occurrences planned");
assert.equal(globalThis.__passportMemory.get("q/" + A.acct) && JSON.parse(globalThis.__passportMemory.get("q/" + A.acct).s).next, "2026-05-03T13:00:00.000Z"); ok("queue holds only the time");
// Nothing due yet.
let rep = await runReminders({ now: NOW }); assert.equal(rep.sent, 0);
rep = await runReminders({ now: Date.parse("2026-05-03T13:01:00Z") });
assert.equal(rep.sent, 1); assert.equal(sent.length, 1); assert.equal(sent[0].to, "owner@example.com"); assert.match(sent[0].subject, /Warranty ending/);
rep = await runReminders({ now: Date.parse("2026-05-03T13:20:00Z") }); assert.equal(sent.length, 1, "never sent twice"); ok("sent once, no duplicates");
// Date changes: the sent one stays as history; new ones are planned for the new date; the old unsent one goes.
rem = (await api(A, { op: "put", kind: "reminder", record: { ...rem, date: "2026-06-10" } })).record;
assert.equal(rem.occ.filter((o) => o.status === "sent").length, 1); assert.equal(rem.occ.filter((o) => o.status === "scheduled").length, 2); assert.ok(!rem.occ.some((o) => o.at === "2026-05-10T13:00:00.000Z")); ok("changed date replans");
// Failures retry, then fail clearly.
process.env.PASSPORT_TEST_FAIL_SEND = "1";
let tnow = Date.parse("2026-06-03T13:01:00Z");
rep = await runReminders({ now: tnow }); assert.equal(rep.retry, 1);
let occ = (await api(A, { op: "load" })).vault.reminder.find((r) => r.id === rem.id).occ.find((o) => o.at === "2026-06-03T13:00:00.000Z");
assert.equal(occ.status, "scheduled"); assert.equal(occ.tries, 1); assert.ok(occ.retryAt);
for (let i = 0; i < 6; i++) { tnow += 5 * 3600e3; await runReminders({ now: tnow }); }
occ = (await api(A, { op: "load" })).vault.reminder.find((r) => r.id === rem.id).occ.find((o) => o.at === "2026-06-03T13:00:00.000Z");
assert.equal(occ.status, "failed"); assert.equal(occ.tries, M.MAX_TRIES); assert.ok(occ.err); ok("failures retry then show failed");
delete process.env.PASSPORT_TEST_FAIL_SEND;
// A stuck "sending" (crash mid-send) is retried with the same key.
const vv = M.emptyVault(); vv.reminder.push({ id: "r1aaaaaaaa", occ: [{ key: "k1", at: "2026-01-01T00:00:00.000Z", status: "sending", lockedAt: "2026-01-01T00:00:00.000Z" }] });
assert.equal(M.dueOccurrences(vv, Date.parse("2026-01-01T00:05:00Z")).length, 0); assert.equal(M.dueOccurrences(vv, Date.parse("2026-01-01T00:11:00Z")).length, 1); ok("stuck send retried after lock");
// Claim deadlines record their source and confirmation.
const cd = (await api(A, { op: "put", kind: "reminder", record: { kind: "claim", title: "Send proof of loss", date: "2026-07-01", deadlineSource: "Adjuster email 2026-05-02", confirmedBy: "provider" } })).record;
assert.equal(cd.confirmedBy, "provider"); assert.equal(cd.deadlineSource, "Adjuster email 2026-05-02"); ok("claim deadline source kept");
// App-only reminders don't email.
await api(A, { op: "profile", profile: { emailReminders: false } });
const n0 = sent.length;
await api(A, { op: "put", kind: "reminder", record: { kind: "maintenance", title: "Filter", date: "2026-06-20", lead: [0] } });
await runReminders({ now: Date.parse("2026-06-20T14:00:00Z") });
assert.equal(sent.length, n0); ok("email off: nothing emailed");
Date.now = realNow;
// Spanish reminder email.
const { reminderEmail } = await import("../netlify/lib/passport-notify.mjs");
assert.match(reminderEmail({ kind: "renewal", title: "Seguro casa", date: "2026-08-01", lang: "es" }, { lead: 30 }, "https://hommely.co").subject, /Renovación del seguro/); ok("Spanish reminder email");
assert.match(reminderEmail({ kind: "renewal", title: "x", date: "2026-08-01", lang: "en" }, { lead: 30 }, "https://hommely.co").html, /alt="Nook"/); ok("reminder email shows Nook");

// ---------- claims: package, PDF, ZIP ----------
const photo = (await upload(jpeg(7), { ...A, name: "water damage.jpg", kind: "damage_photo" })).document;
const est = (await upload(pdf("Estimate from plumber"), { ...A, name: "Estimate — plomero.pdf", kind: "estimate" })).document;
let claim = (await api(A, { op: "put", kind: "claim", record: { type: "insurance", lang: "es", title: "Fuga de agua", incidentDate: "2025-12-02", discoveredDate: "2025-12-03", what: "Se rompió la manguera de la lavadora y mojó el piso.", where: "Loretto house", itemIds: [tv.id, sofa.id], policyId: pol.id, docIds: [photo.id], amounts: [{ label: "Reparación del piso", money: { amount: 2400, cur: "CAD" }, kind: "estimate", docId: est.id }, { label: "TV", money: { amount: 1299.99, cur: "CAD" }, kind: "receipt", docId: docA }, { label: "Alfombra comprada en Colombia", money: { amount: 450000, cur: "COP" }, kind: "receipt" }], timeline: [{ date: "2025-12-03", time: "08:10", text: "Encontré agua en la sala." }, { date: "2025-12-04", text: "Sin confirmar", confirmed: false }], requirements: [{ text: "Fotos antes de limpiar", source: "Maple Mutual claims page", done: true }] } })).record;
const v = (await api(A, { op: "load" })).vault, pkg = buildPackage(v, claim, new Date("2026-01-05"));
assert.equal(pkg.attachments[0].docId, photo.id, "claim photos first");
assert.deepEqual(pkg.attachments.map((a) => a.docId).sort(), [photo.id, docA, est.id].sort(), "every referenced file exactly once");
assert.equal(new Set(pkg.attachments.map((a) => a.file)).size, pkg.attachments.length);
assert.ok(pkg.attachments.find((a) => a.docId === est.id).file.startsWith("attachments/03-Estimate-plomero") || pkg.attachments.find((a) => a.docId === est.id).file.includes("Estimate-plomero"));
assert.equal(pkg.multiCurrency, true); assert.deepEqual(pkg.totals.find((t) => t.cur === "CAD"), { cur: "CAD", documented: 1299.99, estimated: 2400 }); assert.equal(pkg.totals.find((t) => t.cur === "COP").documented, 450000); ok("amounts never mixed across currencies; estimates separate");
assert.ok(!pkg.timeline.some((t) => t.text === "Sin confirmar"), "unconfirmed timeline entries left out");
assert.equal(pkg.amounts[0].kindLabel, "ESTIMACIÓN"); assert.match(pkg.letter, /Maple Mutual/); assert.match(pkg.letter, /HM-1/); assert.match(pkg.letter, /2025-12-02/);
assert.ok(pkg.protections[0].on.includes("vigente")); ok("policy on incident date in package");
assert.ok(pkg.missing.some((m) => m.startsWith("Comprobante de compra de Sofa"))); ok("missing documents listed");
assert.ok(!/cubiert|covered/i.test(pkg.letter)); ok("no coverage promised");
const bytesPdf = claimPdf(pkg, fmtMoney);
assert.equal(Buffer.from(bytesPdf.subarray(0, 5)).toString(), "%PDF-"); assert.ok(Buffer.from(bytesPdf).toString("latin1").includes("ESTIMACI\xd3N"), "Spanish accents in PDF"); ok("PDF summary");
const files = [{ name: "summary.pdf", data: bytesPdf }, { name: "summary.txt", data: packageText(pkg) }];
for (const a of pkg.attachments) { const l = (await api(A, { op: "fileLink", docId: a.docId })).links[a.docId]; files.push({ name: a.file, data: new Uint8Array(await (await fileFn(new Request("https://x.test" + l))).arrayBuffer()) }); }
const zip = readZip(makeZip(files));
assert.equal(zip.length, 2 + pkg.attachments.length);
assert.deepEqual(Buffer.from(zip.find((f) => f.name === pkg.attachments.find((a) => a.docId === docA).file).data), pdf("BestBuy receipt total 1299.99"));
assert.deepEqual(Buffer.from(zip.find((f) => f.name === pkg.attachments.find((a) => a.docId === photo.id).file).data), jpeg(7)); ok("ZIP holds the right originals byte for byte");
const en = buildPackage(v, { ...claim, lang: "en", type: "warranty", protectionId: prot.id, policyId: "" }, new Date("2026-01-05"));
assert.match(en.letter, /warranty/); assert.ok(en.protections[0].on.includes("in effect")); ok("English warranty package");

// ---------- email matching ----------
const item = { name: "Dyson hair dryer", brand: "Dyson", model: "HD07", serial: "", seller: "Sephora", purchaseDate: "2025-03-14", orderNo: "" };
const q = gmailQuery(item, { after: "2025-02-01", before: "2025-04-30" });
assert.match(q, /"HD07"/); assert.match(q, /after:2025\/02\/01/); ok("gmail query");
const msgs = [
  { id: "m1", from: "Sephora <orders@e.sephora.com>", subject: "Your Sephora order #SP1234567 confirmation", date: "2025-03-14T18:00:00Z", text: "Thanks! Dyson Supersonic HD07 hair dryer. Order total: CA$599.99", attachments: [{ id: "a1", name: "receipt.pdf", mime: "application/pdf" }] },
  { id: "m2", from: "News <news@shop.com>", subject: "Spring sale", date: "2025-03-10T00:00:00Z", text: "Big discounts on hair tools", attachments: [] },
  { id: "m3", from: "Dyson <support@dyson.com>", subject: "Register your HD07", date: "2025-03-20T00:00:00Z", text: "Register your machine", attachments: [] },
];
const c = candidates(item, msgs);
assert.equal(c[0].messageId, "m1"); assert.equal(c[0].amount.amount, 599.99); assert.equal(c[0].amount.cur, "CAD"); assert.equal(c[0].orderNo, "SP1234567"); assert.ok(c[0].why.includes("model") && c[0].why.includes("seller") && c[0].why.includes("date")); assert.equal(c[0].attachment.id, "a1");
assert.ok(!c.some((x) => x.messageId === "m2")); assert.ok(!c[0].why.includes("serial"), "model is not a serial"); ok("email candidates with reasons");
assert.deepEqual(findAmount("Total pagado: 1.234,50 EUR"), { amount: 1234.5, cur: "EUR", label: "Total pagado" }); assert.equal(findOrder("Pedido n.º 4455-AB"), "4455-AB"); ok("Spanish receipts");
const gm = gmailMessage({ id: "x", internalDate: "1710439200000", payload: { headers: [{ name: "From", value: "A <a@b.com>" }, { name: "Subject", value: "Order" }], parts: [{ mimeType: "text/html", body: { data: Buffer.from("<p>Total: $5.00</p><script>x</script>").toString("base64url") } }, { filename: "r.pdf", mimeType: "application/pdf", body: { attachmentId: "att1", size: 10 } }] } });
assert.equal(gm.text.includes("script"), false); assert.equal(gm.attachments[0].id, "att1"); ok("gmail message parsing");
// Without OAuth credentials, email connection reports unavailable and never pretends.
const st = await api(A, { op: "load" });
assert.equal(st.email.google.configured, false); assert.equal(st.email.google.connected, false);
await assert.rejects(api(A, { op: "emailConnect", provider: "google" }), (e) => e.code === "OAUTH_NOT_CONFIGURED");
await assert.rejects(api(A, { op: "emailSearch", provider: "google", itemId: tv.id }), (e) => e.code === "EMAIL_NOT_CONNECTED"); ok("email unavailable until configured");
// With credentials configured: connect URL, then disconnect removes the token.
process.env.PASSPORT_GOOGLE_CLIENT_ID = "cid"; process.env.PASSPORT_GOOGLE_CLIENT_SECRET = "sec";
const cu = new URL((await api(A, { op: "emailConnect", provider: "google" })).url);
assert.equal(cu.hostname, "accounts.google.com"); assert.equal(cu.searchParams.get("scope"), "https://www.googleapis.com/auth/gmail.readonly"); assert.equal(cu.searchParams.get("access_type"), "offline"); ok("official OAuth URL, read-only scope");
const { putToken, getToken } = await import("../netlify/lib/passport-store.mjs");
await putToken(A.acct, "google", { refresh: "r", access: "a", exp: Date.now() + 3600e3 });
assert.equal((await api(A, { op: "load" })).email.google.connected, true);
assert.ok(!globalThis.__passportMemory.get(`o/${A.acct}/google`).s.includes('"r"'), "token encrypted");
const realFetch = globalThis.fetch; globalThis.fetch = async () => new Response("", { status: 200 });
const dc = await api(A, { op: "emailDisconnect", provider: "google" });
globalThis.fetch = realFetch;
assert.equal(dc.email.google.connected, false); assert.equal(await getToken(A.acct, "google"), null); ok("disconnect removes email access");
delete process.env.PASSPORT_GOOGLE_CLIENT_ID; delete process.env.PASSPORT_GOOGLE_CLIENT_SECRET;

// ---------- errors in both languages, HTTP wrapper ----------
for (const k of Object.keys(ERR)) assert.ok(ERR[k].en && ERR[k].es, k);
res = await apiFn(new Request("https://x.test/api/passport", { method: "POST", body: JSON.stringify({ op: "load", lang: "es", acct: A.acct, token: "0".repeat(48) }) }));
assert.equal(res.status, 401); assert.match((await res.json()).error, /sesión/); ok("Spanish error over HTTP");
res = await fileFn(new Request("https://x.test/api/passport-file", { method: "POST", body: pdf(), headers: { "x-pp-acct": B.acct, "x-pp-token": A.token } }));
assert.equal(res.status, 401); ok("upload with someone else's token refused");

// ---------- export and delete everything ----------
await assert.rejects(api(A, { op: "deleteAll", confirm: "yes" }), (e) => e.code === "CONFIRM");
const before = [...globalThis.__passportMemory.keys()].filter((k) => k.includes(A.acct)).length; assert.ok(before > 3);
await api(A, { op: "deleteAll", confirm: "DELETE" });
assert.equal([...globalThis.__passportMemory.keys()].filter((k) => k.includes(A.acct) && !k.startsWith("n/")).length, 0);
assert.equal((await api(A, { op: "load" })).vault.item.length, 0); ok("delete everything");
assert.ok((await api(B, { op: "load" })).vault); ok("other account untouched");


// Sign-in code emails started from Passport say Home Passport; Homfetti's stay as they were.
{
  const pe = codeEmail("123456", "passport", "en"), ps = codeEmail("123456", "passport", "es"), he = codeEmail("123456");
  assert.match(pe.subject, /Home Passport/); assert.doesNotMatch(pe.subject + pe.text + pe.html, /Homfetti/);
  assert.match(ps.subject, /Pasaporte del Hogar/); assert.match(ps.html, /123456/);
  assert.match(he.subject, /Homfetti/);
  const env = { HOMFETTI_FROM: "Homfetti <hello@hommely.co>" };
  assert.equal(codeFrom("homfetti", env), "Homfetti <hello@hommely.co>");
  assert.equal(codeFrom("passport", env), "Hommely Home Passport <hello@hommely.co>");
  assert.equal(codeFrom("passport", { HOMFETTI_FROM: "hello@hommely.co" }), "Hommely Home Passport <hello@hommely.co>");
  assert.equal(codeFrom("passport", { ...env, PASSPORT_FROM: "Passport <p@hommely.co>" }), "Passport <p@hommely.co>");
  assert.match(pe.html, /passport\/img\/icon-192\.png/); assert.match(ps.html, /alt="Nook"/); assert.doesNotMatch(he.html, /Nook/);
  ok("sign-in email branded for Passport, with Nook");
  // Passport shows only Nook: no other characters, and none called birds.
  const { readdirSync, readFileSync } = await import("node:fs");
  const files = ["site/passport/app.js", "site/passport/index.html", "site/passport/passport.css", "site/passport/i18n.mjs", "site/passport/mailcheck.mjs", "netlify/lib/passport-notify.mjs"];
  for (const f of files) assert.doesNotMatch(readFileSync(new URL("../" + f, import.meta.url), "utf8"), /\bpip\b|pip-|flit|spark\.svg|\bbirds?\b/i, f);
  assert.deepEqual(readdirSync(new URL("../site/passport/img/", import.meta.url)).filter((n) => n.endsWith(".svg")), ["nook.svg"]);
  ok("only Nook in Passport");
}

// ---------- home bills ----------
{
  const H = person(), home = (await api(H, { op: "put", kind: "property", record: { name: "Loretto" } })).record, M = await import("../site/passport/lib/model.mjs");
  const doc = (await upload(pdf("Hydro bill"), { ...H, name: "hydro.pdf", kind: "utility_bill" })).document; assert.equal(doc.kind, "utility_bill");
  const bill = (month, amount, cur = "CAD", extra = {}) => ({ month, amount: { amount, cur }, ...extra });
  const a = (await api(H, { op: "put", kind: "account", record: { kind: "hydro", propertyId: home.id, provider: "Alectra", docIds: [doc.id], bills: [bill("2026-12", 120.5, "CAD", { docId: doc.id, usage: "640", unit: "kWh" }), bill("2026-11", 100), bill("2025-12", 90), bill("2026-13", 5), bill("2026-10", "x")] } })).record;
  assert.equal(a.bills.length, 3); ok("bad months and amounts are left out");
  const c = M.billCompare(a); assert.deepEqual([c.last.amount, c.prev.amount, c.yearAgo.amount, c.last.usage], [120.5, 100, 90, 640]); ok("compares with last month and last year");
  assert.equal(M.billCompare({ bills: [bill("2026-12", 5), bill("2026-10", 4)] }).prev, null); ok("a missing month is not compared");
  const sum = M.homeTotals([a, { bills: [bill("2026-12", 60), bill("2026-12", 9, "USD")] }]); assert.equal(sum.rows[0].amount, 180.5); assert.equal(sum.mixed, true); ok("monthly total never mixes currencies");
  await assert.rejects(api(B, { op: "remove", kind: "account", id: a.id }), (e) => e.code === "NOT_FOUND"); ok("another account can't remove it");
  await api(H, { op: "remove", kind: "document", id: doc.id }); let v = (await api(H, { op: "load" })).vault; assert.deepEqual(v.account[0].docIds, []); assert.equal(v.account[0].bills.length, 3); ok("removing a paper keeps the amounts");
  const { changeVault } = await import("../netlify/lib/passport-store.mjs"); await changeVault(H.acct, (x) => { delete x.account; });
  assert.ok((await api(H, { op: "put", kind: "account", record: { kind: "gas", propertyId: home.id } })).record.id); ok("a Passport made before this update can add bills");
  // Cards keep the last 4 digits only, and every paper lands in one section.
  const pan = "4111 1111 1111 1234", card = (await api(H, { op: "put", kind: "card", record: { name: "Visa " + pan, last4: "1234", use: "travel", network: "Visa", notes: "4111111111111234 exp", phone: pan, cvv: "123", number: pan } })).record;
  assert.ok(!/4111/.test(JSON.stringify(card)) && !("cvv" in card) && !("number" in card)); assert.equal(card.last4, "1234"); ok("full card numbers are never stored");
  assert.equal((await api(H, { op: "put", kind: "card", record: { last4: pan } })).record.last4, ""); ok("only 4 digits accepted as last 4");
  const d = []; for (const k of ["guide", "trip", "house", "sofa", "claim", "loose", "gas"]) d.push((await upload(pdf("paper " + k), { ...H, name: k + ".pdf" })).document.id);
  await api(H, { op: "put", kind: "card", record: { ...card, docIds: [d[0]] } });
  await api(H, { op: "put", kind: "policy", record: { type: "travel", insurer: "T", docIds: [d[1]], subject: { kind: "trip" } } }); await api(H, { op: "put", kind: "policy", record: { type: "home", insurer: "H", docIds: [d[2]], subject: { kind: "property", propertyId: home.id } } });
  await api(H, { op: "put", kind: "item", record: { name: "Sofa", docIds: [d[3]] } }); await api(H, { op: "put", kind: "claim", record: { type: "warranty", title: "C", docIds: [d[4]] } }); await api(H, { op: "put", kind: "account", record: { kind: "gas", propertyId: home.id, docIds: [d[6]] } });
  const by = M.sortDocs((await api(H, { op: "load" })).vault), at = (i) => Object.keys(by).find((k) => by[k].some((x) => x.id === d[i]));
  assert.deepEqual(d.map((_, i) => at(i)), ["travelCards", "travelIns", "home", "belongings", "claims", "sort", "home"]); ok("papers sort themselves into sections");
}

// ---------- reading: room for the model's thinking ----------
{
  const { extract } = await import("../netlify/lib/passport-ai.mjs"), real = globalThis.fetch, keep = { k: process.env.ANTHROPIC_API_KEY, u: process.env.ANTHROPIC_BASE_URL }, log = console.log; let sent;
  process.env.ANTHROPIC_API_KEY = "t"; process.env.ANTHROPIC_BASE_URL = "http://reader.test"; const lines = []; console.log = (...a) => lines.push(a.join(" "));
  const answer = { docKind: "mortgage", readable: false, summary: "", possibleIdentity: "", fields: [{ key: "seller", value: "Sample Bank", confidence: "high", page: 1, excerpt: "SAMPLE BANK" }], lines: [], maintenance: [], coverage: [] };
  globalThis.fetch = async (_, o) => { sent = JSON.parse(o.body); return new Response(JSON.stringify({ stop_reason: "end_turn", usage: { output_tokens: 9 }, content: [{ type: "thinking", thinking: "" }, { type: "text", text: JSON.stringify(answer) }] })); };
  try {
    const r = await extract(jpeg(), "image/jpeg"); assert.ok(sent.max_tokens >= 12000 && sent.output_config.effort === "low"); assert.equal(r.docKind, "mortgage"); assert.equal(r.readable, true);
    assert.ok(lines.some((l) => l.includes("kind:mortgage")) && !lines.join().includes("Sample Bank"));
    globalThis.fetch = async () => new Response(JSON.stringify({ stop_reason: "max_tokens", content: [{ type: "text", text: '{"docKind":"mort' }] }));
    await assert.rejects(extract(jpeg(), "image/jpeg"), (e) => e.code === "AI_BAD"); assert.ok(lines.some((l) => l.includes("bad-answer stop:max_tokens")));
  } finally { globalThis.fetch = real; console.log = log; for (const [n, v] of [["ANTHROPIC_API_KEY", keep.k], ["ANTHROPIC_BASE_URL", keep.u]]) if (v == null) delete process.env[n]; else process.env[n] = v; }
  ok("reader has room to think, and logs never hold what a paper says");
}
{
  const { issuerFor: f, inCanada } = await import("../site/passport/lib/issuers.mjs"), at = (o) => f(o)?.name || "";
  assert.deepEqual([at({ network: "Amex" }), at({ network: "Amex", issuer: "Scotiabank" }), at({ network: "Visa", name: "TD Cash Back" }), at({ network: "Visa" }), at({ network: "Amex", issuer: "Some Bank" }), at({ issuer: "CIBC", name: "Costco" }), at({ issuer: "outdoor" })], ["American Express", "Scotiabank", "TD", "", "", "", ""]);
  assert.ok(inCanada("America/Toronto") && !inCanada("America/Bogota") && !inCanada("America/New_York")); ok("known card companies fill in, others stay blank");
}
console.log(`passport: ${pass} checks ok`);
