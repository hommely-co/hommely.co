// Gmail and Outlook, through their official OAuth sign-in, read-only. Used only when the person presses
// "Find where I bought it" (one-time search) or turns on receipt importing (a separate switch).
// Email passwords are never asked for. Nothing is changed, moved, deleted or sent in the mailbox.
// Without the site owner's OAuth app credentials these features show as unavailable; nothing is simulated.
import { randomBytes } from "node:crypto";
import { HttpError, store, getToken, putToken, deleteToken } from "./passport-store.mjs";

export const PROVIDERS = {
  google: {
    id: () => process.env.PASSPORT_GOOGLE_CLIENT_ID, secret: () => process.env.PASSPORT_GOOGLE_CLIENT_SECRET,
    auth: "https://accounts.google.com/o/oauth2/v2/auth", token: "https://oauth2.googleapis.com/token",
    scope: "https://www.googleapis.com/auth/gmail.readonly", extra: { access_type: "offline", prompt: "consent", include_granted_scopes: "true" },
  },
  microsoft: {
    id: () => process.env.PASSPORT_MS_CLIENT_ID, secret: () => process.env.PASSPORT_MS_CLIENT_SECRET,
    auth: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize", token: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
    scope: "offline_access Mail.Read", extra: { response_mode: "query" },
  },
};
export const configured = (p) => !!(PROVIDERS[p]?.id() && PROVIDERS[p]?.secret());
export const redirectUri = (origin) => (process.env.PASSPORT_OAUTH_ORIGIN || origin).replace(/\/+$/, "") + "/api/passport-oauth/callback";

export async function startAuth(acct, provider, origin, lang) {
  if (!PROVIDERS[provider]) throw new HttpError(400, "Unknown email service.");
  if (!configured(provider)) throw new HttpError(503, "This email connection isn't set up yet.", "OAUTH_NOT_CONFIGURED");
  const state = randomBytes(24).toString("hex"), p = PROVIDERS[provider];
  await store().setJSON("s/" + state, { acct, provider, lang: lang === "es" ? "es" : "en", exp: Date.now() + 10 * 60e3 });
  const q = new URLSearchParams({ client_id: p.id(), redirect_uri: redirectUri(origin), response_type: "code", scope: p.scope, state, ...p.extra });
  return p.auth + "?" + q;
}
// Returns { acct, provider } after saving the encrypted tokens.
export async function finishAuth(state, code, origin) {
  if (!/^[a-f0-9]{48}$/.test(String(state || ""))) throw new HttpError(400, "bad state");
  const s = store(), st = (await s.getWithMetadata("s/" + state, { type: "json" }))?.data;
  await s.delete("s/" + state); // works once
  if (!st || st.exp < Date.now()) throw new HttpError(400, "expired");
  const p = PROVIDERS[st.provider];
  const r = await fetch(p.token, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: p.id(), client_secret: p.secret(), code: String(code || ""), redirect_uri: redirectUri(origin), grant_type: "authorization_code" }) });
  if (!r.ok) { console.error("passport oauth exchange", st.provider, r.status); throw new HttpError(502, "exchange"); }
  const t = await r.json();
  if (!t.refresh_token && !t.access_token) throw new HttpError(502, "no token");
  await putToken(st.acct, st.provider, { refresh: t.refresh_token || "", access: t.access_token || "", exp: Date.now() + (Number(t.expires_in) || 3000) * 1000, scope: t.scope || p.scope, at: new Date().toISOString() });
  return { acct: st.acct, provider: st.provider, lang: st.lang };
}
async function accessToken(acct, provider) {
  const tok = await getToken(acct, provider);
  if (!tok) throw new HttpError(409, "Connect your email first.", "EMAIL_NOT_CONNECTED");
  if (tok.access && tok.exp > Date.now() + 60e3) return tok.access;
  if (!tok.refresh) throw new HttpError(409, "Please connect your email again.", "EMAIL_NOT_CONNECTED");
  const p = PROVIDERS[provider];
  const r = await fetch(p.token, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: p.id(), client_secret: p.secret(), refresh_token: tok.refresh, grant_type: "refresh_token", ...(provider === "microsoft" ? { scope: p.scope } : {}) }) });
  if (!r.ok) { console.error("passport oauth refresh", provider, r.status); if (r.status === 400 || r.status === 401) { await deleteToken(acct, provider); throw new HttpError(409, "Email access was removed or expired. Connect again to search.", "EMAIL_NOT_CONNECTED"); } throw new HttpError(502, "The email service didn't answer. Try again.", "EMAIL_FAILED"); }
  const t = await r.json();
  await putToken(acct, provider, { ...tok, access: t.access_token, refresh: t.refresh_token || tok.refresh, exp: Date.now() + (Number(t.expires_in) || 3000) * 1000 });
  return t.access_token;
}
export async function disconnect(acct, provider) {
  const tok = await getToken(acct, provider).catch(() => null);
  let revoked = false;
  if (tok && provider === "google") { try { const r = await fetch("https://oauth2.googleapis.com/revoke", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: tok.refresh || tok.access }) }); revoked = r.ok; } catch {} }
  await deleteToken(acct, provider);
  return { revoked };
}

// ---------- reading messages ----------
const b64url = (s) => Buffer.from(String(s || "").replace(/-/g, "+").replace(/_/g, "/"), "base64");
const strip = (h) => String(h || "").replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<br\s*\/?>|<\/p>|<\/tr>|<\/div>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
export function gmailMessage(m) {
  const H = Object.fromEntries((m.payload?.headers || []).map((h) => [h.name.toLowerCase(), h.value]));
  let plain = "", html = ""; const atts = [];
  const walk = (p) => {
    if (!p) return;
    if (p.filename && p.body?.attachmentId) atts.push({ id: p.body.attachmentId, name: p.filename.slice(0, 160), mime: p.mimeType, size: p.body.size || 0 });
    else if (p.mimeType === "text/plain" && p.body?.data) plain += b64url(p.body.data).toString("utf8");
    else if (p.mimeType === "text/html" && p.body?.data) html += b64url(p.body.data).toString("utf8");
    (p.parts || []).forEach(walk);
  };
  walk(m.payload);
  return { id: m.id, from: H.from || "", subject: H.subject || "", date: m.internalDate ? new Date(Number(m.internalDate)).toISOString() : "", text: (plain || strip(html)).slice(0, 20000), attachments: atts.slice(0, 10) };
}
export function graphMessage(m, atts = []) {
  const from = m.from?.emailAddress ? `${m.from.emailAddress.name || ""} <${m.from.emailAddress.address || ""}>` : "";
  const text = m.body?.contentType === "html" ? strip(m.body.content) : String(m.body?.content || m.bodyPreview || "");
  return { id: m.id, from, subject: m.subject || "", date: m.receivedDateTime || "", text: text.slice(0, 20000), attachments: atts.map((a) => ({ id: a.id, name: String(a.name || "").slice(0, 160), mime: a.contentType, size: a.size || 0 })).slice(0, 10) };
}
async function getJSON(url, token, headers = {}) {
  const r = await fetch(url, { headers: { authorization: "Bearer " + token, ...headers }, signal: AbortSignal.timeout(12000) });
  if (r.status === 401) throw new HttpError(409, "Please connect your email again.", "EMAIL_NOT_CONNECTED");
  if (!r.ok) { console.error("passport mail", r.status); throw new HttpError(502, "The email service didn't answer. Try again.", "EMAIL_FAILED"); }
  return r.json();
}
// Runs fn over items, a few at a time, so a scan of dozens of messages fits in one function call.
async function pool(items, n, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}
// skip: message ids already known (in the inbox or saved), which are not downloaded again.
// Tests and the local dev server can stand in a fake mailbox; only in memory mode, never on the real site.
const fake = () => (process.env.HOMFETTI_MEMORY ? globalThis.__passportFakeMail : null);
export async function search(acct, provider, { gmail, outlook, after, before }, max = 12, skip = new Set()) {
  if (fake()) return (await fake().search(provider, { gmail, outlook, after, before })).filter((m) => !skip.has(m.id)).slice(0, max);
  const token = await accessToken(acct, provider);
  if (provider === "google") {
    // Only message ids are listed here, so paging past the ones already checked is quick.
    const ids = []; let pageToken = "";
    for (let page = 0; page < 8 && ids.length < max; page++) {
      const list = await getJSON("https://gmail.googleapis.com/gmail/v1/users/me/messages?" + new URLSearchParams({ q: gmail, maxResults: "500", ...(pageToken ? { pageToken } : {}) }), token);
      for (const m of list.messages || []) if (!skip.has(m.id) && ids.length < max) ids.push(m.id);
      pageToken = list.nextPageToken || ""; if (!pageToken) break;
    }
    return pool(ids, 8, async (id) => gmailMessage(await getJSON(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=full`, token)));
  }
  const keep = []; let next = "https://graph.microsoft.com/v1.0/me/messages?" + new URLSearchParams({ $search: outlook, $top: "100", $select: "id,receivedDateTime" });
  for (let page = 0; page < 10 && next && keep.length < max; page++) {
    const list = await getJSON(next, token);
    for (const m of list.value || []) if (keep.length < max && !skip.has(m.id) && !(after && m.receivedDateTime < after) && !(before && m.receivedDateTime > before + "T23:59:59Z")) keep.push(m.id);
    next = String(list["@odata.nextLink"] || ""); if (!next.startsWith("https://graph.microsoft.com/")) next = "";
  }
  return pool(keep, 8, (id) => message(acct, provider, id));
}
export async function message(acct, provider, id) {
  if (fake()) { const m = await fake().message(provider, id); if (!m) throw new HttpError(404, "Not found", "NOT_FOUND"); return m; }
  const token = await accessToken(acct, provider);
  if (provider === "google") return gmailMessage(await getJSON(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=full`, token));
  const m = await getJSON(`https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(id)}?$select=id,subject,from,receivedDateTime,bodyPreview,hasAttachments,body`, token);
  const atts = m.hasAttachments ? (await getJSON(`https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(id)}/attachments?$select=id,name,contentType,size`, token)).value || [] : [];
  return graphMessage(m, atts);
}
export async function attachment(acct, provider, messageId, attId) {
  if (fake()) return Buffer.from(await fake().attachment(provider, messageId, attId));
  const token = await accessToken(acct, provider);
  if (provider === "google") { const j = await getJSON(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(attId)}`, token); return b64url(j.data); }
  const r = await fetch(`https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(attId)}/$value`, { headers: { authorization: "Bearer " + token }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new HttpError(502, "The attachment couldn't be downloaded.", "EMAIL_FAILED");
  return Buffer.from(await r.arrayBuffer());
}
