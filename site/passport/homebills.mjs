// Home bills and documents (#/home/<property>/<kind>): mortgage, property tax, water, gas, hydro, Wi-Fi and condo fees
// for each property, with the company's details, papers, and monthly amounts to compare. Insurance links to the policies.
// A photographed paper is filed first; the amount read from it is only a suggestion until the person saves it.
import { T } from "./i18n.mjs";
import * as M from "./lib/model.mjs";

const W = {
  en: {
    title: "Home bills and documents", lead: "Keep each bill, contract and account number with the home it belongs to.", insurance: "Insurance", add: "Add", papers: "{n} papers",
    kind: { mortgage: "Mortgage", tax: "Property tax", water: "Water", gas: "Gas", hydro: "Hydro (electricity)", wifi: "Wi-Fi and internet", condo: "Condo fees" },
    photo: "Photograph a bill", upload: "Add a file", hand: "Type an amount", company: "Company and account", provider: "Company", accountNo: "Account number", phone: "Phone", url: "Website", notes: "Notes",
    month: "Month", amount: "Amount", usage: "Amount used (optional)", unit: "Unit", saveBill: "Save this amount", saved: "Saved.", filed: "Your paper is saved here.", check: "Check the amount we read, then save it.", noAmount: "We couldn't read an amount. Type it to compare your months.",
    history: "Month by month", none: "No amounts yet. Add a bill to start comparing.", docs: "Papers", more: "{x} more than the month before", less: "{x} less than the month before", same: "Same as the month before", year: "Same month last year: {x}",
    total: "Monthly costs", totalLead: "Amounts you saved, added up by month. Insurance premiums aren't included.", otherCur: "Amounts in other currencies aren't added here.", removeBill: "Remove this amount? The paper stays.", replace: "{m} already has {x}. Replace it?", replaceBtn: "Replace", addTo: "Add both",
    which: "Which home bill is this?", whichLead: "Your file is stored safely. Choose where it belongs.", notBill: "It's something else", sorted: "Filed for you under {x}.", fixed: "This is {x}, so it was moved there for you.", looks: "This looks like: {x}. Passport put it in the right section.", move: "Wrong place? Move it", noHome: "Add a property first, then you can file this paper.", sheet: "Home bill or document", sheetSub: "Insurance, water, gas, hydro, Wi-Fi, mortgage",
  },
  es: {
    title: "Cuentas y documentos de la casa", lead: "Guarda cada cuenta, contrato y número de cliente con la casa a la que pertenece.", insurance: "Seguro", add: "Agregar", papers: "{n} papeles",
    kind: { mortgage: "Hipoteca", tax: "Impuesto predial", water: "Agua", gas: "Gas", hydro: "Luz (electricidad)", wifi: "Wi-Fi e internet", condo: "Administración" },
    photo: "Tomar foto de la cuenta", upload: "Agregar un archivo", hand: "Escribir un monto", company: "Empresa y cuenta", provider: "Empresa", accountNo: "Número de cuenta", phone: "Teléfono", url: "Sitio web", notes: "Notas",
    month: "Mes", amount: "Monto", usage: "Consumo (opcional)", unit: "Unidad", saveBill: "Guardar este monto", saved: "Guardado.", filed: "Tu papel quedó guardado aquí.", check: "Revisa el monto que leímos y guárdalo.", noAmount: "No pudimos leer el monto. Escríbelo para comparar tus meses.",
    history: "Mes a mes", none: "Todavía no hay montos. Agrega una cuenta para empezar a comparar.", docs: "Papeles", more: "{x} más que el mes anterior", less: "{x} menos que el mes anterior", same: "Igual que el mes anterior", year: "Mismo mes del año pasado: {x}",
    total: "Gastos del mes", totalLead: "Los montos que guardaste, sumados por mes. No incluye las primas del seguro.", otherCur: "Los montos en otras monedas no se suman aquí.", removeBill: "¿Quitar este monto? El papel se conserva.", replace: "{m} ya tiene {x}. ¿Reemplazarlo?", replaceBtn: "Reemplazar", addTo: "Sumar los dos",
    which: "¿De qué cuenta de la casa es?", whichLead: "Tu archivo está guardado de forma segura. Elige dónde va.", notBill: "Es otra cosa", sorted: "Lo guardé en {x}.", fixed: "Esto es {x}, así que lo pasé allí.", looks: "Parece: {x}. Passport lo puso en la sección correcta.", move: "¿No va aquí? Muévelo", noHome: "Primero agrega una propiedad y luego podrás archivar este papel.", sheet: "Cuenta o documento de la casa", sheetSub: "Seguro, agua, gas, luz, Wi-Fi, hipoteca",
  },
};
T.en.hb = W.en; T.es.hb = W.es;
export const HB_ICONS = {
  mortgage: '<path d="M4 10l8-6 8 6"/><path d="M5 10v9h14v-9"/><path d="M9 15l6-4M9.5 11.5h.01M14.5 15.5h.01"/>', tax: '<path d="M4 9l8-5 8 5z"/><path d="M6 10v7M10 10v7M14 10v7M18 10v7M4 20h16"/>', water: '<path d="M12 3c4 5 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2-6 6-11z"/>', gas: '<path d="M12 3c1 4 5 5.500 5 11a5 5 0 0 1-10 0c0-2 1-3.500 2-4.500 0 2 1 2.500 1.500 2.500C12 9 10.500 6.500 12 3z"/>', hydro: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', wifi: '<path d="M3 9a14 14 0 0 1 18 0M6 12.500a9 9 0 0 1 12 0M9 16a4.500 4.500 0 0 1 6 0M12 19.500h.01"/>', condo: '<path d="M6 21V3h12v18M4 21h16"/><path d="M10 7h.01M14 7h.01M10 11h.01M14 11h.01M10 15h.01M14 15h.01"/>',
};
const UNIT = { water: "m³", gas: "m³", hydro: "kWh", wifi: "GB" };
const isDoc = (k) => M.HOME_DOCS.includes(k);

export function homeBills(x) {
  const { S, t, esc, icon, shell, head, sel, inp, curOpts, defaultCur, save, toast, busy, render, pick, go, ask, uploadAll, readDoc, docList, byId, money, todayStr, startReview } = x;
  const V = () => S.vault, all = () => V().account || [];
  const of = (pid, kind) => all().find((a) => a.propertyId === pid && a.kind === kind);
  const fmtMonth = (m) => { try { return new Intl.DateTimeFormat(S.lang === "es" ? "es" : "en-CA", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(m + "-01T00:00:00Z")); } catch { return m; } };
  const change = (c) => { if (!c?.prev) return ""; const d = c.last.amount - c.prev.amount; if (Math.abs(d) < 0.005) return `<small class="muted">${t("hb.same")}</small>`; const v = money({ amount: Math.abs(d), cur: c.cur }); return `<small class="${d > 0 ? "up" : "down"}">${d > 0 ? "▲" : "▼"} ${t(d > 0 ? "hb.more" : "hb.less", { x: v })}</small>`; };
  const bars = (rows, cur, actions) => { const max = Math.max(...rows.map((r) => r.amount), 1); return `<ul class="bars">${rows.map((r) => `<li><span class="bm">${esc(fmtMonth(r.month))}</span><span class="bt" aria-hidden="true"><i style="width:${Math.max(2, Math.round((r.amount / max) * 100))}%"></i></span><b>${esc(money({ amount: r.amount, cur }))}</b>${actions ? actions(r) : ""}</li>`).join("")}</ul>`; };

  function tiles(pid, pols = []) {
    const ins = `<a href="${pols.length ? (pols.length === 1 ? "#/policy/" + pols[0].id : "#/insurance") : "#"}" ${pols.length ? "" : `data-act="hbInsurance" data-p="${pid}"`} class="hbt ${pols.length ? "has" : ""}">${icon("shield")}<b>${t("hb.insurance")}</b><small>${pols.length ? esc(pols.map((p) => p.insurer || "—").join(", ")) : "+ " + t("hb.add")}</small></a>`;
    return `<div class="hbs">${ins}${M.HOME_KINDS.map((k) => { const a = of(pid, k), c = a && M.billCompare(a); return `<a class="hbt ${a ? "has" : ""}" href="#/home/${pid}/${k}">${icon("hb_" + k)}<b>${t("hb.kind." + k)}</b><small>${c ? esc(money({ amount: c.last.amount, cur: c.cur })) + " · " + esc(fmtMonth(c.last.month)) : a ? esc(a.provider || t("hb.papers", { n: a.docIds.length })) : "+ " + t("hb.add")}</small>${change(c)}</a>`; }).join("")}</div>`;
  }
  function section(pid, pols) {
    const sum = M.homeTotals(all().filter((a) => a.propertyId === pid));
    return `<section class="card" id="home-bills"><h2>${t("hb.title")}</h2><p class="muted">${t("hb.lead")}</p>${tiles(pid, pols)}</section>
    ${sum.rows.length ? `<section class="card"><h2>${t("hb.total")}</h2><p class="muted">${t("hb.totalLead")}${sum.mixed ? " " + t("hb.otherCur") : ""}</p>${bars(sum.rows.slice(0, 12), sum.cur)}</section>` : ""}`;
  }
  function billForm(pid, kind, a) {
    const d = S.hb?.pid === pid && S.hb?.kind === kind ? S.hb : {}, cur = d.cur || a?.bills.at(-1)?.amount.cur || defaultCur();
    return `<form data-form="hbBill" data-p="${pid}" data-k="${kind}" data-doc="${esc(d.docId || "")}" class="stack">
      <div class="two">${inp("month", t("hb.month"), d.month || todayStr().slice(0, 7), "month", "required")}<div class="two">${inp("amount", t("hb.amount"), d.amount ?? "", "number", 'step="0.01" min="0" inputmode="decimal" required')}<label class="fld"><span>${t("f.currency")}</span>${sel("cur", curOpts(), cur)}</label></div></div>
      ${UNIT[kind] ? `<div class="two">${inp("usage", t("hb.usage"), "", "number", 'step="any" min="0" inputmode="decimal"')}${inp("unit", t("hb.unit"), a?.bills.findLast?.((b) => b.unit)?.unit || UNIT[kind])}</div>` : ""}
      <button class="btn pri">${t("hb.saveBill")}</button></form>`;
  }
  function view(pid, kind) {
    const p = byId("property", pid); if (!p || !M.HOME_KINDS.includes(kind)) { go("#/properties"); return ""; }
    const a = of(pid, kind), c = a && M.billCompare(a), d = S.hb?.pid === pid && S.hb?.kind === kind ? S.hb : null;
    const note = d?.docId ? `<p class="banner good">${icon("check")}<span><b>${d.fixed ? t("hb.fixed", { x: esc(t("hb.kind." + kind) + " · " + p.name) }) : d.auto ? t("hb.sorted", { x: esc(t("hb.kind." + kind) + " · " + p.name) }) : t("hb.filed")}</b> ${d.amount != null ? t("hb.check") : t("hb.noAmount")} <a href="#/where/${d.docId}">${t("hb.move")}</a></span></p>` : "";
    const last = c?.yearAgo ? `<small class="muted">${t("hb.year", { x: esc(money({ amount: c.yearAgo.amount, cur: c.cur })) })}</small>` : "";
    return shell("properties", `<a class="crumb" href="#/property/${pid}">← ${esc(p.name)}</a>${head(t("hb.kind." + kind), esc([a?.provider, a?.accountNo && "# " + a.accountNo].filter(Boolean).join(" · ")))}
    ${note}<div class="row"><button class="btn pri big" data-act="hbPhoto" data-p="${pid}" data-k="${kind}">${icon("camera")} ${t("hb.photo")}</button><button class="btn ghost big" data-act="hbFile" data-p="${pid}" data-k="${kind}">${icon("upload")} ${t("hb.upload")}</button></div>
    <section class="card"><details ${d || !a?.bills.length ? "open" : ""}><summary><h2>${t("hb.hand")}</h2></summary>${billForm(pid, kind, a)}</details></section>
    <section class="card"><h2>${t("hb.history")}</h2>${c ? `<p class="bignum">${esc(money({ amount: c.last.amount, cur: c.cur }))} <small>${esc(fmtMonth(c.last.month))}</small></p><p>${change(c)} ${last}</p>` : ""}
      ${c ? bars(c.rows.slice(0, 24), c.cur, (r) => `<span class="bx">${r.usage ? `<small class="muted">${esc(r.usage)} ${esc(r.unit)}</small>` : ""}<button class="link danger" data-act="hbDel" data-a="${a.id}" data-m="${r.month}" aria-label="${t("remove")} ${esc(fmtMonth(r.month))}">${t("remove")}</button></span>`) : `<p class="muted">${t("hb.none")}</p>`}</section>
    <section class="card"><details ${a?.provider ? "" : "open"}><summary><h2>${t("hb.company")}</h2></summary><form data-form="hbAccount" data-p="${pid}" data-k="${kind}" class="stack" novalidate><div class="two">${inp("provider", t("hb.provider"), a?.provider || d?.provider || "")}${inp("accountNo", t("hb.accountNo"), a?.accountNo || "")}</div><div class="two">${inp("phone", t("hb.phone"), a?.phone || "", "tel")}${inp("url", t("hb.url"), a?.url || "", "url", 'placeholder="https://"')}</div><label class="fld"><span>${t("hb.notes")}</span><textarea name="notes" rows="2">${esc(a?.notes || "")}</textarea></label><button class="btn pri">${t("save")}</button></form>${a?.phone || a?.url ? `<p>${a.phone ? `<a href="tel:${esc(a.phone)}">${esc(a.phone)}</a>` : ""} ${a.url ? `<a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.url.replace(/^https:\/\//, ""))}</a>` : ""}</p>` : ""}</details></section>
    <section class="card"><h2>${t("hb.docs")} (${a?.docIds.length || 0})</h2>${docList(a?.docIds || [])}</section>`);
  }
  // A paper added from the general "take a photo" button that turned out to be a home bill.
  function file(docId) {
    const doc = byId("document", docId); if (!doc) { go("#/documents"); return ""; }
    const props = V().property;
    return shell("properties", `<h1>${t("hb.which")}</h1><p class="lead">${t("hb.whichLead")}</p>${props.length ? props.map((p) => `<section class="card"><h2>${esc(p.name)}</h2><div class="hbs">${M.HOME_KINDS.map((k) => `<button class="hbt ${guess(doc) === k ? "has" : ""}" data-act="hbFiled" data-p="${p.id}" data-k="${k}" data-id="${docId}">${icon("hb_" + k)}<b>${t("hb.kind." + k)}</b></button>`).join("")}</div></section>`).join("") : `<section class="card"><p>${t("hb.noHome")}</p><button class="btn pri" data-act="addProperty">${icon("plus")} ${t("props.add")}</button></section>`}
    <p><button class="link" data-act="hbNot" data-id="${docId}">${t("hb.notBill")}</button></p>`);
  }
  function guess(doc) {
    const ex = doc.extraction || {}, kind = ex.docKind || doc.kind, s = [ex.summary, ex.fields?.seller?.value, ex.fields?.seller?.excerpt, doc.name].join(" ").toLowerCase();
    if (M.HOME_KINDS.includes(ex.fields?.homeBill?.value)) return ex.fields.homeBill.value;
    if (kind === "mortgage") return "mortgage"; if (kind === "property_tax") return "tax";
    if (/water|agua|acueducto|sewer/.test(s)) return "water"; if (/hydro|electric|energ[ií]a|\bluz\b|power/.test(s)) return "hydro";
    if (/\bgas\b|enbridge/.test(s)) return "gas"; if (/internet|wi-?fi|rogers|\bbell\b|telus|fibe|fibra/.test(s)) return "wifi"; if (/condo|strata|administraci/.test(s)) return "condo"; return "";
  }
  // The kind of bill only when the reader said so, or the paper is a mortgage or tax paper.
  const sure = (doc) => { const ex = doc.extraction || {}, h = ex.fields?.homeBill; return h && h.confidence !== "low" && M.HOME_KINDS.includes(h.value) ? h.value : ex.docKind === "mortgage" ? "mortgage" : ex.docKind === "property_tax" ? "tax" : ""; };
  // Which home a bill belongs to: the only one, or the one whose address is on the paper.
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, " ").trim();
  function homeOf(doc) {
    const ps = V().property; if (ps.length === 1) return ps[0].id;
    const s = " " + norm([doc.extraction?.fields?.insuredSubject?.value, doc.extraction?.fields?.insuredSubject?.excerpt].join(" ")) + " ";
    const hit = ps.filter((p) => { const a = norm(p.address).split(" ").slice(0, 2).join(" "); return a.length > 4 && s.includes(" " + a + " "); });
    return hit.length === 1 ? hit[0].id : "";
  }
  // Files the paper without asking when both the home and the kind of bill are clear. False: the person chooses.
  async function auto(doc) {
    const pid = homeOf(doc), kind = guess(doc); if (!pid || !kind) return false;
    busy(t("saving")); try { await attach(pid, kind, [doc], true); } finally { busy(false); } return true;
  }
  const fresh = (pid, kind) => of(pid, kind) || { kind, propertyId: pid, provider: "", docIds: [], bills: [] };
  // Puts papers on the account first, then offers the amount that was read.
  async function attach(pid, kind, docs, sorted, fixed) {
    const mine = new Set(docs.map((d) => d.id));
    for (const o of all()) if (!(o.propertyId === pid && o.kind === kind) && o.docIds.some((id) => mine.has(id))) await save("account", { ...o, docIds: o.docIds.filter((id) => !mine.has(id)), bills: o.bills.filter((b) => !mine.has(b.docId)) }); // moved from another bill
    const a = fresh(pid, kind), doc = docs[docs.length - 1], f = doc.extraction?.status === "done" ? doc.extraction.fields : {};
    const provider = a.provider || f.seller?.value || "", accountNo = a.accountNo || f.orderNo?.value || "";
    await save("account", { ...a, provider, accountNo, docIds: [...new Set([...a.docIds, ...docs.map((d) => d.id)])] });
    const amount = Number(f.price?.value), when = f.purchaseDate?.value || "";
    S.hb = { pid, kind, auto: !!sorted, fixed: !!fixed, docId: doc.id, amount: Number.isFinite(amount) && f.price ? amount : null, month: when.slice(0, 7), cur: f.currency?.value || "" };
    go(`#/home/${pid}/${kind}`);
  }
  async function add(el, camera) {
    const { p, k } = el.dataset, files = await pick(camera ? { camera: true, accept: "image/*" } : {}); if (!files.length) return;
    const up = await uploadAll(files, { kind: k === "mortgage" ? "mortgage" : k === "tax" ? "property_tax" : "utility_bill" }); if (!up.length) return;
    const docs = []; for (const u of up) docs.push(u.existing ? byId("document", u.doc.id) || u.doc : await readDoc(u.doc));
    // Put where it belongs even when it was added under the wrong tile. Only a clear reading moves a paper.
    const here = [], other = []; let moved = null;
    for (const d of docs) {
      const ex = d.extraction?.status === "done" ? d.extraction : null, real = ex && !["other", "correspondence"].includes(ex.docKind) ? ex.docKind : "";
      if (real && !isDoc(real)) { other.push(d); continue; }
      const g = real ? sure(d) : "", home = (V().property.length > 1 && homeOf(d)) || p;
      if ((g && g !== k) || home !== p) { moved = { pid: home, kind: g || k, doc: d }; busy(t("saving")); try { await attach(home, g || k, [d], false, true); } finally { busy(false); } } else here.push(d);
    }
    if (here.length) { busy(t("saving")); try { await attach(p, k, here); } finally { busy(false); } if (moved) toast(t("hb.fixed", { x: t("hb.kind." + moved.kind) })); }
    if (other.length) { S.queue = other.slice(1).map((d) => d.id); toast(t("hb.looks", { x: t("dk." + other[0].extraction.docKind) })); startReview(other[0]); }
  }
  const ACT = {
    hbPhoto: (el) => add(el, true), hbFile: (el) => add(el, false),
    hbInsurance: async (el) => { S.addProp = el.dataset.p; await x.addPolicy(); },
    hbFiled: async (el) => { busy(t("saving")); try { await attach(el.dataset.p, el.dataset.k, [byId("document", el.dataset.id)]); x.next(); } finally { busy(false); } },
    hbNot: (el) => startReview(byId("document", el.dataset.id), true),
    hbDel: async (el) => { if ((await ask(`<p>${t("hb.removeBill")}</p>`, [[t("cancel"), ""], [t("remove"), "y"]])) !== "y") return; const a = all().find((y) => y.id === el.dataset.a); await save("account", { ...a, bills: a.bills.filter((b) => b.month !== el.dataset.m) }); render(); },
    homeBill: () => { const ps = V().property; if (!ps.length) return go("#/property/new"); go("#/property/" + ps[0].id + (ps.length === 1 ? "" : "")); setTimeout(() => document.getElementById("home-bills")?.scrollIntoView({ block: "start" }), 250); },
  };
  const FORM = {
    hbAccount: async (fd, form) => { const g = (k) => String(fd.get(k) || "").trim(); let url = g("url"); if (url && !/^https?:\/\//i.test(url)) url = "https://" + url; url = url.replace(/^http:/i, "https:"); await save("account", { ...fresh(form.dataset.p, form.dataset.k), provider: g("provider"), accountNo: g("accountNo"), phone: g("phone"), url, notes: g("notes") }); toast(t("hb.saved")); render(); },
    hbBill: async (fd, form) => {
      const a = fresh(form.dataset.p, form.dataset.k), month = String(fd.get("month")), amount = { amount: fd.get("amount"), cur: fd.get("cur") }, docId = form.dataset.doc || "";
      const same = a.bills.filter((b) => b.month === month && b.amount.cur === amount.cur); let bills = a.bills;
      if (same.length) {
        const r = await ask(`<p>${t("hb.replace", { m: esc(fmtMonth(month)), x: esc(money({ amount: same.reduce((n, b) => n + b.amount.amount, 0), cur: amount.cur })) })}</p>`, [[t("cancel"), ""], [t("hb.addTo"), "add"], [t("hb.replaceBtn"), "replace"]]);
        if (!r) return; if (r === "replace") bills = bills.filter((b) => !same.includes(b));
      }
      await save("account", { ...a, bills: [...bills, { month, amount, usage: fd.get("usage") || "", unit: fd.get("usage") ? fd.get("unit") : "", docId }] });
      S.hb = null; toast(t("hb.saved")); render();
    },
  };
  return { view, file, auto, section, isDoc, ACT, FORM };
}
