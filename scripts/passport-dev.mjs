// Local preview of Home Passport with everything in memory: node scripts/passport-dev.mjs [port]
// Sign-in codes are printed here and available at /__dev/code?email=… (local only).
// With PASSPORT_DEV_FAKE_AI=1 a stand-in reader returns a synthetic, clearly fake receipt reading, to exercise the review screen.
process.env.HOMFETTI_MEMORY = "1";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname, normalize } from "node:path";
const root = new URL("../site/", import.meta.url).pathname, port = Number(process.argv[2]) || 8787;
const codes = new Map(), log = console.log;
console.log = (...a) => { if (a[0] === "code for") codes.set(a[1], a[2]); log(...a); };
if (process.env.PASSPORT_DEV_FAKE_AI) {
  const fake = http.createServer(async (req, res) => {
    let b = ""; for await (const c of req) b += c;
    const isPdf = b.includes('"application/pdf"');
    const out = isPdf ? { docKind: "receipt", readable: true, summary: "Sample electronics receipt (synthetic)", possibleIdentity: "", fields: [
      { key: "seller", value: "Sample Electronics Co.", confidence: "high", page: 1, excerpt: "SAMPLE ELECTRONICS CO." },
      { key: "purchaseDate", value: "2026-11-27", confidence: "high", page: 1, excerpt: "Date: 2026-11-27" },
      { key: "orderNo", value: "SE-448812", confidence: "high", page: 1, excerpt: "Order SE-448812" },
      { key: "currency", value: "CAD", confidence: "medium", page: 1, excerpt: "Total CAD" },
      { key: "returnBy", value: "2026-12-27", confidence: "medium", page: 1, excerpt: "Returns accepted until 2026-12-27" },
      { key: "warrantyEnd", value: "2027-11-27", confidence: "low", page: 1, excerpt: "Manufacturer warranty: 1 year (to 2027-11-27)" },
      { key: "warrantyTerms", value: "1 year parts and labour", confidence: "medium", page: 1, excerpt: "1 year parts and labour" },
    ], lines: [
      { name: "55in 4K TV", brand: "Samplevision", model: "SV55-4K", serial: "", quantity: 1, price: "899.99", page: 1, excerpt: "Samplevision 55in 4K TV SV55-4K 899.99", confidence: "high" },
      { name: "Wall mount", brand: "", model: "", serial: "", quantity: 1, price: "79.99", page: 1, excerpt: "Tilting wall mount 79.99", confidence: "high" },
    ], maintenance: [], coverage: [] } : { docKind: "product_photo", readable: true, summary: "A photo of a hair dryer (synthetic)", possibleIdentity: "Looks like a hair dryer; the brand is not legible", fields: [{ key: "name", value: "Hair dryer", confidence: "medium", page: 1, excerpt: "" }, { key: "category", value: "small_appliance", confidence: "medium", page: 1, excerpt: "" }], lines: [], maintenance: [], coverage: [] };
    if (process.env.PASSPORT_DEV_FAKE_KIND === "bill" && !isPdf) Object.assign(out, { docKind: "utility_bill", summary: "Sample electricity bill (synthetic)", possibleIdentity: "", fields: [{ key: "seller", value: "Sample Hydro", confidence: "high", page: 1, excerpt: "SAMPLE HYDRO" }, { key: "homeBill", value: "hydro", confidence: "high", page: 1, excerpt: "Electricity charges" }, { key: "price", value: "132.40", confidence: "high", page: 1, excerpt: "New charges $132.40" }, { key: "currency", value: "CAD", confidence: "high", page: 1, excerpt: "CAD" }, { key: "purchaseDate", value: "2026-12-15", confidence: "high", page: 1, excerpt: "Bill date: 2026-12-15" }, { key: "orderNo", value: "55-1200", confidence: "high", page: 1, excerpt: "Account 55-1200" }] });
    if (process.env.PASSPORT_DEV_FAKE_KIND === "unsure" && !isPdf) Object.assign(out, { docKind: "other", summary: "A page that is hard to place (synthetic)", possibleIdentity: "", fields: [] });
    res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ content: [{ type: "text", text: JSON.stringify(out) }], stop_reason: "end_turn" }));
  }).listen(0, "127.0.0.1", () => { process.env.ANTHROPIC_API_KEY = "local"; process.env.ANTHROPIC_BASE_URL = "http://127.0.0.1:" + fake.address().port; });
}
const fns = {
  "/api/passport": (await import("../netlify/functions/passport.mjs")).default,
  "/api/passport-file": (await import("../netlify/functions/passport-file.mjs")).default,
  "/api/homfetti": (await import("../netlify/functions/homfetti.mjs")).default,
  "/api/homfetti-books": (await import("../netlify/functions/homfetti-books.mjs")).default,
};
const { runReminders } = await import("../netlify/lib/passport-scheduler.mjs");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json", ".json": "application/json" };
http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://localhost:" + port);
  try {
    if (u.pathname === "/__dev/code") { res.end(codes.get(u.searchParams.get("email")) || ""); return; }
    if (u.pathname === "/__dev/reminders") { res.end(JSON.stringify(await runReminders({ now: Number(u.searchParams.get("now")) || Date.now(), site: "http://localhost:" + port }))); return; }
    const fn = fns[u.pathname];
    if (fn) {
      const chunks = []; for await (const c of req) chunks.push(c);
      const r = await fn(new Request(u, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks) }), { ip: "127.0.0.1" });
      res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return;
    }
    let p = normalize(decodeURIComponent(u.pathname)).replace(/^(\.\.[/\\])+/, "");
    if (p.endsWith("/")) p += "index.html";
    const body = await readFile(join(root, p)).catch(() => readFile(join(root, p + ".html")));
    res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream" }); res.end(body);
  } catch (e) { res.writeHead(404); res.end("not found"); }
}).listen(port, () => log("Home Passport preview on http://localhost:" + port + "/passport/"));
