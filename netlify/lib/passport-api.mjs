// Home Passport server logic. Every operation except "status" needs a signed-in Hommely account, and every
// record, file and email token is looked up under that account only, so one account can never reach another's.
import * as M from "../../site/passport/lib/model.mjs";
import { candidates, gmailQuery, outlookSearch, dateWindow } from "../../site/passport/lib/match.mjs";
import { classify, scanQueries, parseEml, emailCopyBlocks } from "../../site/passport/lib/scan.mjs";
import { makePdf } from "../../site/passport/lib/pdf.mjs";
import { msg } from "../../site/passport/lib/errors.mjs";
import { HttpError, authorize, loadVault, changeVault, setQueue, putFile, getFile, deleteFile, signLink, wipeAccount, vaultReady, store, getToken } from "./passport-store.mjs";
import { checkFile } from "./passport-files.mjs";
import { aiReady, extract } from "./passport-ai.mjs";
import * as mail from "./passport-mail.mjs";
import { mailReady } from "./passport-notify.mjs";
import { placesReady, searchPros } from "./passport-places.mjs";
import { rank, tradeLabel, TRADES, cleanArea } from "../../site/passport/lib/pros.mjs";

const E = (status, code, lang) => new HttpError(status, msg(code, lang), code);
const audit = (v, op, kind = "", id = "") => { v.audit = [...(v.audit || []), { at: new Date().toISOString(), op, kind, id }].slice(-300); };
async function counter(acct, what, max, lang) {
  const s = store(), k = `n/${what}/${new Date().toISOString().slice(0, 10)}/${acct}`;
  for (let i = 0; i < 5; i++) {
    const r = await s.getWithMetadata(k, { type: "json" }), n = (r?.data?.n || 0) + 1;
    if (n > max) throw E(429, "LIMIT", lang);
    const w = await s.setJSON(k, { n }, r ? { onlyIfMatch: r.etag } : { onlyIfNew: true });
    if (w.modified) return n;
  }
  throw E(409, "CONFLICT", lang);
}
// Save, then tell the scheduler when this account next needs a reminder sent.
async function change(acct, fn) {
  const r = await changeVault(acct, fn);
  await setQueue(acct, M.nextDue(r.vault));
  return r;
}
const find = (v, kind, id, lang) => { const x = v[kind]?.find((r) => r.id === id); if (!x) throw E(404, "NOT_FOUND", lang); return x; };

export function status() {
  return { vault: vaultReady(), ai: aiReady(), email: { google: mail.configured("google"), microsoft: mail.configured("microsoft") }, reminders: mailReady(), places: placesReady() };
}

export async function handle(body, { origin = "https://hommely.co" } = {}) {
  const lang = body?.lang === "es" ? "es" : "en";
  if (body?.op === "status") return status();
  if (!vaultReady()) throw E(503, "VAULT_NOT_CONFIGURED", lang);
  const acct = await authorize(body?.acct, body?.token).catch(() => { throw E(401, "SIGN_IN", lang); });
  const now = new Date(Date.now()).toISOString();
  switch (body.op) {
    case "load": {
      const { vault } = await loadVault(acct);
      return { vault, status: status(), email: await emailState(acct) };
    }
    case "profile": {
      const { vault } = await change(acct, (v) => { v.profile = { ...M.cleanProfile({ ...v.profile, ...body.profile }), ...(v.profile.mail ? { mail: v.profile.mail } : {}) }; for (const r of v.reminder) M.planOccurrences(r, Date.now()); audit(v, "profile"); });
      return { profile: vault.profile, rev: vault.rev };
    }
    case "put": {
      if (!M.KINDS.includes(body.kind)) throw E(400, "BAD_REQUEST", lang);
      const { vault, out } = await change(acct, (v) => {
        if (body.kind === "document" && !v.document.some((d) => d.id === body.record?.id)) throw E(404, "NOT_FOUND", lang);
        if (body.kind === "reminder" && !body.record?.tz) body.record.tz = v.profile.tz;
        if (body.kind === "reminder" && !body.record?.lang) body.record.lang = v.profile.lang;
        const rec = M.put(v, body.kind, body.record, now);
        if (body.kind === "document") for (const it of v.item) { const want = rec.itemIds.includes(it.id); const has = it.docIds.includes(rec.id) || it.photos.includes(rec.id); if (want && !has) it.docIds.push(rec.id); }
        if (body.kind === "item") for (const id of rec.docIds.concat(rec.photos)) { const d = v.document.find((x) => x.id === id); if (d && !d.itemIds.includes(rec.id)) d.itemIds.push(rec.id); }
        audit(v, "put", body.kind, rec.id);
        return rec;
      });
      return { record: out, duplicates: body.kind === "item" ? M.itemDuplicates(vault, out) : [], rev: vault.rev };
    }
    case "remove": {
      if (!M.KINDS.includes(body.kind) || !M.isId(body.id)) throw E(400, "BAD_REQUEST", lang);
      const { vault } = await change(acct, (v) => { if (!M.remove(v, body.kind, body.id)) throw E(404, "NOT_FOUND", lang); audit(v, "remove", body.kind, body.id); });
      if (body.kind === "document") await deleteFile(acct, body.id);
      return { ok: true, rev: vault.rev };
    }
    case "replace": {
      const { vault, out } = await change(acct, (v) => { find(v, "item", body.oldId, lang); const r = M.replaceItem(v, body.oldId, body.record || {}, now); audit(v, "replace", "item", r.id); return r; });
      return { record: out, rev: vault.rev };
    }
    case "merge": {
      const { vault, out } = await change(acct, (v) => { const r = M.mergeItems(v, body.keepId, body.dropId, now); audit(v, "merge", "item", r.id); return r; });
      return { record: out, rev: vault.rev };
    }
    case "completeTask": {
      const { vault, out } = await change(acct, (v) => { const t = find(v, "task", body.id, lang); const n = M.completeTask(t, body); t.updated = now; audit(v, "complete", "task", t.id); return { task: t, next: n }; });
      return { ...out, rev: vault.rev };
    }
    case "usage": {
      const { vault, out } = await change(acct, (v) => { const t = find(v, "task", body.id, lang); const c = Number(body.current); if (!Number.isFinite(c) || c < 0) throw E(400, "BAD_REQUEST", lang); t.usage.current = c; t.usage.updated = now.slice(0, 10); t.updated = now; return { task: t, next: M.taskNext(t) }; });
      return { ...out, rev: vault.rev };
    }
    case "extract": {
      const { vault } = await loadVault(acct), doc = find(vault, "document", body.docId, lang);
      let result, error = "";
      if (!aiReady()) error = "AI_NOT_CONFIGURED";
      else {
        await counter(acct, "ai", Number(process.env.PASSPORT_AI_DAILY) || 60, lang);
        try {
          const bytes = await getFile(acct, doc.id);
          if (!bytes) throw Object.assign(new Error("missing"), { code: "NOT_FOUND" });
          result = await extract(bytes, doc.mime, lang);
          if (!result.readable) { error = "AI_UNREADABLE"; result = null; }
        } catch (e) { error = e.code || "AI_BAD"; }
      }
      const extraction = error ? { status: error === "AI_NOT_CONFIGURED" ? "unavailable" : "failed", code: error, message: msg(error, lang), at: now } : { status: "done", at: now, ...result };
      const { vault: v2 } = await change(acct, (v) => { const d = find(v, "document", doc.id, lang); d.extraction = extraction; if (!error && d.kind === "other" && result.docKind) d.kind = result.docKind; audit(v, "extract", "document", d.id); });
      return { document: v2.document.find((d) => d.id === doc.id), rev: v2.rev };
    }
    case "fileLink": {
      const { vault } = await loadVault(acct);
      const list = (Array.isArray(body.docIds) ? body.docIds : [body.docId]).slice(0, 300);
      const links = {};
      for (const id of list) { find(vault, "document", id, lang); links[id] = "/api/passport-file?t=" + signLink(acct, id); }
      return { links, expiresIn: 300 };
    }
    case "emailConnect": return { url: await mail.startAuth(acct, body.provider, origin, lang) };
    case "emailDisconnect": {
      if (!mail.PROVIDERS[body.provider]) throw E(400, "BAD_REQUEST", lang);
      const r = await mail.disconnect(acct, body.provider);
      await store().delete(`m/${acct}/${body.provider}`);
      await change(acct, (v) => { v.profile.mail = { ...(v.profile.mail || {}) }; delete v.profile.mail[body.provider]; audit(v, "emailDisconnect", body.provider); });
      return { ok: true, revoked: r.revoked, email: await emailState(acct) };
    }
    case "emailOngoing": {
      const st = await emailState(acct);
      if (!st[body.provider]?.connected) throw E(409, "EMAIL_NOT_CONNECTED", lang);
      if (body.on === true) await store().setJSON(`m/${acct}/${body.provider}`, { since: now }); else await store().delete(`m/${acct}/${body.provider}`);
      await change(acct, (v) => { v.profile.mail = { ...(v.profile.mail || {}), [body.provider]: { ...(v.profile.mail?.[body.provider] || {}), ongoing: body.on === true } }; audit(v, "emailOngoing", body.provider); });
      return { email: await emailState(acct) };
    }
    case "emailSearch": {
      const { vault } = await loadVault(acct), item = find(vault, "item", body.itemId, lang);
      if (!mail.PROVIDERS[body.provider]) throw E(400, "BAD_REQUEST", lang);
      await counter(acct, "mail", 40, lang);
      const win = body.wide ? {} : dateWindow(item);
      const msgs = await mail.search(acct, body.provider, { gmail: gmailQuery(item, win), outlook: outlookSearch(item), ...win });
      await change(acct, (v) => audit(v, "emailSearch", "item", item.id));
      return { candidates: candidates(item, msgs), searched: msgs.length, query: body.provider === "google" ? gmailQuery(item, win) : outlookSearch(item) };
    }
    case "emailLink": {
      const { vault } = await loadVault(acct), item = find(vault, "item", body.itemId, lang);
      const m = await mail.message(acct, body.provider, String(body.messageId || "").slice(0, 200)); // re-read from the mailbox: nothing is taken from the browser's copy
      let doc = null;
      if (body.attachmentId) {
        const att = m.attachments.find((a) => a.id === body.attachmentId);
        if (!att) throw E(404, "NOT_FOUND", lang);
        const bytes = await mail.attachment(acct, body.provider, m.id, att.id);
        const info = checkFile(bytes);
        doc = { id: M.newId(), name: M.str(att.name, 160) || "receipt.pdf", kind: "receipt", itemIds: [item.id], note: "From email: " + M.str(m.subject, 120), versionOf: "", mime: info.mime, size: info.size, sha: info.sha, pages: info.pages, uploaded: now, created: now, updated: now, source: { kind: "email", provider: body.provider, messageId: m.id, date: m.date.slice(0, 10), from: M.str(m.from, 160) } };
        await putFile(acct, doc.id, bytes);
      }
      const a = body.apply || {};
      const { vault: v2, out } = await change(acct, (v) => {
        const it = find(v, "item", item.id, lang);
        if (doc) { const dup = M.docDuplicate(v, doc.sha); if (dup) { if (!it.docIds.includes(dup.id)) it.docIds.push(dup.id); doc = null; } else { v.document.push(doc); it.docIds.push(doc.id); } }
        const ex = M.str(m.subject, 200), pv = (k) => { it.prov[k] = { o: "email", doc: doc?.id || "", page: 0, ex }; };
        if (a.seller && M.str(a.seller)) { it.seller = M.str(a.seller, 120); pv("seller"); }
        if (a.date && M.date(a.date)) { it.purchaseDate = a.date; pv("purchaseDate"); }
        if (a.amount && M.money(a.amount)) { it.price = M.money(a.amount); pv("price"); }
        if (a.orderNo && M.str(a.orderNo)) { it.orderNo = M.str(a.orderNo, 80); pv("orderNo"); }
        it.history.push({ id: M.newId(), date: now.slice(0, 10), kind: "purchase", text: `Purchase linked from email: ${ex}`, cost: null, docIds: doc ? [doc.id] : [], by: "" });
        it.updated = now; it.incomplete = M.missing(it).length > 0;
        audit(v, "emailLink", "item", it.id);
        return it;
      });
      return { record: out, document: doc, rev: v2.rev };
    }
    case "emailScan": {
      if (!mail.PROVIDERS[body.provider]) throw E(400, "BAD_REQUEST", lang);
      if (!(process.env.HOMFETTI_MEMORY && globalThis.__passportFakeMail) && !(await getToken(acct, body.provider).catch(() => null))) throw E(409, "EMAIL_NOT_CONNECTED", lang);
      await counter(acct, "scan", 6, lang);
      const found = await scanMailbox(acct, body.provider, body.months);
      const { vault } = await change(acct, (v) => { audit(v, "emailScan", body.provider); });
      return { ...found, inbox: vault.inbox };
    }
    case "inboxSave": return inboxSave(acct, body, lang, now);
    case "findPros": {
      // Only the kind of work and the area leave Hommely. Results aren't saved.
      const trade = TRADES[body.trade] ? body.trade : "handyman", area = cleanArea(body.area);
      if (area.length < 2) throw E(400, "BAD_REQUEST", lang);
      if (!placesReady()) throw E(503, "PLACES_NOT_CONFIGURED", lang);
      await counter(acct, "pros", 20, lang);
      await counter("all", "pros", Number(process.env.PASSPORT_PLACES_DAILY) || 100, lang); // a ceiling on the monthly bill
      const query = `${tradeLabel(trade, lang)} ${lang === "es" ? "en" : "in"} ${area}`;
      return { pros: rank(await searchPros(query, lang)), query, source: "Google Maps" };
    }
    case "inboxDismiss": {
      let gone = null;
      const { vault } = await change(acct, (v) => { gone = (v.inbox || []).find((x) => x.id === body.id); v.inbox = (v.inbox || []).filter((x) => x.id !== body.id); });
      if (gone?.fileId) await deleteFile(acct, gone.fileId);
      return { inbox: vault.inbox };
    }
    case "deleteAll": {
      if (body.confirm !== "DELETE" && body.confirm !== "BORRAR") throw E(400, "CONFIRM", lang);
      for (const p of Object.keys(mail.PROVIDERS)) { await mail.disconnect(acct, p).catch(() => {}); await store().delete(`m/${acct}/${p}`); }
      await wipeAccount(acct);
      return { deleted: true };
    }
    default: throw E(400, "BAD_REQUEST", lang);
  }
}
// ---------- email check ----------
const newInboxId = () => M.newId();
// Best matching belonging for a finding, by order number, model, brand, seller and date. Only a suggestion.
function suggestItem(vault, m) {
  let best = null;
  for (const it of vault.item) { if (it.status !== "active") continue; const c = candidates(it, [m])[0]; if (c && c.score >= 4 && (!best || c.score > best.score)) best = { id: it.id, score: c.score }; }
  return best?.id || "";
}
function toInbox(vault, m, f, source) {
  return { id: newInboxId(), ...source, messageId: source.messageId || "", ...f, itemId: suggestItem(vault, m), found: new Date().toISOString() };
}
export async function scanMailbox(acct, provider, months, { perQuery = 10 } = {}) {
  const { vault } = await loadVault(acct);
  const known = new Set([...(vault.inbox || []).map((x) => x.messageId), ...vault.document.map((d) => d.source?.messageId).filter(Boolean), ...((vault.mailSeen || {})[provider] || [])]);
  const lists = await Promise.all(scanQueries(months).map((q) => mail.search(acct, provider, q, perQuery, known).catch((e) => { if (e.code === "EMAIL_NOT_CONNECTED") throw e; return []; })));
  const seen = new Set(), msgs = [];
  for (const l of lists) for (const m of l) if (!seen.has(m.id)) { seen.add(m.id); msgs.push(m); }
  let added = 0;
  await changeVault(acct, (v) => {
    v.inbox = v.inbox || [];
    const ms = ((v.mailSeen ||= {})[provider] ||= []);
    for (const m of msgs) {
      if (v.inbox.some((x) => x.messageId === m.id)) continue;
      const f = classify(m);
      if (!ms.includes(m.id)) ms.push(m.id);
      if (!f) continue;
      v.inbox.push(toInbox(v, m, f, { provider, messageId: m.id })); added++;
    }
    v.mailSeen[provider] = ms.slice(-2000);
    v.inbox = v.inbox.slice(-200);
  });
  return { searched: msgs.length, added };
}
// An email file the customer uploaded. The file stays encrypted until they save or dismiss the finding.
export async function addEmailFile(acct, bytes, lang) {
  const m = parseEml(new Uint8Array(bytes));
  if (!m) throw E(415, "NOT_EMAIL", lang);
  const f = classify(m) || { subject: m.subject.slice(0, 200), seller: "", sellerDomain: "", date: m.date.slice(0, 10), excerpt: m.text.replace(/\s+/g, " ").slice(0, 240), attachment: null, type: "other", why: [] };
  const fileId = M.newId();
  await putFile(acct, fileId, Buffer.from(bytes));
  const { vault, out } = await change(acct, (v) => {
    v.inbox = v.inbox || [];
    const x = toInbox(v, m, f, { provider: "upload", fileId });
    v.inbox.push(x); v.inbox = v.inbox.slice(-200); audit(v, "emailFile");
    return x;
  }).catch(async (e) => { await deleteFile(acct, fileId); throw e; });
  return { finding: out, inbox: vault.inbox };
}
async function readFinding(acct, x, lang) {
  if (x.provider === "upload") {
    const bytes = await getFile(acct, x.fileId); const m = bytes && parseEml(new Uint8Array(bytes));
    if (!m) throw E(404, "NOT_FOUND", lang);
    return { m, att: async (a) => Buffer.from(a.bytes) };
  }
  const m = await mail.message(acct, x.provider, x.messageId); // read again from the mailbox; nothing is taken from the browser
  return { m, att: (a) => mail.attachment(acct, x.provider, m.id, a.id) };
}
// Save a finding as the record the customer chose. Everything is a suggestion until then, and values that came
// from the email keep the words they came from. Existing values on a belonging are never overwritten.
async function inboxSave(acct, body, lang, now) {
  const { vault } = await loadVault(acct);
  const x = (vault.inbox || []).find((i) => i.id === body.id);
  if (!x) throw E(404, "NOT_FOUND", lang);
  const as = ["receipt", "warranty", "claim"].includes(body.as) ? body.as : x.type === "other" ? "receipt" : x.type;
  const itemId = M.isId(body.itemId) && vault.item.some((i) => i.id === body.itemId) ? body.itemId : "";
  const claimId = as === "claim" && M.isId(body.claimId) && vault.claim.some((c) => c.id === body.claimId) ? body.claimId : "";
  const { m, att } = await readFinding(acct, x, lang);
  const f = classify(m) || x, date = (m.date || "").slice(0, 10) || now.slice(0, 10);
  // Keep the email's own attachment when it has a photo or PDF; otherwise a labelled text copy of the email.
  let bytes = null, name = "";
  const a = (m.attachments || []).find((y) => /pdf|image/.test(y.mime || "") || /\.(pdf|jpe?g|png|webp)$/i.test(y.name || ""));
  if (a) { try { bytes = Buffer.from(await att(a)); checkFile(bytes); name = M.str(a.name, 160) || "attachment"; } catch { bytes = null; } }
  if (!bytes) { bytes = Buffer.from(makePdf(emailCopyBlocks(m, lang, now.slice(0, 10)), { title: M.str(m.subject, 120) || "Email" })); name = (lang === "es" ? "Correo - " : "Email - ") + (M.str(m.subject, 100) || date) + ".pdf"; }
  const info = checkFile(bytes);
  const source = { kind: "email", provider: x.provider, messageId: m.id || "", date, from: M.str(m.from, 160) };
  const ex = M.str(m.subject, 200), seller = M.str(f.seller, 120);
  let doc = { id: M.newId(), name, kind: as === "receipt" ? "receipt" : as === "warranty" ? "warranty" : "correspondence", itemIds: itemId ? [itemId] : [], note: (lang === "es" ? "Del correo: " : "From email: ") + M.str(m.subject, 120), versionOf: "", mime: info.mime, size: info.size, sha: info.sha, pages: info.pages, uploaded: now, created: now, updated: now, extraction: null, source };
  const dupDoc = M.docDuplicate(vault, info.sha);
  if (!dupDoc) await putFile(acct, doc.id, bytes);
  const { vault: v2, out } = await change(acct, (v) => {
    if (dupDoc) doc = v.document.find((d) => d.id === dupDoc.id) || doc; else v.document.push(doc);
    if (itemId && !doc.itemIds.includes(itemId)) doc.itemIds.push(itemId);
    const it = itemId ? v.item.find((i) => i.id === itemId) : null;
    if (it && !it.docIds.includes(doc.id)) it.docIds.push(doc.id);
    const saved = { docId: doc.id };
    if (as === "receipt" && it) {
      const pv = (k, e = ex) => { it.prov[k] = { o: "email", doc: doc.id, page: 0, ex: M.str(e, 300) }; };
      if (!it.seller && seller) { it.seller = seller; pv("seller"); }
      if (!it.purchaseDate && M.date(date)) { it.purchaseDate = date; pv("purchaseDate"); }
      if (!it.price && f.amount?.amount && f.amount.cur) { const mo = M.money({ amount: f.amount.amount, cur: f.amount.cur }); if (mo) { it.price = mo; pv("price"); } }
      if (!it.orderNo && f.orderNo) { it.orderNo = M.str(f.orderNo, 80); pv("orderNo"); }
      it.history.push({ id: M.newId(), date, kind: "purchase", text: (lang === "es" ? "Compra del correo: " : "Purchase from email: ") + ex, cost: null, docIds: [doc.id], by: "" });
    }
    if (as === "warranty") {
      const terms = [f.planNo ? `${lang === "es" ? "Número de plan" : "Plan number"}: ${f.planNo}` : "", f.planNo ? `“${M.str(f.planNoEx, 300)}”` : "", f.end ? `“${M.str(f.end.ex, 300)}”` : ""].filter(Boolean).join("\n");
      const p = M.clean("protection", { kind: f.extended ? "extended" : "product", provider: seller, itemIds: itemId ? [itemId] : [], docIds: [doc.id], start: "", end: f.end?.date || "", terms, status: "needs", prov: { provider: { o: "email", doc: doc.id, page: 0, ex }, ...(f.end ? { end: { o: "email", doc: doc.id, page: 0, ex: M.str(f.end.ex, 300) } } : {}) } }, now);
      v.protection.push(p); saved.protectionId = p.id;
    }
    if (as === "claim") {
      const st = { needs_info: lang === "es" ? "Piden más información" : "They asked for more information", denied: lang === "es" ? "Parece rechazado" : "Looks declined", approved: lang === "es" ? "Parece aprobado" : "Looks approved", closed: lang === "es" ? "Parece cerrado" : "Looks closed", shipped: lang === "es" ? "Envío mencionado" : "Shipping mentioned", received: lang === "es" ? "Recibido" : "Received" }[f.status] || "";
      const entry = { id: M.newId(), date, time: "", text: `${lang === "es" ? "Correo de" : "Email from"} ${seller || M.str(m.from, 80)}: ${ex}${st ? " (" + st + ")" : ""}`, docId: doc.id, confirmed: false };
      let c = claimId ? v.claim.find((y) => y.id === claimId) : null;
      if (c) {
        c.timeline.push(entry); if (!c.docIds.includes(doc.id)) c.docIds.push(doc.id); if (!c.reference && f.claimNo) c.reference = M.str(f.claimNo, 80);
        if (f.status === "needs_info") c.followUps.push({ id: M.newId(), text: lang === "es" ? "Responder: piden más información (ver el correo)" : "Reply: they asked for more information (see the email)", due: "", done: false });
        if (itemId && !c.itemIds.includes(itemId)) c.itemIds.push(itemId);
        c.updated = now;
      } else {
        c = M.clean("claim", { type: f.claimType === "insurance" ? "insurance" : "warranty", title: ex, lang, provider: seller, reference: f.claimNo || "", status: f.status === "closed" ? "closed" : f.status ? "in_review" : "notified", itemIds: itemId ? [itemId] : [], docIds: [doc.id], timeline: [entry], followUps: f.status === "needs_info" ? [{ text: lang === "es" ? "Responder: piden más información (ver el correo)" : "Reply: they asked for more information (see the email)" }] : [], notes: f.cardBenefit ? (lang === "es" ? "Reclamo de beneficios de tarjeta." : "Card benefit claim.") : "" }, now);
        v.claim.push(c);
      }
      saved.claimId = c.id;
    }
    // Paid by card: note it on the belonging, and add a card protection to fill in from the card's benefit guide.
    if (f.card && it && body.card !== false) {
      const label = `${f.card.network || (lang === "es" ? "Tarjeta" : "Card")} ${lang === "es" ? "terminada en" : "ending"} ${f.card.last4}`;
      if (!it.history.some((h) => h.text.includes(label))) it.history.push({ id: M.newId(), date, kind: "note", text: (lang === "es" ? "Pagado con " : "Paid with ") + label, cost: null, docIds: [doc.id], by: "" });
      if (!v.protection.some((p) => p.kind === "card" && p.provider === label && p.itemIds.includes(it.id))) {
        const p = M.clean("protection", { kind: "card", provider: label, itemIds: [it.id], docIds: [doc.id], terms: "", status: "needs", prov: { provider: { o: "email", doc: doc.id, page: 0, ex: M.str(f.card.ex, 300) } } }, now);
        v.protection.push(p); saved.cardProtectionId = p.id;
      }
    }
    if (it) { it.updated = now; it.incomplete = M.missing(it).length > 0; }
    v.inbox = v.inbox.filter((y) => y.id !== x.id);
    audit(v, "inboxSave", as, doc.id);
    return saved;
  }).catch(async (e) => { if (!dupDoc) await deleteFile(acct, doc.id); throw e; });
  if (x.fileId) await deleteFile(acct, x.fileId);
  return { saved: out, vault: v2 };
}

async function emailState(acct) {
  const out = {};
  for (const p of Object.keys(mail.PROVIDERS)) {
    const tok = await getToken(acct, p).catch(() => null);
    const on = await store().getWithMetadata(`m/${acct}/${p}`, { type: "json" });
    out[p] = { configured: mail.configured(p), connected: !!tok, since: tok?.at || "", ongoing: !!on?.data };
  }
  return out;
}

// Upload: bytes plus the account headers. Returns the new document, or { duplicateOf } when the same file is already saved.
export async function upload(bytes, h) {
  const lang = h.lang === "es" ? "es" : "en";
  if (!vaultReady()) throw E(503, "VAULT_NOT_CONFIGURED", lang);
  const acct = await authorize(h.acct, h.token).catch(() => { throw E(401, "SIGN_IN", lang); });
  if (h.role === "eml") { await counter(acct, "up", 300, lang); return addEmailFile(acct, bytes, lang); }
  let info;
  try { info = checkFile(bytes, { declared: h.mime }); }
  catch (e) { throw E(e.status || 400, e.code || "FILE_TYPE", lang); }
  const { vault } = await loadVault(acct);
  const dup = M.docDuplicate(vault, info.sha);
  if (dup && h.dup !== "keep") return { duplicateOf: dup };
  if (vault.document.length >= M.LIMITS.docs) throw E(429, "LIMIT", lang);
  await counter(acct, "up", 300, lang);
  const now = new Date().toISOString(), id = M.newId();
  const itemId = M.isId(h.item) ? h.item : "";
  await putFile(acct, id, bytes);
  const { vault: v2, out } = await change(acct, (v) => {
    const d = { id, name: M.str(h.name, 160) || "document", kind: M.DOC_KINDS.includes(h.kind) ? h.kind : info.mime.startsWith("image/") ? "other" : "other", itemIds: [], note: "", versionOf: M.isId(h.versionOf) ? h.versionOf : "", mime: info.mime, size: info.size, sha: info.sha, pages: info.pages, uploaded: now, created: now, updated: now, extraction: null };
    const it = itemId && v.item.find((x) => x.id === itemId);
    if (it) { d.itemIds.push(it.id); (h.role === "photo" ? it.photos : it.docIds).push(id); it.incomplete = M.missing(it).length > 0; it.updated = now; }
    v.document.push(d); audit(v, "upload", "document", id);
    return d;
  }).catch(async (e) => { await deleteFile(acct, id); throw e; });
  return { document: out, rev: v2.rev };
}
