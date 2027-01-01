// Claim preparation: turns a claim record plus the person's own records into a package they review and export.
// Every fact comes from the claim (typed and confirmed by the person) or from a saved record, and names where it came from.
// Nothing is sent anywhere. The export never replaces an insurer's own forms or a sworn proof of loss.
import { statusOn } from "./model.mjs";

export const WORDS = {
  en: {
    title: "Claim preparation summary", prepared: "Prepared with Home Passport by Hommely on", notice: "Prepared by the account holder from their own records. This is not an insurer or manufacturer form and does not replace any official claim form or sworn proof of loss. Estimates are labelled as estimates.",
    type: { warranty: "Warranty or retailer claim", insurance: "Home or property insurance claim" }, draft: "Draft request", timeline: "Incident timeline", items: "Affected items", amounts: "Itemized amounts", attachments: "Attachment index", missing: "Still missing", protection: "Protection and insurance on record", reqs: "Provider requirements", follow: "Follow-up tasks", deadlines: "Deadlines",
    kind: { receipt: "Receipt", invoice: "Invoice", quote: "Quote", estimate: "ESTIMATE" }, total: "Total", noTotal: "Amounts are in more than one currency; each currency is totalled separately.",
    on: { active: "in effect on the incident date per the saved dates", ended: "ended before the incident date per the saved dates", not_started: "had not started on the incident date per the saved dates", unknown: "dates need confirmation", unconfirmed: "terms need confirmation" },
    src: "Source", user: "entered by account holder", ref: "Claim reference", status: "Status", incident: "Incident date", discovered: "Discovered", where: "Where",
    m: { incidentDate: "The date it happened", what: "A description of what happened", items: "The affected items or property", photos: "Photos of the damage or problem", receipt: "Proof of purchase for", protection: "The warranty or policy document", policyNo: "The policy number", serial: "The serial number of", amounts: "Repair estimates, quotes or replacement prices", reqs: "The provider's own list of requirements (ask them, or add it from their official site)" },
    letter: (c) => c.type === "insurance"
      ? `Dear ${c.provider || "claims team"},\n\nI am writing to notify you of a loss at ${c.where || "my property"}${c.policyNo ? ` under policy ${c.policyNo}` : ""}. It happened on ${c.incidentDate || "[date to confirm]"}${c.discoveredDate && c.discoveredDate !== c.incidentDate ? ` and I discovered it on ${c.discoveredDate}` : ""}.\n\nWhat happened, in my own words:\n${c.what || "[description to add]"}\n\nThe affected items are listed in the attached summary, with purchase records where I have them. Amounts marked ESTIMATE are estimates, not invoices. I am continuing to collect documents and will send anything else you need.\n\nPlease confirm the claim number and tell me what else you need from me, including any forms I must complete.\n\n${c.claimant || "[your name]"}${c.contactLine ? "\n" + c.contactLine : ""}`
      : `Dear ${c.provider || "customer support team"},\n\nI would like to request service under the warranty or protection for the item${c.n > 1 ? "s" : ""} listed below.\n\n${c.itemLines}\n\nThe problem started on ${c.incidentDate || "[date to confirm]"}. What happened, in my own words:\n${c.what || "[description to add]"}\n\nProof of purchase and other records are attached as listed in the summary. Please tell me the next steps and anything else you need.\n\n${c.claimant || "[your name]"}${c.contactLine ? "\n" + c.contactLine : ""}`,
  },
  es: {
    title: "Resumen para preparar el reclamo", prepared: "Preparado con Home Passport de Hommely el", notice: "Preparado por el titular de la cuenta con sus propios registros. No es un formulario de la aseguradora ni del fabricante y no reemplaza ningún formulario oficial de reclamo ni una declaración jurada de pérdida. Las estimaciones están marcadas como tales.",
    type: { warranty: "Reclamo de garantía o a la tienda", insurance: "Reclamo al seguro del hogar o la propiedad" }, draft: "Borrador de la solicitud", timeline: "Cronología del incidente", items: "Artículos afectados", amounts: "Montos detallados", attachments: "Índice de adjuntos", missing: "Falta todavía", protection: "Protección y seguros registrados", reqs: "Requisitos del proveedor", follow: "Tareas de seguimiento", deadlines: "Plazos",
    kind: { receipt: "Recibo", invoice: "Factura", quote: "Cotización", estimate: "ESTIMACIÓN" }, total: "Total", noTotal: "Hay montos en más de una moneda; cada moneda se suma por separado.",
    on: { active: "vigente en la fecha del incidente según las fechas guardadas", ended: "terminó antes de la fecha del incidente según las fechas guardadas", not_started: "no había empezado en la fecha del incidente según las fechas guardadas", unknown: "hay que confirmar las fechas", unconfirmed: "hay que confirmar las condiciones" },
    src: "Fuente", user: "escrito por el titular", ref: "Número de reclamo", status: "Estado", incident: "Fecha del incidente", discovered: "Descubierto", where: "Dónde",
    m: { incidentDate: "La fecha en que ocurrió", what: "Una descripción de lo que pasó", items: "Los artículos o la propiedad afectados", photos: "Fotos del daño o del problema", receipt: "Comprobante de compra de", protection: "El documento de la garantía o la póliza", policyNo: "El número de póliza", serial: "El número de serie de", amounts: "Presupuestos de reparación, cotizaciones o precios de reemplazo", reqs: "La lista de requisitos del proveedor (pídela o agrégala desde su sitio oficial)" },
    letter: (c) => c.type === "insurance"
      ? `Estimado equipo de ${c.provider || "reclamos"}:\n\nLes escribo para notificar una pérdida en ${c.where || "mi propiedad"}${c.policyNo ? ` bajo la póliza ${c.policyNo}` : ""}. Ocurrió el ${c.incidentDate || "[fecha por confirmar]"}${c.discoveredDate && c.discoveredDate !== c.incidentDate ? ` y lo descubrí el ${c.discoveredDate}` : ""}.\n\nLo que pasó, en mis palabras:\n${c.what || "[descripción por agregar]"}\n\nLos artículos afectados están en el resumen adjunto, con comprobantes de compra cuando los tengo. Los montos marcados como ESTIMACIÓN son estimaciones, no facturas. Sigo reuniendo documentos y enviaré lo que necesiten.\n\nPor favor confirmen el número de reclamo y qué más necesitan de mí, incluidos los formularios que deba completar.\n\n${c.claimant || "[tu nombre]"}${c.contactLine ? "\n" + c.contactLine : ""}`
      : `Estimado equipo de ${c.provider || "atención al cliente"}:\n\nQuisiera solicitar servicio bajo la garantía o protección de ${c.n > 1 ? "los artículos" : "el artículo"} que indico abajo.\n\n${c.itemLines}\n\nEl problema empezó el ${c.incidentDate || "[fecha por confirmar]"}. Lo que pasó, en mis palabras:\n${c.what || "[descripción por agregar]"}\n\nAdjunto el comprobante de compra y otros registros, como se indica en el resumen. Por favor díganme los siguientes pasos y qué más necesitan.\n\n${c.claimant || "[tu nombre]"}${c.contactLine ? "\n" + c.contactLine : ""}`,
  },
};

const safeName = (s) => String(s || "file").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "file";
const extOf = (mime) => ({ "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic" })[mime] || "bin";
export const fmtMoney = (m, lang = "en") => {
  if (!m) return "";
  try { if (m.cur !== "OTHER") return new Intl.NumberFormat(lang === "es" ? "es" : "en-CA", { style: "currency", currency: m.cur, currencyDisplay: "code" }).format(m.amount).replace(/\u00a0/g, " "); } catch {}
  return m.amount.toFixed(2) + (m.cur === "OTHER" ? "" : " " + m.cur);
};

// Builds the package. vault: the person's records. Returns plain data for the screen, the PDF and the ZIP.
export function buildPackage(vault, claim, now = new Date()) {
  const L = WORDS[claim.lang] || WORDS.en, lang = claim.lang || "en";
  const items = claim.itemIds.map((id) => vault.item.find((i) => i.id === id)).filter(Boolean);
  const docsById = new Map(vault.document.map((d) => [d.id, d]));
  const policy = vault.policy.find((p) => p.id === claim.policyId) || null;
  const protection = vault.protection.find((p) => p.id === claim.protectionId) || null;
  const day = claim.incidentDate || now.toISOString().slice(0, 10);

  // Attachments: claim documents, then each item's documents and photos, then the protection's documents. Each file once.
  const order = [], why = new Map();
  const add = (id, reason) => { if (!docsById.has(id)) return; if (!why.has(id)) { order.push(id); why.set(id, []); } if (!why.get(id).includes(reason)) why.get(id).push(reason); };
  for (const id of claim.docIds) add(id, "claim");
  for (const it of items) { for (const id of it.docIds) add(id, it.name || "item"); for (const id of it.photos) add(id, it.name || "item"); }
  for (const a of claim.amounts) if (a.docId) add(a.docId, a.label);
  for (const t of claim.timeline) if (t.docId) add(t.docId, "timeline");
  if (protection) for (const id of protection.docIds) add(id, protection.provider || "protection");
  if (policy) { for (const id of policy.docIds) add(id, policy.insurer || "policy"); for (const v of policy.versions) if (v.docId) add(v.docId, policy.insurer || "policy"); }
  const attachments = order.map((id, i) => {
    const d = docsById.get(id), n = String(i + 1).padStart(2, "0");
    return { n: i + 1, docId: id, name: d.name, kind: d.kind, mime: d.mime, size: d.size || 0, file: `attachments/${n}-${safeName(d.name.replace(/\.[a-z0-9]{2,4}$/i, ""))}.${extOf(d.mime)}`, for: why.get(id) };
  });
  const attachNo = (id) => attachments.find((a) => a.docId === id)?.n || 0;

  // Timeline: the person's own entries, in date order, with the incident and discovery dates they gave.
  const tl = [...claim.timeline];
  if (claim.incidentDate && !tl.some((t) => t.date === claim.incidentDate)) tl.push({ date: claim.incidentDate, text: claim.what ? claim.what.split("\n")[0].slice(0, 200) : L.incident, docId: "", confirmed: true, auto: true });
  if (claim.discoveredDate && claim.discoveredDate !== claim.incidentDate && !tl.some((t) => t.date === claim.discoveredDate)) tl.push({ date: claim.discoveredDate, text: L.discovered, docId: "", confirmed: true, auto: true });
  if (claim.notifiedDate) tl.push({ date: claim.notifiedDate, text: lang === "es" ? "Proveedor notificado" : "Provider notified", docId: "", confirmed: true, auto: true });
  const timeline = tl.filter((t) => t.confirmed !== false).sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999") || (a.time || "").localeCompare(b.time || "")).map((t) => ({ date: t.date, time: t.time || "", text: t.text, attachment: t.docId ? attachNo(t.docId) : 0 }));

  // Amounts: never converted between currencies. Estimates are labelled.
  const amounts = claim.amounts.map((a) => ({ label: a.label, money: a.money, kind: a.kind, kindLabel: L.kind[a.kind], estimate: a.kind === "estimate", attachment: a.docId ? attachNo(a.docId) : 0 }));
  const totals = {};
  for (const a of amounts) { const t = (totals[a.money.cur] ||= { cur: a.money.cur, documented: 0, estimated: 0 }); t[a.estimate ? "estimated" : "documented"] += a.money.amount; }
  for (const t of Object.values(totals)) { t.documented = Math.round(t.documented * 100) / 100; t.estimated = Math.round(t.estimated * 100) / 100; }

  // Items, with the provenance of each fact shown.
  const src = (it, k) => { const p = it.prov?.[k]; if (!p) return L.user; if (p.o === "unverified") return lang === "es" ? "sin verificar" : "unverified"; if (p.doc && attachNo(p.doc)) return `${L.src}: #${attachNo(p.doc)}${p.page ? " p." + p.page : ""}`; return p.o === "email" ? "email" : L.user; };
  const itemRows = items.map((it) => ({
    id: it.id, name: it.name, facts: [["brand", it.brand], ["model", it.model], ["serial", it.serial], ["seller", it.seller], ["purchaseDate", it.purchaseDate], ["price", it.price ? fmtMoney(it.price, lang) : ""], ["orderNo", it.orderNo]].filter(([, v]) => v).map(([k, v]) => ({ k, v, src: src(it, k === "price" ? "price" : k) })),
  }));

  // Protection on record, judged against the incident date (not today).
  const protections = [];
  if (protection) protections.push({ label: `${protection.provider || ""} (${protection.kind})`.trim(), dates: [protection.start, protection.end].filter(Boolean).join(" – "), on: L.on[statusOn(protection, day)] });
  if (policy) protections.push({ label: `${policy.insurer || ""} ${policy.policyNo || ""}`.trim(), dates: [policy.effective, policy.expiry].filter(Boolean).join(" – "), on: L.on[statusOn({ start: policy.effective, end: policy.expiry, status: "confirmed" }, day)] });

  // What's missing, so the person knows what to gather. Nothing is invented to fill a gap.
  const missingList = [];
  if (!claim.incidentDate) missingList.push(L.m.incidentDate);
  if (!claim.what) missingList.push(L.m.what);
  if (!items.length && !claim.propertyId) missingList.push(L.m.items);
  const hasPhoto = attachments.some((a) => a.kind === "damage_photo") || claim.docIds.some((id) => (docsById.get(id)?.mime || "").startsWith("image/"));
  if (!hasPhoto) missingList.push(L.m.photos);
  for (const it of items) if (!it.docIds.some((id) => ["receipt", "invoice"].includes(docsById.get(id)?.kind))) missingList.push(`${L.m.receipt} ${it.name || "item"}`);
  if (claim.type === "warranty") { if (!protection || !protection.docIds.length) missingList.push(L.m.protection); for (const it of items) if (!it.serial) missingList.push(`${L.m.serial} ${it.name || "item"}`); }
  if (claim.type === "insurance") { if (!policy) missingList.push(L.m.protection); else if (!policy.policyNo) missingList.push(L.m.policyNo); }
  if (!amounts.length && claim.type === "insurance") missingList.push(L.m.amounts);
  if (!claim.requirements.length) missingList.push(L.m.reqs);
  for (const r of claim.requirements) if (!r.done) missingList.push(r.text);

  const itemLines = items.map((it) => "- " + [it.name, it.brand && it.model ? `${it.brand} ${it.model}` : it.brand || it.model, it.serial ? (lang === "es" ? "serie " : "serial ") + it.serial : "", it.purchaseDate ? (lang === "es" ? "comprado el " : "bought ") + it.purchaseDate : "", it.seller ? (lang === "es" ? "en " : "from ") + it.seller : ""].filter(Boolean).join(", ")).join("\n");
  const letter = L.letter({ ...claim, provider: claim.provider || policy?.insurer || protection?.provider || "", policyNo: policy?.policyNo || "", itemLines, n: items.length });

  return {
    lang, L, claim: { title: claim.title, type: claim.type, typeLabel: L.type[claim.type], reference: claim.reference, status: claim.status, incidentDate: claim.incidentDate, discoveredDate: claim.discoveredDate, where: claim.where, provider: claim.provider || policy?.insurer || protection?.provider || "" },
    letter, timeline, items: itemRows, amounts, totals: Object.values(totals), multiCurrency: Object.keys(totals).length > 1, attachments, missing: [...new Set(missingList)], protections,
    requirements: claim.requirements, deadlines: claim.deadlines, followUps: claim.followUps, preparedAt: now.toISOString().slice(0, 10),
  };
}

// The plain-text copy that goes in the ZIP next to the PDF.
export function packageText(p) {
  const L = p.L, out = [];
  out.push(L.title.toUpperCase(), p.claim.title || p.claim.typeLabel, `${L.prepared} ${p.preparedAt}`, "", L.notice, "");
  if (p.claim.reference) out.push(`${L.ref}: ${p.claim.reference}`);
  out.push(`${L.incident}: ${p.claim.incidentDate || "—"}`, "");
  out.push("== " + L.draft, p.letter, "");
  out.push("== " + L.timeline, ...p.timeline.map((t) => `${t.date || "—"}${t.time ? " " + t.time : ""}  ${t.text}${t.attachment ? `  [#${t.attachment}]` : ""}`), "");
  out.push("== " + L.items, ...p.items.flatMap((i) => [i.name, ...i.facts.map((f) => `   ${f.k}: ${f.v}  (${f.src})`)]), "");
  out.push("== " + L.amounts, ...p.amounts.map((a) => `${a.kindLabel}: ${a.label}  ${fmtMoney(a.money, p.lang)}${a.attachment ? `  [#${a.attachment}]` : ""}`));
  for (const t of p.totals) out.push(`${L.total} ${t.cur}: ${fmtMoney({ amount: t.documented, cur: t.cur }, p.lang)}${t.estimated ? ` + ${L.kind.estimate} ${fmtMoney({ amount: t.estimated, cur: t.cur }, p.lang)}` : ""}`);
  if (p.multiCurrency) out.push(L.noTotal);
  out.push("", "== " + L.protection, ...p.protections.map((x) => `${x.label} ${x.dates}: ${x.on}`), "");
  out.push("== " + L.attachments, ...p.attachments.map((a) => `#${a.n}  ${a.file}  ${a.name}`), "");
  out.push("== " + L.missing, ...p.missing.map((m) => "[ ] " + m), "");
  if (p.deadlines.length) out.push("== " + L.deadlines, ...p.deadlines.map((d) => `${d.date}  ${d.label}  (${d.source || "—"}; ${d.confirmedBy})`), "");
  if (p.followUps.length) out.push("== " + L.follow, ...p.followUps.map((f) => `[${f.done ? "x" : " "}] ${f.text}${f.due ? " · " + f.due : ""}`));
  return out.join("\n");
}
