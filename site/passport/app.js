// Home Passport app (hommely.co/passport). Plain JavaScript modules, no build step, like the rest of hommely.co.
// The browser keeps only the sign-in session; every record and file lives in the encrypted server vault.
import * as M from "./lib/model.mjs";
import { buildPackage, packageText, fmtMoney } from "./lib/claim.mjs";
import { claimPdf } from "./lib/pdf.mjs";
import { makeZip } from "./lib/zip.mjs";
import { searchTerms } from "./lib/match.mjs";
import { T } from "./i18n.mjs";
import { PLANS } from "./lib/plans.mjs";
import { mailCheck } from "./mailcheck.mjs";
import { homeBills, HB_ICONS } from "./homebills.mjs";
import { cards, CD_ICONS } from "./cards.mjs";

const SK = "hommely-passport-session-v1", LK = "hommely-passport-lang";
const S = { session: null, vault: null, status: null, email: null, lang: "en", busy: false, links: new Map(), review: null, wiz: null, found: null, queue: [] };
try { S.session = JSON.parse(localStorage.getItem(SK) || "null"); } catch {}
if (!S.session?.acct || !S.session?.token) S.session = null;
const qsLang = new URLSearchParams(location.search).get("lang");
S.lang = qsLang === "es" || qsLang === "en" ? qsLang : localStorage.getItem(LK) || ((navigator.language || "").startsWith("es") ? "es" : "en");

// ---------- helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
function t(path, vars) {
  const get = (o) => path.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
  let s = get(T[S.lang]); if (s == null) s = get(T.en); if (s == null) return path;
  return typeof s === "string" && vars ? s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? "")) : s;
}
const fmtDate = (d) => { if (!d) return ""; try { return new Intl.DateTimeFormat(S.lang === "es" ? "es" : "en-CA", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(d.length === 10 ? d + "T00:00:00Z" : d)); } catch { return d; } };
const fmtDT = (iso, tz) => { try { return new Intl.DateTimeFormat(S.lang === "es" ? "es" : "en-CA", { dateStyle: "medium", timeStyle: "short", timeZone: tz || S.vault?.profile.tz || "UTC" }).format(new Date(iso)); } catch { return iso; } };
const money = (m) => fmtMoney(m, S.lang);
const todayStr = () => M.today(S.vault?.profile.tz || "UTC");
const V = () => S.vault;
const byId = (kind, id) => V()?.[kind]?.find((x) => x.id === id);
const itemName = (id) => byId("item", id)?.name || (S.lang === "es" ? "Sin nombre" : "Untitled");
const icon = (n) => `<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n] || ""}</svg>`;
const ICONS = {
  camera: '<path d="M4 7h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="4"/>', upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 20h16"/>', shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>', home: '<path d="M3 11l9-7 9 7v9H3z"/><path d="M9 20v-6h6v6"/>', pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>', wrench: '<path d="M14 6a4 4 0 0 0 5 5L11 19l-3 1 1-3 8-8"/>', phone: '<path d="M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z"/>', claim: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 13h6M10 17h6"/>', cycle: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2"/><path d="M20 4v5h-5M4 20v-5h5"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 18h.01"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>', doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/>', plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M5 12.5l4.5 4.5L19 7"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>', box: '<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7"/>',
};
for (const [k, v] of Object.entries(HB_ICONS)) ICONS["hb_" + k] = v;
Object.assign(ICONS, CD_ICONS);
function toast(msg, bad) { const el = $("#toast"); el.textContent = msg; el.className = "toast on" + (bad ? " bad" : ""); clearTimeout(toast.t); toast.t = setTimeout(() => (el.className = "toast"), 4200); }
function go(h) { if (location.hash === h) render(); else location.hash = h; }
function route() { const h = location.hash.replace(/^#\/?/, ""), [path, q] = h.split("?"); return { parts: path.split("/").filter(Boolean), q: new URLSearchParams(q || "") }; }

async function post(url, body) {
  let r;
  try { r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); }
  catch { throw Object.assign(new Error(t("err.offline")), { code: "OFFLINE" }); }
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(out.error || t("err.generic")), { code: out.code, status: r.status, data: out });
  return out;
}
async function api(op, body = {}) {
  try { return await post("/api/passport", { op, lang: S.lang, ...(S.session || {}), ...body }); }
  catch (e) { if (e.code === "SIGN_IN") { signOutLocal(); render(); } throw e; }
}
function signOutLocal() { S.session = null; S.vault = null; localStorage.removeItem(SK); S.links.clear(); }
async function refresh() { const r = await api("load"); S.vault = r.vault; S.status = r.status; S.email = r.email; if (S.vault.profile.lang && !qsLang && S.vault.profile.onboarded) setLang(S.vault.profile.lang, true); }
function setLang(l, quiet) { S.lang = l === "es" ? "es" : "en"; localStorage.setItem(LK, S.lang); document.documentElement.lang = S.lang; if (!quiet) render(); }
// Apply a server answer to the local copy without reloading everything.
function upsert(kind, rec) { const l = (S.vault[kind] ||= []), i = l.findIndex((x) => x.id === rec.id); if (i >= 0) l[i] = rec; else l.push(rec); }
async function save(kind, record) { const r = await api("put", { kind, record }); upsert(kind, r.record); if (kind === "item") for (const id of r.record.docIds.concat(r.record.photos)) { const d = byId("document", id); if (d && !d.itemIds.includes(r.record.id)) d.itemIds.push(r.record.id); } return r; }

// Short-lived file links, fetched in bulk when a screen needs them.
async function links(ids) {
  const now = Date.now(), need = [...new Set(ids)].filter((id) => byId("document", id) && !(S.links.get(id)?.exp > now + 20e3));
  if (need.length) { const r = await api("fileLink", { docIds: need }); for (const [id, url] of Object.entries(r.links)) S.links.set(id, { url, exp: now + r.expiresIn * 1000 }); }
  return Object.fromEntries(ids.map((id) => [id, S.links.get(id)?.url || ""]));
}
async function fillThumbs(root = document) {
  const imgs = [...root.querySelectorAll("img[data-doc]")]; if (!imgs.length) return;
  try { const l = await links(imgs.map((i) => i.dataset.doc)); for (const i of imgs) if (l[i.dataset.doc]) i.src = l[i.dataset.doc]; } catch {}
}
const isImg = (id) => (byId("document", id)?.mime || "").startsWith("image/") && byId("document", id)?.mime !== "image/heic";
const thumb = (item, cls = "thumb") => { const p = item.photos.find(isImg) || item.docIds.find(isImg); return p ? `<img class="${cls}" data-doc="${p}" alt="" loading="lazy">` : `<span class="${cls} ph">${icon("box")}</span>`; };

// ---------- files ----------
const PHOTO = /\.(jpe?g|png|webp|heic|heif)$/i;
const isPhotoFile = (f) => f.type.startsWith("image/") || (!f.type && PHOTO.test(f.name || ""));
// Phone photos become JPEGs of a size that always fits. Two ways to open the picture, because phones differ in what each can read.
async function openPhoto(file) {
  try { const b = await createImageBitmap(file); return { src: b, w: b.width, h: b.height, done: () => b.close?.() }; } catch {}
  const url = URL.createObjectURL(file), i = new Image(); i.src = url;
  try { await i.decode(); } catch (e) { URL.revokeObjectURL(url); throw e; }
  return { src: i, w: i.naturalWidth, h: i.naturalHeight, done: () => URL.revokeObjectURL(url) };
}
async function shrink(file) {
  const heic = /heic|heif/i.test(file.type) || /\.hei[cf]$/i.test(file.name || "");
  if (!isPhotoFile(file) || (file.size < 900e3 && !heic)) return file;
  let p; try { p = await openPhoto(file); } catch { return file; }
  try {
    for (const [side, q] of [[2000, 0.86], [1600, 0.8], [1200, 0.72]]) {
      const s = Math.min(1, side / Math.max(p.w, p.h)), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(p.w * s)); c.height = Math.max(1, Math.round(p.h * s));
      c.getContext("2d").drawImage(p.src, 0, 0, c.width, c.height);
      const b = await new Promise((ok) => c.toBlob(ok, "image/jpeg", q)); c.width = c.height = 0;
      if (b && b.size < 3.8e6) return new File([b], (file.name || "photo").replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
    }
    return file;
  } catch { return file; } finally { p.done(); }
}
async function sendFile(file, o = {}) {
  const f = await shrink(file);
  const r = await fetch("/api/passport-file", { method: "POST", body: f, headers: { "content-type": f.type || "application/octet-stream", "x-pp-acct": S.session.acct, "x-pp-token": S.session.token, "x-pp-name": encodeURIComponent(f.name || "file"), "x-pp-kind": o.kind || "", "x-pp-item": o.itemId || "", "x-pp-role": o.role || "", "x-pp-dup": o.dup || "", "x-pp-lang": S.lang } }).catch(() => null);
  if (!r) throw new Error(t("err.offline"));
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(out.error || t("err.generic")), { code: out.code });
  return out;
}
// Upload files; duplicates ask the person. Returns the documents to use (new or existing).
async function uploadAll(files, o = {}) {
  const docs = [];
  for (const file of files) {
    busy(t("up.uploading", { n: file.name }));
    try {
      let out = await sendFile(file, o);
      if (out.duplicateOf) {
        busy(false);
        const keep = await ask(`<h2>${t("up.dupTitle")}</h2><p>${t("up.dupLead", { name: esc(file.name) })}</p>`, [[t("up.useExisting"), "use"], [t("up.keepBoth"), "keep"]]);
        if (keep === "keep") { busy(t("up.uploading", { n: file.name })); out = await sendFile(file, { ...o, dup: "keep" }); }
        else { docs.push({ doc: out.duplicateOf, existing: true }); continue; }
      }
      S.vault.document.push(out.document);
      if (o.itemId) { const it = byId("item", o.itemId); if (it) (o.role === "photo" ? it.photos : it.docIds).push(out.document.id); }
      docs.push({ doc: out.document });
    } catch (e) { busy(false); await ask(`<h2>${t("up.failed", { name: esc(file.name) })}</h2><p>${esc(e.message)}</p>`, [[t("up.okay"), "ok"]]); if (e.code === "SIGN_IN") { signOutLocal(); render(); break; } }
  }
  busy(false);
  return docs;
}
function pick({ camera = false, accept = "image/*,application/pdf", multiple = true } = {}) {
  return new Promise((ok) => {
    const i = document.createElement("input"); i.type = "file"; i.accept = accept; i.multiple = multiple && !camera; if (camera) i.capture = "environment";
    // Kept in the page until it answers: iPhones can drop a loose picker while the camera is open, and the photo with it.
    i.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0"; i.tabIndex = -1; i.setAttribute("aria-hidden", "true");
    document.querySelectorAll("input[data-picker]").forEach((x) => x.remove()); i.dataset.picker = "1"; document.body.append(i);
    const done = (files) => { i.remove(); ok(files); };
    i.onchange = () => done([...i.files]); i.oncancel = () => done([]); i.click();
  });
}
function saveBlob(bytes, name, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([bytes], { type })); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }

// ---------- modal and busy ----------
function busy(msg) { const b = $("#busy"); if (!msg) { b.hidden = true; return; } b.querySelector("p").textContent = msg; b.hidden = false; }
function ask(html, buttons) {
  return new Promise((ok) => {
    const d = $("#dialog"); d.innerHTML = `<form method="dialog" class="dlg">${html}<div class="row">${buttons.map(([l, v], i) => `<button class="btn ${i === buttons.length - 1 ? "pri" : "ghost"}" value="${esc(v)}">${esc(l)}</button>`).join("")}</div></form>`;
    d.onclose = () => ok(d.returnValue || ""); d.returnValue = ""; d.showModal();
  });
}

// ---------- layout ----------
const NAV = ["overview", "belongings", "properties", "cards", "travel", "claims", "reminders", "documents", "insurance"];
const NAVI = { overview: "home", belongings: "box", properties: "hb_condo", cards: "card", travel: "plane", documents: "doc", insurance: "shield", reminders: "bell", claims: "claim" };
function shell(active, body) {
  const live = S.status && !S.status.vault ? `<div class="banner bad">${t("setup.vault")}</div>` : "";
  return `<header class="top"><div class="wrap">
    <a class="brand" href="#/"><img src="/passport/img/nook.svg" alt="" width="40" height="40"><span><b>${t("appName")}</b><small>${t("by")}</small></span></a>
    <nav class="nav" aria-label="Passport">${NAV.map((n) => `<a href="#/${n === "overview" ? "" : n}" class="${active === n ? "on" : ""}" ${active === n ? 'aria-current="page"' : ""}>${icon(NAVI[n])}<span>${t("nav." + n)}</span></a>`).join("")}</nav>
    <div class="topr"><button class="lang" data-act="lang">${S.lang === "es" ? "English" : "Español"}</button><a class="gear" href="#/settings" aria-label="${t("nav.settings")}">${icon("gear")}</a></div>
  </div></header>
  ${live}<main id="main" class="wrap page">${body}</main>
  <button class="fab" data-act="add">${icon("plus")}<span>${t("add")}</span></button>
  <footer class="foot wrap"><span>Home Passport · <a href="/">Hommely</a> · <a href="https://hommelyhub.com/">Knook Hub</a> · <a href="#/plans">${PLANS[S.lang].title}</a></span><a href="/homfetti/">Homfetti</a></footer>`;
}
const head = (title, lead, extra = "") => `<div class="phead"><div><h1>${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ""}</div>${extra}</div>`;
const empty = (msg, btn = true) => `<div class="empty"><img src="/passport/img/nook.svg" alt="" width="90" height="90"><p>${msg}</p>${btn ? `<button class="btn pri" data-act="add">${icon("plus")} ${t("add")}</button>` : ""}</div>`;
const chip = (txt, cls = "") => `<span class="chip ${cls}">${esc(txt)}</span>`;
const sel = (name, opts, val, attrs = "") => `<select name="${name}" ${attrs}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(val ?? "") ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
const inp = (name, label, val = "", type = "text", extra = "") => `<label class="fld"><span>${label}</span><input name="${name}" type="${type}" value="${esc(val)}" ${extra}></label>`;
const curOpts = () => M.CURRENCIES.map((c) => [c, c === "OTHER" ? (S.lang === "es" ? "Otra" : "Other") : c]);
const defaultCur = () => ({ "America/Bogota": "COP", "America/Mexico_City": "MXN", "Europe/Madrid": "EUR" })[V()?.profile.tz] || (V()?.profile.tz?.startsWith("America/") ? "CAD" : "CAD");
const propOpts = (blank = true) => [...(blank ? [["", "—"]] : []), ...V().property.map((p) => [p.id, p.name])];
function roomOpts(pid) { const p = byId("property", pid); return [["", "—"], ...(p?.rooms || []).map((r) => [r.id, r.name])]; }

// ---------- screens ----------
function vSignin() {
  const st = S.signin || {};
  return `<header class="top"><div class="wrap"><a class="brand" href="/"><img src="/passport/img/nook.svg" alt="" width="40" height="40"><span><b>${t("appName")}</b><small>${t("by")}</small></span></a><div class="topr"><a class="toplink" href="#/plans">${PLANS[S.lang].title}</a><a class="btn pri sm" href="#signin">${t("signin.short")}</a><button class="lang" data-act="lang">${S.lang === "es" ? "English" : "Español"}</button></div></div></header>
  <main id="main" class="wrap land">
    <section class="hero"><div>
      <span class="eyebrow">${t("hero.eyebrow")}</span><h1>${t("hero.title")}</h1><p class="lead">${t("hero.lead")}</p>
      <ol class="steps"><li>${icon("camera")}${t("hero.p1")}</li><li>${icon("check")}${t("hero.p2")}</li><li>${icon("bell")}${t("hero.p3")}</li></ol>
      <p class="note">${icon("shield")} ${t("hero.private")}</p>
    </div>
    <div class="card signin" id="signin">
      <img class="mascot" src="/passport/img/nook.svg" alt="" width="96" height="96">
      <h2>${t("signin.title")}</h2><p class="muted">${t("signin.intro")}</p>
      ${st.notReady ? `<p class="banner bad">${t("signin.notReady")}</p>` : ""}
      ${st.sent ? `<form data-form="code" class="stack"><p class="ok">${t("signin.sent")}</p>${inp("code", t("signin.code"), "", "text", 'inputmode="numeric" autocomplete="one-time-code" maxlength="7" required autofocus')}<button class="btn pri big">${t("signin.go")}</button><button type="button" class="link" data-act="signinOther">${t("signin.other")}</button></form>`
        : `<form data-form="email" class="stack">${inp("email", t("signin.email"), st.email || "", "email", 'autocomplete="email" required')}<button class="btn pri big">${t("signin.send")}</button></form>`}
      ${st.err ? `<p class="err" role="alert">${esc(st.err)}</p>` : ""}
    </div></section>
    <p class="plansline">${esc(PLANS[S.lang].lead.split(". ")[0])}. <a href="#/plans">${PLANS[S.lang].title} →</a></p>
    <section class="knookband"><img src="/passport/img/nook.svg" alt="" width="80" height="80"><p><b>Knook Hub</b> · ${S.lang === "es" ? "dentro de tu Passport: mantenimiento, garantías, reclamos, reparaciones, repuestos y reemplazos." : "inside your Passport: maintenance, warranties, claims, repairs, parts and replacement."}</p></section>
  </main>`;
}
function vPlans() {
  const P = PLANS[S.lang], price = (c) => fmtMoney({ amount: c / 100, cur: PLANS.currency }, S.lang);
  const signedIn = !!S.session;
  return `<header class="top"><div class="wrap"><a class="brand" href="${signedIn ? "#/" : "/passport/"}"><img src="/passport/img/nook.svg" alt="" width="40" height="40"><span><b>${t("appName")}</b><small>${t("by")}</small></span></a><div class="topr">${signedIn ? `<a class="toplink" href="#/">${t("nav.overview")}</a>` : `<a class="btn pri sm" href="#signin">${t("signin.short")}</a>`}<button class="lang" data-act="lang">${S.lang === "es" ? "English" : "Español"}</button></div></div></header>
  <main id="main" class="wrap page plans">
    <div class="phead"><div><h1>${esc(P.title)}</h1><p class="lead">${esc(P.lead)}</p></div></div>
    ${PLANS.forSale ? "" : `<p class="banner">${esc(P.preview)}</p>`}
    <div class="tiers">${P.tiers.map((x) => `<section class="card tier t-${x.id}"><span class="chip">${esc(x.tag)}</span><h2>${esc(x.name)}</h2>
      <p class="price"><b>${x.price ? price(x.price) : PLANS.currency + " 0"}</b>${x.price ? `<small>${P.per.month}</small>` : ""}</p>
      ${x.yearly ? `<p class="muted small">${esc(P.or.replace("{p}", price(x.yearly) + P.per.year))}</p>` : ""}
      ${x.price && !PLANS.forSale ? `<p class="muted small">${esc(P.planned)}</p>` : ""}
      <p>${esc(x.lead)}</p><ul class="ticks">${x.has.map((h) => `<li>${icon("check")}<span>${esc(h)}</span></li>`).join("")}</ul>
      ${x.id === "free" && !signedIn ? `<a class="btn pri big" href="#signin">${esc(P.signin)}</a>` : ""}</section>`).join("")}</div>
    <h2>${esc(P.addonsTitle)}</h2><p class="muted">${esc(P.addonsLead)}</p>
    <div class="addons">${P.addons.map((a) => `<div class="card addon"><div><b>${esc(a.name)}</b><p class="muted">${esc(a.text)}</p>${a.soon ? `<span class="chip">${esc(P.soon)}</span>` : ""}</div><p class="price"><b>${price(a.price)}</b><small>${a.per === "once" ? " " + P.per.once : P.per[a.per]}</small></p></div>`).join("")}</div>
    <div class="card"><h2>${esc(P.always)}</h2><p>${esc(P.alwaysText)}</p></div>
  </main>`;
}
function vOnboard() {
  const zones = (Intl.supportedValuesOf ? Intl.supportedValuesOf("timeZone") : [V().profile.tz]);
  const guess = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  return `<main id="main" class="wrap narrow"><div class="card"><img src="/passport/img/nook.svg" alt="" width="100" height="100" class="mascot"><h1>${t("onboard.title")}</h1><p class="lead">${t("onboard.lead")}</p>
  <form data-form="onboard" class="stack">
    <label class="fld"><span>${t("onboard.lang")}</span>${sel("lang", [["en", "English"], ["es", "Español"]], S.lang)}</label>
    <label class="fld"><span>${t("onboard.tz")}</span>${sel("tz", zones.map((z) => [z, z.replace(/_/g, " ")]), guess)}</label>
    ${inp("home", t("onboard.home"), "", "text", `placeholder="${esc(t("onboard.homePh"))}"`)}
    <div class="row"><button class="btn pri big">${t("onboard.start")}</button><button type="button" class="link" data-act="skipOnboard">${t("onboard.skip")}</button></div>
  </form></div></main>`;
}
// Photos and papers that were uploaded but never added to a belonging, policy, warranty or claim.
function looseDocs() {
  return M.sortDocs(V()).sort;
}
function attention() {
  const v = V(), out = [], day = todayStr(), soon = M.addDays(day, 60);
  const inc = v.item.filter((i) => i.incomplete && i.status === "active");
  if (inc.length) out.push(`<a href="#/belongings?f=incomplete" class="att">${icon("pen")}<span>${t("ov.incomplete", { n: inc.length })}</span></a>`);
  const loose = looseDocs();
  if (loose.length) out.push(`<a href="#/documents" class="att warn">${icon("camera")}<span>${t("ov.loose", { n: loose.length })}</span></a>`);
  const open = v.claim.filter((c) => c.status !== "closed");
  if (open.length) out.push(`<a href="#/claims" class="att warn">${icon("claim")}<span>${t("cd.openClaims", { n: open.length })}</span></a>`);
  const failed = v.reminder.reduce((n, r) => n + (r.occ || []).filter((o) => o.status === "failed").length, 0);
  if (failed) out.push(`<a href="#/reminders" class="att bad">${icon("alert")}<span>${t("ov.failed", { n: failed })}</span></a>`);
  for (const task of v.task) { const n = M.taskNext(task); if (task.confirmed && ((n.due && n.due < day) || n.overdue)) out.push(`<a href="${task.itemId ? `#/item/${task.itemId}/maintenance` : "#/reminders"}" class="att warn">${icon("wrench")}<span>${t("ov.overdue", { t: esc(task.title) })}</span></a>`); }
  const up = [];
  for (const p of v.protection) if (p.end && p.end >= day && p.end <= soon) up.push([p.end, `<a href="#/item/${p.itemIds[0]}/protection" class="att">${icon("shield")}<span>${t("ov.expiring", { t: esc((p.provider || t("pk." + p.kind)) + " · " + itemName(p.itemIds[0])), d: fmtDate(p.end) })}</span></a>`]);
  for (const p of v.policy) if (p.renewal && p.renewal >= day && p.renewal <= soon) up.push([p.renewal, `<a href="#/policy/${p.id}" class="att">${icon("shield")}<span>${t("ov.dueOn", { t: esc(p.insurer + " · " + t("rem.kind.renewal")), d: fmtDate(p.renewal) })}</span></a>`]);
  for (const r of v.reminder) if (r.date >= day && r.date <= soon) up.push([r.date, `<a href="#/reminders" class="att">${icon("bell")}<span>${t("ov.dueOn", { t: esc(r.title), d: fmtDate(r.date) })}</span></a>`]);
  for (const task of v.task) { const n = M.taskNext(task); if (task.confirmed && n.due && n.due >= day && n.due <= soon) up.push([n.due, `<a href="${task.itemId ? `#/item/${task.itemId}/maintenance` : "#/reminders"}" class="att">${icon("wrench")}<span>${t("ov.dueOn", { t: esc(task.title), d: fmtDate(n.due) })}</span></a>`]); }
  return { now: out, soon: up.sort((a, b) => a[0].localeCompare(b[0])).map((x) => x[1]).slice(0, 8) };
}
function vOverview() {
  const v = V();
  if (!v.item.length && !v.document.length && !v.policy.length && !v.card.length && !v.account.length) return shell("overview", `<section class="welcome"><img src="/passport/img/nook.svg" alt="" width="140" height="140"><div><h1>${t("ov.emptyTitle")}</h1><p class="lead">${t("ov.emptyLead")}</p><div class="row"><button class="btn pri big" data-act="photo">${icon("camera")} ${t("addSheet.photo")}</button><button class="btn ghost big" data-act="uploadAdd">${icon("upload")} ${t("addSheet.upload")}</button><button class="btn ghost big" data-act="manual">${icon("pen")} ${t("addSheet.manual")}</button></div></div></section>${CD.sections()}`);
  const a = attention(), recent = [...v.item].sort((x, y) => y.created.localeCompare(x.created)).slice(0, 6);
  return shell("overview", `${head(t("ov.hi", { name: v.profile.name ? ", " + esc(v.profile.name) : "" }), t("ov.counts", { items: v.item.length, docs: v.document.length, policies: v.policy.length }))}
  ${CD.sections()}
  <div class="grid2"><section class="card"><h2>${t("ov.attention")}</h2>${a.now.length ? `<div class="atts">${a.now.join("")}</div>` : `<p class="muted">${t("ov.nothing")}</p>`}<h2 class="mt">${t("ov.upcoming")}</h2>${a.soon.length ? `<div class="atts">${a.soon.join("")}</div>` : `<p class="muted">${t("none")}</p>`}</section>
  <section class="card"><h2>${t("ov.recent")}</h2><div class="list">${recent.map(itemRow).join("") || `<p class="muted">${t("none")}</p>`}</div>${v.inbox?.length ? `<a class="btn ghost" href="#/email">${icon("receipt")} ${t("docs.inbox")} (${v.inbox.length})</a>` : ""}</section></div>
  <a class="card service" href="#/email">${icon("search")}<span><b>${t("mc.ovTitle")}</b><small>${t("mc.ovLead")}</small></span></a>
  <section class="knook card"><img src="/passport/img/nook.svg" alt="" width="70" height="70"><div><h2>${t("it.wrong")}?</h2><p class="muted">${t("cl.lead")}</p></div><a class="btn pri" href="#/wrong">${icon("alert")} ${t("it.wrong")}</a></section>`);
}
function itemRow(i) {
  const p = byId("property", i.propertyId), room = p?.rooms.find((r) => r.id === i.roomId);
  return `<a class="irow" href="#/item/${i.id}">${thumb(i)}<span class="grow"><b>${esc(i.name || (S.lang === "es" ? "Sin nombre" : "Untitled"))}</b><small>${esc([t("cat." + i.category), i.brand, p?.name, room?.name, i.personal ? t("items.personal") : ""].filter(Boolean).join(" · "))}</small></span>${i.incomplete ? chip(t("items.incomplete"), "warn") : ""}${i.status !== "active" ? chip(t("st." + i.status)) : ""}</a>`;
}
function vBelongings(q) {
  const v = V(), f = q.get("f") || "", pid = q.get("p") || "", s = (q.get("s") || "").toLowerCase();
  let list = v.item.filter((i) => (f === "incomplete" ? i.incomplete : true) && (f === "personal" ? i.personal : true) && (pid ? i.propertyId === pid : true) && (!s || [i.name, i.brand, i.model, i.seller, i.serial].join(" ").toLowerCase().includes(s)));
  list = list.sort((a, b) => (a.status === "active" ? 0 : 1) - (b.status === "active" ? 0 : 1) || a.name.localeCompare(b.name));
  return shell("belongings", `${head(t("items.title"), t("items.lead"), `<button class="btn pri" data-act="add">${icon("plus")} ${t("add")}</button>`)}
  <form class="filters" data-form="filter"><input name="s" type="search" placeholder="${t("search")}" value="${esc(q.get("s") || "")}" aria-label="${t("search")}">${sel("p", [["", t("all")], ...v.property.map((p) => [p.id, p.name])], pid, `aria-label="${t("f.property")}"`)}${sel("f", [["", t("all")], ["incomplete", t("items.incomplete")], ["personal", t("items.personal")]], f, `aria-label="${t("items.filter")}"`)}<button class="btn ghost">${icon("search")}</button></form>
  <div class="list card">${list.map(itemRow).join("") || `<p class="muted">${t("items.noItems")}</p>`}</div>`);
}

// ----- item -----
function provBadge(item, k) {
  const p = item.prov?.[k]; if (!p) return "";
  const d = p.doc && byId("document", p.doc);
  const title = p.ex ? (d ? d.name + (p.page ? " p." + p.page : "") + ": " : "") + "“" + p.ex + "”" : "";
  return `<span class="prov ${p.o}" title="${esc(title)}">${t("origin." + p.o)}</span>`;
}
function fact(item, k, label, val) { return val ? `<div class="fact"><dt>${label}</dt><dd>${esc(val)} ${provBadge(item, k)}</dd></div>` : ""; }
function vItem(id, panel, q) {
  const it = byId("item", id); if (!it) return shell("belongings", empty(t("err.generic"), false));
  if (panel === "edit") return shell("belongings", itemForm(it));
  if (panel && PANELS[panel]) return shell("belongings", `<a class="crumb" href="#/item/${id}">← ${esc(it.name || "")}</a>${PANELS[panel](it, q)}`);
  const p = byId("property", it.propertyId), room = p?.rooms.find((r) => r.id === it.roomId), miss = M.missing(it);
  const acts = [["receipt", "findReceipt", "receipt"], ["protection", "protection", "shield"], ["maintenance", "maintenance", "wrench"], ["call", "call", "phone"], ["claim", "claim", "claim"], ["repair", "repair", "cycle"]];
  const photos = it.photos.filter(isImg);
  return shell("belongings", `<a class="crumb" href="#/belongings">← ${t("items.title")}</a>
  <section class="ihead">${photos.length ? `<div class="gallery">${photos.map((d) => `<img data-doc="${d}" alt="" data-act="openDoc" data-id="${d}">`).join("")}</div>` : `<button class="photoadd" data-act="itemPhoto" data-id="${id}">${icon("camera")}<span>${t("it.addPhoto")}</span></button>`}
  <div><h1>${esc(it.name || (S.lang === "es" ? "Sin nombre" : "Untitled"))}</h1><p class="muted">${esc([t("cat." + it.category), p?.name, room?.name].filter(Boolean).join(" · "))}</p>
  <div class="row">${it.status !== "active" ? chip(t("st." + it.status)) : ""}${it.replacedBy ? `<a href="#/item/${it.replacedBy}" class="chip">${t("it.replacedBy", { x: esc(itemName(it.replacedBy)) })}</a>` : ""}${it.replaces ? `<a href="#/item/${it.replaces}" class="chip">${t("it.replaces", { x: esc(itemName(it.replaces)) })}</a>` : ""}</div>
  ${miss.length ? `<p class="missing">${t("it.missing", { x: miss.map((m) => t("it.m." + m)).join(", ") })} <a href="#/item/${id}/edit">${t("edit")}</a></p>` : ""}</div></section>
  <section class="knook card"><div class="kh"><img src="/passport/img/nook.svg" alt="" width="44" height="44"><div><b>${t("it.actions")}</b><small>${t("it.actionsLead")}</small></div></div>
  <div class="acts">${acts.map(([p, k, ic]) => `<a href="${p === "claim" ? `#/wrong?item=${id}` : `#/item/${id}/${p}`}">${icon(ic)}<span>${t("it." + k)}</span></a>`).join("")}</div></section>
  <details class="card" open><summary><h2>${t("more")}</h2><a class="btn ghost sm" href="#/item/${id}/edit">${icon("pen")} ${t("edit")}</a></summary>
  <dl class="facts">${fact(it, "brand", t("f.brand"), it.brand)}${fact(it, "model", t("f.model"), it.model)}${fact(it, "serial", t("f.serial"), it.serial)}${fact(it, "details", t("f.details"), it.details)}${fact(it, "seller", t("f.seller"), it.seller)}${fact(it, "purchaseDate", t("f.purchaseDate"), fmtDate(it.purchaseDate))}${fact(it, "price", t("f.price"), it.price ? money(it.price) : "")}${fact(it, "orderNo", t("f.orderNo"), it.orderNo)}${fact(it, "returnBy", t("f.returnBy"), fmtDate(it.returnBy))}${fact(it, "dims", t("f.dims"), it.dims)}${fact(it, "fabric", t("f.fabric"), it.fabric)}${fact(it, "finish", t("f.finish"), it.finish)}${fact(it, "colour", t("f.colour"), it.colour)}${fact(it, "batch", t("f.batch"), it.batch)}${fact(it, "installer", t("f.installer"), it.installer ? [it.installer.name, it.installer.phone].filter(Boolean).join(" · ") : "")}${fact(it, "installDate", t("f.installDate"), fmtDate(it.installDate))}${fact(it, "care", t("f.care"), it.care)}${fact(it, "notes", t("f.notes"), it.notes)}</dl></details>
  <details class="card" ${it.docIds.length ? "open" : ""}><summary><h2>${t("f.docs")} (${it.docIds.length})</h2><span class="row"><button class="btn ghost sm" data-act="itemDoc" data-id="${id}">${icon("upload")} ${t("it.addDoc")}</button><button class="btn ghost sm" data-act="itemPhoto" data-id="${id}">${icon("camera")} ${t("it.addPhoto")}</button></span></summary>${docList(it.docIds)}</details>
  <details class="card"><summary><h2>${t("it.history")} (${it.history.length})</h2></summary>${historyList(it)}
  <form data-form="history" data-id="${id}" class="inline">${sel("kind", Object.entries(t("it.histKinds")).filter(([k]) => k !== "replacement"), "repair")}${inp("date", t("f.date"), todayStr(), "date")}${inp("text", t("f.notes"), "", "text", "required")}${inp("amount", t("mt.cost"), "", "number", 'step="0.01" min="0"')}${sel("cur", curOpts(), defaultCur(), `aria-label="${t("f.currency")}"`)}<button class="btn ghost">${t("it.addHistory")}</button></form></details>
  <details class="card"><summary><h2>${t("it.replace")}</h2></summary><p class="muted">${t("it.replaceLead")}</p><form data-form="replace" data-id="${id}" class="inline">${inp("name", t("f.name"), "", "text", "required")}<button class="btn ghost">${t("save")}</button></form></details>
  <p><button class="link danger" data-act="delItem" data-id="${id}">${t("it.delete")}</button></p>`);
}
function docList(ids) {
  const docs = ids.map((i) => byId("document", i)).filter(Boolean);
  if (!docs.length) return `<p class="muted">${t("none")}</p>`;
  return `<ul class="docs">${docs.map((d) => `<li>${d.mime.startsWith("image/") && d.mime !== "image/heic" ? `<img data-doc="${d.id}" alt="" class="dthumb">` : `<span class="dthumb ph">${icon("doc")}</span>`}<span class="grow"><button class="link" data-act="openDoc" data-id="${d.id}">${esc(d.name)}</button><small>${t("dk." + d.kind)}${d.source?.kind === "email" ? " · " + t("origin.email") : ""}</small></span></li>`).join("")}</ul>`;
}
function historyList(it) {
  if (!it.history.length) return `<p class="muted">${t("none")}</p>`;
  return `<ol class="hist">${[...it.history].sort((a, b) => (b.date || "").localeCompare(a.date || "")).map((h) => `<li><b>${fmtDate(h.date) || "—"}</b> · ${t("it.histKinds." + h.kind)} · ${esc(h.text)}${h.cost ? " · " + money(h.cost) : ""}</li>`).join("")}</ol>`;
}
function itemForm(it) {
  const f = (k, type = "text", extra = "") => inp(k, t("f." + k), it[k] || "", type, extra);
  return `<a class="crumb" href="#/item/${it.id}">← ${esc(it.name || "")}</a><h1>${t("edit")}</h1>
  <form data-form="item" data-id="${it.id}" class="card stack">
    ${inp("name", t("f.name"), it.name, "text", `placeholder="${esc(t("f.namePh"))}"`)}
    <div class="two"><label class="fld"><span>${t("f.category")}</span>${sel("category", M.CATEGORIES.map((c) => [c, t("cat." + c)]), it.category)}</label><label class="fld"><span>${t("f.status")}</span>${sel("status", ["active", "replaced", "disposed", "sold", "lost"].map((s) => [s, t("st." + s)]), it.status)}</label></div>
    <div class="two"><label class="fld"><span>${t("f.property")}</span>${sel("propertyId", propOpts(), it.propertyId, 'data-act-change="rooms"')}</label><label class="fld"><span>${t("f.room")}</span>${sel("roomId", roomOpts(it.propertyId), it.roomId)}</label></div>
    <label class="check"><input type="checkbox" name="personal" ${it.personal ? "checked" : ""}> ${t("f.personal")}</label>
    <fieldset><legend>${t("it.identity")}</legend><div class="two">${f("brand")}${f("model")}</div>${f("serial")}<p class="hint">${t("f.serialHint")}</p>${f("details")}</fieldset>
    <fieldset><legend>${t("it.purchase")}</legend><div class="two">${f("seller")}${f("purchaseDate", "date")}</div><div class="two">${inp("price", t("f.price"), it.price?.amount ?? "", "number", 'step="0.01" min="0"')}<label class="fld"><span>${t("f.currency")}</span>${sel("cur", curOpts(), it.price?.cur || defaultCur())}</label></div><div class="two">${f("orderNo")}${f("returnBy", "date")}</div></fieldset>
    <details><summary>${t("it.home")}</summary><div class="two">${f("dims")}${f("fabric")}</div><div class="two">${f("finish")}${f("colour")}</div>${f("batch")}</details>
    <details><summary>${t("it.installation")}</summary><div class="two">${inp("installerName", t("f.installer"), it.installer?.name || "")}${inp("installerPhone", t("f.phone"), it.installer?.phone || "", "tel")}</div>${f("installDate", "date")}</details>
    <label class="fld"><span>${t("f.care")}</span><textarea name="care">${esc(it.care)}</textarea></label>
    <label class="fld"><span>${t("f.notes")}</span><textarea name="notes">${esc(it.notes)}</textarea></label>
    <div class="row"><button class="btn pri big">${t("save")}</button><a class="btn ghost" href="#/item/${it.id}">${t("cancel")}</a></div>
  </form>`;
}

// ----- item panels (Knook Hub actions) -----
const PANELS = {
  receipt(it) {
    const e = S.email || {}, terms = searchTerms(it), anyConf = e.google?.configured || e.microsoft?.configured, f = S.found?.itemId === it.id ? S.found : null;
    const provs = ["google", "microsoft"];
    let body = "";
    if (!anyConf) body = `<div class="banner">${icon("alert")}<div><b>${t("rcpt.unavailable")}</b><p>${t("rcpt.unavailableLead")}</p></div></div>`;
    else body = provs.filter((p) => e[p]?.configured).map((p) => e[p].connected
      ? `<div class="row"><button class="btn pri" data-act="mailSearch" data-p="${p}" data-id="${it.id}" ${terms.length ? "" : "disabled"}>${icon("search")} ${t("rcpt.search", { p: t("prov." + p) })}</button><button class="btn ghost" data-act="mailSearch" data-wide="1" data-p="${p}" data-id="${it.id}" ${terms.length ? "" : "disabled"}>${t("rcpt.wide")}</button></div>`
      : `<div class="perm"><p>${t("rcpt.connectLead", { p: t("prov." + p) })}</p><button class="btn ghost" data-act="mailConnect" data-p="${p}">${t("rcpt.connect", { p: t("prov." + p) })}</button></div>`).join("");
    const res = f ? (f.candidates.length ? `<p class="muted">${t("rcpt.results", { n: f.candidates.length, m: f.searched })}</p><ul class="cands">${f.candidates.map((c, i) => `<li class="card"><b>${esc(c.seller || c.sellerDomain)}</b> · ${fmtDate(c.date)}<p class="subj">${esc(c.subject)}</p><p class="muted">${esc(c.excerpt)}</p><p>${c.amount ? chip(c.amount.amount.toFixed(2) + " " + (c.amount.cur || "?")) : ""}${c.orderNo ? chip("# " + c.orderNo) : ""}${c.attachment ? chip("📎 " + c.attachment.name) : ""}</p><p class="why">${c.why.map((w) => chip(t("rcpt.why." + w), "ok")).join("")}</p><button class="btn pri sm" data-act="mailPick" data-i="${i}" data-id="${it.id}">${t("rcpt.thisOne")}</button></li>`).join("")}</ul>` : `<p class="muted">${t("rcpt.noResults")}</p>`) : "";
    const apple = /apple/i.test(it.brand || "") ? `<p><a href="https://checkcoverage.apple.com/" target="_blank" rel="noopener">${t("rcpt.appleCheck")}</a></p>` : "";
    return `<h1>${t("rcpt.title")}</h1><p class="lead">${t("rcpt.lead")}</p>
    <section class="card">${terms.length ? `<p>${t("rcpt.terms", { x: terms.map((x) => `<b>${esc(x)}</b>`).join(", ") })}</p>` : `<p class="banner">${t("rcpt.noTerms")} <a href="#/item/${it.id}/edit">${t("edit")}</a></p>`}<p class="hint">${t("rcpt.serialNote")}</p>${body}${res}</section>
    <section class="card"><h2>${t("rcpt.manufacturer")}</h2><p class="muted">${t("rcpt.mfgNote")}</p>${apple}<button class="btn ghost" data-act="itemDoc" data-id="${it.id}" data-kind="receipt">${icon("upload")} ${t("rcpt.uploadInstead")}</button></section>`;
  },
  protection(it, q) {
    const day = q.get("d") || todayStr(), list = M.protectionsFor(V(), [it.id], day);
    const pr = list.filter((x) => x.kind === "protection"), po = list.filter((x) => x.kind === "policy");
    const card = (x) => { const p = x.rec; return `<li class="card"><div class="row sp"><b>${t("pk." + p.kind)}</b>${p.status === "confirmed" ? chip(t("prot.confirmed"), "ok") : chip(t("prot.needs"), "warn")}</div><p>${esc(p.provider)}</p><p class="muted">${p.lifetime ? t("f.lifetime") : p.end ? (p.end < todayStr() ? t("prot.ended", { d: fmtDate(p.end) }) : t("prot.ends", { d: fmtDate(p.end) })) : t("prot.noEnd")}${p.start ? " · " + fmtDate(p.start) : ""}</p><p class="on ${x.on}">${fmtDate(day)}: ${t("prot.result." + x.on)}</p>${p.terms ? `<p class="terms">${esc(p.terms)}</p>` : ""}${p.kind === "card" ? `<p class="hint">${t("prot.cardNote")}</p>` : ""}${p.registerUrl ? `<a href="${esc(p.registerUrl)}" target="_blank" rel="noopener">${t("prot.register")}</a>` : ""}${docList(p.docIds)}${p.prev?.length ? `<details><summary>${t("prot.prev")} (${p.prev.length})</summary><ul>${p.prev.map((v) => `<li>${esc(t("pk." + v.kind))} · ${esc(v.provider)} · ${fmtDate(v.start)} – ${fmtDate(v.end)}</li>`).join("")}</ul></details>` : ""}<button class="link" data-act="editProt" data-id="${p.id}" data-item="${it.id}">${t("edit")}</button></li>`; };
    return `<h1>${t("prot.title")}</h1><p class="lead">${t("prot.lead")}</p>
    <form class="filters" data-form="onDate" data-id="${it.id}"><label class="fld"><span>${t("prot.onDate")}</span><input type="date" name="d" value="${day}"></label><button class="btn ghost">${t("confirm")}</button></form>
    <ul class="cards">${pr.map(card).join("") || `<li class="muted">${t("prot.none")}</li>`}</ul>
    ${po.length ? `<h2>${t("it.policies")}</h2><ul class="cards">${po.map((x) => `<li class="card"><a href="#/policy/${x.rec.id}"><b>${esc(x.rec.insurer)}</b> ${esc(x.rec.policyNo)}</a><p class="on ${x.on}">${fmtDate(day)}: ${t("prot.result." + x.on)}</p><p class="hint">${t("prot.insNote")}</p></li>`).join("")}</ul>` : ""}
    <details class="card" ${S.editProt ? "open" : ""}><summary><h2>${t("prot.add")}</h2></summary>${protForm(it, S.editProt ? byId("protection", S.editProt) : null)}</details>`;
  },
  maintenance(it) {
    const tasks = V().task.filter((x) => x.itemId === it.id);
    return `<h1>${t("mt.title")}</h1><p class="lead">${t("mt.lead")}</p><ul class="cards">${tasks.map(taskCard).join("") || `<li class="muted">${t("mt.none")}</li>`}</ul>
    <details class="card"><summary><h2>${t("mt.add")}</h2></summary>${taskForm({ itemId: it.id })}</details>`;
  },
  call(it) {
    const rows = [];
    if (it.seller) rows.push({ label: t("call.seller"), name: it.seller });
    if (it.installer) rows.push({ label: t("call.installer"), ...it.installer });
    for (const c of it.contacts) rows.push(c);
    for (const p of V().protection.filter((p) => p.itemIds.includes(it.id))) for (const c of p.contacts) rows.push({ label: t("call.manufacturer"), ...c });
    for (const task of V().task.filter((x) => x.itemId === it.id && x.provider)) rows.push({ label: t("call.provider") + " · " + task.title, ...task.provider });
    return `<h1>${t("call.title")}</h1><p class="lead">${t("call.lead")}</p><ul class="cards">${rows.map((c) => `<li class="card"><small class="muted">${esc(c.label || "")}</small><b>${esc(c.name || "")}</b>${c.note ? `<p>${esc(c.note)}</p>` : ""}<p class="${c.verifiedAt && c.source ? "ok" : "hint"}">${c.verifiedAt && c.source ? t("call.verified", { d: fmtDate(c.verifiedAt), s: esc(c.source) }) : c.phone || c.url ? t("call.unverified") : ""}</p><div class="row">${c.phone ? `<a class="btn pri sm" href="tel:${esc(c.phone.replace(/[^\d+]/g, ""))}">${icon("phone")} ${t("call.callBtn")} ${esc(c.phone)}</a>` : ""}${c.url ? `<a class="btn ghost sm" href="${esc(c.url)}" target="_blank" rel="noopener">${t("call.site")}</a>` : ""}${c.email ? `<a class="btn ghost sm" href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : ""}</div></li>`).join("") || `<li class="muted">${t("call.none")}</li>`}</ul>
    <details class="card"><summary><h2>${t("call.add")}</h2></summary><form data-form="contact" data-id="${it.id}" class="stack">${inp("label", t("f.label"), "", "text", `placeholder="${esc(t("call.manufacturer"))}"`)}${inp("name", t("f.name"))}<div class="two">${inp("phone", t("f.phone"), "", "tel")}${inp("url", t("f.website"), "", "url", 'placeholder="https://"')}</div><div class="two">${inp("source", t("f.source"), "", "url", 'placeholder="https://"')}${inp("verifiedAt", t("f.verifiedAt"), "", "date")}</div><button class="btn pri">${t("save")}</button></form></details>`;
  },
  repair(it) {
    const day = todayStr(), prot = M.protectionsFor(V(), [it.id], day).filter((x) => x.on === "active" || x.on === "unconfirmed" || x.on === "unknown");
    const r = S.repair?.id === it.id ? S.repair : (S.repair = { id: it.id, lines: { diagnostic: { a: "", k: "estimate" }, labour: { a: "", k: "estimate" }, parts: { a: "", k: "estimate" }, shipping: { a: "", k: "estimate" } }, replace: { a: "", k: "estimate" }, cur: it.price?.cur || defaultCur() });
    const sum = Object.values(r.lines).reduce((n, l) => n + (Number(l.a) || 0), 0), rep = Number(r.replace.a) || 0;
    const verdict = sum && rep ? (Math.abs(sum - rep) < 0.05 * rep ? t("rep.same") : t("rep.cheaper", { x: sum < rep ? t("rep.repairCosts") : t("rep.replaceCost") })) : "";
    const q = encodeURIComponent([it.brand, it.model].filter(Boolean).join(" "));
    const goodwill = t("rep.goodwillText", { item: it.name || "", model: [it.brand, it.model].filter(Boolean).join(" ") || "—", date: it.purchaseDate || "—", what: "…" });
    return `<h1>${t("rep.title")}</h1><p class="lead">${t("rep.lead")}</p>
    <section class="card"><h2>${t("rep.protection")}</h2>${prot.length ? `<ul>${prot.map((x) => `<li>${esc(x.kind === "policy" ? x.rec.insurer : t("pk." + x.rec.kind) + " · " + x.rec.provider)} — ${t("prot.result." + x.on)}</li>`).join("")}</ul>` : `<p class="muted">${t("rep.noProt")}</p>`}</section>
    <section class="card"><h2>${t("rep.recalls")}</h2><p class="muted">${t("rep.recallsLead")}</p><ul><li><a href="https://recalls-rappels.canada.ca/en/search/site?search_api_fulltext=${q}" target="_blank" rel="noopener">${t("rep.recallCa")}</a></li><li><a href="https://www.cpsc.gov/Recalls" target="_blank" rel="noopener">${t("rep.recallUs")}</a></li></ul></section>
    <section class="card"><h2>${t("rep.goodwill")}</h2><p class="muted">${t("rep.goodwillLead")}</p><textarea class="copybox" rows="5" id="gw">${esc(goodwill)}</textarea><button class="btn ghost sm" data-act="copy" data-target="gw">${t("cl.copy")}</button></section>
    <section class="card"><h2>${t("rep.routes")}</h2><p class="muted">${t("rep.routesLead")}</p><a class="btn ghost sm" href="#/item/${it.id}/call">${icon("phone")} ${t("it.call")}</a></section>
    <section class="card"><h2>${t("rep.parts")}</h2><p class="hint">${t("rep.safety")}</p><ul class="cards">${it.parts.map((p) => `<li class="card"><b>${esc(p.name)}</b> ${p.partNo ? "· " + esc(p.partNo) : ""}<p class="${p.verified ? "ok" : "hint"}">${p.verified ? t("rep.verified", { s: esc(p.source), r: esc(p.region || "—"), d: fmtDate(p.verifiedAt) }) : t("rep.unverifiedPart")}</p><p>${t("rep.ur." + p.userReplaceable)}</p>${p.price ? `<p>${money(p.price)} · ${p.priceKind === "quote" ? t("rep.quoted") : t("rep.estimated")}</p>` : ""}</li>`).join("")}</ul>
    <details><summary>${t("rep.addPart")}</summary><form data-form="part" data-id="${it.id}" class="stack">${inp("name", t("f.name"), "", "text", "required")}<div class="two">${inp("partNo", t("rep.partNo"))}${inp("region", t("rep.region"))}</div><div class="two">${inp("source", t("f.source"), "", "url", 'placeholder="https://"')}${inp("verifiedAt", t("f.verifiedAt"), "", "date")}</div><label class="check"><input type="checkbox" name="verified"> ${t("rep.compat")}: ${esc(it.model || "—")}</label><label class="fld"><span>${t("rep.userRepl")}</span>${sel("userReplaceable", ["unknown", "yes", "no"].map((k) => [k, t("rep.ur." + k)]), "unknown")}</label><div class="two">${inp("amount", t("f.price"), "", "number", 'step="0.01" min="0"')}${sel("priceKind", [["estimate", t("rep.estimated")], ["quote", t("rep.quoted")]], "estimate")}</div><button class="btn pri">${t("save")}</button></form></details></section>
    <section class="card"><h2>${t("rep.compare")}</h2><form data-form="compare" data-id="${it.id}" class="stack"><label class="fld"><span>${t("f.currency")}</span>${sel("cur", curOpts(), r.cur)}</label><h3>${t("rep.repairCosts")}</h3>${Object.keys(r.lines).map((k) => `<div class="two">${inp("l_" + k, t("rep.lines." + k), r.lines[k].a, "number", 'step="0.01" min="0"')}${sel("k_" + k, [["estimate", t("rep.estimated")], ["quote", t("rep.quoted")]], r.lines[k].k)}</div>`).join("")}<h3>${t("rep.replaceCost")}</h3><div class="two">${inp("replace", t("rep.replaceCost"), r.replace.a, "number", 'step="0.01" min="0"')}${sel("k_replace", [["estimate", t("rep.estimated")], ["quote", t("rep.quoted")]], r.replace.k)}</div><button class="btn ghost">${t("confirm")}</button></form>
    <p><b>${t("rep.totalRepair")}:</b> ${money({ amount: sum, cur: r.cur })} ${Object.values(r.lines).some((l) => l.a && l.k === "estimate") ? chip(t("rep.estimated"), "warn") : ""}</p><p><b>${t("rep.totalReplace")}:</b> ${money({ amount: rep, cur: r.cur })} ${r.replace.a && r.replace.k === "estimate" ? chip(t("rep.estimated"), "warn") : ""}</p>${verdict ? `<p class="ok">${verdict}</p>` : ""}</section>
    <p><a class="btn ghost" href="#/item/${it.id}" data-act="openReplace">${t("it.replace")}</a></p>`;
  },
};
function protForm(it, p) {
  p = p || { kind: "product", provider: it.brand || "", start: it.purchaseDate || "", end: "", terms: "", status: "needs" };
  return `<form data-form="prot" data-item="${it.id}" data-id="${p.id || ""}" class="stack"><label class="fld"><span>${t("f.warrantyKind")}</span>${sel("kind", M.PROTECTION_KINDS.map((k) => [k, t("pk." + k)]), p.kind)}</label>${inp("provider", t("f.provider"), p.provider)}<div class="two">${inp("start", t("f.warrantyStart"), p.start, "date")}${inp("end", t("f.warrantyEnd"), p.end, "date")}</div><label class="check"><input type="checkbox" name="lifetime" ${p.lifetime ? "checked" : ""}> ${t("f.lifetime")}</label><label class="fld"><span>${t("f.terms")}</span><textarea name="terms">${esc(p.terms)}</textarea></label>${inp("registerUrl", t("f.registerUrl"), p.registerUrl || "", "url", 'placeholder="https://"')}<label class="check"><input type="checkbox" name="confirmed" ${p.status === "confirmed" ? "checked" : ""}> ${t("rv.protConfirm")}</label><button class="btn pri">${t("save")}</button></form>`;
}
function taskCard(x) {
  const n = M.taskNext(x), src = x.source.kind === "manual" && x.source.page ? t("mt.fromManual", { p: x.source.page }) + (x.source.ex ? `: “${esc(x.source.ex)}”` : "") : "";
  const when = x.mode === "usage" ? (n.needsUsage ? `<p class="hint">${t("mt.needsUsage")}</p>` : `<p class="${n.overdue ? "bad" : ""}">${n.overdue ? t("mt.overdue") : t("mt.left", { n: n.usageLeft, u: esc(x.usage.unit) })}</p>`) : n.due ? `<p class="${n.due < todayStr() ? "bad" : ""}">${t("mt.next", { d: fmtDate(n.due) })}</p>` : "";
  return `<li class="card"><div class="row sp"><b>${esc(x.title)}</b>${x.confirmed ? "" : chip(t("mt.suggested"), "warn")}</div><small class="muted">${x.mode === "recurring" ? `${t("mt.every")} ${x.every} ${t("mt.unit." + x.unit)}` : t("mt." + x.mode)}${x.last ? " · " + t("mt.last", { d: fmtDate(x.last) }) : ""}</small>${when}${src ? `<p class="hint">${src}</p>` : ""}${x.provider ? `<p>${t("mt.provider")}: ${esc(x.provider.name)} ${x.provider.phone ? `<a href="tel:${esc(x.provider.phone)}">${esc(x.provider.phone)}</a>` : ""} ${x.provider.url ? `<a href="${esc(x.provider.url)}" target="_blank" rel="noopener">${t("call.site")}</a>` : ""}</p>` : ""}
  <div class="row">${x.confirmed ? `<button class="btn pri sm" data-act="taskDone" data-id="${x.id}">${icon("check")} ${t("mt.doneBtn")}</button>` : `<button class="btn pri sm" data-act="taskConfirm" data-id="${x.id}">${t("mt.confirmTask")}</button>`}${x.mode === "usage" ? `<button class="btn ghost sm" data-act="taskUsage" data-id="${x.id}">${t("mt.updateUsage")}</button>` : ""}${n.due ? `<button class="btn ghost sm" data-act="taskRemind" data-id="${x.id}">${icon("bell")} ${t("mt.remind")}</button>` : ""}<button class="link danger" data-act="del" data-kind="task" data-id="${x.id}">${t("remove")}</button></div>
  ${x.log.length ? `<details><summary>${t("it.history")} (${x.log.length})</summary><ul>${x.log.map((l) => `<li>${fmtDate(l.date)}${l.cost ? " · " + money(l.cost) : ""}${l.notes ? " · " + esc(l.notes) : ""}${l.docIds.length ? " · 📎" : ""}</li>`).join("")}</ul></details>` : ""}</li>`;
}
function taskForm({ itemId = "", propertyId = "" }) {
  return `<form data-form="task" data-item="${itemId}" data-prop="${propertyId}" class="stack">${inp("title", t("f.title"), "", "text", "required")}<label class="fld"><span>${t("f.kind")}</span>${sel("mode", [["recurring", t("mt.recurring")], ["once", t("mt.once")], ["usage", t("mt.usage")]], "recurring")}</label>
  <div class="two">${inp("due", t("mt.due"), "", "date")}<div class="two">${inp("every", t("mt.every"), "12", "number", 'min="1"')}<label class="fld"><span>&nbsp;</span>${sel("unit", ["days", "weeks", "months", "years"].map((u) => [u, t("mt.unit." + u)]), "months")}</label></div></div>
  <details><summary>${t("mt.usage")}</summary><div class="two">${inp("usageUnit", t("mt.usageUnit"), "", "text", `placeholder="${esc(t("mt.usageUnitPh"))}"`)}${inp("threshold", t("mt.threshold"), "", "number", 'min="1"')}</div>${inp("current", t("mt.current"), "", "number", 'min="0"')}</details>
  <details><summary>${t("mt.provider")}</summary>${inp("pname", t("f.name"))}<div class="two">${inp("pphone", t("f.phone"), "", "tel")}${inp("purl", t("f.website"), "", "url", 'placeholder="https://"')}</div></details>
  <button class="btn pri">${t("save")}</button></form>`;
}

// ----- review after upload -----
const ITEM_KEYS = ["name", "category", "brand", "model", "serial", "seller", "purchaseDate", "price", "currency", "orderNo", "returnBy", "dims", "fabric", "finish", "colour", "batch"];
const POLICY_KEYS = ["insurer", "policyNo", "policyType", "insuredSubject", "effective", "expiry", "renewal", "deductible", "currency", "claimsPhone", "claimsUrl"];
const PROT_KEYS = ["warrantyKind", "warrantyStart", "warrantyEnd", "warrantyTerms", "supportPhone", "supportUrl"];
const TYPE = { purchaseDate: "date", returnBy: "date", effective: "date", expiry: "date", renewal: "date", warrantyStart: "date", warrantyEnd: "date", price: "number", deductible: "number", claimsUrl: "url", supportUrl: "url" };
function startReview(doc, notBill, as) {
  const unsure = !notBill && doc.kind === "other" && (doc.extraction?.status !== "done" || ["other", "correspondence"].includes(doc.extraction.docKind));
  if (unsure && !S.polType) return go("#/where/" + doc.id); // not sure what it is: the person picks the section
  const kind0 = doc.extraction?.docKind && doc.extraction.docKind !== "other" ? doc.extraction.docKind : doc.kind;
  // Papers that aren't about one belonging go to their own section. Clear ones are filed at once; the rest ask where.
  const sortBy = (fn, page) => fn(doc).then((done) => { if (!done) go(page + doc.id); else if (S.queue.length) { toast(t("saved")); nextInQueue(location.hash); } }, (e) => { toast(e.message, true); go(page + doc.id); });
  if (!notBill && (M.HOME_DOCS.includes(kind0) || ["claim_letter", "card_benefits"].includes(kind0))) S.polType = "";
  if (!notBill && M.HOME_DOCS.includes(kind0)) return sortBy(HB.auto, "#/homefile/");
  if (!notBill && kind0 === "claim_letter") return sortBy(CD.autoClaim, "#/claimfile/");
  if (!notBill && kind0 === "card_benefits") return go("#/cardfile/" + doc.id);
  const ex = doc.extraction?.status === "done" ? doc.extraction : null, fields = ex?.fields || {};
  const values = {}; for (const [k, f] of Object.entries(fields)) values[k] = f.value;
  if (!values.currency && (values.price || values.deductible)) values.currency = "";
  S.review = { docId: doc.id, values, orig: { ...values }, ok: {}, kind: as || (notBill ? "other" : kind0 || "other"), lines: (ex?.lines || []).map(() => true), split: (ex?.lines || []).length > 1, maint: (ex?.maintenance || []).map(() => false), protOk: false, remindReturn: true, propertyId: S.addProp || (V().property.length === 1 ? V().property[0].id : "") };
  S.addProp = "";
  if (S.polType && (as || !values.policyType)) S.review.values.policyType = S.polType;
  S.polType = "";
  go("#/review/" + doc.id);
}
function rvField(k, f) {
  const r = S.review, val = r.values[k] ?? "", label = t("f." + k), type = TYPE[k] || "text";
  let control;
  if (k === "category") control = sel("v_" + k, M.CATEGORIES.map((c) => [c, t("cat." + c)]), val || "other");
  else if (k === "currency") control = sel("v_" + k, [["", "—"], ...curOpts()], val);
  else if (k === "policyType") control = sel("v_" + k, M.POLICY_TYPES.map((c) => [c, t("pt." + c)]), val || "home");
  else if (k === "warrantyKind") control = sel("v_" + k, M.PROTECTION_KINDS.map((c) => [c, t("pk." + c)]), /extend/i.test(val) ? "extended" : /install|workman/i.test(val) ? "installation" : M.PROTECTION_KINDS.includes(val) ? val : "product");
  else if (k === "warrantyTerms") control = `<textarea name="v_${k}">${esc(val)}</textarea>`;
  else control = `<input name="v_${k}" type="${type}" value="${esc(val)}" ${type === "number" ? 'step="0.01" min="0"' : ""}>`;
  const meta = f ? `<small class="src">${f.excerpt ? t("rv.from", { p: f.page, ex: esc(f.excerpt) }) : ""}</small>${f.review ? `<label class="okbox"><input type="checkbox" name="ok_${k}" ${r.ok[k] ? "checked" : ""}> ${t("rv.ok")}</label>` : ""}` : "";
  return `<label class="fld ${f?.review ? "review" : ""} ${f?.origin === "unverified" ? "unv" : ""}"><span>${label} ${f?.review ? chip(f.origin === "unverified" ? t("rv.unverified") : t("rv.review"), "warn") : f ? chip(t("origin.extracted"), "ok") : ""}</span>${control}${k === "serial" ? `<small class="hint">${t("f.serialHint")}</small>` : ""}${meta}</label>`;
}
function vReview(docId) {
  const doc = byId("document", docId), r = S.review;
  if (!doc || !r || r.docId !== docId) { if (doc) { startReview(doc); return ""; } return shell("overview", empty(t("err.generic"), false)); }
  const ex = doc.extraction, fields = ex?.status === "done" ? ex.fields : {}, isPolicy = ["insurance_policy", "endorsement"].includes(r.kind);
  const failed = !ex || ex.status !== "done";
  const keys = isPolicy ? POLICY_KEYS : ITEM_KEYS, basic = isPolicy ? keys : ["name", "category", "brand", "model", "serial", "seller", "purchaseDate", "price", "currency", "orderNo", "returnBy"];
  const extra = keys.filter((k) => !basic.includes(k));
  const lines = ex?.lines || [], maint = ex?.maintenance || [], cov = ex?.coverage || [];
  const hasProt = !isPolicy && PROT_KEYS.some((k) => fields[k]);
  const preview = doc.mime.startsWith("image/") && doc.mime !== "image/heic" ? `<img data-doc="${doc.id}" alt="" class="rvimg">` : `<button class="docbig" data-act="openDoc" data-id="${doc.id}">${icon("doc")}<span>${esc(doc.name)}</span></button>`;
  const n = r.split ? r.lines.filter(Boolean).length : 1;
  return shell("overview", `<h1>${t("rv.title")}</h1><p class="lead">${t("rv.lead")} <a href="#/where/${doc.id}">${t("cd.wrongPlace")}</a></p>
  <div class="rv"><aside class="card">${preview}<p class="muted">${esc(doc.name)}</p>${ex?.summary ? `<p>${esc(ex.summary)}</p>` : ""}${ex?.possibleIdentity ? `<p class="hint">${t("rv.possible", { x: esc(ex.possibleIdentity) })}</p>` : ""}${ex?.dropped?.length ? `<p class="hint">${t("rv.dropped", { x: [...new Set(ex.dropped)].map((k) => t("f." + k)).join(", ") })}</p>` : ""}</aside>
  <form data-form="review" class="card stack" novalidate>
    <p class="banner good">${icon("check")}<span>${t("rv.stored")}</span></p>
    ${failed ? `<div class="banner ${ex?.status === "failed" ? "bad" : ""}">${icon("alert")}<div><b>${ex?.status === "unavailable" ? t("rv.unavailableTitle") : t("rv.failedTitle")}</b><p>${esc(ex?.message || "")} ${t("rv.manualNote")}</p>${ex?.status === "failed" ? `<button type="button" class="btn ghost sm" data-act="reread" data-id="${doc.id}">${t("retry")}</button>` : ""}</div></div>` : ""}
    <label class="fld"><span>${t("rv.docKind")}</span>${sel("docKind", M.DOC_KINDS.map((k) => [k, t("dk." + k)]), r.kind, 'data-act-change="rvkind"')}</label>
    ${lines.length > 1 && !isPolicy ? `<fieldset><legend>${t("rv.multi", { n: lines.length })}</legend>${lines.map((l, i) => `<label class="check line"><input type="checkbox" name="line_${i}" ${r.lines[i] ? "checked" : ""} ${r.split ? "" : "disabled"}> <span><b>${esc(l.name)}</b> ${esc([l.brand, l.model].filter(Boolean).join(" "))}${l.quantity > 1 ? " ×" + l.quantity : ""}${l.price != null ? " · " + l.price : ""}<small class="src">${t("rv.from", { p: l.page, ex: esc(l.excerpt) })}</small></span></label>`).join("")}<label class="check"><input type="checkbox" name="single" ${r.split ? "" : "checked"} data-act-change="rvsplit"> ${t("rv.multiOne")}</label></fieldset>` : ""}
    ${isPolicy || !r.split ? basic.map((k) => rvField(k, fields[k])).join("") : ["seller", "purchaseDate", "currency", "orderNo", "returnBy"].map((k) => rvField(k, fields[k])).join("")}
    ${!isPolicy ? `<div class="two"><label class="fld"><span>${t("f.property")}</span>${sel("propertyId", propOpts(), r.propertyId)}</label><label class="check"><input type="checkbox" name="personal"> ${t("f.personal")}</label></div>` : ""}
    ${extra.length ? `<details><summary>${t("more")}</summary>${extra.map((k) => rvField(k, fields[k])).join("")}</details>` : ""}
    ${hasProt ? `<fieldset class="protbox"><legend>${icon("shield")} ${t("rv.protection")}</legend>${PROT_KEYS.filter((k) => fields[k] || k === "warrantyKind").map((k) => rvField(k, fields[k])).join("")}<label class="check"><input type="checkbox" name="protOk"> ${t("rv.protConfirm")}</label></fieldset>` : ""}
    ${maint.length ? `<fieldset><legend>${icon("wrench")} ${t("rv.maint")}</legend><p class="hint">${t("rv.maintNote")}</p>${maint.map((m, i) => `<label class="check line"><input type="checkbox" name="maint_${i}"> <span><b>${esc(m.title)}</b>${m.every && m.unit !== "none" && m.unit !== "usage" ? ` · ${t("mt.every")} ${m.every} ${t("mt.unit." + m.unit)}` : ""}<small class="src">${t("rv.from", { p: m.page, ex: esc(m.excerpt) })}</small></span></label>`).join("")}</fieldset>` : ""}
    ${cov.length ? `<fieldset><legend>${t("rv.coverage")}</legend><p class="hint">${t("rv.coverageNote")}</p><ul class="cov">${cov.map((c) => `<li>${esc(c.text)} ${c.uncertain ? chip(t("ins.uncertain"), "warn") : ""}<small class="src">${t("rv.from", { p: c.page, ex: esc(c.excerpt) })}</small></li>`).join("")}</ul></fieldset>` : ""}
    ${!isPolicy && (fields.returnBy || r.values.returnBy) ? `<label class="check"><input type="checkbox" name="remindReturn" checked> ${t("rv.returnRem")}</label>` : ""}
    <div class="row savebar"><button class="btn pri big">${isPolicy ? t("rv.savePolicy") : n > 1 ? t("rv.saveItems", { n }) : t("rv.saveItem")}</button><a class="btn ghost" href="#/documents">${t("cancel")}</a></div>
  </form></div>`);
}
function rvRead(form) {
  const r = S.review, fd = new FormData(form);
  for (const [k, v] of fd.entries()) { if (k.startsWith("v_")) r.values[k.slice(2)] = String(v).trim(); if (k.startsWith("ok_")) r.ok[k.slice(3)] = true; }
  for (const k of Object.keys(r.ok)) if (!fd.has("ok_" + k)) delete r.ok[k];
  r.kind = fd.get("docKind") || r.kind; r.propertyId = fd.get("propertyId") || ""; r.personal = fd.has("personal"); r.protOk = fd.has("protOk"); r.remindReturn = fd.has("remindReturn");
  r.split = !fd.has("single") && (byId("document", r.docId)?.extraction?.lines?.length > 1);
  r.lines = r.lines.map((_, i) => fd.has("line_" + i)); r.maint = r.maint.map((_, i) => fd.has("maint_" + i));
}
// Who said each value: read from the document and confirmed, typed, or left unconfirmed.
function provFor(keys, map) {
  const r = S.review, doc = byId("document", r.docId), fields = doc.extraction?.fields || {}, prov = {};
  for (const k of keys) {
    const f = fields[k], target = map[k] || k, v = r.values[k];
    if (!v) continue;
    if (!f || v !== r.orig[k]) prov[target] = { o: "user" };
    else prov[target] = { o: f.review && !r.ok[k] ? "unverified" : "extracted", doc: doc.id, page: f.page, ex: f.excerpt };
  }
  return prov;
}
async function saveReview(form) {
  rvRead(form);
  const r = S.review, v = r.values, doc = byId("document", r.docId), ex = doc.extraction?.status === "done" ? doc.extraction : null;
  busy(t("saving"));
  try {
    if (doc.kind !== r.kind) { const d = await api("put", { kind: "document", record: { ...doc, kind: r.kind } }); upsert("document", d.record); }
    if (["insurance_policy", "endorsement"].includes(r.kind)) {
      const cur = v.currency || defaultCur();
      const rec = { type: v.policyType || "home", insurer: v.insurer, policyNo: v.policyNo, subject: v.policyType === "travel" ? { kind: "trip", propertyId: "", text: v.insuredSubject || "" } : { kind: "property", propertyId: r.propertyId || V().property[0]?.id || "", text: v.insuredSubject || "" }, effective: v.effective, expiry: v.expiry, renewal: v.renewal, deductible: v.deductible ? { amount: v.deductible, cur } : null, claimsPhone: v.claimsPhone, claimsUrl: v.claimsUrl, docIds: [doc.id], versions: [{ docId: doc.id, kind: r.kind === "endorsement" ? "endorsement" : "policy", effective: v.effective }], prov: provFor(POLICY_KEYS, { policyType: "type" }), summary: (ex?.coverage || []).map((c) => ({ text: c.text, doc: doc.id, page: c.page, ex: c.excerpt, uncertain: c.uncertain })) };
      const p = await save("policy", rec);
      if (v.renewal) await save("reminder", { kind: "renewal", title: (v.insurer || "") + " " + (v.policyNo || ""), refKind: "policy", refId: p.record.id, date: v.renewal, lead: [30, 7] });
      busy(false); S.review = null; toast(t("saved")); nextInQueue("#/policy/" + p.record.id); return;
    }
    const isPhoto = doc.mime.startsWith("image/") && (r.kind === "product_photo" || r.kind === "damage_photo");
    const shared = { seller: v.seller, purchaseDate: v.purchaseDate, orderNo: v.orderNo, returnBy: v.returnBy, propertyId: r.propertyId, personal: r.personal, [isPhoto ? "photos" : "docIds"]: [doc.id] };
    const sharedProv = provFor(["seller", "purchaseDate", "orderNo", "returnBy"], {});
    const recs = [];
    if (r.split) (ex?.lines || []).forEach((l, i) => { if (r.lines[i]) recs.push({ ...shared, name: l.name, brand: l.brand, model: l.model, serial: l.serial, price: l.price != null ? { amount: l.price, cur: v.currency || "OTHER" } : null, prov: { ...sharedProv, name: { o: "extracted", doc: doc.id, page: l.page, ex: l.excerpt }, ...(l.price != null ? { price: { o: v.currency ? "extracted" : "unverified", doc: doc.id, page: l.page, ex: l.excerpt } } : {}), ...(l.model ? { model: { o: "extracted", doc: doc.id, page: l.page, ex: l.excerpt } } : {}), ...(l.serial ? { serial: { o: "extracted", doc: doc.id, page: l.page, ex: l.excerpt } } : {}) } }); });
    else recs.push({ ...shared, name: v.name, category: v.category, brand: v.brand, model: v.model, serial: v.serial, price: v.price ? { amount: v.price, cur: v.currency || "OTHER" } : null, dims: v.dims, fabric: v.fabric, finish: v.finish, colour: v.colour, batch: v.batch, prov: provFor(ITEM_KEYS.filter((k) => k !== "currency"), {}) });
    const saved = [];
    for (const rec of recs) { const out = await save("item", rec); saved.push(out); }
    const ids = saved.map((s) => s.record.id);
    if (PROT_KEYS.some((k) => v[k])) {
      const contacts = (v.supportPhone || v.supportUrl) ? [{ label: t("call.manufacturer"), name: v.warrantyKind === "product" ? v.brand || "" : "", phone: v.supportPhone, url: v.supportUrl, source: doc.name, note: "" }] : [];
      await save("protection", { kind: M.PROTECTION_KINDS.includes(v.warrantyKind) ? v.warrantyKind : "product", provider: v.brand || v.seller || "", itemIds: ids, start: v.warrantyStart || v.purchaseDate, end: v.warrantyEnd, terms: v.warrantyTerms, docIds: [doc.id], status: r.protOk ? "confirmed" : "needs", contacts, prov: provFor(PROT_KEYS, { warrantyStart: "start", warrantyEnd: "end", warrantyTerms: "terms" }) });
      if (v.warrantyEnd) await save("reminder", { kind: "warranty", title: (v.name || v.brand || "") + " · " + t("pk.product"), refKind: "item", refId: ids[0], date: v.warrantyEnd, lead: [30] });
    }
    (ex?.maintenance || []).forEach((m, i) => { if (r.maint[i]) save("task", { title: m.title, itemId: ids[0], mode: m.unit === "usage" ? "usage" : m.every && m.unit !== "none" ? "recurring" : "once", every: m.every, unit: ["days", "weeks", "months", "years"].includes(m.unit) ? m.unit : "months", due: m.every && m.unit !== "none" && m.unit !== "usage" ? M.addPeriod(todayStr(), m.every, m.unit) : "", source: { kind: "manual", docId: doc.id, page: m.page, ex: m.excerpt } }); });
    if (r.remindReturn && v.returnBy) await save("reminder", { kind: "return", title: (v.name || v.seller || "") + " · " + t("f.returnBy"), refKind: "item", refId: ids[0], date: v.returnBy, lead: [3] });
    busy(false); S.review = null; toast(t("saved"));
    const dup = saved.find((s) => s.duplicates?.length);
    if (dup) {
      const other = byId("item", dup.duplicates[0].id);
      const c = await ask(`<h2>${t("rv.dupItem", { name: esc(other?.name || "") })}</h2>`, [[t("rv.keepSep"), "keep"], [t("rv.merge"), "merge"]]);
      if (c === "merge") { await api("merge", { keepId: other.id, dropId: dup.record.id }); await refresh(); nextInQueue("#/item/" + other.id); return; }
    }
    nextInQueue(ids.length === 1 ? "#/item/" + ids[0] : "#/belongings");
  } catch (e) { busy(false); toast(e.message, true); }
}
function nextInQueue(fallback) { const next = S.queue.shift(); if (next) { const d = byId("document", next); if (d) return startReview(d); } go(fallback); }
async function readDoc(doc) {
  busy(t("up.reading", { name: doc.name }));
  try { const r = await api("extract", { docId: doc.id }); upsert("document", r.document); return r.document; }
  catch (e) { toast(e.message, true); return doc; } finally { busy(false); }
}
async function addFlow(files, kind) {
  if (!files.length) return;
  const docs = await uploadAll(files, { kind });
  const fresh = [];
  for (const d of docs) fresh.push(d.existing ? d.doc : await readDoc(d.doc));
  if (!fresh.length) return;
  S.queue = fresh.slice(1).map((d) => d.id);
  startReview(fresh[0]);
}

// ----- properties, documents, insurance -----
function vProperties() {
  const v = V();
  return shell("properties", `${head(t("props.title"), t("props.lead"), `<button class="btn pri" data-act="addProperty">${icon("plus")} ${t("props.add")}</button>`)}
  <div class="cards">${v.property.map((p) => `<a class="card prop" href="#/property/${p.id}"><b>${esc(p.name)}</b><small class="muted">${esc([t("props.kind." + p.kind), p.city, p.country].filter(Boolean).join(" · "))}</small><small>${t("props.items", { n: v.item.filter((i) => i.propertyId === p.id).length })}</small></a>`).join("") || `<p class="muted">${t("props.none")}</p>`}</div>`);
}
function propForm(p = {}) {
  return `<form data-form="property" data-id="${p.id || ""}" class="card stack">${inp("name", t("f.name"), p.name || "", "text", `required placeholder="${esc(t("onboard.homePh"))}"`)}<div class="two"><label class="fld"><span>${t("f.kind")}</span>${sel("kind", Object.entries(t("props.kind")), p.kind || "house")}</label>${inp("country", t("f.country"), p.country || "")}</div><div class="two">${inp("city", t("f.city"), p.city || "")}${inp("address", t("f.address") + " (" + t("optional") + ")", p.address || "")}</div>
  <label class="fld"><span>${t("f.rooms")}</span><textarea name="rooms" rows="3" placeholder="${S.lang === "es" ? "Cocina, Sala, Dormitorio principal" : "Kitchen, Living room, Main bedroom"}">${esc((p.rooms || []).map((r) => r.name).join(", "))}</textarea></label>
  <label class="fld"><span>${t("f.projects")} (${t("optional")})</span><textarea name="projects" rows="2">${esc((p.projects || []).map((r) => r.name).join(", "))}</textarea></label><button class="btn pri">${t("save")}</button></form>`;
}
function vProperty(id, panel) {
  if (id === "new") return shell("properties", `<a class="crumb" href="#/properties">← ${t("props.title")}</a><h1>${t("props.add")}</h1>${propForm()}`);
  const p = byId("property", id); if (!p) return shell("properties", empty(t("err.generic"), false));
  if (panel === "edit") return shell("properties", `<a class="crumb" href="#/property/${id}">← ${esc(p.name)}</a><h1>${t("edit")}</h1>${propForm(p)}`);
  const items = V().item.filter((i) => i.propertyId === id), pols = V().policy.filter((x) => x.subject.propertyId === id && x.type !== "travel"), tasks = V().task.filter((x) => x.propertyId === id);
  return shell("properties", `<a class="crumb" href="#/properties">← ${t("props.title")}</a>${head(esc(p.name), esc([t("props.kind." + p.kind), p.city, p.country].filter(Boolean).join(" · ")), `<a class="btn ghost" href="#/property/${id}/edit">${icon("pen")} ${t("edit")}</a>`)}
  ${HB.section(id, pols)}
  ${p.rooms.map((r) => { const ri = items.filter((i) => i.roomId === r.id); return `<section class="card"><h2>${esc(r.name)} <small class="muted">(${ri.length})</small></h2><div class="list">${ri.map(itemRow).join("")}</div></section>`; }).join("")}
  <section class="card"><h2>${t("items.title")}</h2><div class="list">${items.filter((i) => !p.rooms.some((r) => r.id === i.roomId)).map(itemRow).join("") || `<p class="muted">${t("none")}</p>`}</div></section>
  <section class="card"><h2>${t("mt.title")}</h2><ul class="cards">${tasks.map(taskCard).join("")}</ul><details><summary>${t("mt.add")}</summary>${taskForm({ propertyId: id })}</details></section>
  <p><button class="link danger" data-act="del" data-kind="property" data-id="${id}">${t("remove")}</button></p>`);
}
function vDocuments() {
  const v = V(), docs = [...v.document].sort((a, b) => b.created.localeCompare(a.created));
  return shell("documents", `${head(t("docs.title"), t("docs.lead"), `<button class="btn pri" data-act="uploadAdd">${icon("upload")} ${t("addSheet.upload")}</button>`)}
  <a class="card service" href="#/email">${icon("search")}<span><b>${t("mc.ovTitle")}</b><small>${v.inbox?.length ? t("docs.inbox") + " (" + v.inbox.length + ")" : t("mc.ovLead")}</small></span></a>
  ${CD.groups((d) => `<li>${d.mime.startsWith("image/") && d.mime !== "image/heic" ? `<img data-doc="${d.id}" alt="" class="dthumb">` : `<span class="dthumb ph">${icon("doc")}</span>`}<span class="grow"><button class="link" data-act="openDoc" data-id="${d.id}">${esc(d.name)}</button><small>${t("dk." + d.kind)} · ${fmtDate(d.created)} · ${d.itemIds.length ? t("docs.linked", { x: esc(d.itemIds.map(itemName).join(", ")) }) : t("docs.unlinked")}${d.extraction?.status === "done" ? " · " + t("docs.extracted", { d: fmtDate(d.extraction.at) }) : d.extraction?.status === "failed" ? " · " + t("docs.failed") : ""}</small></span><span class="row"><button class="btn ghost sm" data-act="review" data-id="${d.id}">${d.extraction?.status === "done" ? t("rv.title") : t("docs.readIt")}</button><a class="link" href="#/where/${d.id}">${t("cd.moveIt")}</a><button class="link danger" data-act="delDoc" data-id="${d.id}">${t("remove")}</button></span></li>`) || `<section class="card"><p class="muted">${t("docs.none")}</p></section>`}`);
}
function vInsurance() {
  const v = V();
  return shell("insurance", `${head(t("ins.title"), t("ins.lead"), `<button class="btn pri" data-act="addPolicy">${icon("plus")} ${t("ins.add")}</button>`)}
  <div class="cards">${v.policy.map((p) => { const on = M.statusOn({ start: p.effective, end: p.expiry, status: "confirmed" }, todayStr()); return `<a class="card prop" href="#/policy/${p.id}"><b>${esc(p.insurer || "—")}</b><small>${t("pt." + p.type)} · ${esc(p.policyNo)}</small><small class="on ${on}">${t("prot.result." + on)}</small></a>`; }).join("") || `<p class="muted">${t("ins.none")}</p>`}</div>
  <p class="hint">${t("ins.breakdown")}</p>`);
}
function vPolicy(id, q) {
  const p = id === "new" ? null : byId("policy", id);
  if (id !== "new" && !p) return shell("insurance", empty(t("err.generic"), false));
  const trip = q.get("type") === "travel", x = p || { type: trip ? "travel" : "home", insurer: "", policyNo: "", subject: { kind: trip ? "trip" : "property", propertyId: trip ? "" : S.addProp || V().property[0]?.id || "", person: "", itemIds: [], text: "" }, effective: "", expiry: "", renewal: "", deductible: null, limits: [], claimsPhone: "", claimsUrl: "", docIds: [], versions: [], summary: [], prov: {} };
  const form = `<form data-form="policy" data-id="${p?.id || ""}" class="card stack"><div class="two"><label class="fld"><span>${t("f.policyType")}</span>${sel("type", M.POLICY_TYPES.map((k) => [k, t("pt." + k)]), x.type)}</label>${inp("insurer", t("f.insurer"), x.insurer)}</div>${inp("policyNo", t("f.policyNo"), x.policyNo)}
  <div class="two"><label class="fld"><span>${t("f.insuredSubject")}</span>${sel("subjectKind", Object.entries(t("ins.subject")), x.subject.kind)}</label><label class="fld"><span>${t("f.property")}</span>${sel("propertyId", propOpts(), x.subject.propertyId)}</label></div>${inp("person", t("ins.subject.person"), x.subject.person)}
  <div class="two">${inp("effective", t("f.effective"), x.effective, "date")}${inp("expiry", t("f.expiry"), x.expiry, "date")}</div>${inp("renewal", t("f.renewal"), x.renewal, "date")}
  <div class="two">${inp("deductible", t("f.deductible"), x.deductible?.amount ?? "", "number", 'step="0.01" min="0"')}<label class="fld"><span>${t("f.currency")}</span>${sel("cur", curOpts(), x.deductible?.cur || defaultCur())}</label></div>
  <div class="two">${inp("claimsPhone", t("f.claimsPhone"), x.claimsPhone, "tel")}${inp("claimsUrl", t("f.claimsUrl"), x.claimsUrl, "url", 'placeholder="https://"')}</div>
  <label class="fld"><span>${t("f.notes")}</span><textarea name="notes">${esc(x.notes || "")}</textarea></label><button class="btn pri">${t("save")}</button></form>`;
  if (!p || q.get("edit")) return shell("insurance", `<a class="crumb" href="#/insurance">← ${t("ins.title")}</a><h1>${p ? t("edit") : t("ins.add")}</h1>${form}`);
  const day = q.get("d") || todayStr(), on = M.statusOn({ start: p.effective, end: p.expiry, status: "confirmed" }, day);
  return shell("insurance", `<a class="crumb" href="#/insurance">← ${t("ins.title")}</a>${head(esc(p.insurer || "—"), `${t("pt." + p.type)} · ${esc(p.policyNo)}`, `<a class="btn ghost" href="#/policy/${p.id}?edit=1">${icon("pen")} ${t("edit")}</a>`)}
  <section class="card"><dl class="facts">${[["effective", fmtDate(p.effective)], ["expiry", fmtDate(p.expiry)], ["renewal", fmtDate(p.renewal)], ["deductible", p.deductible ? money(p.deductible) : ""], ["claimsPhone", p.claimsPhone]].map(([k, val]) => (val ? `<div class="fact"><dt>${t("f." + k)}</dt><dd>${esc(val)} ${provBadge(p, k)}</dd></div>` : "")).join("")}</dl>
  <div class="row">${p.claimsPhone ? `<a class="btn pri sm" href="tel:${esc(p.claimsPhone.replace(/[^\d+]/g, ""))}">${icon("phone")} ${t("call.callBtn")}</a>` : ""}${p.claimsUrl ? `<a class="btn ghost sm" href="${esc(p.claimsUrl)}" target="_blank" rel="noopener">${t("f.claimsUrl")}</a>` : ""}</div></section>
  <form class="filters" data-form="polDate" data-id="${p.id}"><label class="fld"><span>${t("prot.onDate")}</span><input type="date" name="d" value="${day}"></label><button class="btn ghost">${t("confirm")}</button><p class="on ${on}">${fmtDate(day)}: ${t("prot.result." + on)}</p></form>
  ${p.summary.length ? `<section class="card"><h2>${t("ins.summary")}</h2><p class="hint">${t("rv.coverageNote")}</p><ul class="cov">${p.summary.map((s) => `<li>${esc(s.text)} ${s.uncertain ? chip(t("ins.uncertain"), "warn") : ""}<small class="src"><button class="link" data-act="openDoc" data-id="${s.doc}">${t("ins.page", { p: s.page })}</button> “${esc(s.ex)}”</small></li>`).join("")}</ul><p class="hint">${t("ins.breakdown")}</p></section>` : ""}
  <section class="card"><h2>${t("ins.versions")}</h2><ul>${p.versions.map((v) => `<li>${t("ins.vkind." + v.kind)} · ${fmtDate(v.effective)} ${v.docId ? `<button class="link" data-act="openDoc" data-id="${v.docId}">${esc(byId("document", v.docId)?.name || "")}</button>` : ""} ${esc(v.note)}</li>`).join("") || `<li class="muted">${t("none")}</li>`}</ul>
  <form data-form="polVersion" data-id="${p.id}" class="inline">${sel("kind", Object.entries(t("ins.vkind")), "endorsement")}${inp("effective", t("f.effective"), "", "date")}${inp("note", t("f.notes"))}<button class="btn ghost">${icon("upload")} ${t("ins.addVersion")}</button></form></section>
  <section class="card"><h2>${t("f.docs")}</h2>${docList(p.docIds)}</section>
  <p><button class="link danger" data-act="del" data-kind="policy" data-id="${p.id}">${t("remove")}</button></p>`);
}

// ----- reminders -----
function vReminders() {
  const v = V(), tz = v.profile.tz;
  const rows = [...v.reminder].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  return shell("reminders", `${head(t("rem.title"), t("rem.lead"))}
  ${!S.status?.reminders ? `<p class="banner">${t("rem.emailNotReady")}</p>` : !v.profile.emailReminders ? `<p class="banner">${t("rem.emailOff")} <a href="#/settings">${t("nav.settings")}</a></p>` : ""}
  <p class="hint">${t("rem.tz", { tz: esc(tz) })}</p>
  <ul class="cards">${rows.map((r) => `<li class="card"><div class="row sp"><b>${esc(r.title || t("rem.kind." + r.kind))}</b>${chip(t("rem.kind." + r.kind))}</div><p>${fmtDate(r.date)} · ${esc(r.time)}${r.kind === "claim" ? ` · ${t("rem.confirmedBy")}: ${t("rem.cb." + r.confirmedBy)}${r.deadlineSource ? " · " + esc(r.deadlineSource) : ""}` : ""}</p>
  <ul class="occ">${(r.occ || []).map((o) => `<li>${chip(t("rem.status." + o.status), o.status === "sent" ? "ok" : o.status === "failed" ? "bad" : "")} ${fmtDT(o.at, tz)}${o.via ? " · " + t("rem.via." + o.via) : ""}${o.tries ? " · " + t("rem.tried", { n: o.tries }) : ""}${o.retryAt && o.status === "scheduled" ? " · " + t("rem.nextTry", { d: fmtDT(o.retryAt, tz) }) : ""}${o.err && o.status === "failed" ? ` · <small>${esc(o.err)}</small>` : ""}</li>`).join("")}</ul>
  <div class="row"><button class="link" data-act="editRem" data-id="${r.id}">${t("edit")}</button><button class="link danger" data-act="del" data-kind="reminder" data-id="${r.id}">${t("remove")}</button></div></li>`).join("") || `<li class="muted">${t("rem.none")}</li>`}</ul>
  <details class="card" ${S.editRem ? "open" : ""}><summary><h2>${S.editRem ? t("edit") : t("rem.add")}</h2></summary>${remForm(S.editRem ? byId("reminder", S.editRem) : null)}</details>`);
}
function remForm(r) {
  r = r || { kind: "warranty", title: "", date: "", time: "09:00", lead: [7], channels: ["email", "app"], deadlineSource: "", confirmedBy: "none" };
  return `<form data-form="reminder" data-id="${r.id || ""}" class="stack"><div class="two"><label class="fld"><span>${t("f.kind")}</span>${sel("kind", M.REMINDER_KINDS.map((k) => [k, t("rem.kind." + k)]), r.kind)}</label>${inp("title", t("f.title"), r.title, "text", "required")}</div>
  <div class="two">${inp("date", t("f.date"), r.date, "date", "required")}${inp("time", t("f.time"), r.time, "time")}</div>
  <fieldset><legend>${t("rem.lead2")}</legend><div class="opts">${[0, 1, 7, 14, 30, 60].map((n) => `<label class="check"><input type="checkbox" name="lead" value="${n}" ${r.lead.includes(n) ? "checked" : ""}> ${t("rem.leads." + n)}</label>`).join("")}</div></fieldset>
  <fieldset><legend>${t("rem.channels")}</legend><div class="opts"><label class="check"><input type="checkbox" name="ch" value="email" ${r.channels.includes("email") ? "checked" : ""}> ${t("rem.chEmail")}</label><label class="check"><input type="checkbox" name="ch" value="app" ${r.channels.includes("app") ? "checked" : ""}> ${t("rem.chApp")}</label></div></fieldset>
  <details ${r.kind === "claim" ? "open" : ""}><summary>${t("rem.kind.claim")}</summary><p class="hint">${t("rem.noUniversal")}</p>${inp("deadlineSource", t("rem.deadlineSource"), r.deadlineSource)}<label class="fld"><span>${t("rem.confirmedBy")}</span>${sel("confirmedBy", Object.entries(t("rem.cb")), r.confirmedBy)}</label></details>
  <div class="row"><button class="btn pri">${t("save")}</button>${r.id ? `<button type="button" class="btn ghost" data-act="cancelRem">${t("cancel")}</button>` : ""}</div></form>`;
}

// ----- claims -----
function vClaims() {
  const v = V();
  return shell("claims", `${head(t("cl.title"), t("cl.lead"), `<a class="btn pri" href="#/wrong">${icon("alert")} ${t("cl.wrong")}</a>`)}<p class="banner">${t("cl.notify")}</p>
  <a class="card service" href="#/email?f=claim">${icon("search")}<span><b>${t("cd.findClaims")}</b><small>${t("cd.findClaimsSub")}</small></span></a>
  ${[["pending", v.claim.filter((c) => c.status !== "closed")], ["closed", v.claim.filter((c) => c.status === "closed")]].filter(([k, l]) => k === "pending" || l.length).map(([k, l]) => `<h2 class="mt">${t("cd.cl_" + k)} (${l.length})</h2><div class="cards">${l.map((c) => `<a class="card prop" href="#/claim/${c.id}"><b>${esc(c.title || t("cl.type." + c.type))}</b><small>${t("cl.type." + c.type)}${c.incidentDate ? " · " + fmtDate(c.incidentDate) : ""}</small>${c.reference ? `<small># ${esc(c.reference)}</small>` : ""}${chip(t("cl.status." + c.status), c.status === "closed" ? "" : "warn")}</a>`).join("") || `<p class="muted">${t("cd.noPending")}</p>`}</div>`).join("")}`);
}
function vWrong(q) {
  const w = S.wiz || (S.wiz = { step: 1, what: "", incidentDate: todayStr(), discoveredDate: "", itemIds: q.get("item") ? [q.get("item")] : [], propertyId: byId("item", q.get("item"))?.propertyId || "" });
  if (w.step === 1) return shell("claims", `<h1>${t("cl.wrong")}</h1><p class="banner">${t("cl.notify")}</p>
  <form data-form="wiz1" class="card stack"><label class="fld"><span>${t("cl.step1")}</span><textarea name="what" rows="4" placeholder="${esc(t("cl.whatPh"))}">${esc(w.what)}</textarea></label>
  <div class="two">${inp("incidentDate", t("cl.when"), w.incidentDate, "date")}${inp("discoveredDate", t("cl.discovered"), w.discoveredDate, "date")}</div>
  <fieldset><legend>${t("cl.which")}</legend><div class="pickl">${V().item.filter((i) => i.status === "active" || w.itemIds.includes(i.id)).map((i) => `<label class="check"><input type="checkbox" name="item" value="${i.id}" ${w.itemIds.includes(i.id) ? "checked" : ""}> ${esc(i.name || "—")}</label>`).join("") || `<p class="muted">${t("items.noItems")}</p>`}</div></fieldset>
  <label class="fld"><span>${t("f.property")}</span>${sel("propertyId", propOpts(), w.propertyId)}</label>
  <div class="row"><button class="btn pri big">${t("next")}</button><a class="btn ghost" href="#/claims" data-act="wizReset">${t("cancel")}</a></div></form>`);
  const list = M.protectionsFor(V(), w.itemIds, w.incidentDate || todayStr());
  for (const p of V().policy) if (w.propertyId && p.subject.propertyId === w.propertyId && !list.some((x) => x.rec.id === p.id)) list.push({ kind: "policy", rec: p, on: M.statusOn({ start: p.effective, end: p.expiry, status: "confirmed" }, w.incidentDate || todayStr()) });
  return shell("claims", `<h1>${t("cl.wrong")}</h1><section class="card"><h2>${t("cl.step2", { d: fmtDate(w.incidentDate) })}</h2><p class="muted">${t("cl.step2Lead")}</p>
  ${list.length ? `<ul>${list.map((x) => `<li><b>${esc(x.kind === "policy" ? x.rec.insurer + " " + x.rec.policyNo : t("pk." + x.rec.kind) + " · " + x.rec.provider)}</b> — <span class="on ${x.on}">${t("prot.result." + x.on)}</span></li>`).join("")}</ul><p class="hint">${t("ins.breakdown")}</p>` : `<p class="muted">${t("cl.noProt")}</p>`}</section>
  <h2>${t("cl.choose")}</h2><div class="choices"><button class="choice" data-act="wizGo" data-type="warranty">${icon("shield")}<b>${t("cl.warranty")}</b><small>${t("cl.warrantySub")}</small></button><button class="choice" data-act="wizGo" data-type="insurance">${icon("home")}<b>${t("cl.insurance")}</b><small>${t("cl.insuranceSub")}</small></button>${w.itemIds.length ? `<button class="choice" data-act="wizGo" data-type="repair">${icon("cycle")}<b>${t("cl.repair")}</b><small>${t("cl.repairSub")}</small></button>` : ""}</div>
  <p><button class="link" data-act="wizBack">${t("back")}</button></p>`);
}
function vClaim(id) {
  const c = byId("claim", id); if (!c) return shell("claims", empty(t("err.generic"), false));
  const pkg = buildPackage(V(), c), policies = V().policy, prots = V().protection.filter((p) => p.itemIds.some((i) => c.itemIds.includes(i)));
  return shell("claims", `<a class="crumb" href="#/claims">← ${t("cl.title")}</a>${head(esc(c.title || t("cl.type." + c.type)), `${t("cl.type." + c.type)} · ${fmtDate(c.incidentDate)}`)}
  <p class="banner">${t("cl.notify")} ${t("cl.notForm")}</p>
  <section class="card pkg"><h2>${t("cl.package")}</h2><p class="hint">${t("cl.facts")}</p>
  <h3>${t("cl.letter")}</h3><textarea class="copybox" rows="12" id="letter">${esc(pkg.letter)}</textarea><button class="btn ghost sm" data-act="copy" data-target="letter">${t("cl.copy")}</button>
  <h3>${t("cl.missing")}</h3>${pkg.missing.length ? `<ul class="miss">${pkg.missing.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>` : `<p class="ok">${icon("check")}</p>`}
  <h3>${pkg.L.attachments}</h3><ol>${pkg.attachments.map((a) => `<li>${esc(a.name)} <small class="muted">→ ${esc(a.file)}</small></li>`).join("")}</ol>
  <div class="row"><button class="btn pri" data-act="claimPdf" data-id="${id}">${icon("doc")} ${t("cl.pdf")}</button><button class="btn pri" data-act="claimZip" data-id="${id}">${icon("box")} ${t("cl.zip")}</button></div><p class="hint">${t("cl.notForm")}</p></section>
  <details class="card"><summary><h2>${t("more")}</h2></summary><form data-form="claimMeta" data-id="${id}" class="stack"><div class="two">${inp("title", t("f.title"), c.title)}<label class="fld"><span>${t("f.status")}</span>${sel("status", Object.entries(t("cl.status")), c.status)}</label></div>
  <div class="two">${inp("reference", t("cl.reference"), c.reference)}${inp("notifiedDate", t("cl.notifiedDate"), c.notifiedDate, "date")}</div>
  <div class="two">${inp("incidentDate", t("cl.when"), c.incidentDate, "date")}${inp("discoveredDate", t("cl.discovered"), c.discoveredDate, "date")}</div>
  <label class="fld"><span>${t("cl.step1")}</span><textarea name="what" rows="4">${esc(c.what)}</textarea></label>${inp("where", t("cl.where"), c.where)}
  ${c.type === "insurance" ? `<label class="fld"><span>${t("cl.policy")}</span>${sel("policyId", [["", "—"], ...policies.map((p) => [p.id, p.insurer + " " + p.policyNo])], c.policyId)}</label>` : `<label class="fld"><span>${t("cl.protection")}</span>${sel("protectionId", [["", "—"], ...prots.map((p) => [p.id, t("pk." + p.kind) + " · " + p.provider])], c.protectionId)}</label>${inp("provider", t("f.provider"), c.provider)}`}
  <fieldset><legend>${t("cl.which")}</legend><div class="pickl">${V().item.map((i) => `<label class="check"><input type="checkbox" name="item" value="${i.id}" ${c.itemIds.includes(i.id) ? "checked" : ""}> ${esc(i.name || "—")}</label>`).join("")}</div></fieldset>
  <div class="two">${inp("claimant", t("cl.claimant"), c.claimant)}${inp("contactLine", t("cl.contactLine"), c.contactLine)}</div>
  <label class="fld"><span>${S.lang === "es" ? "Idioma del paquete" : "Package language"}</span>${sel("lang", [["en", "English"], ["es", "Español"]], c.lang)}</label>
  <button class="btn pri">${t("save")}</button></form></details>
  <section class="card"><h2>${t("cl.timeline")}</h2><ol class="hist">${pkg.timeline.map((e) => `<li><b>${fmtDate(e.date) || "—"}${e.time ? " " + esc(e.time) : ""}</b> · ${esc(e.text)}</li>`).join("")}</ol>
  <form data-form="claimEvent" data-id="${id}" class="inline">${inp("date", t("f.date"), "", "date")}${inp("time", t("f.time"), "", "time")}${inp("text", t("f.notes"), "", "text", "required")}<button class="btn ghost">${t("cl.addEvent")}</button></form></section>
  <section class="card"><h2>${t("cl.amounts")}</h2><p class="hint">${t("cl.estimateNote")}</p><ul>${c.amounts.map((a) => `<li>${a.kind === "estimate" ? chip(t("cl.akind.estimate"), "warn") : chip(t("cl.akind." + a.kind))} ${esc(a.label)} · ${money(a.money)} <button class="link danger" data-act="claimDelAmount" data-id="${id}" data-a="${a.id}">${t("remove")}</button></li>`).join("")}</ul>
  ${pkg.totals.map((x) => `<p><b>${t("rep.totalRepair").split(" ")[0] === "Repair" ? "Total" : "Total"} ${x.cur}:</b> ${money({ amount: x.documented, cur: x.cur })}${x.estimated ? ` + ${t("cl.akind.estimate")} ${money({ amount: x.estimated, cur: x.cur })}` : ""}</p>`).join("")}${pkg.multiCurrency ? `<p class="hint">${t("rep.mixed")}</p>` : ""}
  <form data-form="claimAmount" data-id="${id}" class="inline">${inp("label", t("f.label"), "", "text", "required")}${inp("amount", t("f.amount"), "", "number", 'step="0.01" min="0" required')}${sel("cur", curOpts(), defaultCur(), `aria-label="${t("f.currency")}"`)}${sel("kind", Object.entries(t("cl.akind")), "estimate", `aria-label="${t("f.kind")}"`)}${sel("docId", [["", "📎 —"], ...V().document.map((d) => [d.id, "📎 " + d.name])], "")}<button class="btn ghost">${t("cl.addAmount")}</button></form></section>
  <section class="card"><h2>${t("cl.evidence")}</h2>${docList(c.docIds)}<button class="btn ghost" data-act="claimFiles" data-id="${id}">${icon("camera")} ${t("cl.addEvidence")}</button></section>
  <section class="card"><h2>${t("cl.reqs")}</h2><ul>${c.requirements.map((r) => `<li><label class="check"><input type="checkbox" data-act-change="claimReq" data-id="${id}" data-r="${r.id}" ${r.done ? "checked" : ""}> ${esc(r.text)}</label> <small class="muted">${esc(r.source)}</small></li>`).join("")}</ul>
  <form data-form="claimReq" data-id="${id}" class="inline">${inp("text", t("cl.addReq"), "", "text", "required")}${inp("source", t("cl.reqSource"))}<button class="btn ghost">${t("cl.addReq")}</button></form></section>
  <section class="card"><h2>${t("cl.deadlines")}</h2><p class="hint">${t("rem.noUniversal")}</p><ul>${c.deadlines.map((d, i) => `<li>${fmtDate(d.date)} · ${esc(d.label)} · ${esc(d.source || "—")} · ${t("rem.cb." + d.confirmedBy)} <button class="link" data-act="claimDeadlineRem" data-id="${id}" data-i="${i}">${icon("bell")} ${t("cl.remindDeadline")}</button></li>`).join("")}</ul>
  <form data-form="claimDeadline" data-id="${id}" class="inline">${inp("label", t("f.label"), "", "text", "required")}${inp("date", t("f.date"), "", "date", "required")}${inp("source", t("rem.deadlineSource"), "", "text", "required")}${sel("confirmedBy", Object.entries(t("rem.cb")), "none")}<button class="btn ghost">${t("cl.addDeadline")}</button></form></section>
  <section class="card"><h2>${t("cl.follow")}</h2><ul>${c.followUps.map((f) => `<li><label class="check"><input type="checkbox" data-act-change="claimFollow" data-id="${id}" data-f="${f.id}" ${f.done ? "checked" : ""}> ${esc(f.text)} ${f.due ? "· " + fmtDate(f.due) : ""}</label></li>`).join("")}</ul>
  <form data-form="claimFollow" data-id="${id}" class="inline">${inp("text", t("cl.addFollow"), "", "text", "required")}${inp("due", t("f.date"), "", "date")}<button class="btn ghost">${t("cl.addFollow")}</button></form></section>
  <p><button class="link danger" data-act="del" data-kind="claim" data-id="${id}">${t("remove")}</button></p>`);
}

// ----- settings -----
function vSettings(q) {
  const v = V(), p = v.profile, e = S.email || {}, zones = Intl.supportedValuesOf ? Intl.supportedValuesOf("timeZone") : [p.tz];
  const ret = q.get("email");
  return shell("", `${head(t("set.title"))}${ret ? `<p class="banner ${ret === "connected" ? "" : "bad"}">${t("set.emailReturned." + ret)}</p>` : ""}
  <form data-form="profile" class="card stack"><div class="two"><label class="fld"><span>${t("set.lang")}</span>${sel("lang", [["en", "English"], ["es", "Español"]], S.lang)}</label><label class="fld"><span>${t("set.tz")}</span>${sel("tz", zones.map((z) => [z, z.replace(/_/g, " ")]), p.tz)}</label></div>
  ${inp("name", t("f.name") + " (" + t("optional") + ")", p.name)}${inp("notifyEmail", t("set.notify"), p.notifyEmail || S.session?.email || "", "email")}
  <label class="check"><input type="checkbox" name="emailReminders" ${p.emailReminders ? "checked" : ""}> ${t("set.emailReminders")}</label>${!S.status?.reminders ? `<p class="hint">${t("rem.emailNotReady")}</p>` : ""}<button class="btn pri">${t("save")}</button></form>
  <section class="card"><h2>${t("set.email")}</h2><p class="muted">${t("set.emailLead")} <a href="#/email">${t("mc.title")}</a></p>${["google", "microsoft"].map((pv) => { const x = e[pv] || {}; return `<div class="mailrow"><b>${t("prov." + pv)}</b>${!x.configured ? `<span class="muted">${t("set.notConfigured")}</span>` : x.connected ? `<span class="ok">${t("set.connected", { d: fmtDate(x.since) })}</span><label class="check"><input type="checkbox" data-act-change="ongoing" data-p="${pv}" ${x.ongoing ? "checked" : ""}> ${t("set.ongoing")}</label><button class="btn ghost sm" data-act="mailDisconnect" data-p="${pv}">${t("set.disconnect")}</button>` : `<span class="muted">${t("set.notConnected")}</span><button class="btn ghost sm" data-act="mailConnect" data-p="${pv}">${t("rcpt.connect", { p: t("prov." + pv) })}</button>`}</div>`; }).join("")}</section>
  <section class="card"><h2>${t("set.security")}</h2><ul class="sec"><li>${t("set.sec1")}</li><li>${t("set.sec2")}</li><li>${t("set.sec3")}</li><li>${t("set.sec4")}</li></ul>
  <details><summary>${t("set.activity")}</summary><ul class="audit">${(v.audit || []).slice(-30).reverse().map((a) => `<li>${fmtDT(a.at)} · ${esc(a.op)} ${esc(a.kind)}</li>`).join("")}</ul></details></section>
  <section class="card"><h2>${t("set.export")}</h2><p class="muted">${t("set.exportLead")}</p><button class="btn ghost" data-act="exportAll">${icon("box")} ${t("set.export")}</button></section>
  <section class="card danger"><h2>${t("set.del")}</h2><p>${t("set.delLead", { w: `<b>${t("set.delWord")}</b>` })}</p><form data-form="deleteAll" class="inline"><input name="w" aria-label="${t("set.delWord")}" autocomplete="off"><button class="btn bad">${t("set.del")}</button></form></section>
  <p><a class="btn ghost" href="#/plans">${PLANS[S.lang].title}</a> <button class="btn ghost" data-act="signout">${t("signin.out")}</button></p>`);
}

// ---------- render ----------
let rendering = 0;
async function render() {
  const app = $("#app"), my = ++rendering;
  document.documentElement.lang = S.lang;
  if (route().parts[0] === "plans") { app.innerHTML = vPlans(); window.scrollTo(0, 0); return; }
  if (!S.session) { app.innerHTML = vSignin(); if (location.hash === "#signin") { const f = $("#signin"); f?.scrollIntoView({ block: "start" }); f?.querySelector("input")?.focus({ preventScroll: true }); } return; }
  if (!S.vault) {
    app.innerHTML = `<div class="loading"><img src="/passport/img/nook.svg" alt="" width="80" height="80"><p>${t("loading")}</p></div>`;
    try { await refresh(); } catch (e) { if (!S.session) return render(); app.innerHTML = `<main class="wrap narrow"><div class="card"><p class="err">${esc(e.message)}</p><button class="btn pri" data-act="reload">${t("retry")}</button> <button class="btn ghost" data-act="signout">${t("signin.out")}</button></div></main>`; return; }
    if (my !== rendering) return;
  }
  if (!S.vault.profile.onboarded) { app.innerHTML = vOnboard(); return; }
  const { parts, q } = route(), [a, b, c] = parts;
  const views = { "": () => vOverview(), belongings: () => vBelongings(q), item: () => vItem(b, c, q), properties: () => vProperties(), property: () => vProperty(b, c), home: () => HB.view(b, c), homefile: () => HB.file(b), cards: () => CD.household(), travel: () => CD.travel(), card: () => CD.one(b, q), cardfile: () => CD.file(b), claimfile: () => CD.claimFile(b), where: () => CD.where(b), documents: () => vDocuments(), insurance: () => vInsurance(), policy: () => vPolicy(b, q), reminders: () => vReminders(), claims: () => vClaims(), claim: () => vClaim(b), wrong: () => vWrong(q), review: () => vReview(b), settings: () => vSettings(q), email: () => MC.view(q) };
  const html = (views[a || ""] || views[""])();
  if (html) { app.innerHTML = html; fillThumbs(app); const h = $("#main h1"); if (h && !render.first) h.setAttribute("tabindex", "-1"); }
  render.first = false;
}

// ---------- actions ----------
const num = (v) => (v === "" || v == null ? "" : Number(v));
const ACT = {
  lang: () => { setLang(S.lang === "es" ? "en" : "es"); if (S.vault?.profile.onboarded) api("profile", { profile: { lang: S.lang } }).then((r) => (S.vault.profile = r.profile)).catch(() => {}); },
  reload: () => { S.vault = null; render(); },
  signinOther: () => { S.signin = {}; render(); },
  signout: async () => { try { await post("/api/homfetti", { op: "signout", acct: S.session.acct, token: S.session.token }); } catch {} signOutLocal(); location.hash = ""; render(); },
  skipOnboard: async () => { const r = await api("profile", { profile: { onboarded: true, lang: S.lang, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC", notifyEmail: S.session.email || "" } }); S.vault.profile = r.profile; render(); },
  add: () => ask(`<h2>${t("addSheet.title")}</h2><div class="sheet">${[["photo", "camera"], ["upload", "upload"], ["policy", "shield"], ["property", "home"], ["manual", "pen"]].map(([k, ic]) => `<button value="${k}" class="sheetbtn">${icon(ic)}<span><b>${t("addSheet." + k)}</b><small>${t("addSheet." + k + "Sub")}</small></span></button>`).join("")}<button value="homebill" class="sheetbtn">${icon("hb_hydro")}<span><b>${t("hb.sheet")}</b><small>${t("hb.sheetSub")}</small></span></button><button value="card" class="sheetbtn">${icon("card")}<span><b>${t("cd.sheet")}</b><small>${t("cd.sheetSub")}</small></span></button><button value="email" class="sheetbtn">${icon("search")}<span><b>${t("mc.ovTitle")}</b><small>${t("mc.ovLead")}</small></span></button></div>`, [[t("cancel"), ""]]).then((v) => v === "email" ? go("#/email") : v === "card" ? go("#/card/new") : v && ACT[{ photo: "photo", upload: "uploadAdd", policy: "addPolicy", property: "addProperty", manual: "manual", homebill: "homeBill" }[v]]()),
  photo: async () => addFlow(await pick({ camera: true, accept: "image/*" })),
  uploadAdd: async () => addFlow(await pick({})),
  addPolicy: async () => { const files = await pick({ accept: "application/pdf,image/*" }); if (files.length) return addFlow(files, "insurance_policy"); go("#/policy/new"); },
  addProperty: () => go("#/property/new"),
  manual: async () => { const name = await promptText(t("addSheet.manual"), t("f.namePh")); if (name == null) return; const r = await save("item", { name, propertyId: V().property.length === 1 ? V().property[0].id : "" }); go("#/item/" + r.record.id); },
  openDoc: async (el) => { const w = window.open("about:blank", "_blank"); try { const l = await links([el.dataset.id]); if (w) w.location = l[el.dataset.id]; else location.href = l[el.dataset.id]; } catch (e) { w?.close(); toast(e.message, true); } },
  itemPhoto: async (el) => { const f = await pick({ camera: false, accept: "image/*" }); if (!f.length) return; await uploadAll(f, { itemId: el.dataset.id, role: "photo", kind: "product_photo" }); await refresh(); render(); },
  itemDoc: async (el) => { const f = await pick({}); if (!f.length) return; const docs = await uploadAll(f, { itemId: el.dataset.id, kind: el.dataset.kind || "" }); await refresh(); if (docs[0] && !docs[0].existing) { const d = await readDoc(byId("document", docs[0].doc.id)), k = d.extraction?.status === "done" ? d.extraction.docKind : ""; if ([...M.HOME_DOCS, "insurance_policy", "endorsement", "claim_letter", "card_benefits"].includes(k)) { await CD.unfile(d.id); toast(t("hb.looks", { x: t("dk." + k) })); return startReview(byId("document", d.id)); } if (k) toast(t("saved")); } render(); },
  delItem: async (el) => { if ((await ask(`<p>${t("it.deleteConfirm")}</p>`, [[t("cancel"), ""], [t("remove"), "y"]])) !== "y") return; await api("remove", { kind: "item", id: el.dataset.id }); await refresh(); go("#/belongings"); },
  del: async (el) => { if ((await ask(`<p>${t("remove")}?</p>`, [[t("cancel"), ""], [t("remove"), "y"]])) !== "y") return; await api("remove", { kind: el.dataset.kind, id: el.dataset.id }); await refresh(); if (["property", "policy", "claim", "card"].includes(el.dataset.kind)) history.back(); else render(); },
  delDoc: async (el) => { if ((await ask(`<p>${t("docs.deleteConfirm")}</p>`, [[t("cancel"), ""], [t("remove"), "y"]])) !== "y") return; await api("remove", { kind: "document", id: el.dataset.id }); await refresh(); render(); },
  review: async (el) => { let d = byId("document", el.dataset.id); if (d.extraction?.status !== "done") d = await readDoc(d); startReview(d); },
  reread: async (el) => { const d = await readDoc(byId("document", el.dataset.id)); S.review = null; startReview(d); },
  copy: async (el) => { const box = document.getElementById(el.dataset.target); try { await navigator.clipboard.writeText(box.value); } catch { box.select(); document.execCommand("copy"); } toast(t("cl.copied")); },
  editProt: (el) => { S.editProt = el.dataset.id; render(); },
  editRem: (el) => { S.editRem = el.dataset.id; render(); },
  cancelRem: () => { S.editRem = null; render(); },
  taskDone: async (el) => {
    const task = byId("task", el.dataset.id);
    const v = await ask(`<h2>${t("mt.doneTitle")}</h2><div class="stack">${inp("d", t("f.date"), todayStr(), "date")}<div class="two">${inp("a", t("mt.cost"), "", "number", 'step="0.01" min="0"')}${sel("c", curOpts(), defaultCur())}</div>${task.mode === "usage" ? inp("u", t("mt.current"), task.usage.current ?? "", "number", 'min="0"') : ""}${inp("n", t("f.notes"))}<label class="check"><input type="checkbox" name="inv"> ${t("mt.invoice")}</label></div>`, [[t("cancel"), ""], [t("save"), "ok"]]);
    if (v !== "ok") return;
    const d = $("#dialog"), g = (n) => d.querySelector(`[name=${n}]`)?.value ?? "";
    let docIds = [];
    if (d.querySelector("[name=inv]")?.checked) { const f = await pick({}); docIds = (await uploadAll(f, { kind: "invoice", itemId: task.itemId })).map((x) => x.doc.id); }
    await api("completeTask", { id: task.id, date: g("d"), cost: g("a") ? { amount: g("a"), cur: g("c") } : null, notes: g("n"), usage: g("u"), docIds });
    await refresh(); render();
  },
  taskConfirm: async (el) => { const task = byId("task", el.dataset.id); await save("task", { ...task, confirmed: true, source: { ...task.source, kind: task.source.docId ? "manual" : "user" } }); render(); },
  taskUsage: async (el) => { const val = await promptText(t("mt.current"), "", "number"); if (val == null || val === "") return; await api("usage", { id: el.dataset.id, current: Number(val) }); await refresh(); render(); },
  taskRemind: async (el) => { const task = byId("task", el.dataset.id), n = M.taskNext(task); await save("reminder", { kind: "maintenance", title: task.title, refKind: "task", refId: task.id, date: n.due, lead: [7, 0] }); toast(t("saved")); },
  mailConnect: async (el) => { try { const r = await api("emailConnect", { provider: el.dataset.p }); location.href = r.url; } catch (e) { toast(e.message, true); } },
  mailDisconnect: async (el) => { const r = await api("emailDisconnect", { provider: el.dataset.p }); S.email = r.email; toast(t("set.disconnected") + (el.dataset.p === "microsoft" ? " " + t("set.msRemove") : "")); render(); },
  mailSearch: async (el) => { busy(t("rcpt.searching")); try { const r = await api("emailSearch", { provider: el.dataset.p, itemId: el.dataset.id, wide: !!el.dataset.wide }); S.found = { itemId: el.dataset.id, provider: el.dataset.p, ...r }; } catch (e) { toast(e.message, true); } finally { busy(false); } render(); },
  mailPick: async (el) => {
    const c = S.found.candidates[Number(el.dataset.i)], it = byId("item", el.dataset.id);
    const row = (k, label, val, cur) => (val ? `<label class="check"><input type="checkbox" name="${k}" checked> ${label}: <b>${esc(val)}</b>${cur ? ` <small class="muted">(${S.lang === "es" ? "ahora" : "now"}: ${esc(cur)})</small>` : ""}</label>` : "");
    const v = await ask(`<h2>${t("rcpt.previewTitle")}</h2><p class="subj">${esc(c.subject)}</p><p class="muted">${esc(c.excerpt)}</p><fieldset><legend>${t("rcpt.apply")}</legend>${row("seller", t("f.seller"), c.seller, it.seller)}${row("date", t("f.purchaseDate"), c.date, it.purchaseDate)}${row("amount", t("f.price"), c.amount ? c.amount.amount + " " + (c.amount.cur || "") : "", it.price ? money(it.price) : "")}${row("orderNo", t("f.orderNo"), c.orderNo, it.orderNo)}${c.attachment ? `<label class="check"><input type="checkbox" name="att" checked> ${t("rcpt.attach")}: ${esc(c.attachment.name)}</label>` : ""}</fieldset>${c.amount && !c.amount.cur ? `<label class="fld"><span>${t("f.currency")}</span>${sel("cur", curOpts(), defaultCur())}</label>` : ""}`, [[t("cancel"), ""], [t("confirm"), "ok"]]);
    if (v !== "ok") return;
    const d = $("#dialog"), on = (n) => d.querySelector(`[name=${n}]`)?.checked;
    busy(t("saving"));
    try {
      const apply = { seller: on("seller") ? c.seller : "", date: on("date") ? c.date : "", amount: on("amount") && c.amount ? { amount: c.amount.amount, cur: c.amount.cur || d.querySelector("[name=cur]")?.value || "OTHER" } : null, orderNo: on("orderNo") ? c.orderNo : "" };
      await api("emailLink", { provider: S.found.provider, itemId: it.id, messageId: c.messageId, attachmentId: on("att") && c.attachment ? c.attachment.id : "", apply });
      await refresh(); S.found = null; toast(t("rcpt.linked")); go("#/item/" + it.id);
    } catch (e) { toast(e.message, true); } finally { busy(false); }
  },
  inboxDismiss: async (el) => { const r = await api("inboxDismiss", { id: el.dataset.id }); S.vault.inbox = r.inbox; render(); },
  wizBack: () => { S.wiz.step = 1; render(); },
  wizReset: () => { S.wiz = null; },
  wizGo: async (el) => {
    const w = S.wiz, type = el.dataset.type;
    if (type === "repair") { S.wiz = null; return go(`#/item/${w.itemIds[0]}/repair`); }
    const list = M.protectionsFor(V(), w.itemIds, w.incidentDate);
    const prot = list.find((x) => x.kind === "protection" && x.on === "active") || list.find((x) => x.kind === "protection");
    const pol = list.find((x) => x.kind === "policy" && x.on === "active")?.rec || V().policy.find((p) => w.propertyId && p.subject.propertyId === w.propertyId);
    const prop = byId("property", w.propertyId);
    const r = await save("claim", { type, lang: S.lang, title: (type === "insurance" ? t("cl.type.insurance") : t("cl.type.warranty")) + (w.itemIds[0] ? " · " + itemName(w.itemIds[0]) : ""), what: w.what, incidentDate: w.incidentDate, discoveredDate: w.discoveredDate, itemIds: w.itemIds, propertyId: w.propertyId, where: prop?.name || "", policyId: type === "insurance" ? pol?.id || "" : "", protectionId: type === "warranty" ? prot?.rec.id || "" : "", provider: type === "warranty" ? prot?.rec.provider || "" : pol?.insurer || "", claimant: V().profile.name });
    S.wiz = null; go("#/claim/" + r.record.id);
  },
  claimFiles: async (el) => { const f = await pick({}); if (!f.length) return; const docs = await uploadAll(f, { kind: "damage_photo" }); const c = byId("claim", el.dataset.id); await save("claim", { ...c, docIds: [...c.docIds, ...docs.map((d) => d.doc.id)] }); await refresh(); render(); },
  claimDelAmount: async (el) => { const c = byId("claim", el.dataset.id); await save("claim", { ...c, amounts: c.amounts.filter((a) => a.id !== el.dataset.a) }); render(); },
  claimDeadlineRem: async (el) => { const c = byId("claim", el.dataset.id), d = c.deadlines[Number(el.dataset.i)]; await save("reminder", { kind: "claim", title: d.label, refKind: "claim", refId: c.id, date: d.date, lead: [7, 1], deadlineSource: d.source, confirmedBy: d.confirmedBy }); toast(t("saved")); },
  claimPdf: (el) => { const c = byId("claim", el.dataset.id), p = buildPackage(V(), c); saveBlob(claimPdf(p, fmtMoney), `claim-${(c.title || c.type).replace(/[^\w-]+/g, "-").slice(0, 40)}.pdf`, "application/pdf"); },
  claimZip: async (el) => {
    const c = byId("claim", el.dataset.id), p = buildPackage(V(), c);
    busy(t("cl.building"));
    try {
      const l = await links(p.attachments.map((a) => a.docId)), files = [{ name: "summary.pdf", data: claimPdf(p, fmtMoney) }, { name: "summary.txt", data: packageText(p) }];
      files.push({ name: "attachments/index.csv", data: "number,file,name,type\n" + p.attachments.map((a) => [a.n, a.file, a.name, a.kind].map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n") });
      for (const a of p.attachments) { const r = await fetch(l[a.docId]); if (!r.ok) throw new Error(t("err.generic")); files.push({ name: a.file, data: new Uint8Array(await r.arrayBuffer()) }); }
      saveBlob(makeZip(files), `claim-evidence-${(c.title || c.type).replace(/[^\w-]+/g, "-").slice(0, 40)}.zip`, "application/zip");
    } catch (e) { toast(e.message, true); } finally { busy(false); }
  },
  exportAll: async () => {
    busy(t("set.exporting"));
    try {
      await refresh();
      const v = V(), l = await links(v.document.map((d) => d.id)), files = [{ name: "passport.json", data: JSON.stringify(v, null, 2) }];
      for (const d of v.document) { const r = await fetch(l[d.id]); if (r.ok) files.push({ name: `files/${d.id}-${d.name.replace(/[^\w.\- ]+/g, "_")}`, data: new Uint8Array(await r.arrayBuffer()) }); }
      saveBlob(makeZip(files), `home-passport-export-${todayStr()}.zip`, "application/zip");
    } catch (e) { toast(e.message, true); } finally { busy(false); }
  },
};
const CHANGE = {
  rooms: (el) => { const room = el.form.querySelector("[name=roomId]"); room.innerHTML = roomOpts(el.value).map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join(""); },
  rvkind: (el) => { rvRead(el.form); if (S.review.kind === "claim_letter") return go("#/claimfile/" + S.review.docId); if (S.review.kind === "card_benefits") return go("#/cardfile/" + S.review.docId); if (M.HOME_DOCS.includes(S.review.kind)) return go("#/homefile/" + S.review.docId); render(); },
  rvsplit: (el) => { rvRead(el.form); render(); },
  ongoing: async (el) => { try { const r = await api("emailOngoing", { provider: el.dataset.p, on: el.checked }); S.email = r.email; } catch (e) { toast(e.message, true); el.checked = !el.checked; } },
  claimReq: async (el) => { const c = byId("claim", el.dataset.id); await save("claim", { ...c, requirements: c.requirements.map((r) => (r.id === el.dataset.r ? { ...r, done: el.checked } : r)) }); render(); },
  claimFollow: async (el) => { const c = byId("claim", el.dataset.id); await save("claim", { ...c, followUps: c.followUps.map((f) => (f.id === el.dataset.f ? { ...f, done: el.checked } : f)) }); },
};
function promptText(title, ph = "", type = "text") {
  return ask(`<h2>${esc(title)}</h2><input name="pt" type="${type}" placeholder="${esc(ph)}" class="full">`, [[t("cancel"), ""], [t("save"), "ok"]]).then((v) => (v === "ok" ? $("#dialog [name=pt]").value.trim() : null));
}
const FORM = {
  email: async (fd) => {
    const email = String(fd.get("email")).trim(); S.signin = { email };
    try { await post("/api/homfetti", { op: "signinStart", email, app: "passport", lang: S.lang }); S.signin = { email, sent: true }; }
    catch (e) { S.signin = { email, err: e.message, notReady: e.status === 503 }; }
    render();
  },
  code: async (fd) => {
    const code = String(fd.get("code")).replace(/\D/g, "");
    try { const r = await post("/api/homfetti", { op: "signinCheck", email: S.signin.email, code }); S.session = { acct: r.acct, token: r.token, email: S.signin.email }; localStorage.setItem(SK, JSON.stringify(S.session)); S.signin = null; S.vault = null; render(); }
    catch (e) { S.signin = { ...S.signin, err: e.message }; render(); }
  },
  onboard: async (fd) => {
    setLang(fd.get("lang"), true);
    const r = await api("profile", { profile: { lang: fd.get("lang"), tz: fd.get("tz"), onboarded: true, notifyEmail: S.session.email || "" } }); S.vault.profile = r.profile;
    if (String(fd.get("home") || "").trim()) await save("property", { name: String(fd.get("home")).trim() });
    render();
  },
  filter: (fd) => go(`#/belongings?${new URLSearchParams([...fd.entries()].filter(([, v]) => v))}`),
  review: (fd, form) => saveReview(form),
  item: async (fd, form) => {
    const it = byId("item", form.dataset.id), g = (k) => String(fd.get(k) ?? "").trim();
    const rec = { ...it, name: g("name"), category: g("category"), status: g("status"), propertyId: g("propertyId"), roomId: g("roomId"), personal: fd.has("personal"), brand: g("brand"), model: g("model"), serial: g("serial"), details: g("details"), seller: g("seller"), purchaseDate: g("purchaseDate"), price: g("price") ? { amount: g("price"), cur: g("cur") } : null, orderNo: g("orderNo"), returnBy: g("returnBy"), dims: g("dims"), fabric: g("fabric"), finish: g("finish"), colour: g("colour"), batch: g("batch"), installer: g("installerName") || g("installerPhone") ? { name: g("installerName"), phone: g("installerPhone") } : null, installDate: g("installDate"), care: g("care"), notes: g("notes") };
    const prov = { ...it.prov };
    for (const k of Object.keys(rec)) { const a = JSON.stringify(rec[k] ?? ""), b = JSON.stringify(it[k] ?? ""); if (a !== b && k !== "prov") prov[k] = { o: "user" }; }
    if (rec.price && it.price && Number(rec.price.amount) === it.price.amount && rec.price.cur === it.price.cur) prov.price = it.prov.price || { o: "user" };
    rec.prov = prov;
    const r = await save("item", rec);
    if (rec.returnBy && rec.returnBy !== it.returnBy) await save("reminder", { kind: "return", title: rec.name + " · " + t("f.returnBy"), refKind: "item", refId: it.id, date: rec.returnBy, lead: [3] });
    toast(t("saved")); go("#/item/" + r.record.id);
  },
  history: async (fd, form) => { const it = byId("item", form.dataset.id); await save("item", { ...it, history: [...it.history, { kind: fd.get("kind"), date: fd.get("date"), text: fd.get("text"), cost: fd.get("amount") ? { amount: fd.get("amount"), cur: fd.get("cur") } : null }] }); render(); },
  replace: async (fd, form) => { const r = await api("replace", { oldId: form.dataset.id, record: { name: fd.get("name") } }); await refresh(); go("#/item/" + r.record.id); },
  onDate: (fd, form) => go(`#/item/${form.dataset.id}/protection?d=${fd.get("d")}`),
  polDate: (fd, form) => go(`#/policy/${form.dataset.id}?d=${fd.get("d")}`),
  prot: async (fd, form) => {
    const old = form.dataset.id ? byId("protection", form.dataset.id) : null;
    await save("protection", { ...(old || {}), kind: fd.get("kind"), provider: fd.get("provider"), itemIds: old?.itemIds || [form.dataset.item], start: fd.get("start"), end: fd.get("end"), lifetime: fd.has("lifetime"), terms: fd.get("terms"), registerUrl: fd.get("registerUrl"), status: fd.has("confirmed") ? "confirmed" : "needs" });
    S.editProt = null; toast(t("saved")); render();
  },
  task: async (fd, form) => {
    const g = (k) => String(fd.get(k) ?? "").trim();
    await save("task", { title: g("title"), itemId: form.dataset.item, propertyId: form.dataset.prop, mode: g("mode"), due: g("due"), every: num(g("every")), unit: g("unit"), usage: { unit: g("usageUnit"), threshold: num(g("threshold")), current: num(g("current")) }, provider: g("pname") || g("pphone") || g("purl") ? { name: g("pname"), phone: g("pphone"), url: g("purl") } : null, source: { kind: "user" } });
    toast(t("saved")); render();
  },
  contact: async (fd, form) => { const it = byId("item", form.dataset.id); await save("item", { ...it, contacts: [...it.contacts, Object.fromEntries(fd.entries())] }); render(); },
  part: async (fd, form) => { const it = byId("item", form.dataset.id), g = (k) => String(fd.get(k) ?? "").trim(); await save("item", { ...it, parts: [...it.parts, { name: g("name"), partNo: g("partNo"), region: g("region"), source: g("source"), verifiedAt: g("verifiedAt"), verified: fd.has("verified"), userReplaceable: g("userReplaceable"), price: g("amount") ? { amount: g("amount"), cur: it.price?.cur || defaultCur() } : null, priceKind: g("priceKind") }] }); render(); },
  compare: (fd) => { const r = S.repair; r.cur = fd.get("cur"); for (const k of Object.keys(r.lines)) r.lines[k] = { a: fd.get("l_" + k), k: fd.get("k_" + k) }; r.replace = { a: fd.get("replace"), k: fd.get("k_replace") }; render(); },
  property: async (fd, form) => {
    const old = form.dataset.id ? byId("property", form.dataset.id) : null, split = (s, prev) => String(s || "").split(/[,\n]/).map((x) => x.trim()).filter(Boolean).map((name) => ({ id: prev?.find((r) => r.name === name)?.id, name }));
    const r = await save("property", { ...(old || {}), name: fd.get("name"), kind: fd.get("kind"), country: fd.get("country"), city: fd.get("city"), address: fd.get("address"), rooms: split(fd.get("rooms"), old?.rooms), projects: split(fd.get("projects"), old?.projects) });
    go("#/property/" + r.record.id);
  },
  policy: async (fd, form) => {
    const old = form.dataset.id ? byId("policy", form.dataset.id) : null, g = (k) => String(fd.get(k) ?? "").trim();
    const rec = { ...(old || {}), type: g("type"), insurer: g("insurer"), policyNo: g("policyNo"), subject: { ...(old?.subject || {}), kind: g("subjectKind"), propertyId: g("propertyId"), person: g("person") }, effective: g("effective"), expiry: g("expiry"), renewal: g("renewal"), deductible: g("deductible") ? { amount: g("deductible"), cur: g("cur") } : null, claimsPhone: g("claimsPhone"), claimsUrl: g("claimsUrl"), notes: g("notes") };
    const prov = { ...(old?.prov || {}) }; for (const k of ["insurer", "policyNo", "effective", "expiry", "renewal", "claimsPhone"]) if (old && rec[k] !== old[k]) prov[k] = { o: "user" }; rec.prov = prov;
    const r = await save("policy", rec);
    if (rec.renewal && rec.renewal !== old?.renewal) await save("reminder", { kind: "renewal", title: rec.insurer + " " + rec.policyNo, refKind: "policy", refId: r.record.id, date: rec.renewal, lead: [30, 7] });
    go("#/policy/" + r.record.id);
  },
  polVersion: async (fd, form) => { const p = byId("policy", form.dataset.id), f = await pick({ accept: "application/pdf,image/*" }); const docs = f.length ? await uploadAll(f, { kind: fd.get("kind") === "endorsement" ? "endorsement" : "insurance_policy" }) : []; await save("policy", { ...p, docIds: [...p.docIds, ...docs.map((d) => d.doc.id)], versions: [...p.versions, { docId: docs[0]?.doc.id || "", kind: fd.get("kind"), effective: fd.get("effective"), note: fd.get("note") || (docs[0] ? "" : "—") }] }); await refresh(); render(); },
  reminder: async (fd, form) => {
    const old = form.dataset.id ? byId("reminder", form.dataset.id) : null;
    await save("reminder", { ...(old || {}), kind: fd.get("kind"), title: fd.get("title"), date: fd.get("date"), time: fd.get("time") || "09:00", lead: fd.getAll("lead").map(Number), channels: fd.getAll("ch"), deadlineSource: fd.get("deadlineSource"), confirmedBy: fd.get("confirmedBy"), tz: V().profile.tz, lang: S.lang });
    S.editRem = null; toast(t("saved")); render();
  },
  wiz1: (fd) => { Object.assign(S.wiz, { what: String(fd.get("what") || "").trim(), incidentDate: fd.get("incidentDate"), discoveredDate: fd.get("discoveredDate"), itemIds: fd.getAll("item"), propertyId: fd.get("propertyId"), step: 2 }); render(); },
  claimMeta: async (fd, form) => { const c = byId("claim", form.dataset.id), g = (k) => String(fd.get(k) ?? "").trim(); await save("claim", { ...c, title: g("title"), status: g("status"), reference: g("reference"), notifiedDate: g("notifiedDate"), incidentDate: g("incidentDate"), discoveredDate: g("discoveredDate"), what: g("what"), where: g("where"), policyId: fd.has("policyId") ? g("policyId") : c.policyId, protectionId: fd.has("protectionId") ? g("protectionId") : c.protectionId, provider: fd.has("provider") ? g("provider") : c.provider, itemIds: fd.getAll("item"), claimant: g("claimant"), contactLine: g("contactLine"), lang: g("lang") }); toast(t("saved")); render(); },
  claimEvent: async (fd, form) => { const c = byId("claim", form.dataset.id); await save("claim", { ...c, timeline: [...c.timeline, { date: fd.get("date"), time: fd.get("time"), text: fd.get("text"), confirmed: true }] }); render(); },
  claimAmount: async (fd, form) => { const c = byId("claim", form.dataset.id); await save("claim", { ...c, amounts: [...c.amounts, { label: fd.get("label"), money: { amount: fd.get("amount"), cur: fd.get("cur") }, kind: fd.get("kind"), docId: fd.get("docId") }] }); render(); },
  claimReq: async (fd, form) => { const c = byId("claim", form.dataset.id); await save("claim", { ...c, requirements: [...c.requirements, { text: fd.get("text"), source: fd.get("source") }] }); render(); },
  claimDeadline: async (fd, form) => { const c = byId("claim", form.dataset.id); await save("claim", { ...c, deadlines: [...c.deadlines, Object.fromEntries(fd.entries())] }); render(); },
  claimFollow: async (fd, form) => { const c = byId("claim", form.dataset.id); await save("claim", { ...c, followUps: [...c.followUps, { text: fd.get("text"), due: fd.get("due") }] }); render(); },
  profile: async (fd) => { const r = await api("profile", { profile: { lang: fd.get("lang"), tz: fd.get("tz"), name: fd.get("name"), notifyEmail: fd.get("notifyEmail"), emailReminders: fd.has("emailReminders"), onboarded: true } }); S.vault.profile = r.profile; setLang(r.profile.lang, true); await refresh(); toast(t("saved")); render(); },
  deleteAll: async (fd) => { const w = String(fd.get("w") || "").trim(); if (w !== t("set.delWord")) return toast(t("set.delLead", { w: t("set.delWord") }), true); await api("deleteAll", { confirm: w }); S.vault = null; toast(t("set.deleted")); location.hash = ""; render(); },
};

const HB = homeBills({ S, t, esc, icon, shell, head, sel, inp, curOpts, defaultCur, save, toast, busy, render, pick, go, ask, uploadAll, readDoc, docList, byId, money, todayStr, startReview, addPolicy: () => ACT.addPolicy(), next: () => { if (S.queue.length) nextInQueue(location.hash); } });
Object.assign(ACT, HB.ACT); Object.assign(FORM, HB.FORM);
const CD = cards({ S, t, esc, icon, shell, head, sel, inp, chip, save, toast, busy, render, pick, go, uploadAll, docList, byId, itemRow, fmtDate, todayStr, startReview, addFlow, readDoc, next: () => { if (S.queue.length) nextInQueue(location.hash); } });
Object.assign(ACT, CD.ACT); Object.assign(FORM, CD.FORM); Object.assign(CHANGE, CD.CHANGE);
const MC = mailCheck({ S, t, esc, icon, shell, head, chip, sel, api, toast, busy, render, fmtDate, pick, go, readDoc, startReview });
Object.assign(ACT, MC.ACT); Object.assign(FORM, MC.FORM); Object.assign(CHANGE, MC.CHANGE);
document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-act]"); if (!el || el.tagName === "SELECT" || el.tagName === "INPUT") return;
  const fn = ACT[el.dataset.act]; if (!fn) return;
  ev.preventDefault();
  Promise.resolve(fn(el, ev)).catch((e) => { busy(false); toast(e.message || t("err.generic"), true); });
});
document.addEventListener("change", (ev) => { const el = ev.target.closest("[data-act-change]"); if (el && CHANGE[el.dataset.actChange]) Promise.resolve(CHANGE[el.dataset.actChange](el)).catch((e) => toast(e.message, true)); });
document.addEventListener("submit", (ev) => {
  const form = ev.target.closest("form[data-form]"); if (!form) return;
  ev.preventDefault();
  const fn = FORM[form.dataset.form]; if (!fn) return;
  const btn = form.querySelector("button:not([type=button])"); if (btn) btn.disabled = true;
  Promise.resolve(fn(new FormData(form), form)).catch((e) => { busy(false); toast(e.message || t("err.generic"), true); }).finally(() => { if (btn?.isConnected) btn.disabled = false; });
});
window.addEventListener("hashchange", () => { if (!location.hash.startsWith("#/review")) S.review = S.review && location.hash.includes(S.review.docId) ? S.review : null; S.editProt = null; if (S.hb && !location.hash.startsWith(`#/home/${S.hb.pid}/${S.hb.kind}`)) S.hb = null; render(); if (location.hash !== "#signin") window.scrollTo(0, 0); });
render.first = true;
render();
