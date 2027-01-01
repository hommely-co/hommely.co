// Home Passport files.
//  POST /api/passport-file  body = the file's bytes; headers x-pp-acct, x-pp-token, x-pp-name, x-pp-kind, x-pp-item, x-pp-role, x-pp-dup, x-pp-lang.
//  GET  /api/passport-file?t=<link>  a short-lived (5 minute) signed link made by op "fileLink" for the signed-in owner.
import { upload } from "../lib/passport-api.mjs";
import { checkLink, getFile, loadVault, vaultReady } from "../lib/passport-store.mjs";
import { MAX_BYTES } from "../lib/passport-files.mjs";
import { msg, ERR } from "../../site/passport/lib/errors.mjs";
export const config = { path: "/api/passport-file" };
const HEAD = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "x-robots-tag": "noindex" };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: HEAD });
export default async (req) => {
  const h = (k) => req.headers.get(k) || "";
  const lang = h("x-pp-lang") === "es" ? "es" : "en";
  try {
    if (req.method === "GET") {
      if (!vaultReady()) return json(503, { code: "VAULT_NOT_CONFIGURED", error: msg("VAULT_NOT_CONFIGURED", lang) });
      let who; try { who = checkLink(new URL(req.url).searchParams.get("t")); } catch { return new Response(msg("LINK", lang), { status: 403, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } }); }
      const { vault } = await loadVault(who.acct), doc = vault.document.find((d) => d.id === who.fileId);
      const bytes = doc && (await getFile(who.acct, doc.id));
      if (!bytes) return new Response(msg("NOT_FOUND", lang), { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
      const name = doc.name.replace(/[^\w.\- ]+/g, "_");
      return new Response(bytes, { headers: { "content-type": doc.mime, "content-length": String(bytes.length), "content-disposition": `${new URL(req.url).searchParams.get("dl") ? "attachment" : "inline"}; filename="${name}"; filename*=UTF-8''${encodeURIComponent(doc.name)}`, "cache-control": "private, no-store", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox", "referrer-policy": "no-referrer", "x-robots-tag": "noindex" } });
    }
    if (req.method !== "POST") return json(405, { error: "Use POST." });
    if (Number(h("content-length")) > MAX_BYTES + 1024) return json(413, { code: "TOO_BIG", error: msg("TOO_BIG", lang) });
    const bytes = Buffer.from(await req.arrayBuffer());
    let name = ""; try { name = decodeURIComponent(h("x-pp-name")); } catch {}
    const out = await upload(bytes, { acct: h("x-pp-acct"), token: h("x-pp-token"), name, kind: h("x-pp-kind"), item: h("x-pp-item"), role: h("x-pp-role"), dup: h("x-pp-dup"), mime: (h("content-type") || "").split(";")[0].trim().toLowerCase().replace(/^application\/octet-stream$/, ""), versionOf: h("x-pp-version"), lang });
    return json(out.duplicateOf ? 200 : 201, out);
  } catch (e) {
    if (e?.code) return json(e.status || 400, { code: e.code, error: ERR[e.code] ? msg(e.code, lang) : e.message });
    console.error("passport-file", req.method, e?.name);
    return json(500, { code: "SERVER", error: msg("SERVER", lang) });
  }
};
