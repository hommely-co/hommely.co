// Email check (#/email): customers find receipts, warranty and protection-plan emails, claim updates and
// card-paid purchases in their own mailbox, or in an email file they upload, then save what's right.
// Nothing is saved, sent, changed or deleted in the mailbox; every finding waits for the customer.
import { T } from "./i18n.mjs";

const W = {
  en: {
    nav: "Email check", title: "Email check", lead: "Find receipts, warranties, protection plans and claim updates in your email, plus purchases paid by card, whose card may add its own protection. You review each one; nothing is saved on its own.",
    what: ["Receipts and order confirmations", "Warranty registrations and protection plans", "Claim, case and repair updates, including card benefit claims", "Purchases paid by credit card"],
    connectTitle: "Check your mailbox", connectLead: "Passport reads only messages that match these searches. It never sends, changes or deletes email, and you can disconnect at any time.",
    period: "Look back", months: { 3: "3 months", 12: "1 year", 24: "2 years", 240: "All my email" }, scan: "Check {p} now", scanning: "Checking your email…", progress: "Checked {n} emails, {a} found so far…", newItem: "Add as something new",
    scanned: "Checked {n} emails. {a} new to review.", notConfigured: "Not available yet (needs setup by Hommely)", connect: "Connect {p}", auto: "Keep checking every day (suggestions only)",
    fileTitle: "No connection needed", fileLead: "Add an email as a file. Passport reads it the same way, and keeps the file private until you save or dismiss it.",
    fileBtn: "Add an email file (.eml)", fileHow: "How to save an email as a file", how: ["Gmail: open the email, click ⋮ (More), then “Download message”.", "Outlook.com: open the email, click … (More actions), then “Save” or “Download”.", "Outlook for Windows or Mac: drag the email to your desktop, or use File → Save As.", "Apple Mail: drag the email to your desktop.", "Any app: print the email to PDF and add the PDF from Documents."],
    found: "To review", none: "Nothing to review yet.", all: "All", type: { receipt: "Receipt", warranty: "Warranty or plan", claim: "Claim update", other: "Email", card: "Paid by card" },
    item: "Belonging", noItem: "Not linked yet", claim: "Claim", newClaim: "Start a new claim",
    saveAs: { receipt: "Add to my belongings", warranty: "Save protection", claim: "Save to claim", other: "Save email" },
    cardLine: "Paid with {c}. Many cards add extended warranty or purchase protection. Passport doesn't know your card's terms: check your card's benefit guide.", cardAdd: "Add a card protection to fill in",
    plan: "Plan number", ends: "Ends", ref: "Reference", status: { needs_info: "They asked for more information", denied: "Looks declined", approved: "Looks approved", closed: "Looks closed", shipped: "Shipping mentioned", received: "Received" },
    cardBenefit: "Card benefit claim", from: "From your email", fromFile: "From an email file", dismiss: "Dismiss",
    saved: { receipt: "Receipt saved.", warranty: "Protection saved. Check the dates and confirm it.", claim: "Saved to the claim. Check the new timeline entry.", other: "Email saved." }, open: "Open",
    why: "Why it's here", words: "Found in the email", ovTitle: "Check your email", ovLead: "Receipts, warranties, claims and card-paid purchases.",
  },
  es: {
    nav: "Revisar correo", title: "Revisar mi correo", lead: "Encuentra recibos, garantías, planes de protección y novedades de reclamos en tu correo, y también compras pagadas con tarjeta, que puede dar su propia protección. Tú revisas cada una; nada se guarda solo.",
    what: ["Recibos y confirmaciones de pedido", "Registros de garantía y planes de protección", "Novedades de reclamos, casos y reparaciones, incluidos reclamos de beneficios de tarjeta", "Compras pagadas con tarjeta de crédito"],
    connectTitle: "Revisar tu buzón", connectLead: "Passport solo lee los mensajes que coinciden con estas búsquedas. Nunca envía, cambia ni borra correos, y puedes desconectarlo cuando quieras.",
    period: "Revisar los últimos", months: { 3: "3 meses", 12: "12 meses", 24: "2 años", 240: "Todo mi correo" }, scan: "Revisar {p} ahora", scanning: "Revisando tu correo…", progress: "{n} correos revisados, {a} encontrados…", newItem: "Agregar como algo nuevo",
    scanned: "Se revisaron {n} correos. {a} nuevos para revisar.", notConfigured: "Todavía no disponible (Hommely debe configurarlo)", connect: "Conectar {p}", auto: "Seguir revisando cada día (solo sugerencias)",
    fileTitle: "Sin conectar nada", fileLead: "Agrega un correo como archivo. Passport lo lee igual y guarda el archivo en privado hasta que lo guardes o lo descartes.",
    fileBtn: "Agregar un archivo de correo (.eml)", fileHow: "Cómo guardar un correo como archivo", how: ["Gmail: abre el correo, toca ⋮ (Más) y luego “Descargar mensaje”.", "Outlook.com: abre el correo, toca … (Más acciones) y luego “Guardar” o “Descargar”.", "Outlook para Windows o Mac: arrastra el correo al escritorio, o usa Archivo → Guardar como.", "Apple Mail: arrastra el correo al escritorio.", "Cualquier app: imprime el correo como PDF y agrega el PDF desde Documentos."],
    found: "Para revisar", none: "Todavía no hay nada para revisar.", all: "Todo", type: { receipt: "Recibo", warranty: "Garantía o plan", claim: "Novedad de reclamo", other: "Correo", card: "Pagado con tarjeta" },
    item: "Pertenencia", noItem: "Sin enlazar", claim: "Reclamo", newClaim: "Empezar un reclamo nuevo",
    saveAs: { receipt: "Agregar a mis pertenencias", warranty: "Guardar protección", claim: "Guardar en el reclamo", other: "Guardar correo" },
    cardLine: "Pagado con {c}. Muchas tarjetas dan garantía extendida o protección de compras. Passport no conoce las condiciones de tu tarjeta: revisa la guía de beneficios de tu tarjeta.", cardAdd: "Agregar una protección de tarjeta para completar",
    plan: "Número de plan", ends: "Termina", ref: "Referencia", status: { needs_info: "Piden más información", denied: "Parece rechazado", approved: "Parece aprobado", closed: "Parece cerrado", shipped: "Envío mencionado", received: "Recibido" },
    cardBenefit: "Reclamo de beneficios de tarjeta", from: "De tu correo", fromFile: "De un archivo de correo", dismiss: "Descartar",
    saved: { receipt: "Recibo guardado.", warranty: "Protección guardada. Revisa las fechas y confírmala.", claim: "Guardado en el reclamo. Revisa la nueva entrada de la cronología.", other: "Correo guardado." }, open: "Abrir",
    why: "Por qué aparece", words: "Encontrado en el correo", ovTitle: "Revisa tu correo", ovLead: "Recibos, garantías, reclamos y compras con tarjeta.",
  },
};
T.en.mc = W.en; T.es.mc = W.es;

export function mailCheck(x) {
  const { S, t, esc, icon, shell, head, chip, sel, api, toast, busy, render, fmtDate, pick, go, readDoc, startReview } = x;
  const V = () => S.vault;
  const cardLabel = (c) => `${c.network || (S.lang === "es" ? "tarjeta" : "card")} ${S.lang === "es" ? "terminada en" : "ending"} ${c.last4}`;
  function finding(f) {
    const v = V(), items = [["", t(f.type === "receipt" ? "mc.newItem" : "mc.noItem")], ...v.item.filter((i) => i.status === "active").map((i) => [i.id, i.name || "—"])];
    const facts = [];
    if (f.amount) facts.push(chip(`${f.amount.amount} ${f.amount.cur || ""}`.trim()));
    if (f.orderNo) facts.push(chip("# " + f.orderNo));
    if (f.planNo) facts.push(chip(`${t("mc.plan")}: ${f.planNo}`));
    if (f.end) facts.push(chip(`${t("mc.ends")}: ${fmtDate(f.end.date)}`, "warn"));
    if (f.claimNo) facts.push(chip(`${t("mc.ref")}: ${f.claimNo}`));
    if (f.status) facts.push(chip(t("mc.status." + f.status), f.status === "needs_info" ? "warn" : ""));
    if (f.cardBenefit) facts.push(chip(t("mc.cardBenefit")));
    const quotes = [f.planNoEx, f.end?.ex, f.claimNoEx, f.card?.ex].filter(Boolean);
    const claims = [["", t("mc.newClaim")], ...v.claim.map((c) => [c.id, c.title || c.provider || c.reference || "—"])];
    const type = f.type || "other";
    return `<li class="card mcf" data-type="${type}${f.card ? " card" : ""}">
      <div class="row between"><span>${chip(t("mc.type." + type), "k-" + type)}${f.card ? chip(t("mc.type.card")) : ""}</span><small class="muted">${f.provider === "upload" ? t("mc.fromFile") : t("mc.from")}</small></div>
      <p><b>${esc(f.seller || "—")}</b> · ${fmtDate(f.date)}</p><p>${esc(f.subject)}</p>
      ${facts.length ? `<p>${facts.join("")}</p>` : ""}
      ${quotes.length ? `<details><summary>${t("mc.words")}</summary>${quotes.map((q) => `<blockquote>${esc(q)}</blockquote>`).join("")}</details>` : ""}
      ${f.card ? `<p class="hint">${t("mc.cardLine", { c: esc(cardLabel(f.card)) })}</p>` : ""}
      <form data-form="mcSave" class="stack" data-id="${f.id}">
        <label class="fld"><span>${t("mc.item")}</span>${sel("itemId", items, f.itemId)}</label>
        ${type === "claim" ? `<label class="fld"><span>${t("mc.claim")}</span>${sel("claimId", claims, "")}</label>` : ""}
        ${f.card ? `<label class="check"><input type="checkbox" name="card" checked> ${t("mc.cardAdd")}</label>` : ""}
        <div class="row"><button class="btn pri sm">${t("mc.saveAs." + type)}</button><button type="button" class="link" data-act="mcDismiss" data-id="${f.id}">${t("mc.dismiss")}</button></div>
      </form></li>`;
  }
  function view(q) {
    const v = V(), e = S.email || {}, list = [...(v.inbox || [])].reverse(), f = q?.get("f") || "";
    const shown = list.filter((x) => !f || (f === "card" ? x.card : (x.type || "other") === f));
    const count = (k) => list.filter((x) => (k === "card" ? x.card : (x.type || "other") === k)).length;
    const provs = ["google", "microsoft"].map((p) => { const s = e[p] || {}; const name = t("prov." + p);
      return `<div class="mailrow"><b>${name}</b>${!s.configured ? `<span class="muted">${t("mc.notConfigured")}</span>`
        : s.connected ? `<span class="ok">${t("set.connected", { d: fmtDate(s.since) })}</span><button class="btn pri sm" data-act="mcScan" data-p="${p}">${icon("search")} ${t("mc.scan", { p: name })}</button><label class="check"><input type="checkbox" data-act-change="ongoing" data-p="${p}" ${s.ongoing ? "checked" : ""}> ${t("mc.auto")}</label>`
        : `<button class="btn ghost sm" data-act="mailConnect" data-p="${p}">${t("mc.connect", { p: name })}</button>`}</div>`; }).join("");
    return shell("", `${head(t("mc.title"), t("mc.lead"))}
      <section class="card"><ul class="ticks">${t("mc.what").map((w) => `<li>${icon("check")} ${esc(w)}</li>`).join("")}</ul></section>
      <div class="grid2">
        <section class="card"><h2>${t("mc.connectTitle")}</h2><p class="muted">${t("mc.connectLead")}</p>
          <label class="fld"><span>${t("mc.period")}</span>${sel("mcMonths", [3, 12, 24, 240].map((m) => [m, t("mc.months." + m)]), S.mcMonths || 240, 'data-act-change="mcMonths"')}</label>${provs}</section>
        <section class="card"><h2>${t("mc.fileTitle")}</h2><p class="muted">${t("mc.fileLead")}</p><button class="btn ghost" data-act="mcFile">${icon("upload")} ${t("mc.fileBtn")}</button>
          <details><summary>${t("mc.fileHow")}</summary><ul>${t("mc.how").map((h) => `<li>${esc(h)}</li>`).join("")}</ul></details></section>
      </div>
      <section class="card"><h2>${t("mc.found")} (${list.length})</h2>
        <nav class="tabs">${["", "receipt", "warranty", "claim", "card"].map((k) => `<a href="#/email${k ? "?f=" + k : ""}" class="${f === k ? "on" : ""}">${k ? t("mc.type." + k) : t("mc.all")} (${k ? count(k) : list.length})</a>`).join("")}</nav>
        <ul class="cards">${shown.map(finding).join("") || `<li class="muted">${t("mc.none")}</li>`}</ul></section>`);
  }
  const ACT = {
    mcScan: async (el) => {
      busy(t("mc.scanning"));
      // Goes through the whole mailbox a few dozen emails at a time, until nothing new comes back.
      let n = 0, a = 0;
      try {
        for (let round = 0; round < 40; round++) {
          const r = await api("emailScan", { provider: el.dataset.p, months: Number(S.mcMonths || 240) });
          S.vault.inbox = r.inbox; n += r.searched; a += r.added;
          if (!r.searched || r.inbox.length >= 550) break;
          busy(t("mc.progress", { n, a }));
        }
      } catch (e) { busy(false); if (S.session) render(); if (!n) throw e; }
      busy(false); toast(t("mc.scanned", { n, a })); render();
    },
    mcFile: async () => {
      const files = await pick({ accept: ".eml,message/rfc822", multiple: true });
      for (const file of files) {
        busy(t("mc.scanning"));
        try {
          const r = await fetch("/api/passport-file", { method: "POST", body: file, headers: { "content-type": "message/rfc822", "x-pp-acct": S.session.acct, "x-pp-token": S.session.token, "x-pp-name": encodeURIComponent(file.name || "email.eml"), "x-pp-role": "eml", "x-pp-lang": S.lang } }).catch(() => null);
          if (!r) throw new Error(t("err.offline"));
          const out = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(out.error || t("err.generic"));
          S.vault.inbox = out.inbox;
        } finally { busy(false); }
      }
      if (files.length) { go("#/email"); render(); }
    },
    mcDismiss: async (el) => { const r = await api("inboxDismiss", { id: el.dataset.id }); S.vault.inbox = r.inbox; render(); },
  };
  const FORM = {
    mcSave: async (fd, form) => {
      const f = (V().inbox || []).find((x) => x.id === form.dataset.id); if (!f) return;
      busy(t("loading"));
      try {
        const r = await api("inboxSave", { id: f.id, itemId: fd.get("itemId") || "", claimId: fd.get("claimId") || "", card: fd.get("card") === "on" });
        S.vault = r.vault; busy(false);
        // A receipt for something new: read it and let the customer confirm what it is, like any other receipt.
        const fresh = f.type === "receipt" && !fd.get("itemId") && S.vault.document.find((d) => d.id === r.saved.docId);
        if (fresh) { startReview(await readDoc(fresh)); return; }
        toast(t("mc.saved." + (f.type || "other")));
        if (r.saved.claimId) go("#/claim/" + r.saved.claimId); else if (r.saved.protectionId && fd.get("itemId")) go("#/item/" + fd.get("itemId")); else render();
      } catch (e) { busy(false); throw e; }
    },
  };
  const CHANGE = { mcMonths: (el) => { S.mcMonths = Number(el.value); } };
  return { view, ACT, FORM, CHANGE };
}
