// Cards (#/cards household, #/travel for trips) and the sorter that keeps every paper in its own section.
// Full card numbers, expiry dates and security codes are never asked for and never kept: only the last 4 digits.
import { T } from "./i18n.mjs";
import * as M from "./lib/model.mjs";

const W = {
  en: {
    nav: { cards: "Household cards", travel: "Travel" }, safe: "Never add your full card number, expiry date or security code, or a photo of the card. Passport only needs the last 4 digits.",
    title: "Household cards", lead: "Your personal cards used for purchases for the home, and the protection each one may add.", tTitle: "Travel", tLead: "Your travel cards and travel insurance in one place, ready for a trip.", tCards: "Travel cards", tIns: "Travel insurance", addIns: "Add travel insurance", noIns: "No travel insurance saved yet.",
    add: "Add a card", addTravel: "Add a travel card", none: "No cards here yet.", name: "Name for this card", namePh: "e.g. Blue Visa", network: "Card type", last4: "Last 4 digits", issuer: "Bank or company", use: "Used for", uses: { household: "Household purchases", travel: "Travel", both: "Both" }, phone: "Benefits or claims phone", url: "Benefits website", benefits: "Benefits you've confirmed", benefitsPh: "e.g. Extended warranty: 1 extra year. Trip cancellation. Baggage.", notes: "Notes",
    guide: "Add the benefit guide", guides: "Benefit guide and papers", bought: "Bought with this card", boughtNone: "Nothing yet. Purchases found in your email with these last 4 digits appear here.", check: "Benefits depend on your card's own guide. Passport never promises coverage.", claim: "Start a claim", bad4: "Enter just the last 4 digits.", saved: "Saved.", ending: "ending {x}", ended: "Ended {d}", until: "Until {d}",
    clWhich: "Which claim is this for?", clNew: "Start a new claim", clSorted: "Added to your claim.", which: "Which card is this for?", whichLead: "Your file is stored safely. Choose the card it belongs to.", newCard: "A new card", other: "It's something else", sheet: "A card", sheetSub: "Household or travel. Last 4 digits only",
    sections: "Your sections", sec: { belongings: "Belongings", home: "Property documents", cards: "Household cards", travelCards: "Travel cards", travelIns: "Travel insurance", insurance: "Other insurance", claims: "Claims", sort: "To sort" }, secLead: { belongings: "Receipts, warranties, manuals and photos", home: "Home insurance, mortgage, tax, water, gas, hydro, Wi-Fi", cards: "Cards used for the home", travelCards: "Cards used for trips", travelIns: "Policies for trips", insurance: "Car and other policies", claims: "Warranty, insurance and card claims", sort: "Finish adding these" }, papers: "{n} papers",
  },
  es: {
    nav: { cards: "Tarjetas del hogar", travel: "Viajes" }, safe: "Nunca agregues el número completo, la fecha de vencimiento ni el código de seguridad, ni una foto de la tarjeta. Passport solo necesita los últimos 4 dígitos.",
    title: "Tarjetas del hogar", lead: "Tus tarjetas personales usadas para compras de la casa, y la protección que cada una puede dar.", tTitle: "Viajes", tLead: "Tus tarjetas y seguros de viaje en un solo lugar, listos para viajar.", tCards: "Tarjetas de viaje", tIns: "Seguro de viaje", addIns: "Agregar seguro de viaje", noIns: "Todavía no hay seguro de viaje.",
    add: "Agregar tarjeta", addTravel: "Agregar tarjeta de viaje", none: "Todavía no hay tarjetas aquí.", name: "Nombre para esta tarjeta", namePh: "ej. Visa azul", network: "Tipo de tarjeta", last4: "Últimos 4 dígitos", issuer: "Banco o empresa", use: "Se usa para", uses: { household: "Compras de la casa", travel: "Viajes", both: "Las dos cosas" }, phone: "Teléfono de beneficios o reclamos", url: "Sitio web de beneficios", benefits: "Beneficios que ya confirmaste", benefitsPh: "ej. Garantía extendida: 1 año más. Cancelación de viaje. Equipaje.", notes: "Notas",
    guide: "Agregar la guía de beneficios", guides: "Guía de beneficios y papeles", bought: "Comprado con esta tarjeta", boughtNone: "Todavía nada. Aquí aparecen las compras de tu correo con estos últimos 4 dígitos.", check: "Los beneficios dependen de la guía de tu tarjeta. Passport nunca promete cobertura.", claim: "Empezar un reclamo", bad4: "Escribe solo los últimos 4 dígitos.", saved: "Guardado.", ending: "terminada en {x}", ended: "Terminó el {d}", until: "Hasta el {d}",
    clWhich: "¿De qué reclamo es?", clNew: "Empezar un reclamo nuevo", clSorted: "Agregado a tu reclamo.", which: "¿De qué tarjeta es?", whichLead: "Tu archivo está guardado de forma segura. Elige la tarjeta.", newCard: "Una tarjeta nueva", other: "Es otra cosa", sheet: "Una tarjeta", sheetSub: "Del hogar o de viaje. Solo los últimos 4 dígitos",
    sections: "Tus secciones", sec: { belongings: "Pertenencias", home: "Documentos de la propiedad", cards: "Tarjetas del hogar", travelCards: "Tarjetas de viaje", travelIns: "Seguro de viaje", insurance: "Otros seguros", claims: "Reclamos", sort: "Por organizar" }, secLead: { belongings: "Recibos, garantías, manuales y fotos", home: "Seguro de la casa, hipoteca, predial, agua, gas, luz, Wi-Fi", cards: "Tarjetas usadas para la casa", travelCards: "Tarjetas usadas para viajes", travelIns: "Pólizas de viaje", insurance: "Auto y otras pólizas", claims: "Reclamos de garantía, seguro y tarjeta", sort: "Termina de agregar estos" }, papers: "{n} papeles",
  },
};
T.en.cd = W.en; T.es.cd = W.es; T.en.nav.cards = W.en.nav.cards; T.en.nav.travel = W.en.nav.travel; T.es.nav.cards = W.es.nav.cards; T.es.nav.travel = W.es.nav.travel;
T.en.nav.properties = "Property documents"; T.es.nav.properties = "Propiedad";
export const CD_ICONS = { card: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18M7 15h4"/>', plane: '<path d="M3 13l18-8-6 16-4-6z"/><path d="M11 15l4-5"/>' };

export function cards(x) {
  const { S, t, esc, icon, shell, head, sel, inp, chip, save, toast, busy, render, pick, go, uploadAll, docList, byId, itemRow, fmtDate, todayStr, startReview, addFlow } = x;
  const V = () => S.vault, all = () => V().card || [];
  const isTravel = (c) => c.use !== "household", isHome = (c) => c.use !== "travel";
  const label = (c) => [c.network && c.network !== "Other" ? c.network : "", c.last4 ? t("cd.ending", { x: c.last4 }) : ""].filter(Boolean).join(" ");
  const tile = (c) => `<a class="card prop" href="#/card/${c.id}"><b>${esc(c.name || c.issuer || label(c) || "—")}</b><small>${esc([c.issuer, label(c)].filter(Boolean).join(" · "))}</small><small class="muted">${t("cd.uses." + c.use)}</small></a>`;
  const safe = () => `<p class="banner">${icon("shield")}<span>${t("cd.safe")}</span></p>`;
  const list = (cs) => `<div class="cards">${cs.map(tile).join("") || `<p class="muted">${t("cd.none")}</p>`}</div>`;
  const travelPolicies = () => V().policy.filter((p) => p.type === "travel");
  function household() { return shell("cards", `${head(t("cd.title"), t("cd.lead"), `<a class="btn pri" href="#/card/new?u=household">${icon("plus")} ${t("cd.add")}</a>`)}${safe()}${list(all().filter(isHome))}`); }
  function travel() {
    const day = todayStr();
    return shell("travel", `${head(t("cd.tTitle"), t("cd.tLead"))}
    <section class="card"><div class="row sp"><h2>${t("cd.tIns")}</h2><button class="btn pri sm" data-act="cdTravelIns">${icon("plus")} ${t("cd.addIns")}</button></div><div class="cards">${travelPolicies().map((p) => `<a class="card prop" href="#/policy/${p.id}"><b>${esc(p.insurer || "—")}</b><small>${esc(p.policyNo)}</small>${p.expiry ? `<small class="${p.expiry < day ? "up" : "muted"}">${t(p.expiry < day ? "cd.ended" : "cd.until", { d: fmtDate(p.expiry) })}</small>` : ""}${p.claimsPhone ? `<small>${esc(p.claimsPhone)}</small>` : ""}</a>`).join("") || `<p class="muted">${t("cd.noIns")}</p>`}</div></section>
    <section class="card"><div class="row sp"><h2>${t("cd.tCards")}</h2><a class="btn pri sm" href="#/card/new?u=travel">${icon("plus")} ${t("cd.addTravel")}</a></div>${safe()}${list(all().filter(isTravel))}</section>`);
  }
  const form = (c, use) => `<form data-form="cdCard" data-id="${c?.id || ""}" class="card stack" novalidate>${safe()}
    ${inp("name", t("cd.name"), c?.name || "", "text", `placeholder="${esc(t("cd.namePh"))}" autocomplete="off"`)}
    <div class="two"><label class="fld"><span>${t("cd.network")}</span>${sel("network", M.CARD_NETWORKS.map((n) => [n, n === "Other" && S.lang === "es" ? "Otra" : n]), c?.network || "Visa")}</label>${inp("last4", t("cd.last4"), c?.last4 || "", "text", 'inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="off"')}</div>
    <div class="two">${inp("issuer", t("cd.issuer"), c?.issuer || "")}<label class="fld"><span>${t("cd.use")}</span>${sel("use", M.CARD_USES.map((u) => [u, t("cd.uses." + u)]), c?.use || use || "household")}</label></div>
    <div class="two">${inp("phone", t("cd.phone"), c?.phone || "", "tel")}${inp("url", t("cd.url"), c?.url || "", "url", 'placeholder="https://"')}</div>
    <label class="fld"><span>${t("cd.benefits")}</span><textarea name="benefits" rows="3" placeholder="${esc(t("cd.benefitsPh"))}">${esc(c?.benefits || "")}</textarea></label>
    <label class="fld"><span>${t("cd.notes")}</span><textarea name="notes" rows="2">${esc(c?.notes || "")}</textarea></label><p class="err" role="alert" data-err></p><button class="btn pri">${t("save")}</button></form>`;
  const bought = (c) => { if (!c.last4) return []; const on = (s) => new RegExp(`(^|\\D)${c.last4}$`).test(String(s || "").trim()); const ids = new Set(V().protection.filter((p) => p.kind === "card" && on(p.provider)).flatMap((p) => p.itemIds)); return V().item.filter((i) => ids.has(i.id) || i.history.some((h) => h.kind === "note" && on(h.text))); };
  function one(id, q) {
    const c = id === "new" ? null : byId("card", id), use = q.get("u") || "";
    const back = (c ? c.use === "travel" : use === "travel") ? ["travel", t("cd.tTitle"), "#/travel"] : ["cards", t("cd.title"), "#/cards"], crumb = `<a class="crumb" href="${back[2]}">← ${back[1]}</a>`;
    if (!c && id !== "new") { go("#/cards"); return ""; }
    if (!c || q.get("edit")) return shell(back[0], `${crumb}<h1>${c ? t("edit") : t(use === "travel" ? "cd.addTravel" : "cd.add")}</h1>${form(c, use)}`);
    const b = bought(c);
    return shell(back[0], `${crumb}${head(esc(c.name || c.issuer || label(c) || "—"), esc([c.issuer, label(c), t("cd.uses." + c.use)].filter(Boolean).join(" · ")), `<a class="btn ghost" href="#/card/${c.id}?edit=1">${icon("pen")} ${t("edit")}</a>`)}
    <section class="card"><h2>${t("cd.benefits")}</h2><p class="pre">${esc(c.benefits) || `<span class="muted">${t("none")}</span>`}</p><p class="hint">${t("cd.check")}</p>${c.phone || c.url ? `<p>${c.phone ? `<a href="tel:${esc(c.phone)}">${esc(c.phone)}</a>` : ""} ${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.url.replace(/^https:\/\//, ""))}</a>` : ""}</p>` : ""}<a class="btn ghost" href="#/wrong">${icon("claim")} ${t("cd.claim")}</a></section>
    <section class="card"><div class="row sp"><h2>${t("cd.guides")} (${c.docIds.length})</h2><button class="btn ghost sm" data-act="cdGuide" data-id="${c.id}">${icon("upload")} ${t("cd.guide")}</button></div>${docList(c.docIds)}</section>
    <section class="card"><h2>${t("cd.bought")} (${b.length})</h2><div class="list">${b.map(itemRow).join("") || `<p class="muted">${t("cd.boughtNone")}</p>`}</div></section>
    ${c.notes ? `<section class="card"><h2>${t("cd.notes")}</h2><p class="pre">${esc(c.notes)}</p></section>` : ""}
    <p><button class="link danger" data-act="del" data-kind="card" data-id="${c.id}">${t("remove")}</button></p>`);
  }
  function file(docId) {
    return shell("cards", `<h1>${t("cd.which")}</h1><p class="lead">${t("cd.whichLead")}</p><div class="hbs">${all().map((c) => `<button class="hbt has" data-act="cdFiled" data-c="${c.id}" data-id="${docId}">${icon("card")}<b>${esc(c.name || c.issuer || label(c))}</b><small>${esc(label(c))}</small></button>`).join("")}<button class="hbt" data-act="cdFiled" data-c="" data-id="${docId}">${icon("plus")}<b>${t("cd.newCard")}</b></button></div><p><button class="link" data-act="hbNot" data-id="${docId}">${t("cd.other")}</button></p>`);
  }
  // Letters about a claim: filed by claim number when it matches, otherwise the person chooses.
  const ref = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  async function addToClaim(c, doc) {
    const f = doc.extraction?.fields || {}, who = f.seller?.value || "", day = f.purchaseDate?.value || todayStr();
    const base = c || { type: "insurance", lang: S.lang, title: who || doc.name, provider: who, reference: f.orderNo?.value || "", status: "notified", docIds: [], timeline: [], itemIds: [] };
    const r = await save("claim", { ...base, docIds: [...new Set([...base.docIds, doc.id])], timeline: [...base.timeline, { date: day, time: "", text: (who ? who + ": " : "") + (doc.extraction?.summary || doc.name), docId: doc.id, confirmed: false }] });
    toast(t("cd.clSorted")); go("#/claim/" + r.record.id);
  }
  async function autoClaim(doc) { const no = ref(doc.extraction?.fields?.orderNo?.value), c = no.length > 3 && V().claim.filter((y) => ref(y.reference) === no); if (!c || c.length !== 1) return false; await addToClaim(c[0], doc); return true; }
  function claimFile(docId) { return shell("claims", `<h1>${t("cd.clWhich")}</h1><p class="lead">${t("hb.whichLead")}</p><div class="hbs">${V().claim.map((c) => `<button class="hbt has" data-act="cdClaim" data-c="${c.id}" data-id="${docId}">${icon("claim")}<b>${esc(c.title || c.provider || "—")}</b><small>${esc(c.reference)}</small></button>`).join("")}<button class="hbt" data-act="cdClaim" data-c="" data-id="${docId}">${icon("plus")}<b>${t("cd.clNew")}</b></button></div><p><button class="link" data-act="hbNot" data-id="${docId}">${t("cd.other")}</button></p>`); }
  // ---------- sections ----------
  const SEC = { belongings: ["box", "#/belongings"], home: ["home", "#/properties"], cards: ["card", "#/cards"], travelCards: ["plane", "#/travel"], travelIns: ["shield", "#/travel"], insurance: ["shield", "#/insurance"], claims: ["claim", "#/claims"], sort: ["camera", "#/documents"] };
  function sections() {
    const v = V(), by = M.sortDocs(v), n = (v.account || []).length + v.policy.filter((p) => M.HOME_POLICIES.includes(p.type)).length;
    const count = { belongings: v.item.length, home: n, cards: all().filter(isHome).length, travelCards: all().filter(isTravel).length, travelIns: travelPolicies().length, insurance: v.policy.filter((p) => p.type !== "travel" && !M.HOME_POLICIES.includes(p.type)).length, claims: v.claim.length, sort: by.sort.length };
    return `<section class="card"><h2>${t("cd.sections")}</h2><div class="hbs">${Object.entries(SEC).filter(([k]) => !["insurance", "sort"].includes(k) || count[k]).map(([k, [ic, href]]) => `<a class="hbt ${count[k] ? "has" : ""}" href="${k === "home" && v.property.length === 1 ? "#/property/" + v.property[0].id : href}">${icon(ic)}<b>${t("cd.sec." + k)}${count[k] ? ` (${count[k]})` : ""}</b><small>${t("cd.secLead." + k)}</small></a>`).join("")}</div></section>`;
  }
  // Documents, one group per section, "To sort" first.
  const groups = (row) => { const by = M.sortDocs(V()); return ["sort", ...Object.keys(SEC).filter((k) => k !== "sort")].filter((k) => by[k].length).map((k) => `<section class="card"><h2>${icon(SEC[k][0])} ${t("cd.sec." + k)} (${by[k].length})</h2><ul class="docs big">${by[k].sort((a, b) => b.created.localeCompare(a.created)).map(row).join("")}</ul></section>`).join(""); };

  const ACT = {
    cdClaim: async (el) => { busy(t("saving")); try { await addToClaim(byId("claim", el.dataset.c), byId("document", el.dataset.id)); x.next(); } finally { busy(false); } },
    cdTravelIns: async () => { S.polType = "travel"; const f = await pick({ accept: "application/pdf,image/*" }); if (f.length) return addFlow(f, "insurance_policy"); S.polType = ""; go("#/policy/new?type=travel"); },
    cdGuide: async (el) => { const f = await pick({}); if (!f.length) return; const up = await uploadAll(f, { kind: "card_benefits" }); const c = byId("card", el.dataset.id); if (up.length) await save("card", { ...c, docIds: [...new Set([...c.docIds, ...up.map((u) => u.doc.id)])] }); render(); },
    cdFiled: async (el) => { const c = byId("card", el.dataset.c), id = el.dataset.id; busy(t("saving")); try { const r = await save("card", { ...(c || { use: "household", docIds: [] }), docIds: [...new Set([...(c?.docIds || []), id])] }); toast(t("cd.saved")); go("#/card/" + r.record.id + (c ? "" : "?edit=1")); x.next(); } finally { busy(false); } },
  };
  const FORM = {
    cdCard: async (fd, f) => {
      const g = (k) => String(fd.get(k) || "").trim(), c = f.dataset.id ? byId("card", f.dataset.id) : null;
      if (g("last4") && !/^\d{4}$/.test(g("last4"))) { f.querySelector("[data-err]").textContent = t("cd.bad4"); f.querySelector("[name=last4]").focus(); return; }
      let url = g("url"); if (url && !/^https?:\/\//i.test(url)) url = "https://" + url; url = url.replace(/^http:/i, "https:");
      const r = await save("card", { ...(c || {}), name: g("name"), network: g("network"), last4: g("last4"), issuer: g("issuer"), use: g("use"), phone: g("phone"), url, benefits: g("benefits"), notes: g("notes") });
      toast(t("cd.saved")); go("#/card/" + r.record.id);
    },
  };
  return { household, travel, one, file, claimFile, autoClaim, sections, groups, ACT, FORM };
}
