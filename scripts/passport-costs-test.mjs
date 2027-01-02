// Home Passport "Home costs" checks: node scripts/passport-costs-test.mjs (in memory; no network, no real accounts).
process.env.HOMFETTI_MEMORY = "1";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { newAccount, openSession } from "../netlify/lib/homfetti-account.mjs";
import { handle } from "../netlify/lib/passport-api.mjs";
import * as M from "../site/passport/lib/model.mjs";
import * as C from "../site/passport/lib/costs.mjs";

let pass = 0; const ok = (name) => { pass++; if (process.env.VERBOSE) console.log("  ✓", name); };
const ids = globalThis.__homfettiMemory ||= new Map();
function person() { const acct = randomBytes(32).toString("hex"), a = newAccount(), token = openSession(a); ids.set("a/" + acct, { s: JSON.stringify(a), e: "1" }); return { acct, token }; }
process.env.PASSPORT_VAULT_KEY ||= "11".repeat(32);
const cad = (amount) => ({ amount, cur: "CAD" });

// ---------- months ----------
assert.equal(C.addMonths("2027-01", -1), "2026-12"); assert.equal(C.addMonths("2026-11", 14), "2028-01"); ok("month arithmetic");
assert.deepEqual(C.monthRange("2027-02", 3), ["2026-12", "2027-01", "2027-02"]); ok("month range");

// ---------- records ----------
const P = M.newId();
const bills = (kind, list, extra = {}) => M.clean("account", { kind, propertyId: P, bills: list.map(([month, a, usage]) => ({ month, amount: cad(a), usage, unit: usage != null ? "kWh" : "" })), ...extra });
const mort = bills("mortgage", [["2026-10", 2150], ["2026-11", 2150], ["2026-12", 2150]]);
const hydro = bills("hydro", [["2026-09", 100, 600], ["2026-10", 110, 620], ["2026-11", 105, 610], ["2026-12", 160, 800]], { limit: cad(150), usageLimit: "700" });
assert.equal(hydro.limit.amount, 150); assert.equal(hydro.usageLimit, 700); ok("a bill keeps its limits");
assert.equal(M.clean("account", { kind: "water", limit: { amount: "", cur: "CAD" }, usageLimit: "-3" }).usageLimit, null); ok("empty or bad limits dropped");
const pol = M.clean("policy", { type: "home", insurer: "Sample Insurance", subject: { kind: "property", propertyId: P }, effective: "2026-03-15", expiry: "2027-03-15", premium: { amount: "1200", cur: "CAD" }, premiumFreq: "yearly" });
const car = M.clean("policy", { type: "vehicle", insurer: "Sample Auto", effective: "2026-06-01", premium: cad(95), premiumFreq: "monthly" });
assert.equal(pol.premium.amount, 1200); assert.equal(M.clean("policy", { premiumFreq: "weekly" }).premiumFreq, "yearly"); ok("policy premium cleaned");
const task = M.clean("task", { title: "Furnace service", propertyId: P, log: [{ date: "2026-12-10", cost: cad(189) }] });
const item = M.clean("item", { name: "Dishwasher", propertyId: P, history: [{ date: "2026-11-20", kind: "repair", text: "New pump", cost: cad(95) }, { date: "2026-11-21", kind: "note", text: "Called", cost: cad(999) }] });
const vault = { ...M.emptyVault(), account: [mort, hydro], policy: [pol, car], task: [task], item: [item] };

// ---------- premiums and steady costs ----------
assert.equal(C.premiumIn(pol, "2027-03"), 1200); assert.equal(C.premiumIn(pol, "2026-12"), 0); assert.equal(C.premiumIn(pol, "2026-02"), 0); ok("yearly premium falls in its month, not before the start");
assert.equal(C.premiumIn(car, "2026-12"), 95); assert.equal(C.premiumPerMonth(pol), 100); ok("monthly premium and per-month equivalent");
assert.deepEqual(C.accountExpected(mort, "2027-01", "2027-01"), cad(2150)); assert.equal(C.accountExpected(mort, "2027-02", "2027-01"), null); assert.equal(C.accountExpected(hydro, "2027-01", "2027-01"), null); ok("a mortgage month not saved yet is expected; bills that vary are not");
assert.equal(C.accountExpected(mort, "2027-05", "2027-06"), null); ok("no guessing more than 3 months after the last saved month");

// ---------- the month ----------
const dec = C.summary(vault, { month: "2026-12", today: "2027-01" });
assert.equal(dec.cur, "CAD");
assert.equal(dec.group.mortgage.now, 2150); assert.equal(dec.group.bill.now, 160); assert.equal(dec.group.insurance.now, 95); assert.equal(dec.group.maintenance.now, 189);
assert.equal(dec.group.maintenance.prev, 95, "a repair on a belonging counts; a note with a cost doesn't");
assert.equal(dec.now, 2150 + 160 + 95 + 189); assert.equal(dec.expectedNow, 95); ok("month total: saved plus expected");
assert.equal(dec.prev, 2150 + 105 + 95 + 95); assert.equal(dec.change, Math.round(((dec.now - dec.prev) / dec.prev) * 100)); ok("compared with last month");
assert.equal(dec.rows.length, 12); assert.equal(dec.rows.at(-1).month, "2026-12"); ok("12 months of rows");
const jan = C.summary(vault, { month: "2027-01", today: "2027-01" });
assert.equal(jan.group.mortgage.now, 2150); assert.equal(jan.accounts.find((a) => a.id === mort.id).state, "expected"); assert.equal(jan.accounts.find((a) => a.id === hydro.id).state, "missing"); ok("this month: mortgage expected, hydro not added yet");
const home = C.summary(vault, { month: "2026-12", propertyId: P });
assert.equal(home.group.insurance.now, 0, "the car policy isn't on this home"); ok("one home only");

// ---------- a bill's line and notices ----------
const h = C.accountLine(hydro, "2026-12");
assert.equal(h.state, "paid"); assert.equal(h.overLimit, true); assert.equal(h.usageOver, true); assert.equal(h.change, 52); assert.equal(h.perUnit, 0.2); ok("bill line: limits, change, cost per unit");
const n = C.notices(vault, "2026-12");
assert.equal(n[0].kind, "overLimit"); assert.ok(n.some((x) => x.kind === "usageOver")); assert.ok(!n.some((x) => x.kind === "higher")); ok("notices: over the limit first, no repeat");
const usd = M.clean("account", { kind: "wifi", propertyId: P, bills: [{ month: "2026-12", amount: { amount: 40, cur: "USD" } }] });
const mixed = C.summary({ ...vault, account: [...vault.account, usd] }, { month: "2026-12" });
assert.equal(mixed.now, dec.now); assert.deepEqual(mixed.otherCurrencies, ["USD"]); ok("other currencies kept apart");

// ---------- through the API ----------
const A = person();
const api = (body) => handle({ ...A, lang: "en", ...body });
const r = await api({ op: "put", kind: "account", record: { kind: "gas", bills: [{ month: "2026-12", amount: cad(171), usage: 360, unit: "m³" }], limit: cad(150), usageLimit: 300 } });
assert.equal(r.record.limit.amount, 150); assert.equal(r.record.usageLimit, 300); ok("limits saved with the bill");
const r2 = await api({ op: "put", kind: "account", record: { ...r.record, provider: "Sample Gas" } });
assert.equal(r2.record.limit.amount, 150); ok("editing the company keeps the limits");
const p2 = await api({ op: "put", kind: "policy", record: { type: "home", insurer: "X", premium: cad(110), premiumFreq: "monthly" } });
assert.equal(p2.record.premium.amount, 110); assert.equal(p2.record.premiumFreq, "monthly"); ok("premium saved on a policy");

console.log(`passport home costs: ${pass} checks ok`);
