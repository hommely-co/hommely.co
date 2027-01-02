// Home costs: month-by-month totals and comparisons across a home's costs. Pure functions shared by the
// browser and the tests. Nothing here talks to the network or storage, and nothing is stored twice:
// - mortgage, property tax, condo fees and bills are the Home bills amounts people already save (kind "account"),
// - insurance is the premium written on each policy,
// - maintenance is the costs already logged on maintenance tasks and on belongings (repairs, parts, maintenance).
// "paid" is what was recorded for a month; "expected" is a regular cost with nothing recorded for that month yet.

export const GROUPS = ["mortgage", "insurance", "bill", "maintenance"];
export const GROUP_OF = { mortgage: "mortgage", tax: "mortgage", condo: "mortgage", water: "bill", gas: "bill", hydro: "bill", wifi: "bill" };
const STEADY = ["mortgage", "condo"]; // the same amount most months: a missing month is expected to match the last one
const r2 = (n) => Math.round(n * 100) / 100;
export const monthOf = (d) => (typeof d === "string" && /^\d{4}-\d{2}/.test(d) ? d.slice(0, 7) : "");
export function addMonths(m, n) {
  const [y, mo] = m.split("-").map(Number), t = y * 12 + (mo - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`;
}
const gap = (a, b) => (Number(b.slice(0, 4)) * 12 + Number(b.slice(5))) - (Number(a.slice(0, 4)) * 12 + Number(a.slice(5)));
export const monthRange = (last, n) => Array.from({ length: n }, (_, i) => addMonths(last, i - n + 1));
const pct = (now, before) => (before > 0 ? Math.round(((now - before) / before) * 100) : null);
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

// ---------- one account of Home bills ----------
export function billsByMonth(a) {
  const out = {};
  for (const b of a.bills || []) { const o = (out[b.month] ||= { amount: 0, usage: null, unit: b.unit || "", cur: b.amount.cur }); if (b.amount.cur !== o.cur) continue; o.amount = r2(o.amount + b.amount.amount); if (b.usage != null) { o.usage = r2((o.usage || 0) + b.usage); o.unit = b.unit || o.unit; } }
  return out;
}
// A steady cost (mortgage, condo fees) with nothing saved for a month is expected to match its last saved month,
// for up to 3 months after it and never past the current month.
export function accountExpected(a, m, today) {
  if (!STEADY.includes(a.kind) || (today && m > today)) return null;
  const by = billsByMonth(a); if (by[m]) return null;
  const before = Object.keys(by).filter((k) => k < m).sort().at(-1);
  return before && gap(before, m) <= 3 ? { amount: by[before].amount, cur: by[before].cur } : null;
}
// ---------- insurance premiums ----------
// A premium counts in the month it is paid: every month, every 3 months or once a year from the policy's start,
// while the policy is in effect (or has a renewal date still to come).
export function premiumIn(p, m) {
  if (!p.premium) return 0;
  const from = monthOf(p.effective) || monthOf(p.created) || m;
  if (from > m) return 0;
  if (p.expiry && monthOf(p.expiry) < m && !(p.renewal && monthOf(p.renewal) >= monthOf(p.expiry))) return 0;
  if (p.premiumFreq === "monthly") return p.premium.amount;
  const step = p.premiumFreq === "quarterly" ? 3 : 12;
  return gap(from, m) % step === 0 ? p.premium.amount : 0;
}
export const premiumPerMonth = (p) => (p.premium ? r2(p.premium.amount / ({ monthly: 1, quarterly: 3, yearly: 12 }[p.premiumFreq] || 12)) : 0);

// ---------- everything recorded ----------
export function lines(vault) {
  const out = [], itemProp = (id) => (vault.item || []).find((i) => i.id === id)?.propertyId || "";
  for (const a of vault.account || []) for (const b of a.bills || []) out.push({ month: b.month, date: "", group: GROUP_OF[a.kind] || "bill", money: b.amount, usage: b.usage, ref: { kind: "account", id: a.id, acct: a.kind }, propertyId: a.propertyId });
  for (const t of vault.task || []) for (const l of t.log || []) if (l.cost && l.date) out.push({ month: monthOf(l.date), date: l.date, group: "maintenance", money: l.cost, usage: null, ref: { kind: "task", id: t.id, itemId: t.itemId }, name: t.title, propertyId: t.propertyId || itemProp(t.itemId) });
  for (const it of vault.item || []) for (const h of it.history || []) if (h.cost && h.date && ["repair", "maintenance", "part"].includes(h.kind)) out.push({ month: monthOf(h.date), date: h.date, group: "maintenance", money: h.cost, usage: null, ref: { kind: "item", id: it.id }, name: (it.name ? it.name + ": " : "") + h.text, propertyId: it.propertyId });
  return out;
}
const policyProp = (p) => (p.subject?.kind === "property" ? p.subject.propertyId || "" : "");
// The currency most costs are in. Costs in other currencies are counted apart, never added together.
export function mainCurrency(vault, fallback = "CAD") {
  const n = {};
  for (const l of lines(vault)) n[l.money.cur] = (n[l.money.cur] || 0) + 1;
  for (const p of vault.policy || []) if (p.premium) n[p.premium.cur] = (n[p.premium.cur] || 0) + 2;
  return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || fallback;
}

// The month-by-month picture. month: the month in view (YYYY-MM); today: the current month (no projection past it).
export function summary(vault, { month, months = 12, propertyId = "", today = month, cur } = {}) {
  const inHome = (pid) => !propertyId || pid === propertyId;
  cur = cur || mainCurrency(vault);
  const range = monthRange(month, Math.max(months, 13)), shown = range.slice(-months), other = new Set();
  const byMonth = Object.fromEntries(range.map((m) => [m, Object.fromEntries(GROUPS.map((g) => [g, { paid: 0, expected: 0 }]))]));
  const add = (m, g, part, money) => { if (!byMonth[m] || !money) return; if (money.cur !== cur) { other.add(money.cur); return; } byMonth[m][g][part] = r2(byMonth[m][g][part] + money.amount); };
  for (const l of lines(vault)) if (inHome(l.propertyId)) add(l.month, l.group, "paid", l.money);
  const accounts = (vault.account || []).filter((a) => inHome(a.propertyId)), policies = (vault.policy || []).filter((p) => p.premium && inHome(policyProp(p)));
  for (const a of accounts) for (const m of range) add(m, GROUP_OF[a.kind] || "bill", "expected", accountExpected(a, m, today));
  for (const p of policies) for (const m of range) { const x = premiumIn(p, m); if (x) add(m, "insurance", "expected", { amount: x, cur: p.premium.cur }); }
  const total = (m) => (byMonth[m] ? r2(GROUPS.reduce((n, g) => n + byMonth[m][g].paid + byMonth[m][g].expected, 0)) : 0);
  const rows = shown.map((m) => ({ month: m, groups: byMonth[m], paid: r2(GROUPS.reduce((n, g) => n + byMonth[m][g].paid, 0)), expected: r2(GROUPS.reduce((n, g) => n + byMonth[m][g].expected, 0)), total: total(m) }));
  const prev = addMonths(month, -1), lastYear = addMonths(month, -12);
  // Averages cover the 6 months before this one, from the first month with anything in it; a month with
  // nothing in a group then counts as 0, so occasional costs like repairs aren't inflated.
  const win = monthRange(prev, 6), first = win.findIndex((m) => total(m) > 0), span = first < 0 ? [] : win.slice(first);
  const group = Object.fromEntries(GROUPS.map((g) => { const v = (m) => (byMonth[m] ? r2(byMonth[m][g].paid + byMonth[m][g].expected) : 0); return [g, { now: v(month), prev: v(prev), lastYear: v(lastYear), avg: r2(avg(span.map(v))), change: pct(v(month), v(prev)) }]; }));
  const before = span.map(total);
  return {
    cur, month, rows, group, otherCurrencies: [...other],
    now: total(month), paidNow: rows.at(-1).paid, expectedNow: rows.at(-1).expected, prev: total(prev), lastYear: total(lastYear), avg: r2(avg(before)),
    change: pct(total(month), total(prev)), changeYear: pct(total(month), total(lastYear)), changeAvg: pct(total(month), avg(before)),
    accounts: accounts.map((a) => accountLine(a, month, today)), policies: policies.map((p) => ({ id: p.id, amount: premiumIn(p, month), perMonth: premiumPerMonth(p), cur: p.premium.cur })),
  };
}

// One Home bills account in a month: saved or expected amount, how it compares, usage, and the person's own limits.
export function accountLine(a, month, today = month) {
  const by = billsByMonth(a), p = by[month], last = by[addMonths(month, -1)], exp = accountExpected(a, month, today);
  const hist = monthRange(addMonths(month, -1), 6).map((m) => by[m]).filter(Boolean);
  const amount = p ? p.amount : exp ? exp.amount : 0, cur = p?.cur || exp?.cur || a.bills?.at(-1)?.amount.cur || a.limit?.cur || "";
  const amountAvg = hist.length ? r2(avg(hist.map((h) => h.amount))) : 0;
  const usageHist = hist.filter((h) => h.usage != null).map((h) => h.usage), usageAvg = usageHist.length ? Math.round(avg(usageHist) * 10) / 10 : null;
  const started = !!by[addMonths(month, -1)]; // billed last month, so this month is likely missing rather than not due
  const out = {
    id: a.id, kind: a.kind, group: GROUP_OF[a.kind] || "bill", cur, amount,
    state: p ? "paid" : exp ? "expected" : started && month <= today ? "missing" : "none",
    last: last?.amount ?? null, avg: amountAvg, change: p && last ? pct(p.amount, last.amount) : null, changeAvg: p && amountAvg ? pct(p.amount, amountAvg) : null,
    usage: p?.usage ?? null, unit: p?.unit || Object.values(by).find((x) => x.unit)?.unit || "", usageAvg, usageChange: p?.usage != null && usageAvg ? pct(p.usage, usageAvg) : null,
    perUnit: p?.usage ? Math.round((p.amount / p.usage) * 1000) / 1000 : null,
    overLimit: !!(a.limit && amount > a.limit.amount && (!cur || a.limit.cur === cur)), usageOver: !!(a.usageLimit != null && p?.usage != null && p.usage > a.usageLimit),
  };
  return out;
}

// Things worth a look this month, most useful first. Only facts from the person's own records.
export function notices(vault, month, today = month, propertyId = "") {
  const out = [];
  for (const a of vault.account || []) {
    if (propertyId && a.propertyId !== propertyId) continue;
    const c = accountLine(a, month, today), base = { id: a.id, kind2: a.kind, propertyId: a.propertyId };
    if (c.overLimit) out.push({ ...base, kind: "overLimit", amount: c.amount, limit: a.limit.amount, cur: a.limit.cur });
    if (c.usageOver) out.push({ ...base, kind: "usageOver", usage: c.usage, limit: a.usageLimit, unit: c.unit });
    if (!c.overLimit && c.changeAvg != null && c.changeAvg >= 15) out.push({ ...base, kind: "higher", pct: c.changeAvg });
    if (!c.usageOver && c.usageChange != null && c.usageChange >= 15) out.push({ ...base, kind: "usageHigher", pct: c.usageChange, unit: c.unit });
    if (c.changeAvg != null && c.changeAvg <= -15) out.push({ ...base, kind: "lower", pct: -c.changeAvg });
  }
  const rank = { overLimit: 0, usageOver: 1, higher: 2, usageHigher: 3, lower: 4 };
  return out.sort((a, b) => rank[a.kind] - rank[b.kind]);
}
