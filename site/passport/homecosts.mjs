// Home costs (#/costs): everything a home costs, month by month, in one place: mortgage and housing, insurance,
// bills and maintenance, compared with last month, a year ago and the recent average, with the person's own limits.
// It adds no second place to type a bill: amounts come from Home bills (#/home/<property>/<kind>), premiums from
// each insurance policy, and maintenance from costs logged on tasks and belongings. The math is in lib/costs.mjs.
import { T } from "./i18n.mjs";
import * as M from "./lib/model.mjs";
import * as C from "./lib/costs.mjs";

const W = {
  en: {
    nav: "Home costs", title: "Home costs", lead: "Your mortgage, insurance, bills and maintenance, month by month. Compare months, see what went up, and set your own limits.",
    group: { mortgage: "Mortgage and housing", insurance: "Insurance", bill: "Bills", maintenance: "Maintenance" },
    groupLead: { mortgage: "Mortgage, property tax and condo fees", insurance: "Premiums written on your policies", bill: "Water, gas, hydro, Wi-Fi and internet", maintenance: "Costs you logged on maintenance and repairs" },
    state: { paid: "Saved", expected: "Expected", missing: "Not added yet", off: "Not due this month", none: "" },
    total: "Total for the month", totalSoFar: "This month so far", paid: "Saved: {x}", expected: "Expected: {x}",
    vsPrev: "vs {m}", vsAvg: "vs your 6-month average", vsYear: "vs {m}", same: "about the same", up: "{p}% more", down: "{p}% less", noCompare: "Nothing saved to compare yet",
    compare: "Compare months", avgCol: "6-month average",
    chart: "The last 12 months", expLegend: "Expected",
    watch: "Worth a look", nothingToWatch: "Nothing unusual this month.",
    n: {
      overLimit: "{n} is {a} this month, over your limit of {l}.", usageOver: "{n}: you used {u} {unit}, over your limit of {l}.",
      higher: "{n} is {p}% higher than its recent average.", usageHigher: "{n}: you used {p}% more than your recent average.", lower: "{n} is {p}% lower than its recent average.",
    },
    markPaid: "Same as last month", addMonth: "Add this month", setLimit: "Set a limit", overLimit: "Over your limit", perUnit: "{x} per {u}", perMonth: "about {x} a month",
    addPremium: "Add the premium", addPolicy: "Add a policy", addBill: "Add", addCosts: "Logged on your maintenance tasks and belongings. Mark a task done with its cost, or add a repair to a belonging.", goMaint: "Open maintenance",
    noHome: "Add a home first, then its bills.", pickHome: "Choose a home above to add its bills.", allHomes: "All homes", none: "Nothing here yet.",
    empty: "Add your mortgage, a bill or an insurance premium to see your month at a glance.", startHome: "Add a home",
    note: "Expected amounts are a steady cost (mortgage, condo fees) repeated from its last saved month, or a premium due this month. Passport doesn't see your bank or your bills; it only uses what you add.",
    otherCur: "Amounts in {c} are kept apart and not added to these totals.",
    limitTitle: "Your limits for {n}", limitLead: "Passport tells you when this cost, or what you use, goes over the limit you choose. You can change or clear them any time.",
    limit: "My monthly limit", usageLimit: "My monthly use limit ({u})", saved: "Saved", paidSaved: "Saved {x} for {m}.",
    ovEmpty: "Mortgage, insurance, bills and maintenance, month by month.", ovLine: "{m}: {x} so far", ovCompare: "{c} vs last month", propLine: "Compare this home's months",
    premium: "Premium", premiumFreq: "Paid", freq: { monthly: "Every month", quarterly: "Every 3 months", yearly: "Once a year" }, premiumOn: "Premium: {x}, {f}", premiumHint: "Added up with your other home costs.",
  },
  es: {
    nav: "Gastos del hogar", title: "Gastos del hogar", lead: "Tu hipoteca, seguros, facturas y mantenimiento, mes a mes. Compara meses, mira qué subió y pon tus propios límites.",
    group: { mortgage: "Hipoteca y vivienda", insurance: "Seguros", bill: "Facturas", maintenance: "Mantenimiento" },
    groupLead: { mortgage: "Hipoteca, impuesto predial y administración", insurance: "Primas escritas en tus pólizas", bill: "Agua, gas, luz, Wi-Fi e internet", maintenance: "Costos que registraste en mantenimiento y reparaciones" },
    state: { paid: "Guardado", expected: "Por pagar", missing: "Sin agregar", off: "No vence este mes", none: "" },
    total: "Total del mes", totalSoFar: "Este mes hasta ahora", paid: "Guardado: {x}", expected: "Por pagar: {x}",
    vsPrev: "vs {m}", vsAvg: "vs tu promedio de 6 meses", vsYear: "vs {m}", same: "casi igual", up: "{p}% más", down: "{p}% menos", noCompare: "Todavía no hay nada guardado para comparar",
    compare: "Comparar meses", avgCol: "Promedio de 6 meses",
    chart: "Los últimos 12 meses", expLegend: "Por pagar",
    watch: "Para revisar", nothingToWatch: "Nada fuera de lo normal este mes.",
    n: {
      overLimit: "{n} va en {a} este mes, más que tu límite de {l}.", usageOver: "{n}: usaste {u} {unit}, más que tu límite de {l}.",
      higher: "{n} está {p}% más alto que su promedio reciente.", usageHigher: "{n}: consumiste {p}% más que tu promedio reciente.", lower: "{n} está {p}% más bajo que su promedio reciente.",
    },
    markPaid: "Igual que el mes pasado", addMonth: "Agregar este mes", setLimit: "Poner un límite", overLimit: "Pasa tu límite", perUnit: "{x} por {u}", perMonth: "unos {x} al mes",
    addPremium: "Agregar la prima", addPolicy: "Agregar una póliza", addBill: "Agregar", addCosts: "Se toman de tus tareas de mantenimiento y pertenencias. Marca una tarea como hecha con su costo, o agrega una reparación a una pertenencia.", goMaint: "Abrir mantenimiento",
    noHome: "Primero agrega una casa y luego sus cuentas.", pickHome: "Elige una casa arriba para agregar sus cuentas.", allHomes: "Todas las casas", none: "Todavía no hay nada.",
    empty: "Agrega tu hipoteca, una factura o una prima de seguro para ver tu mes de un vistazo.", startHome: "Agregar una casa",
    note: "Lo que dice «por pagar» es un gasto fijo (hipoteca, administración) repetido de su último mes guardado, o una prima que vence este mes. Passport no ve tu banco ni tus facturas; solo usa lo que tú agregas.",
    otherCur: "Los montos en {c} se guardan aparte y no se suman a estos totales.",
    limitTitle: "Tus límites para {n}", limitLead: "Passport te avisa cuando este gasto, o lo que consumes, pasa el límite que elijas. Puedes cambiarlos o quitarlos cuando quieras.",
    limit: "Mi límite mensual", usageLimit: "Mi límite de consumo mensual ({u})", saved: "Guardado", paidSaved: "Se guardó {x} para {m}.",
    ovEmpty: "Hipoteca, seguros, facturas y mantenimiento, mes a mes.", ovLine: "{m}: {x} hasta ahora", ovCompare: "{c} vs el mes pasado", propLine: "Comparar los meses de esta casa",
    premium: "Prima", premiumFreq: "Se paga", freq: { monthly: "Cada mes", quarterly: "Cada 3 meses", yearly: "Una vez al año" }, premiumOn: "Prima: {x}, {f}", premiumHint: "Se suma con tus otros gastos del hogar.",
  },
};
T.en.hc = W.en; T.es.hc = W.es;
T.en.nav.costs = W.en.nav; T.es.nav.costs = W.es.nav;
const UNIT = { water: "m³", gas: "m³", hydro: "kWh", wifi: "GB" };

export function homeCosts(x) {
  const { S, t, esc, icon, shell, head, chip, sel, inp, save, toast, render, fmtDate, go, money, curOpts, defaultCur, byId, todayStr } = x;
  const V = () => S.vault;
  const nowM = () => todayStr().slice(0, 7);
  const monthName = (m, long = true) => { try { return new Intl.DateTimeFormat(S.lang === "es" ? "es" : "en-CA", long ? { month: "long", year: "numeric", timeZone: "UTC" } : { month: "short", timeZone: "UTC" }).format(new Date(m + "-15T00:00:00Z")); } catch { return m; } };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const amt = (n, cur) => money({ amount: n, cur });
  const many = () => V().property.length > 1;
  const acctName = (a) => [t("hb.kind." + a.kind), a.provider, many() ? byId("property", a.propertyId)?.name : ""].filter(Boolean).join(" · ");
  const polName = (p) => [p.insurer || "—", t("pt." + p.type)].join(" · ");
  const changeChip = (p) => (p == null ? "" : Math.abs(p) < 3 ? chip(t("hc.same")) : chip(p > 0 ? t("hc.up", { p }) : t("hc.down", { p: -p }), p > 0 ? "warn" : "ok"));
  const stateChip = (s) => (s && s !== "none" ? chip(t("hc.state." + s), s === "paid" ? "ok" : s === "missing" ? "warn" : "") : "");

  // Stacked bars per month: saved in full colour, expected lighter. SVG attributes only (the page allows no inline styles).
  function chart(rows, cur) {
    const w = 46, h = 150, max = Math.max(1, ...rows.map((r) => r.total)), out = [];
    rows.forEach((r, i) => {
      let y = h;
      for (const g of C.GROUPS) for (const part of ["paid", "expected"]) {
        const v = r.groups[g][part]; if (!v) continue;
        const bh = Math.max(1, Math.round((v / max) * (h - 10))); y -= bh;
        out.push(`<rect x="${i * w + 8}" y="${y}" width="${w - 16}" height="${bh}" rx="3" class="b-${g}${part === "expected" ? " exp" : ""}"><title>${esc(cap(monthName(r.month)))} · ${esc(t("hc.group." + g))}: ${esc(amt(v, cur))}</title></rect>`);
      }
      out.push(`<text x="${i * w + w / 2}" y="${h + 16}" text-anchor="middle" class="ax">${esc(monthName(r.month, false).replace(".", ""))}</text>`);
    });
    return `<svg class="hcchart" viewBox="0 0 ${rows.length * w} ${h + 22}" role="img" aria-label="${esc(t("hc.chart"))}">${out.join("")}</svg>
      <p class="hclegend">${C.GROUPS.map((g) => `<span><i class="sw b-${g}"></i>${esc(t("hc.group." + g))}</span>`).join("")}<span><i class="sw exp"></i>${esc(t("hc.expLegend"))}</span></p>`;
  }
  function acctRow(a, c, m) {
    const unit = c.unit || UNIT[a.kind] || "";
    const extra = [c.usage != null ? `${c.usage} ${esc(unit)}` : "", c.perUnit && unit ? t("hc.perUnit", { x: amt(c.perUnit, c.cur), u: esc(unit) }) : ""].filter(Boolean).join(" · ");
    const act = c.state === "expected" ? `<button class="btn ghost sm" data-act="hcSame" data-id="${a.id}" data-m="${m}">${icon("check")} ${t("hc.markPaid")}</button>` : c.state === "missing" ? `<a class="btn ghost sm" href="#/home/${a.propertyId}/${a.kind}">${icon("plus")} ${t("hc.addMonth")}</a>` : "";
    return `<li class="hcrow"><a href="#/home/${a.propertyId}/${a.kind}" class="grow"><b>${esc(acctName(a))}</b>${extra ? `<small>${extra}</small>` : ""}</a>
      <span class="hcamt"><b>${c.amount ? amt(c.amount, c.cur) : "—"}</b>${stateChip(c.state)}${c.overLimit || c.usageOver ? chip(t("hc.overLimit"), "bad") : changeChip(c.change)}</span>
      <span class="row">${act}<a class="link" href="#/costs/limit/${a.id}?m=${m}">${t("hc.setLimit")}</a></span></li>`;
  }
  function polRow(p, s) {
    const x = s.policies.find((y) => y.id === p.id);
    if (!x) return `<li class="hcrow"><a href="#/policy/${p.id}" class="grow"><b>${esc(polName(p))}</b><small>${esc(p.policyNo || "")}</small></a><a class="btn ghost sm" href="#/policy/${p.id}?edit=1">${icon("plus")} ${t("hc.addPremium")}</a></li>`;
    return `<li class="hcrow"><a href="#/policy/${p.id}" class="grow"><b>${esc(polName(p))}</b><small>${esc(money(p.premium))} · ${esc(t("hc.freq." + p.premiumFreq))}${p.premiumFreq !== "monthly" ? " · " + t("hc.perMonth", { x: amt(x.perMonth, x.cur) }) : ""}</small></a>
      <span class="hcamt"><b>${x.amount ? amt(x.amount, x.cur) : ""}</b>${x.amount ? stateChip("expected") : stateChip("off")}</span></li>`;
  }
  function addChips(pid, group) {
    if (!V().property.length) return `<p class="hint">${t("hc.noHome")} <a href="#/property/new">${t("hc.startHome")}</a></p>`;
    if (!pid) return `<p class="hint">${t("hc.pickHome")}</p>`;
    const have = new Set(V().account.filter((a) => a.propertyId === pid).map((a) => a.kind)), kinds = M.HOME_KINDS.filter((k) => C.GROUP_OF[k] === group && !have.has(k));
    return kinds.length ? `<p class="row">${kinds.map((k) => `<a class="btn ghost sm" href="#/home/${pid}/${k}">${icon("plus")} ${esc(t("hb.kind." + k))}</a>`).join("")}</p>` : "";
  }
  function notice(n, cur) {
    const a = byId("account", n.id), name = a ? acctName(a) : "";
    const txt = t("hc.n." + n.kind, { n: esc(name), a: amt(n.amount, n.cur || cur), l: n.kind === "overLimit" ? amt(n.limit, n.cur || cur) : n.limit, u: n.usage, unit: esc(n.unit || ""), p: n.pct });
    return `<a href="#/home/${n.propertyId}/${n.kind2}" class="att ${n.kind === "lower" ? "" : n.kind === "overLimit" || n.kind === "usageOver" ? "bad" : "warn"}">${icon(n.kind === "lower" ? "check" : "alert")}<span>${txt}</span></a>`;
  }

  function view(q, sub, id) {
    if (sub === "limit") return limitView(id, q);
    const v = V(), m = /^\d{4}-\d{2}$/.test(q.get("m") || "") && q.get("m") <= nowM() ? q.get("m") : nowM(), pid = byId("property", q.get("p") || "") ? q.get("p") : "";
    const home = pid || (v.property.length === 1 ? v.property[0].id : "");
    const s = C.summary(v, { month: m, months: 12, propertyId: pid, today: nowM() }), lineOf = Object.fromEntries(s.accounts.map((c) => [c.id, c]));
    const accts = v.account.filter((a) => !pid || a.propertyId === pid), pols = v.policy.filter((p) => !pid || (p.subject?.kind === "property" && p.subject.propertyId === pid));
    const notes = C.notices(v, m, nowM(), pid), prevM = C.addMonths(m, -1), yearM = C.addMonths(m, -12);
    const qs = (mm) => `#/costs?m=${mm}${pid ? "&p=" + pid : ""}`;
    const addBtn = `<a class="btn pri" href="${home ? "#/property/" + home : v.property.length ? "#/properties" : "#/property/new"}">${icon("plus")} ${t("hc.addBill")}</a>`;
    if (!accts.length && !pols.length && !s.rows.some((r) => r.total)) return shell("costs", `${head(t("hc.title"), t("hc.lead"))}
      <section class="empty"><img src="/passport/img/nook.svg" alt="" width="90" height="90"><p>${t("hc.empty")}</p>${home ? addChips(home, "mortgage") + addChips(home, "bill") : `<a class="btn pri" href="${v.property.length ? "#/properties" : "#/property/new"}">${icon("plus")} ${t("hc.startHome")}</a>`}<p><button class="btn ghost" data-act="addPolicy">${icon("shield")} ${t("hc.addPolicy")}</button></p></section>`);
    const nav = `<div class="hcmonth"><a class="btn ghost sm" href="${qs(prevM)}" aria-label="${esc(cap(monthName(prevM)))}">‹</a><b>${esc(cap(monthName(m)))}</b>${m < nowM() ? `<a class="btn ghost sm" href="${qs(C.addMonths(m, 1))}" aria-label="${esc(cap(monthName(C.addMonths(m, 1))))}">›</a>` : `<span class="btn ghost sm off" aria-hidden="true">›</span>`}
      ${many() ? sel("hcProp", [["", t("hc.allHomes")], ...v.property.map((p) => [p.id, p.name])], pid, `data-act-change="hcProp" data-m="${m}" aria-label="${esc(t("f.property"))}"`) : ""}</div>`;
    const vs = (p, label) => `<p class="hccmp">${p == null ? `<span class="muted">${t("hc.noCompare")}</span>` : `${changeChip(p)} <span class="muted">${label}</span>`}</p>`;
    const top = `<div class="hctop">
      <section class="card hcbig"><small>${t(m === nowM() ? "hc.totalSoFar" : "hc.total")}</small><b class="num">${amt(s.now, s.cur)}</b><p>${chip(t("hc.paid", { x: amt(s.paidNow, s.cur) }), "ok")}${s.expectedNow ? chip(t("hc.expected", { x: amt(s.expectedNow, s.cur) })) : ""}</p></section>
      <section class="card"><small class="muted">${esc(cap(monthName(prevM)))}</small><b class="num">${s.prev ? amt(s.prev, s.cur) : "—"}</b>${vs(s.prev ? s.change : null, t("hc.vsPrev", { m: esc(monthName(prevM)) }))}</section>
      <section class="card"><small class="muted">${t("hc.avgCol")}</small><b class="num">${s.avg ? amt(s.avg, s.cur) : "—"}</b>${vs(s.avg ? s.changeAvg : null, t("hc.vsAvg"))}</section>
      <section class="card"><small class="muted">${esc(cap(monthName(yearM)))}</small><b class="num">${s.lastYear ? amt(s.lastYear, s.cur) : "—"}</b>${vs(s.lastYear ? s.changeYear : null, t("hc.vsYear", { m: esc(monthName(yearM)) }))}</section></div>`;
    const section = (g, body, after = "") => { const gs = s.group[g]; return `<section class="card hcgroup"><div class="row sp"><div><h2><i class="sw b-${g}"></i> ${t("hc.group." + g)}</h2><small class="muted">${t("hc.groupLead." + g)}</small></div><div class="hcgt"><b>${amt(gs.now, s.cur)}</b>${changeChip(gs.prev ? gs.change : null)}</div></div><ul class="hclist">${body || `<li class="muted">${t("hc.none")}</li>`}</ul>${after}</section>`; };
    const rowsFor = (g) => accts.filter((a) => (C.GROUP_OF[a.kind] || "bill") === g).map((a) => acctRow(a, lineOf[a.id], m)).join("");
    const logged = C.lines(v).filter((l) => l.group === "maintenance" && l.month === m && (!pid || l.propertyId === pid));
    const groups = section("mortgage", rowsFor("mortgage"), addChips(home, "mortgage"))
      + section("insurance", pols.map((p) => polRow(p, s)).join(""), `<p><button class="btn ghost sm" data-act="addPolicy">${icon("plus")} ${t("hc.addPolicy")}</button></p>`)
      + section("bill", rowsFor("bill"), addChips(home, "bill"))
      + section("maintenance", logged.map((l) => `<li class="hcrow"><a class="grow" href="${l.ref.kind === "item" ? "#/item/" + l.ref.id : l.ref.itemId ? `#/item/${l.ref.itemId}/maintenance` : l.propertyId ? "#/property/" + l.propertyId : "#/reminders"}"><b>${esc(l.name)}</b><small>${fmtDate(l.date)}</small></a><span class="hcamt"><b>${money(l.money)}</b>${stateChip("paid")}</span></li>`).join(""), `<p class="hint">${t("hc.addCosts")}</p>${home ? `<a class="btn ghost sm" href="#/property/${home}">${icon("wrench")} ${t("hc.goMaint")}</a>` : ""}`);
    const cell = (n) => (n ? amt(n, s.cur) : "—");
    const table = `<section class="card"><h2>${t("hc.compare")}</h2><div class="hcscroll"><table class="hctable"><thead><tr><th></th><th>${esc(cap(monthName(m)))}</th><th>${esc(cap(monthName(prevM)))}</th><th>${esc(cap(monthName(yearM)))}</th><th>${t("hc.avgCol")}</th></tr></thead><tbody>
      ${C.GROUPS.map((g) => { const x = s.group[g]; return `<tr><th><i class="sw b-${g}"></i> ${t("hc.group." + g)}</th><td>${cell(x.now)} ${changeChip(x.prev ? x.change : null)}</td><td>${cell(x.prev)}</td><td>${cell(x.lastYear)}</td><td>${cell(x.avg)}</td></tr>`; }).join("")}
      <tr class="tot"><th>${t("hc.total")}</th><td>${cell(s.now)}</td><td>${cell(s.prev)}</td><td>${cell(s.lastYear)}</td><td>${cell(s.avg)}</td></tr></tbody></table></div></section>`;
    return shell("costs", `${head(t("hc.title"), t("hc.lead"), addBtn)}${nav}${top}
      <div class="grid2"><section class="card"><h2>${t("hc.chart")}</h2>${chart(s.rows, s.cur)}</section>
      <section class="card"><h2>${t("hc.watch")}</h2>${notes.length ? `<div class="atts">${notes.map((n) => notice(n, s.cur)).join("")}</div>` : `<p class="muted">${t("hc.nothingToWatch")}</p>`}</section></div>
      ${groups}${table}<p class="hint">${t("hc.note")}${s.otherCurrencies.length ? " " + t("hc.otherCur", { c: s.otherCurrencies.join(", ") }) : ""}</p>`);
  }
  function limitView(id, q) {
    const a = byId("account", id); if (!a) { go("#/costs"); return ""; }
    const m = q.get("m") || nowM(), c = C.accountLine(a, m, nowM()), unit = c.unit || UNIT[a.kind] || "", cur = a.limit?.cur || c.cur || defaultCur();
    return shell("costs", `<a class="crumb" href="#/costs?m=${m}">← ${t("hc.title")}</a><h1>${t("hc.limitTitle", { n: esc(acctName(a)) })}</h1><p class="lead">${t("hc.limitLead")}</p>
      <form data-form="hcLimit" data-id="${a.id}" data-m="${m}" class="card stack"><div class="two">${inp("limit", t("hc.limit"), a.limit?.amount ?? "", "number", 'step="0.01" min="0" inputmode="decimal"')}<label class="fld"><span>${t("f.currency")}</span>${sel("cur", curOpts(), cur)}</label></div>
      ${UNIT[a.kind] ? inp("usageLimit", t("hc.usageLimit", { u: esc(unit) }), a.usageLimit ?? "", "number", 'step="any" min="0" inputmode="decimal"') : ""}
      <p class="muted">${[c.avg ? `${t("hc.avgCol")}: ${amt(c.avg, c.cur)}` : "", c.usageAvg != null ? `${c.usageAvg} ${esc(unit)}` : ""].filter(Boolean).join(" · ")}</p>
      <div class="row"><button class="btn pri big">${t("save")}</button><a class="btn ghost" href="#/costs?m=${m}">${t("cancel")}</a></div></form>`);
  }

  // Lines for other screens.
  function overviewCard() {
    const v = V(), m = nowM();
    if (!v.account.some((a) => a.bills.length) && !v.policy.some((p) => p.premium)) return `<a class="card service" href="#/costs">${icon("chart")}<span><b>${t("hc.title")}</b><small>${t("hc.ovEmpty")}</small></span></a>`;
    const s = C.summary(v, { month: m, months: 2, today: m }), c = s.change;
    return `<a class="card service" href="#/costs">${icon("chart")}<span><b>${t("hc.title")}</b><small>${t("hc.ovLine", { m: esc(cap(monthName(m))), x: amt(s.paidNow, s.cur) })}${s.expectedNow ? " · " + t("hc.expected", { x: amt(s.expectedNow, s.cur) }) : ""}${s.prev && c != null ? " · " + t("hc.ovCompare", { c: Math.abs(c) < 3 ? t("hc.same") : c > 0 ? t("hc.up", { p: c }) : t("hc.down", { p: -c }) }) : ""}</small></span></a>`;
  }
  const attention = () => { const m = nowM(); return C.notices(V(), m, m).filter((n) => n.kind === "overLimit" || n.kind === "usageOver").map((n) => notice(n, C.mainCurrency(V()))); };
  const propertyLine = (pid) => `<a class="card service" href="#/costs?p=${pid}">${icon("chart")}<span><b>${t("hc.title")}</b><small>${t("hc.propLine")}</small></span></a>`;
  const policyLine = (p) => (p.premium ? `<p><a href="#/costs">${t("hc.premiumOn", { x: esc(money(p.premium)), f: esc(t("hc.freq." + p.premiumFreq).toLowerCase()) })}</a></p>` : `<p><a class="btn ghost sm" href="#/policy/${p.id}?edit=1">${icon("plus")} ${t("hc.addPremium")}</a></p>`);
  const premiumFields = (x) => `<fieldset><legend>${t("hc.premium")}</legend><div class="two"><div class="two">${inp("premium", t("hc.premium"), x.premium?.amount ?? "", "number", 'step="0.01" min="0" inputmode="decimal"')}<label class="fld"><span>${t("f.currency")}</span>${sel("premiumCur", curOpts(), x.premium?.cur || x.deductible?.cur || defaultCur())}</label></div><label class="fld"><span>${t("hc.premiumFreq")}</span>${sel("premiumFreq", M.PREMIUM_FREQS.map((k) => [k, t("hc.freq." + k)]), x.premiumFreq || "yearly")}</label></div><p class="hint">${t("hc.premiumHint")}</p></fieldset>`;
  const premiumFrom = (fd) => { const a = String(fd.get("premium") ?? "").trim(); return { premium: a ? { amount: a, cur: fd.get("premiumCur") } : null, premiumFreq: fd.get("premiumFreq") || "yearly" }; };

  const num = (v) => (String(v ?? "").trim() === "" ? null : Number(v));
  const ACT = {
    hcSame: async (el) => {
      const a = byId("account", el.dataset.id), m = el.dataset.m, e = C.accountExpected(a, m, nowM()); if (!e) return;
      await save("account", { ...a, bills: [...a.bills, { month: m, amount: e, usage: null, unit: "", docId: "" }] });
      toast(t("hc.paidSaved", { x: amt(e.amount, e.cur), m: monthName(m) })); render();
    },
  };
  const FORM = {
    hcLimit: async (fd, f) => {
      const a = byId("account", f.dataset.id), l = String(fd.get("limit") ?? "").trim();
      await save("account", { ...a, limit: l ? { amount: l, cur: fd.get("cur") } : null, usageLimit: num(fd.get("usageLimit")) });
      toast(t("hc.saved")); go(`#/costs?m=${f.dataset.m}`);
    },
  };
  const CHANGE = { hcProp: (el) => go(`#/costs?m=${el.dataset.m}${el.value ? "&p=" + el.value : ""}`) };
  return { view, overviewCard, attention, propertyLine, policyLine, premiumFields, premiumFrom, ACT, FORM, CHANGE };
}
