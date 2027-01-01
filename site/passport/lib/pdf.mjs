// A small, dependency-free PDF writer for text documents (claim summaries). Works in the browser and in Node.
// Uses the standard Helvetica fonts with WinAnsi encoding, so English and Spanish accents print correctly.
const WIN = { "€": 0x80, "‚": 0x82, "„": 0x84, "…": 0x85, "•": 0x95, "–": 0x96, "—": 0x97, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "™": 0x99 };
function bytesOf(s) {
  const out = [];
  for (const ch of s) { const c = ch.codePointAt(0); if (WIN[ch]) out.push(WIN[ch]); else if (c < 256 && c >= 32) out.push(c); else if (ch === "\t") out.push(32); else out.push(63); }
  return out;
}
const esc = (b) => b.map((c) => (c === 40 || c === 41 || c === 92 ? "\\" + String.fromCharCode(c) : String.fromCharCode(c))).join("");
// Approximate Helvetica widths (per 1000 em) for wrapping.
const W = (c) => (c === 32 ? 278 : c === 105 || c === 108 || c === 106 || c === 39 || c === 46 || c === 44 || c === 58 || c === 59 || c === 124 ? 240 : c === 102 || c === 116 || c === 114 || c === 73 ? 320 : c === 109 || c === 119 || c === 77 || c === 87 ? 840 : c >= 65 && c <= 90 ? 680 : c >= 48 && c <= 57 ? 556 : 540);
const width = (b, size, bold) => b.reduce((n, c) => n + W(c), 0) * size / 1000 * (bold ? 1.06 : 1);
function wrap(textStr, size, max, bold) {
  const lines = [];
  for (const para of String(textStr ?? "").split("\n")) {
    const words = para.split(/ +/); let cur = "";
    for (const w of words) {
      const next = cur ? cur + " " + w : w;
      if (width(bytesOf(next), size, bold) <= max) { cur = next; continue; }
      if (cur) lines.push(cur);
      cur = w;
      while (width(bytesOf(cur), size, bold) > max) { let i = cur.length - 1; while (i > 1 && width(bytesOf(cur.slice(0, i)), size, bold) > max) i--; lines.push(cur.slice(0, i)); cur = cur.slice(i); }
    }
    lines.push(cur);
  }
  return lines;
}

// blocks: [{ t: "h1"|"h2"|"p"|"small"|"li"|"row"|"gap"|"box", text }]. footer: text on every page.
export function makePdf(blocks, { footer = "", title = "Document" } = {}) {
  const PW = 595.28, PH = 841.89, M = 50, maxW = PW - 2 * M, pages = [];
  let ops = [], y = PH - M;
  const newPage = () => { if (ops.length) pages.push(ops); ops = []; y = PH - M; };
  const line = (s, size, bold, x = M, color = "0.17 0.15 0.13") => { ops.push(`BT /${bold ? "F2" : "F1"} ${size} Tf ${color} rg ${x.toFixed(1)} ${y.toFixed(1)} Td (${esc(bytesOf(s))}) Tj ET`); };
  const need = (h) => { if (y - h < M + 24) newPage(); };
  const S = { h1: [18, true, 8, 26], h2: [12.5, true, 14, 18], p: [10, false, 2, 14], small: [8.5, false, 2, 12], li: [10, false, 1, 14], row: [9.5, false, 1, 13.5], box: [9, false, 4, 12.5] };
  for (const b of blocks) {
    if (b.t === "gap") { y -= 8; continue; }
    const [size, bold, before, lh] = S[b.t] || S.p, indent = b.t === "li" || b.t === "row" ? 14 : b.t === "box" ? 8 : 0;
    const lines = wrap(b.t === "li" ? b.text : b.text, size, maxW - indent - (b.t === "box" ? 8 : 0), bold);
    y -= before;
    if (b.t === "h2") need(lh * 2 + 10);
    if (b.t === "box") {
      const h = lines.length * lh + 10; need(h);
      ops.push(`0.98 0.95 0.9 rg ${M} ${(y - h + lh - 2).toFixed(1)} ${maxW} ${h.toFixed(1)} re f`);
    }
    lines.forEach((ln, i) => {
      need(lh); y -= i === 0 && b.t !== "box" ? 0 : 0;
      if (b.t === "li" && i === 0) line("•", size, false, M + 3);
      line(ln, size, bold, M + indent, b.t === "small" ? "0.42 0.38 0.35" : b.t === "h1" || b.t === "h2" ? "0.11 0.23 0.18" : "0.17 0.15 0.13");
      y -= lh;
    });
    if (b.t === "h2") { ops.push(`0.72 0.58 0.35 RG 0.6 w ${M} ${(y + lh - 4).toFixed(1)} m ${PW - M} ${(y + lh - 4).toFixed(1)} l S`); }
  }
  pages.push(ops);
  const objs = [];
  const add = (s) => { objs.push(s); return objs.length; };
  const f1 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  const f2 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  const pagesId = objs.length + 1; objs.push(null);
  const kids = [];
  pages.forEach((p, i) => {
    const foot = `BT /F1 8 Tf 0.42 0.38 0.35 rg ${M} 28 Td (${esc(bytesOf(`${footer}  ·  ${i + 1}/${pages.length}`))}) Tj ET`;
    const content = [...p, foot].join("\n");
    const cid = add(`<< /Length ${bytesOf(content).length} >>\nstream\n${content}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${cid} 0 R >>`));
  });
  objs[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map((k) => k + " 0 R").join(" ")}] /Count ${kids.length} >>`;
  const info = add(`<< /Title (${esc(bytesOf(title))}) /Producer (Home Passport by Hommely) >>`);
  const cat = add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
  let out = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";
  const offsets = [];
  objs.forEach((o, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("");
  out += `trailer\n<< /Size ${objs.length + 1} /Root ${cat} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  // Every char in `out` is already a single byte (0–255).
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
  return bytes;
}

// The claim package as PDF blocks.
export function claimPdf(p, fmtMoney) {
  const L = p.L, B = [];
  B.push({ t: "h1", text: L.title }, { t: "p", text: (p.claim.title || p.claim.typeLabel) + (p.claim.provider ? " · " + p.claim.provider : "") }, { t: "small", text: `${L.prepared} ${p.preparedAt}` }, { t: "box", text: L.notice });
  const meta = [[L.ref, p.claim.reference], [L.incident, p.claim.incidentDate], [L.discovered, p.claim.discoveredDate], [L.where, p.claim.where]].filter(([, v]) => v);
  for (const [k, v] of meta) B.push({ t: "row", text: `${k}: ${v}` });
  B.push({ t: "h2", text: L.draft }, { t: "p", text: p.letter });
  B.push({ t: "h2", text: L.timeline }); for (const t of p.timeline) B.push({ t: "li", text: `${t.date || "—"}${t.time ? " " + t.time : ""} — ${t.text}${t.attachment ? ` [#${t.attachment}]` : ""}` });
  if (p.items.length) { B.push({ t: "h2", text: L.items }); for (const i of p.items) { B.push({ t: "p", text: i.name || "—" }); for (const f of i.facts) B.push({ t: "row", text: `${f.k}: ${f.v}   (${f.src})` }); } }
  B.push({ t: "h2", text: L.amounts });
  for (const a of p.amounts) B.push({ t: "li", text: `${a.kindLabel}: ${a.label} — ${fmtMoney(a.money, p.lang)}${a.attachment ? ` [#${a.attachment}]` : ""}` });
  for (const t of p.totals) B.push({ t: "row", text: `${L.total} ${t.cur}: ${fmtMoney({ amount: t.documented, cur: t.cur }, p.lang)}${t.estimated ? `  + ${L.kind.estimate}: ${fmtMoney({ amount: t.estimated, cur: t.cur }, p.lang)}` : ""}` });
  if (p.multiCurrency) B.push({ t: "small", text: L.noTotal });
  if (p.protections.length) { B.push({ t: "h2", text: L.protection }); for (const x of p.protections) B.push({ t: "li", text: `${x.label} ${x.dates ? "(" + x.dates + ")" : ""}: ${x.on}` }); }
  B.push({ t: "h2", text: L.attachments }); for (const a of p.attachments) B.push({ t: "li", text: `#${a.n}  ${a.name}  →  ${a.file}` });
  B.push({ t: "h2", text: L.missing }); for (const m of p.missing) B.push({ t: "li", text: "☐ ".replace("☐", "[ ]") + m });
  if (p.deadlines.length) { B.push({ t: "h2", text: L.deadlines }); for (const d of p.deadlines) B.push({ t: "li", text: `${d.date} — ${d.label} (${d.source || "—"}; ${d.confirmedBy})` }); }
  if (p.followUps.length) { B.push({ t: "h2", text: L.follow }); for (const f of p.followUps) B.push({ t: "li", text: `[${f.done ? "x" : " "}] ${f.text}${f.due ? " · " + f.due : ""}` }); }
  return makePdf(B, { footer: "Home Passport · Hommely", title: L.title });
}
