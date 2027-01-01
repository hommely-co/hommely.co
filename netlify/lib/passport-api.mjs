// Home Passport server logic. Every operation except "status" needs a signed-in Hommely account, and every
// record, file and email token is looked up under that account only, so one account can never reach another's.
import * as M from "../../site/passport/lib/model.mjs";
import { candidates, gmailQuery, outlookSearch, dateWindow } from "../../site/passport/lib/match.mjs";
import { msg } from "../../site/passport/lib/errors.mjs";
import { HttpError, authorize, loadVault, changeVault, setQueue, putFile, getFile, deleteFile, signLink, wipeAccount, vaultReady, store, getToken } from "./passport-store.mjs";
import { checkFile } from "./passport-files.mjs";
import { aiReady, extract } from "./passport-ai.mjs";
import * as mail from "./passport-mail.mjs";
import { mailReady } from "./passport-notify.mjs";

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
  return { vault: vaultReady(), ai: aiReady(), email: { google: mail.configured("google"), microsoft: mail.configured("microsoft") }, reminders: mailReady() };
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
      const { vault } = await change(acct, (v) => { v.profile = M.cleanProfile({ ...v.profile, ...body.profile }); for (const r of v.reminder) M.planOccurrences(r, Date.now()); audit(v, "profile"); });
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
    case "inboxDismiss": {
      const { vault } = await change(acct, (v) => { v.inbox = (v.inbox || []).filter((x) => x.id !== body.id); });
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
