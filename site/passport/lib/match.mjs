// "Find where I bought it": builds a mailbox search from what the item record already has, then reads the
// messages that come back and explains why each one may be the purchase. It only suggests; the person confirms.
// A model number is never treated as a serial number, and most receipts carry no serial number at all.
const clean = (s) => String(s || "").replace(/["()\\]/g, " ").replace(/\s+/g, " ").trim();
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function searchTerms(item) {
  const t = [];
  if (item.orderNo) t.push(clean(item.orderNo));
  if (item.model) t.push(clean(item.model));
  if (item.brand) t.push(clean(item.brand));
  if (!item.model && item.name) t.push(...clean(item.name).split(" ").filter((w) => w.length > 3).slice(0, 3));
  return [...new Set(t.filter(Boolean))].slice(0, 5);
}
const WORDS = ["receipt", "order", "invoice", "purchase", "recibo", "pedido", "factura", "compra", "orden"];
// Gmail search syntax. Dates: a window around the approximate purchase date when known.
export function gmailQuery(item, { after = "", before = "" } = {}) {
  const terms = searchTerms(item), q = [];
  if (terms.length) q.push("(" + terms.map((w) => `"${w}"`).join(" OR ") + ")");
  if (item.seller) q.push(`("${clean(item.seller)}" OR from:${clean(item.seller).split(" ")[0].toLowerCase()})`);
  q.push("(" + WORDS.join(" OR ") + ")");
  if (after) q.push("after:" + after.replaceAll("-", "/"));
  if (before) q.push("before:" + before.replaceAll("-", "/"));
  return q.join(" ");
}
// Microsoft Graph $search (KQL). Graph does not allow $filter by date together with $search, so dates are checked after.
export function outlookSearch(item) {
  const terms = searchTerms(item);
  return `"${[...terms, ...(item.seller ? [clean(item.seller)] : [])].slice(0, 4).join(" OR ") || "receipt"}"`;
}
export function dateWindow(item, days = 45) {
  if (!item.purchaseDate) return {};
  const t = Date.parse(item.purchaseDate + "T00:00:00Z");
  return { after: new Date(t - days * 864e5).toISOString().slice(0, 10), before: new Date(t + days * 864e5).toISOString().slice(0, 10) };
}

const CUR = [[/CA\$|C\$|CAD/i, "CAD"], [/US\$|USD/i, "USD"], [/€|EUR/i, "EUR"], [/£|GBP/i, "GBP"], [/MX\$|MXN/i, "MXN"], [/COP/i, "COP"], [/AU\$|AUD/i, "AUD"]];
export function findAmount(textStr) {
  const re = /(total|order total|grand total|amount paid|amount charged|importe|total pagado|monto)[^\d$€£a-z]{0,12}((?:CA\$|US\$|C\$|MX\$|AU\$|\$|€|£|CAD|USD|EUR|GBP|MXN|COP|AUD)?\s?-?\d{1,3}(?:[,. ]\d{3})*(?:[.,]\d{2})?)\s?(CAD|USD|EUR|GBP|MXN|COP|AUD)?/gi;
  let m, best = null;
  while ((m = re.exec(textStr))) {
    const raw = m[2], tail = m[3] || "", num = raw.replace(/[^\d.,-]/g, "");
    let val;
    if (/,\d{2}$/.test(num) && !/\.\d{2}$/.test(num)) val = Number(num.replace(/\./g, "").replace(",", ".")); else val = Number(num.replace(/,/g, ""));
    if (!Number.isFinite(val) || val <= 0) continue;
    let cur = ""; for (const [r, c] of CUR) if (r.test(raw + " " + tail)) { cur = c; break; }
    const cand = { amount: Math.round(val * 100) / 100, cur: cur || "", label: m[1] };
    if (!best || /grand|order total|amount/i.test(m[1])) best = cand;
  }
  return best;
}
export function findOrder(textStr) {
  const m = /(order|pedido|orden|invoice|factura)\s*(?:number|no\.?|n[.ºo°]+|#|num(?:ber|ero)?)?\s*[:#]?\s*([A-Z0-9][A-Z0-9-]{4,30})/i.exec(textStr);
  return m && /\d/.test(m[2]) ? m[2] : "";
}
export function sellerOf(from) {
  const m = /^\s*"?([^"<]*?)"?\s*<([^>]+)>/.exec(from || ""), name = m ? m[1].trim() : "", addr = m ? m[2] : String(from || "");
  const dom = (addr.split("@")[1] || "").toLowerCase().replace(/^(mail|email|e|info|orders?|noreply|no-reply|mg|em|news)\./, "");
  return { name, domain: dom };
}

// messages: [{ id, from, subject, date (ISO), text, attachments: [{ id, name, mime }] }]
export function candidates(item, messages) {
  const out = [], model = norm(item.model), serial = norm(item.serial), brand = norm(item.brand), order = norm(item.orderNo), seller = norm(item.seller);
  for (const msg of messages) {
    const body = `${msg.subject || ""}\n${msg.text || ""}`, low = norm(body), why = [];
    let score = 0;
    if (order && low.includes(order)) { why.push("order"); score += 5; }
    if (model && model.length >= 3 && low.includes(model)) { why.push("model"); score += 3; }
    if (serial && serial.length >= 5 && low.includes(serial)) { why.push("serial"); score += 4; } // only when the serial is actually written in the message
    if (brand && low.includes(brand)) { why.push("brand"); score += 1; }
    const s = sellerOf(msg.from);
    if (seller && (norm(s.name).includes(seller) || s.domain.includes(seller.replace(/\s+/g, "")))) { why.push("seller"); score += 2; }
    if (item.purchaseDate && msg.date) {
      const days = Math.abs(Date.parse(msg.date) - Date.parse(item.purchaseDate + "T12:00:00Z")) / 864e5;
      if (days <= 3) { why.push("date"); score += 2; } else if (days <= 30) { why.push("near_date"); score += 1; }
    }
    if (/receipt|order confirm|invoice|your order|recibo|factura|pedido|confirmaci/i.test(body)) { why.push("receipt_words"); score += 1; }
    const pdf = (msg.attachments || []).find((a) => /pdf|image/.test(a.mime || "") || /\.(pdf|jpe?g|png)$/i.test(a.name || ""));
    if (pdf) score += 1;
    if (score < 3 || !why.some((w) => ["order", "model", "serial", "brand", "seller"].includes(w))) continue;
    out.push({ messageId: msg.id, seller: s.name || s.domain || "", sellerDomain: s.domain, date: msg.date ? msg.date.slice(0, 10) : "", subject: String(msg.subject || "").slice(0, 200), amount: findAmount(body), orderNo: findOrder(body), attachment: pdf ? { id: pdf.id, name: pdf.name, mime: pdf.mime } : null, why, score, excerpt: String(msg.text || "").replace(/\s+/g, " ").slice(0, 240) });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 10);
}
