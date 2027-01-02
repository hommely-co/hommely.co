// Cards (#/cards household, #/travel for trips) and the sorter that keeps every paper in its own section.
// Full card numbers, expiry dates and security codes are never asked for and never kept: only the last 4 digits.
import { T } from "./i18n.mjs";
import * as M from "./lib/model.mjs";
import { ISSUERS, issuerFor, inCanada } from "./lib/issuers.mjs";

const W = {
  en: {
    nav: { cards: "Household cards", travel: "Travel" }, safe: "Never add your full card number, expiry date or security code, or a photo of the card. Passport only needs the last 4 digits.",
    title: "Household cards", lead: "Your personal cards used for purchases for the home, and the protection each one may add.", tTitle: "Travel", tLead: "Your travel cards and travel insurance in one place, ready for a trip.", tCards: "Travel cards", tIns: "Travel insurance", addIns: "Add travel insurance", noIns: "No travel insurance saved yet.",
    add: "Add a card", addTravel: "Add a travel card", none: "No cards here yet.", name: "Name for this card", namePh: "e.g. Blue Visa", network: "Card type", last4: "Last 4 digits", issuer: "Bank or company", use: "Used for", uses: { household: "Household purchases", travel: "Travel", both: "Both" }, phone: "Customer service phone (optional)", url: "Website (optional)", filled: "Filled in for you from {x}'s Canadian website. If the back of your card shows another number, use that one.", fillHint: "For the big Canadian card companies, the phone and website fill in by themselves.", benefits: "Benefits you've confirmed", benefitsPh: "e.g. Extended warranty: 1 extra year. Trip cancellation. Baggage.", notes: "Notes",
    guide: "Add the benefit guide", guides: "Benefit guide and papers", bought: "Bought with this card", boughtNone: "Nothing yet. Purchases found in your email with these last 4 digits appear here.", check: "Benefits depend on your card's own guide. Passport never promises coverage.", claim: "Start a claim", bad4: "Enter just the last 4 digits.", saved: "Saved.", ending: "ending {x}", ended: "Ended {d}", until: "Until {d}",
    findClaims: "Find unfinished claims in my email", findClaimsSub: "Insurance, warranty and card claims still waiting for an answer.", cl_pending: "Pending", cl_closed: "Closed", noPending: "No pending claims saved.", openClaims: "Claims still pending: {n}. Tap to see them.", moveIt: "Move", wrongPlace: "Not the right kind of paper? Choose where it goes.", whereTitle: "Where does this go?", whereSure: "Your photo is saved. Passport isn't sure what it is, so tap the right place.", whereFailed: "Your photo is saved, but it couldn't be read this time. Read it again, or tap where it goes.", again: "Read it again", w: { item: "A belonging", bill: "A home bill", homeIns: "Home insurance", travelIns: "Travel insurance", carIns: "Car or other insurance", card: "A card guide", claim: "A claim", keep: "Just keep it in Documents" }, ws: { item: "Receipt, warranty, manual or photo", bill: "Mortgage, tax, water, gas, hydro, Wi-Fi", homeIns: "Home, tenant or condo policy", travelIns: "Policy for a trip", carIns: "Any other policy", card: "Benefits of a card", claim: "Letter or form about a claim", keep: "Decide later" }, clWhich: "Which claim is this for?", clNew: "Start a new claim", clSorted: "Added to your claim.", which: "Which card is this for?", whichLead: "Your file is stored safely. Choose the card it belongs to.", newCard: "A new card", other: "It's something else", sheet: "A card", sheetSub: "Household or travel. Last 4 digits only",
    sections: "Your sections", sec: { belongings: "Belongings", home: "Property documents", cards: "Household cards", travelCards: "Travel cards", travelIns: "Travel insurance", insurance: "Other insurance", claims: "Claims", sort: "To sort" }, secLead: { belongings: "Receipts, warranties, manuals and photos", home: "Home insurance, mortgage, tax, water, gas, hydro, Wi-Fi", cards: "Cards used for the home", travelCards: "Cards used for trips", travelIns: "Policies for trips", insurance: "Car and other policies", claims: "Warranty, insurance and card claims", sort: "Finish adding these" }, papers: "{n} papers",
  },
  es: {
    nav: { cards: "Tarjetas del hogar", travel: "Viajes" }, safe: "Nunca agregues el número completo, la fecha de vencimiento ni el código de seguridad, ni una foto de la tarjeta. Passport solo necesita los últimos 4 dígitos.",
    title: "Tarjetas del hogar", lead: "Tus tarjetas personales usadas para compras de la casa, y la protección que cada una puede dar.", tTitle: "Viajes", tLead: "Tus tarjetas y seguros de viaje en un solo lugar, listos para viajar.", tCards: "Tarjetas de viaje", tIns: "Seguro de viaje", addIns: "Agregar seguro de viaje", noIns: "Todavía no hay seguro de viaje.",
    add: "Agregar tarjeta", addTravel: "Agregar tarjeta de viaje", none: "Todavía no hay tarjetas aquí.", name: "Nombre para esta tarjeta", namePh: "ej. Visa azul", network: "Tipo de tarjeta", last4: "Últimos 4 dígitos", issuer: "Banco o empresa", use: "Se usa para", uses: { household: "Compras de la casa", travel: "Viajes", both: "Las dos cosas" }, phone: "Teléfono de servicio al cliente (opcional)", url: "Sitio web (opcional)", filled: "Lo llenamos por ti con los datos del sitio canadiense de {x}. Si tu tarjeta muestra otro número atrás, usa ese.", fillHint: "Con las principales tarjetas de Canadá, el teléfono y el sitio web se llenan solos.", benefits: "Beneficios que ya confirmaste", benefitsPh: "ej. Garantía extendida: 1 año más. Cancelación de viaje. Equipaje.", notes: "Notas",
    guide: "Agregar la guía de beneficios", guides: "Guía de beneficios y papeles", bought: "Comprado con esta tarjeta", boughtNone: "Todavía nada. Aquí aparecen las compras de tu correo con estos últimos 4 dígitos.", check: "Los beneficios dependen de la guía de tu tarjeta. Passport nunca promete cobertura.", claim: "Empezar un reclamo", bad4: "Escribe solo los últimos 4 dígitos.", saved: "Guardado.", ending: "terminada en {x}", ended: "Terminó el {d}", until: "Hasta el {d}",
    findClaims: "Buscar reclamos sin terminar en mi correo", findClaimsSub: "Reclamos de seguro, garantía y tarjeta que siguen sin respuesta.", cl_pending: "Pendientes", cl_closed: "Cerrados", noPending: "No hay reclamos pendientes guardados.", openClaims: "Reclamos pendientes: {n}. Toca para verlos.", moveIt: "Mover", wrongPlace: "¿No es ese tipo de papel? Elige dónde va.", whereTitle: "¿Dónde va esto?", whereSure: "Tu foto está guardada. Passport no está seguro de qué es, así que toca el lugar correcto.", whereFailed: "Tu foto está guardada, pero esta vez no se pudo leer. Léela otra vez o toca dónde va.", again: "Leer otra vez", w: { item: "Una pertenencia", bill: "Una cuenta de la casa", homeIns: "Seguro de la casa", travelIns: "Seguro de viaje", carIns: "Seguro de auto u otro", card: "Guía de una tarjeta", claim: "Un reclamo", keep: "Solo guardarlo en Documentos" }, ws: { item: "Recibo, garantía, manual o foto", bill: "Hipoteca, predial, agua, gas, luz, Wi-Fi", homeIns: "Póliza de casa, inquilino o condominio", travelIns: "Póliza para un viaje", carIns: "Cualquier otra póliza", card: "Beneficios de una tarjeta", claim: "Carta o formulario de un reclamo", keep: "Decidir después" }, clWhich: "¿De qué reclamo es?", clNew: "Empezar un reclamo nuevo", clSorted: "Agregado a tu reclamo.", which: "¿De qué tarjeta es?", whichLead: "Tu archivo está guardado de forma segura. Elige la tarjeta.", newCard: "Una tarjeta nueva", other: "Es otra cosa", sheet: "Una tarjeta", sheetSub: "Del hogar o de viaje. Solo los últimos 4 dígitos",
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
  const local = () => inCanada(V().profile.tz);
  // Fills the bank, phone and website of a known card company. Anything the person typed is left alone.
  function fill(f) {
    if (!local()) return; const el = (k) => f.querySelector(`[name=${k}]`), val = (k) => (el(k).dataset.auto ? "" : el(k).value);
    const hit = issuerFor({ issuer: val("issuer"), name: el("name").value, network: el("network").value });
    const put = (k, v) => { const e = el(k); if (e.value && !e.dataset.auto) return false; e.value = v; if (v) e.dataset.auto = "1"; else delete e.dataset.auto; return !!v; };
    put("issuer", hit && !val("issuer") ? hit.name : ""); const did = [put("phone", hit?.phone || ""), put("url", hit?.url || "")].some(Boolean);
    f.querySelector("[data-fill]").textContent = hit && did ? t("cd.filled", { x: hit.name }) : t("cd.fillHint");
  }
  const form = (c, use) => `<form data-form="cdCard" data-id="${c?.id || ""}" class="card stack" novalidate>${safe()}
    ${inp("name", t("cd.name"), c?.name || "", "text", `placeholder="${esc(t("cd.namePh"))}" autocomplete="off" data-act-change="cdFill"`)}
    <div class="two"><label class="fld"><span>${t("cd.network")}</span>${sel("network", M.CARD_NETWORKS.map((n) => [n, n === "Other" && S.lang === "es" ? "Otra" : n]), c?.network || "Visa", 'data-act-change="cdFill"')}</label>${inp("last4", t("cd.last4"), c?.last4 || "", "text", 'inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="off"')}</div>
    <div class="two">${inp("issuer", t("cd.issuer"), c?.issuer || "", "text", 'list="cd-issuers" data-act-change="cdFill" autocomplete="off"')}<datalist id="cd-issuers">${ISSUERS.map((i) => `<option value="${esc(i.name)}">`).join("")}</datalist><label class="fld"><span>${t("cd.use")}</span>${sel("use", M.CARD_USES.map((u) => [u, t("cd.uses." + u)]), c?.use || use || "household")}</label></div>
    <div class="two">${inp("phone", t("cd.phone"), c?.phone || "", "tel")}${inp("url", t("cd.url"), c?.url || "", "url", 'placeholder="https://"')}</div><p class="hint" data-fill aria-live="polite">${local() ? t("cd.fillHint") : ""}</p>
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
  // Takes a paper out of wherever it was filed, so it ends up in one place. Policies and claims keep their own papers.
  async function unfile(id) {
    for (const i of V().item) if (i.docIds.includes(id) || i.photos.includes(id)) await save("item", { ...i, docIds: i.docIds.filter((y) => y !== id), photos: i.photos.filter((y) => y !== id) });
    for (const a of V().account || []) if (a.docIds.includes(id) || a.bills.some((b) => b.docId === id)) await save("account", { ...a, docIds: a.docIds.filter((y) => y !== id), bills: a.bills.filter((b) => b.docId !== id) });
    for (const c of all()) if (c.docIds.includes(id)) await save("card", { ...c, docIds: c.docIds.filter((y) => y !== id) });
    const d = byId("document", id); if (d?.itemIds.length) await save("document", { ...d, itemIds: [] });
  }
  const PLACES = { item: "box", bill: "hb_hydro", homeIns: "home", travelIns: "plane", carIns: "shield", card: "card", claim: "claim", keep: "doc" };
  function where(docId) {
    const doc = byId("document", docId); if (!doc) { go("#/documents"); return ""; }
    const bad = doc.extraction?.status !== "done", pic = doc.mime.startsWith("image/") && doc.mime !== "image/heic";
    return shell("documents", `<h1>${t("cd.whereTitle")}</h1><p class="banner good">${icon("check")}<span>${t(bad ? "cd.whereFailed" : "cd.whereSure")}</span></p>${bad && doc.extraction?.message ? `<p class="hint">${esc(doc.extraction.message)}</p>` : ""}${pic ? `<img data-doc="${docId}" alt="" class="rvimg">` : `<p>${esc(doc.name)}</p>`}${doc.extraction?.summary ? `<p>${esc(doc.extraction.summary)}</p>` : ""}${bad ? `<p><button class="btn pri" data-act="reread" data-id="${docId}">${t("cd.again")}</button></p>` : ""}
    <div class="hbs">${Object.entries(PLACES).map(([k, ic]) => `<button class="hbt" data-act="cdPlace" data-k="${k}" data-id="${docId}">${icon(ic)}<b>${t("cd.w." + k)}</b><small>${t("cd.ws." + k)}</small></button>`).join("")}</div>`);
  }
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
    cdPlace: async (el) => {
      const id = el.dataset.id, doc = byId("document", id), k = el.dataset.k, pol = { homeIns: "home", travelIns: "travel", carIns: doc.extraction?.fields?.policyType?.value === "vehicle" ? "vehicle" : "other" }[k];
      if (k !== "keep") { busy(t("saving")); try { await unfile(id); } finally { busy(false); } }
      if (pol) { S.polType = pol; return startReview(doc, true, "insurance_policy"); }
      if (k === "bill") return go("#/homefile/" + id); if (k === "card") return go("#/cardfile/" + id); if (k === "claim") return go("#/claimfile/" + id);
      if (k === "keep") { toast(t("cd.saved")); go("#/documents"); return x.next(); }
      return startReview(doc, true, ["receipt", "invoice", "warranty", "manual", "installation", "estimate", "product_photo"].includes(doc.extraction?.docKind) ? doc.extraction.docKind : "receipt");
    },
    cdClaim: async (el) => { busy(t("saving")); try { await addToClaim(byId("claim", el.dataset.c), byId("document", el.dataset.id)); x.next(); } finally { busy(false); } },
    cdTravelIns: async () => { S.polType = "travel"; const f = await pick({ accept: "application/pdf,image/*" }); if (f.length) return addFlow(f, "insurance_policy"); S.polType = ""; go("#/policy/new?type=travel"); },
    cdGuide: async (el) => { const f = await pick({}); if (!f.length) return; const up = await uploadAll(f, { kind: "card_benefits" }); const mine = []; for (const u of up) { const d = u.existing ? u.doc : await x.readDoc(u.doc), k = d.extraction?.status === "done" ? d.extraction.docKind : ""; if (k && !["card_benefits", "other", "correspondence"].includes(k)) { toast(t("hb.looks", { x: t("dk." + k) })); startReview(d); } else mine.push(d.id); }
      const c = byId("card", el.dataset.id); if (mine.length) { await save("card", { ...c, docIds: [...new Set([...c.docIds, ...mine])] }); if (mine.length === up.length) render(); } },
    cdFiled: async (el) => { const c = byId("card", el.dataset.c), id = el.dataset.id; busy(t("saving")); try { const r = await save("card", { ...(c || { use: "household", docIds: [] }), docIds: [...new Set([...(c?.docIds || []), id])] }); toast(t("cd.saved")); go("#/card/" + r.record.id + (c ? "" : "?edit=1")); x.next(); } finally { busy(false); } },
  };
  const CHANGE = { cdFill: (el) => { delete el.dataset.auto; fill(el.form); } };
  const FORM = {
    cdCard: async (fd, f) => {
      fill(f); fd = new FormData(f);
      const g = (k) => String(fd.get(k) || "").trim(), c = f.dataset.id ? byId("card", f.dataset.id) : null;
      if (g("last4") && !/^\d{4}$/.test(g("last4"))) { f.querySelector("[data-err]").textContent = t("cd.bad4"); f.querySelector("[name=last4]").focus(); return; }
      let url = g("url"); if (url && !/^https?:\/\//i.test(url)) url = "https://" + url; url = url.replace(/^http:/i, "https:");
      const r = await save("card", { ...(c || {}), name: g("name"), network: g("network"), last4: g("last4"), issuer: g("issuer"), use: g("use"), phone: g("phone"), url, benefits: g("benefits"), notes: g("notes") });
      toast(t("cd.saved")); go("#/card/" + r.record.id);
    },
  };
  return { unfile, household, travel, one, file, claimFile, autoClaim, where, sections, groups, ACT, FORM, CHANGE };
}
