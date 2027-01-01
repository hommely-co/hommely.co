// Knook Hub marketplace logic, independent of Netlify so it can be tested with a memory store.
// Records live in Netlify Blobs: prov/<id> (providers), book/<id> (bookings), job/<id> (quote requests, existing).
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { SERVICES, COUNTRIES, DEFAULT_COUNTRY, COMMISSION, CANCEL_FULL_REFUND_HOURS } from "./market-config.mjs";

export const STATUSES = ["requested", "accepted", "declined", "paid", "completed", "cancelled", "refunded"];

const A = "abcdefghjkmnpqrstuvwxyz23456789";
export const newId = (n = 10) => [...randomBytes(n)].map((b) => A[b % A.length]).join("");
export const newToken = () => randomBytes(24).toString("base64url");
export const hash = (t) => createHash("sha256").update(String(t)).digest("hex");
export function tokenOk(token, h) {
  if (typeof token !== "string" || !token || typeof h !== "string") return false;
  const a = Buffer.from(hash(token)), b = Buffer.from(h);
  return a.length === b.length && timingSafeEqual(a, b);
}
export const str = (v, max) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");
const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const country = (c) => (COUNTRIES[String(c || "").toUpperCase()] ? String(c).toUpperCase() : DEFAULT_COUNTRY);

export class MarketError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const fail = (status, msg) => { throw new MarketError(status, msg); };

// ---- money ----
export function commissionRate(countryCode, service) {
  const cc = COMMISSION.byCountryCategory[countryCode]?.[service];
  if (typeof cc === "number") return cc;
  if (typeof COMMISSION.byCategory[service] === "number") return COMMISSION.byCategory[service];
  if (typeof COMMISSION.byCountry[countryCode] === "number") return COMMISSION.byCountry[countryCode];
  return COMMISSION.default;
}
// All amounts are integers in the currency's minor unit (cents).
export function split(amountCents, rate) {
  if (!Number.isInteger(amountCents) || amountCents <= 0) fail(400, "Price must be a positive amount.");
  const commission = Math.round(amountCents * rate);
  return { amount: amountCents, rate, commission, provider: amountCents - commission };
}
export function toCents(v) {
  const n = typeof v === "number" ? v : parseFloat(String(v || "").replace(/[^0-9.]/g, ""));
  if (!isFinite(n) || n <= 0 || n > 100000) fail(400, "Enter a price between 1 and 100,000.");
  return Math.round(n * 100);
}

// ---- views (never expose tokens, hashes or customer contact to the wrong person) ----
export function publicProvider(p) {
  const rv = p.reviews || [];
  return { id: p.id, name: p.name, city: p.city, country: p.country, services: p.services, about: p.about,
    priceFrom: p.priceFrom || null, priceUnit: p.priceUnit || "", currency: COUNTRIES[p.country].currency,
    availability: p.availability || "", years: p.years || null,
    rating: rv.length ? Math.round((rv.reduce((s, r) => s + r.stars, 0) / rv.length) * 10) / 10 : null,
    reviewCount: rv.length, reviews: rv.slice(-5).reverse().map((r) => ({ stars: r.stars, text: r.text, at: r.at })) };
}
function bookingView(b, who) {
  const v = { id: b.id, providerId: b.providerId, providerName: b.providerName, service: b.service, what: b.what, details: b.details,
    city: b.city, country: b.country, currency: b.currency, date: b.date, time: b.time, status: b.status,
    quote: b.quote || null, payment: { mode: b.payment.mode, status: b.payment.status, refunded: b.payment.refunded || 0 },
    messages: b.messages, history: b.history, review: b.review || null, createdAt: b.createdAt };
  if (who === "provider" || who === "admin") v.customer = ["accepted", "paid", "completed"].includes(b.status) || who === "admin"
    ? b.customer : { name: b.customer.name.split(" ")[0] };
  if (who === "customer") v.customer = b.customer;
  if (who === "admin") v.payment = b.payment;
  return v;
}

// ---- store helpers ----
async function all(store, prefix) {
  const { blobs } = await store.list({ prefix });
  return (await Promise.all(blobs.map((x) => store.get(x.key, { type: "json" })))).filter(Boolean);
}
async function load(store, kind, id) {
  if (typeof id !== "string" || !/^[a-z0-9]{10}$/.test(id)) fail(404, "Not found.");
  const r = await store.get(kind + "/" + id, { type: "json" });
  if (!r) fail(404, "Not found.");
  return r;
}
const save = (store, kind, r) => store.setJSON(kind + "/" + r.id, r);
const step = (b, status, by) => { b.status = status; b.history.push({ status, by, at: Date.now() }); };

// ---- providers ----
export async function applyProvider(store, d) {
  if (d["bot-field"]) return { ok: true };
  const services = (Array.isArray(d.services) ? d.services : [d.services]).filter((s) => SERVICES.includes(s));
  const p = { id: newId(), createdAt: Date.now(), status: "pending", lang: d.language === "es" ? "es" : "en",
    name: str(d.name, 80), phone: str(d.phone, 40), email: str(d.email, 120), city: str(d.city, 80), country: country(d.country),
    services: services.length ? services : ["other"], about: text(d.about, 1500), years: parseInt(d.years_experience, 10) || null,
    ownTools: str(d.own_tools, 10), insurance: str(d.insurance, 20), jobId: str(d.job_id, 10),
    priceFrom: null, priceUnit: "", availability: "", reviews: [], stripeAccountId: "", payoutsEnabled: false, payouts: [] };
  if (!p.name || !p.phone || !p.city) fail(400, "Name, phone and city are required.");
  if (d.consent !== "yes") fail(400, "Please accept the terms.");
  const token = newToken(); p.tokenHash = hash(token);
  await save(store, "prov", p);
  return { ok: true, providerId: p.id, token };
}
async function provider(store, d) {
  const p = await load(store, "prov", d.providerId);
  if (!tokenOk(d.token, p.tokenHash)) fail(403, "This private link is not valid.");
  return p;
}
export async function providerPortal(store, d) {
  const p = await provider(store, d);
  const bookings = (await all(store, "book/")).filter((b) => b.providerId === p.id).sort((a, b) => b.createdAt - a.createdAt);
  const done = bookings.filter((b) => b.status === "completed");
  return { provider: { ...publicProvider(p), status: p.status, phone: p.phone, email: p.email, payoutsEnabled: p.payoutsEnabled,
      stripeConnected: !!p.stripeAccountId, payouts: p.payouts || [] },
    bookings: bookings.map((b) => bookingView(b, "provider")),
    earnings: { currency: COUNTRIES[p.country].currency, jobs: done.length,
      gross: done.reduce((s, b) => s + b.quote.amount, 0), commission: done.reduce((s, b) => s + b.quote.commission, 0),
      net: done.reduce((s, b) => s + b.quote.provider - (b.payment.refunded ? Math.min(b.payment.refunded, b.quote.provider) : 0), 0),
      paidOut: (p.payouts || []).reduce((s, x) => s + x.amount, 0) } };
}
export async function updateProfile(store, d) {
  const p = await provider(store, d);
  if (d.about !== undefined) p.about = text(d.about, 1500);
  if (d.availability !== undefined) p.availability = text(d.availability, 300);
  if (d.city !== undefined && str(d.city, 80)) p.city = str(d.city, 80);
  if (d.services !== undefined) { const s = (Array.isArray(d.services) ? d.services : [d.services]).filter((x) => SERVICES.includes(x)); if (s.length) p.services = s; }
  if (d.priceFrom !== undefined) p.priceFrom = d.priceFrom === "" || d.priceFrom === null ? null : toCents(d.priceFrom);
  if (d.priceUnit !== undefined) p.priceUnit = ["job", "hour", "visit"].includes(d.priceUnit) ? d.priceUnit : "job";
  await save(store, "prov", p);
  return { ok: true };
}

// ---- customer search: only approved providers in launched countries; no claims where nobody is active ----
export async function search(store, d) {
  const cc = country(d.country);
  if (!COUNTRIES[cc].launched) return { providers: [], launched: false, country: cc };
  const city = str(d.city, 80).toLowerCase(), svc = SERVICES.includes(d.service) ? d.service : "";
  const ps = (await all(store, "prov/")).filter((p) => p.status === "approved" && p.country === cc
    && (!svc || p.services.includes(svc)) && (!city || p.city.toLowerCase().includes(city) || city.includes(p.city.toLowerCase())));
  const list = ps.map(publicProvider).sort((a, b) => (b.rating || 0) - (a.rating || 0) || b.reviewCount - a.reviewCount);
  if (d.maxPrice) { const m = toCents(d.maxPrice); return { providers: list.filter((p) => !p.priceFrom || p.priceFrom <= m), launched: true, country: cc }; }
  return { providers: list, launched: true, country: cc };
}
export async function providerProfile(store, d) {
  const p = await load(store, "prov", d.providerId);
  if (p.status !== "approved") fail(404, "This provider is not available.");
  return { provider: publicProvider(p) };
}

// ---- bookings ----
export async function createBooking(store, d) {
  if (d["bot-field"]) return { ok: true };
  const p = await load(store, "prov", d.providerId);
  if (p.status !== "approved") fail(409, "This provider is not taking bookings.");
  if (!COUNTRIES[p.country].launched) fail(409, "Bookings are not open in this country yet.");
  const service = SERVICES.includes(d.service) && p.services.includes(d.service) ? d.service : p.services[0];
  const b = { id: newId(), createdAt: Date.now(), lang: d.language === "es" ? "es" : "en", providerId: p.id, providerName: p.name,
    service, what: str(d.what, 200), details: text(d.details, 1500), city: str(d.city, 80) || p.city, country: p.country,
    currency: COUNTRIES[p.country].currency, date: /^\d{4}-\d{2}-\d{2}$/.test(d.date || "") ? d.date : "", time: str(d.time, 20),
    customer: { name: str(d.name, 80), phone: str(d.phone, 40), email: str(d.email, 120) },
    status: "requested", quote: null, payment: { mode: "none", status: "unpaid", refunded: 0 }, messages: [], history: [] };
  if (!b.what || !b.customer.name || !b.customer.phone) fail(400, "Describe the job and add your name and phone.");
  if (d.consent !== "yes") fail(400, "Please accept the terms.");
  const token = newToken(); b.tokenHash = hash(token);
  step(b, "requested", "customer");
  await save(store, "book", b);
  return { ok: true, bookingId: b.id, token };
}
async function asCustomer(store, d) {
  const b = await load(store, "book", d.bookingId);
  if (!tokenOk(d.token, b.tokenHash)) fail(403, "This private link is not valid.");
  return b;
}
async function asProvider(store, d) {
  const p = await provider(store, d);
  const b = await load(store, "book", d.bookingId);
  if (b.providerId !== p.id) fail(403, "This booking is not yours.");
  return { p, b };
}
export async function viewBooking(store, d) { return { booking: bookingView(await asCustomer(store, d), "customer") }; }

export async function respond(store, d) {
  const { p, b } = await asProvider(store, d);
  if (b.status !== "requested") fail(409, "This booking was already answered.");
  if (p.status !== "approved") fail(409, "Your account is not approved.");
  if (d.accept) {
    b.quote = split(toCents(d.price), commissionRate(b.country, b.service));
    b.quote.note = text(d.note, 300);
    step(b, "accepted", "provider");
  } else step(b, "declined", "provider");
  await save(store, "book", b);
  return { booking: bookingView(b, "provider") };
}
export async function message(store, d) {
  let b, from;
  if (d.providerId) { b = (await asProvider(store, d)).b; from = "provider"; } else { b = await asCustomer(store, d); from = "customer"; }
  const t = text(d.text, 1000);
  if (!t) fail(400, "Write a message.");
  if (b.messages.length >= 200) fail(409, "Too many messages on this booking.");
  b.messages.push({ from, text: t, at: Date.now() });
  await save(store, "book", b);
  return { ok: true };
}
// Payment: "test" marks the booking paid without moving money; real card payments go through the Stripe adapter.
export async function markPaid(store, bookingId, payment) {
  const b = await load(store, "book", bookingId);
  if (b.status === "paid" || b.status === "completed") return b;      // idempotent (webhook retries)
  if (b.status !== "accepted") fail(409, "This booking cannot be paid now.");
  b.payment = { ...b.payment, ...payment, status: "paid", paidAt: Date.now(), amount: b.quote.amount, commission: b.quote.commission };
  step(b, "paid", payment.mode === "test" ? "customer (test payment)" : "customer");
  await save(store, "book", b);
  return b;
}
export async function testPay(store, d) {
  const b = await asCustomer(store, d);
  if (b.status !== "accepted") fail(409, "This booking cannot be paid now.");
  return { booking: bookingView(await markPaid(store, b.id, { mode: "test", ref: "test_" + newId(8) }), "customer") };
}
export async function complete(store, d) {
  const { b } = await asProvider(store, d);
  if (b.status !== "paid") fail(409, "Only paid bookings can be completed.");
  step(b, "completed", "provider");
  b.payout = { status: "eligible", amount: b.quote.provider, currency: b.currency };
  await save(store, "book", b);
  return { booking: bookingView(b, "provider") };
}
export function refundDue(b, by, now = Date.now()) {
  if (b.status !== "paid") return 0;
  if (by === "provider" || by === "admin") return b.quote.amount;
  if (!b.date) return b.quote.amount;
  const hours = (Date.parse(b.date + "T09:00:00") - now) / 36e5;
  return hours >= CANCEL_FULL_REFUND_HOURS ? b.quote.amount : 0;
}
// refund(b, amount) is supplied by the payment adapter; for test payments it only records the refund.
export async function cancel(store, d, refund) {
  let b, by;
  if (d.adminOk) { b = await load(store, "book", d.bookingId); by = "admin"; }
  else if (d.providerId) { b = (await asProvider(store, d)).b; by = "provider"; }
  else { b = await asCustomer(store, d); by = "customer"; }
  if (!["requested", "accepted", "paid"].includes(b.status)) fail(409, "This booking cannot be cancelled now.");
  const amount = refundDue(b, by);
  if (b.status === "paid" && amount === 0 && by === "customer") fail(409, `Paid bookings can be cancelled by the customer up to ${CANCEL_FULL_REFUND_HOURS} hours before the date. Message the provider or Knook Hub.`);
  if (amount > 0) {
    const r = await refund(b, amount);
    b.payment.refunded = amount; b.payment.refundRef = r.ref; b.payment.status = "refunded";
    step(b, "refunded", by);
  } else step(b, "cancelled", by);
  await save(store, "book", b);
  return { booking: bookingView(b, by) };
}
export async function review(store, d) {
  const b = await asCustomer(store, d);
  if (b.status !== "completed") fail(409, "You can review once the job is completed.");
  if (b.review) fail(409, "You already reviewed this booking.");
  const stars = parseInt(d.stars, 10);
  if (!(stars >= 1 && stars <= 5)) fail(400, "Choose 1 to 5 stars.");
  b.review = { stars, text: text(d.text, 600), at: Date.now() };
  const p = await load(store, "prov", b.providerId);
  p.reviews = (p.reviews || []).concat([{ bookingId: b.id, ...b.review }]);   // verified: tied to a completed, paid booking
  await save(store, "book", b); await save(store, "prov", p);
  return { ok: true };
}

// ---- admin ----
export async function adminProviders(store) {
  return { providers: (await all(store, "prov/")).sort((a, b) => b.createdAt - a.createdAt)
    .map(({ tokenHash, ...p }) => p) };
}
export async function setProviderStatus(store, d) {
  const p = await load(store, "prov", d.providerId);
  if (!["approved", "suspended", "pending"].includes(d.status)) fail(400, "Unknown status.");
  p.status = d.status; if (d.status === "approved") p.approvedAt = Date.now();
  let token;
  if (d.newLink) { token = newToken(); p.tokenHash = hash(token); }   // the owner can send a fresh private link
  await save(store, "prov", p);
  return { ok: true, token };
}
export async function adminBookings(store) {
  return { bookings: (await all(store, "book/")).sort((a, b) => b.createdAt - a.createdAt).map((b) => bookingView(b, "admin")) };
}
// Simulated payout (test mode only): records that the provider's share was sent; no money moves.
export async function simulatePayout(store, d) {
  const b = await load(store, "book", d.bookingId);
  if (b.status !== "completed" || b.payout?.status !== "eligible") fail(409, "Only completed bookings with an eligible payout.");
  if (b.payment.mode !== "test") fail(409, "Real payouts are sent by Stripe, not from here.");
  b.payout.status = "sent (simulated)"; b.payout.at = Date.now();
  const p = await load(store, "prov", b.providerId);
  p.payouts = (p.payouts || []).concat([{ bookingId: b.id, amount: b.payout.amount, currency: b.currency, at: b.payout.at, simulated: true }]);
  await save(store, "book", b); await save(store, "prov", p);
  return { ok: true };
}
export async function metrics(store) {
  const [jobs, provs, books] = await Promise.all([all(store, "job/"), all(store, "prov/"), all(store, "book/")]);
  const paidLike = books.filter((b) => ["paid", "completed", "refunded"].includes(b.status) && b.payment.status !== "unpaid");
  const money = { gross: 0, commission: 0, refunds: 0, net: 0 }, byCountry = {}, byService = {};
  for (const b of paidLike) {
    const refunded = b.payment.refunded || 0;
    const keptCommission = refunded >= b.quote.amount ? 0 : b.quote.commission;
    money.gross += b.quote.amount; money.refunds += refunded; money.commission += b.quote.commission; money.net += keptCommission;
    for (const [m, k] of [[byCountry, b.country], [byService, b.service]]) {
      m[k] = m[k] || { bookings: 0, gross: 0, net: 0, currency: b.currency };
      m[k].bookings++; m[k].gross += b.quote.amount; m[k].net += keptCommission;
    }
  }
  const count = (s) => books.filter((b) => b.status === s).length;
  const customers = new Set(books.map((b) => (b.customer.email || b.customer.phone).toLowerCase())).size;
  return {
    visits: null,                                   // not connected: no analytics source yet
    customerRegistrations: customers, providerRegistrations: provs.length,
    activeProviders: provs.filter((p) => p.status === "approved").length, pendingProviders: provs.filter((p) => p.status === "pending").length,
    quoteRequests: jobs.length, bookingRequests: books.length,
    confirmedBookings: books.filter((b) => ["accepted", "paid", "completed"].includes(b.status)).length,
    paidBookings: paidLike.length, completedBookings: count("completed"), cancelled: count("cancelled") + count("declined"),
    refunded: count("refunded"), money, byCountry, byService,
    testMoney: paidLike.some((b) => b.payment.mode === "test"),
    conversion: books.length ? Math.round((paidLike.length / books.length) * 1000) / 10 : null,
  };
}
