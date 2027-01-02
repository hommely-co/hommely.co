// Email check: sorts messages from a customer's own mailbox (or an email file they upload) into receipts,
// warranty and protection-plan emails, and claim updates, and notices purchases paid by card, whose card may
// add its own protection. Plain rules over the text: email content is never given to an AI as instructions.
// Every value kept comes with the words it was found in, and nothing is guessed: no dates from term lengths,
// no card coverage, no claim outcomes.
import { findAmount, findOrder, sellerOf } from "./match.mjs";

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const around = (s, i, len) => String(s).slice(Math.max(0, i - 60), i + len + 60).replace(/\s+/g, " ").trim();

const RECEIPT = /\b(receipt|order confirm|your order|order #|invoice|purchase|recibo|factura|pedido|compra|confirmacion de (tu )?pedido)\b/;
const WARRANTY = /\b(extended warranty|warranty|protection plan|product registration|registered your|service contract|service agreement|applecare|squaretrade|asurion|allstate protection|geek squad protection|garantia|plan de proteccion|registro de (tu )?producto|contrato de servicio)\b/;
const WARRANTY_REAL = /\b(thank you for registering|thanks for registering|your registration|registration (is )?(confirmed|complete)|your (protection )?plan|your coverage|plan (number|no|#)|contract (number|no|#)|certificate|confirmation|welcome to|you're covered|you are covered|gracias por registrar|tu registro|tu plan|tu cobertura|confirmacion|certificado)\b/;
const EXTENDED = /\b(extended warranty|protection plan|service contract|service agreement|applecare|squaretrade|asurion|allstate protection|geek squad protection|garantia extendida|plan de proteccion|contrato de servicio)\b/;
const CLAIM = /\b(claim|case (number|no|#|id)|your case|ticket|service request|repair request|rma|return authori[sz]ation|reclamacion|reclamo|siniestro|numero de caso|tu caso|solicitud de (servicio|reparacion))\b/;
const INSURANCE = /\b(insurance|insurer|policy|seguro|aseguradora|poliza|siniestro)\b/;
const CARD_BENEFIT = /\b(card ?benefits?|cardholder benefits?|purchase protection|purchase security|extended protection|eclaims|card ?benefit ?services|beneficios? de (la |tu )?tarjeta|proteccion de compras?)\b/;
const MARKETING = /\b(limited time|shop now|% off|sale ends|buy now|compra ahora|oferta|descuento)\b/;

const NET = [[/visa/i, "Visa"], [/master ?card/i, "Mastercard"], [/amex|american express/i, "American Express"], [/discover/i, "Discover"]];
// "Visa ending in 1234", "card ending 1234", "Mastercard ****1234", "tarjeta terminada en 1234"
export function findCard(text) {
  const s = String(text || "");
  const re = /(visa|master ?card|amex|american express|discover|credit card|debit card|card|tarjeta(?: de cr[eé]dito| de d[eé]bito)?)[^\n\d]{0,25}?(?:ending(?: in)?|ends in|terminada en|que termina en|[*•x]{2,}\s?)\s*(\d{4})\b/gi;
  const m = re.exec(s);
  if (!m) return null;
  let network = ""; for (const [r, n] of NET) if (r.test(m[1])) { network = n; break; }
  return { network, last4: m[2], ex: around(s, m.index, m[0].length) };
}
const num = (re, s) => { const m = re.exec(s); return m && /\d/.test(m[m.length - 1]) ? { v: m[m.length - 1], ex: around(s, m.index, m[0].length) } : null; };
const PLAN_NO = /\b(plan|contract|agreement|certificate|registration|protection plan|contrato|certificado|registro|plan de proteccion)\s*(?:number|no\.?|#|n[ºo°.]+|num(?:ero)?|id)\s*[:#]?\s*([A-Z0-9][A-Z0-9-]{4,30})/i;
const CLAIM_NO = /\b(claim|case|ticket|service request|request|rma|reference|ref|reclamaci[oó]n|reclamo|siniestro|caso|solicitud|referencia)\s*(?:number|no\.?|#|id|n[ºo°.]+|num(?:ero)?)\s*[:#]?\s*([A-Z0-9][A-Z0-9-]{3,30})/i;
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12, ene: 1, abr: 4, ago: 8, dic: 12, enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 };
const iso = (y, m, d) => { const dt = new Date(Date.UTC(+y, m - 1, +d)); return dt.getUTCMonth() === m - 1 && dt.getUTCDate() === +d && +y > 1990 && +y < 2100 ? dt.toISOString().slice(0, 10) : ""; };
// Only dates that can't be misread: 2028-03-05, March 5, 2028, 5 March 2028, 5 de marzo de 2028. Never 03/05/2028.
const FULL = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const monthOf = (w) => { const n = norm(w); return MONTHS[n] || (n.length >= 3 ? FULL.findIndex((f) => f.startsWith(n)) + 1 : 0); };
export function readDate(s) {
  let m = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(s); if (m) return iso(m[1], +m[2], m[3]);
  m = /\b([a-z]{3,10})\.?\s+(\d{1,2}),?\s+(\d{4})\b/i.exec(s); if (m && monthOf(m[1])) return iso(m[3], monthOf(m[1]), m[2]);
  m = /\b(\d{1,2})\s+(?:de\s+)?([a-z]{3,10})\.?,?\s+(?:de\s+)?(\d{4})\b/i.exec(s); if (m && monthOf(m[2])) return iso(m[3], monthOf(m[2]), m[1]);
  return "";
}
const END = /\b(expires?(?: on)?|expiration(?: date)?|valid (?:until|through|thru)|coverage ends(?: on)?|ends on|end date|covered (?:until|through)|vence(?: el)?|vencimiento|v[aá]lid[oa] hasta|cobertura hasta)\s*[:\-]?\s*([^\n]{6,40})/i;
function findEnd(s) {
  const m = END.exec(s); if (!m) return null;
  const d = readDate(m[2]); return d ? { date: d, ex: around(s, m.index, m[0].length) } : null;
}
const STATUS = [["needs_info", /\b(more information|additional (documents|information)|we need|please (send|provide|upload)|informacion adicional|documentos adicionales|necesitamos)\b/], ["denied", /\b(denied|declined|rejected|not covered|rechazad|denegad|no (esta )?cubiert)\w*/], ["approved", /\b(approved|has been accepted|aprobad)\w*/], ["closed", /\b(closed|resolved|cerrad|resuelt)\w*/], ["shipped", /\b(shipped|on its way|shipping label|enviad|etiqueta de envio)\w*/], ["received", /\b(received|opened|submitted|we got your|recibid|abiert|registrad)\w*/]];

// msg: { id, from, subject, date (ISO), text, attachments: [{ id, name, mime }] }
export function classify(msg) {
  const subject = String(msg.subject || ""), text = String(msg.text || ""), body = subject + "\n" + text;
  const low = norm(body), subj = norm(subject), s = sellerOf(msg.from);
  const base = { subject: subject.slice(0, 200), seller: s.name || s.domain || "", sellerDomain: s.domain, date: msg.date ? String(msg.date).slice(0, 10) : "", excerpt: text.replace(/\s+/g, " ").trim().slice(0, 240) };
  const att = (msg.attachments || []).find((a) => /pdf|image/.test(a.mime || "") || /\.(pdf|jpe?g|png|webp)$/i.test(a.name || ""));
  base.attachment = att ? { id: att.id, name: String(att.name || "").slice(0, 160), mime: att.mime || "" } : null;
  const card = findCard(body);

  const claimNo = num(CLAIM_NO, body);
  if ((CLAIM.test(subj) || (CLAIM.test(low) && claimNo)) && !MARKETING.test(subj)) {
    let status = ""; for (const [k, re] of STATUS) if (re.test(low)) { status = k; break; }
    return { ...base, type: "claim", claimNo: claimNo?.v || "", claimNoEx: claimNo?.ex || "", status, claimType: INSURANCE.test(low) ? "insurance" : "warranty", cardBenefit: CARD_BENEFIT.test(low), card, why: ["claim_words", ...(claimNo ? ["claim_number"] : []), ...(status ? ["status"] : [])] };
  }
  const planNo = num(PLAN_NO, body);
  if (WARRANTY.test(low) && (planNo || WARRANTY_REAL.test(low)) && !(MARKETING.test(subj) && !planNo)) {
    return { ...base, type: "warranty", extended: EXTENDED.test(low), planNo: planNo?.v || "", planNoEx: planNo?.ex || "", end: findEnd(body), card, amount: findAmount(body), why: ["warranty_words", ...(planNo ? ["plan_number"] : [])] };
  }
  const amount = findAmount(body), orderNo = findOrder(body);
  if (RECEIPT.test(low) && (amount || orderNo) && !(MARKETING.test(subj) && !orderNo)) {
    return { ...base, type: "receipt", amount, orderNo, card, why: ["receipt_words", ...(orderNo ? ["order"] : []), ...(amount ? ["amount"] : []), ...(card ? ["card"] : [])] };
  }
  return null;
}

// Mailbox searches for one scan. Gmail gets a date window; Graph $search can't be combined with a date filter,
// so Outlook results are cut to the window after they come back.
export const CATEGORIES = {
  receipt: { g: '(receipt OR "order confirmation" OR invoice OR "your order" OR recibo OR factura OR "confirmación de pedido")', o: "receipt OR invoice OR \\\"order confirmation\\\" OR recibo OR factura" },
  warranty: { g: '(warranty OR "protection plan" OR "product registration" OR "service contract" OR AppleCare OR garantía OR "plan de protección" OR "registro de producto")', o: "warranty OR \\\"protection plan\\\" OR \\\"product registration\\\" OR garantía" },
  claim: { g: '(claim OR "case number" OR RMA OR "return authorization" OR "service request" OR reclamación OR reclamo OR siniestro OR "número de caso")', o: "claim OR \\\"case number\\\" OR RMA OR reclamación OR siniestro" },
  card: { g: '("card ending" OR "ending in" OR "terminada en" OR "purchase protection" OR "card benefit" OR "beneficios de tu tarjeta")', o: "\\\"card ending\\\" OR \\\"purchase protection\\\" OR \\\"card benefit\\\" OR \\\"terminada en\\\"" },
};
export function scanQueries(months, now = Date.now()) {
  const m = [3, 12, 24, 240].includes(Number(months)) ? Number(months) : 12;
  const after = new Date(now - m * 30.44 * 864e5).toISOString().slice(0, 10);
  return Object.entries(CATEGORIES).map(([cat, q]) => ({ cat, gmail: `${q.g} after:${after.replaceAll("-", "/")} -category:promotions -category:social`, outlook: `"${q.o}"`, after }));
}

// ---------- email files (.eml) ----------
// A small MIME reader for emails the customer saves from their mail app. Only text parts and attachments are kept.
const dec = (buf, cs) => { try { return new TextDecoder(/^(utf-?8|us-ascii|ascii)$/i.test(cs || "") || !cs ? "utf-8" : cs).decode(buf); } catch { return new TextDecoder("latin1").decode(buf); } };
const b64 = (s) => Uint8Array.from(atob(String(s).replace(/[^A-Za-z0-9+/=]/g, "")), (c) => c.charCodeAt(0));
function qp(s) {
  const out = []; s = s.replace(/=\r?\n/g, "");
  for (let i = 0; i < s.length; i++) { if (s[i] === "=" && /^[0-9A-F]{2}$/i.test(s.slice(i + 1, i + 3))) { out.push(parseInt(s.slice(i + 1, i + 3), 16)); i += 2; } else out.push(s.charCodeAt(i) & 255); }
  return Uint8Array.from(out);
}
export function decodeWords(s) {
  return String(s || "").replace(/\?=\s+=\?/g, "?==?").replace(/=\?([^?]+)\?([bq])\?([^?]*)\?=/gi, (_, cs, enc, txt) => {
    try { return dec(enc.toLowerCase() === "b" ? b64(txt) : qp(txt.replace(/_/g, " ")), cs); } catch { return txt; }
  });
}
function headers(block) {
  const h = {}; let last = "";
  for (const ln of block.split(/\r?\n/)) {
    if (/^\s/.test(ln) && last) { h[last] += " " + ln.trim(); continue; }
    const i = ln.indexOf(":"); if (i < 1) continue;
    last = ln.slice(0, i).trim().toLowerCase(); h[last] = (h[last] ? h[last] + ", " : "") + ln.slice(i + 1).trim();
  }
  return h;
}
const param = (v, k) => { const m = new RegExp(`${k}\\*?=\\s*(?:"([^"]*)"|([^;\\s]+))`, "i").exec(v || ""); return m ? decodeWords(m[1] ?? m[2]).replace(/^utf-8''/i, (x) => x) : ""; };
export const htmlText = (h) => String(h).replace(/<(script|style|head)[\s\S]*?<\/\1>/gi, " ").replace(/<br\s*\/?>|<\/(p|div|tr|li|h\d)>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
function walk(raw, out, depth = 0) {
  if (depth > 8) return;
  const split = raw.search(/\r?\n\r?\n/), h = headers(split < 0 ? raw : raw.slice(0, split)), body = split < 0 ? "" : raw.slice(split).replace(/^\r?\n\r?\n/, "");
  const ct = (h["content-type"] || "text/plain").toLowerCase(), cte = (h["content-transfer-encoding"] || "").toLowerCase().trim();
  if (ct.startsWith("multipart/")) {
    const bd = param(h["content-type"], "boundary"); if (!bd) return;
    const parts = body.split("--" + bd); parts.shift();
    for (const p of parts) { if (p.startsWith("--")) break; walk(p.replace(/^\r?\n/, ""), out, depth + 1); }
    return;
  }
  const bytes = cte === "base64" ? b64(body) : cte === "quoted-printable" ? qp(body) : Uint8Array.from(body, (c) => c.charCodeAt(0) & 255);
  const name = param(h["content-disposition"], "filename") || param(h["content-type"], "name");
  const isAtt = /attachment/i.test(h["content-disposition"] || "") || (name && !ct.startsWith("text/"));
  if (isAtt) { out.attachments.push({ id: "a" + out.attachments.length, name: name || "attachment", mime: ct.split(";")[0].trim(), bytes }); return; }
  if (ct.startsWith("text/plain")) out.plain.push(dec(bytes, param(h["content-type"], "charset")));
  else if (ct.startsWith("text/html")) out.html.push(dec(bytes, param(h["content-type"], "charset")));
  else if (ct.startsWith("message/rfc822")) walk(new TextDecoder("latin1").decode(bytes), out, depth + 1);
}
// bytes: Uint8Array of an .eml file. Returns the same shape mailbox messages have, plus attachment bytes.
export function parseEml(bytes) {
  const raw = new TextDecoder("latin1").decode(bytes);
  const split = raw.search(/\r?\n\r?\n/);
  const h = headers(split < 0 ? raw : raw.slice(0, split));
  if (!h.from && !h.subject && !h.date) return null;
  const out = { plain: [], html: [], attachments: [] };
  walk(raw, out);
  const d = Date.parse(h.date || "");
  return { id: "", from: decodeWords(h.from || ""), subject: decodeWords(h.subject || ""), date: Number.isFinite(d) ? new Date(d).toISOString() : "", text: (out.plain.join("\n") || htmlText(out.html.join("\n"))).slice(0, 100000), attachments: out.attachments };
}

// A faithful text copy of an email, for when it has no attachment to keep. Labelled as a copy made by Passport.
export function emailCopyBlocks(msg, lang = "en", madeOn = "") {
  const es = lang === "es";
  return [
    { t: "h1", text: String(msg.subject || (es ? "Correo" : "Email")).slice(0, 200) },
    { t: "row", text: `${es ? "De" : "From"}: ${msg.from || ""}` },
    { t: "row", text: `${es ? "Fecha" : "Date"}: ${msg.date || ""}` },
    { t: "box", text: es ? `Copia en texto del correo, hecha por Home Passport el ${madeOn}. El correo original sigue en tu buzón.` : `Text copy of the email, made by Home Passport on ${madeOn}. The original email is still in your mailbox.` },
    ...String(msg.text || "").slice(0, 20000).split(/\n+/).filter((l) => l.trim()).map((l) => ({ t: "p", text: l.trim() })),
  ];
}
