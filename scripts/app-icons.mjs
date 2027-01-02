// Draws each app's home-screen icons from its character: Home Passport = Nook, Move-In Kit = Spark.
// Run: node scripts/app-icons.mjs  (uses the Playwright that is installed on the machine)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { readFileSync } from "node:fs";

const apps = [
  { dir: "site/passport/img", svg: "site/passport/img/nook.svg", bg: "#fdf9f1"},
  { dir: "site/estrena-tu-casa/img", svg: "site/estrena-tu-casa/img/spark.svg", bg: "#fff4ec"},
];
const sizes = [
  { file: "icon-180.png", px: 180, pad: 0.04 },
  { file: "icon-192.png", px: 192, pad: 0.04 },
  { file: "icon-512.png", px: 512, pad: 0.04 },
  { file: "icon-maskable-512.png", px: 512, pad: 0.13 },
];

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const a of apps) {
  const svg = readFileSync(a.svg, "utf8");
  const data = "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
  for (const s of sizes) {
    await page.setViewportSize({ width: s.px, height: s.px });
    const inner = Math.round(s.px * (1 - 2 * s.pad));
    await page.setContent(`<html><body style="margin:0;width:${s.px}px;height:${s.px}px;display:grid;place-items:center;background:${a.bg}"><img src="${data}" width="${inner}" height="${inner}"></body></html>`);
    await page.waitForLoadState("load");
    await page.screenshot({ path: `${a.dir}/${s.file}`, omitBackground: false });
  }
}
await browser.close();
console.log("icons written");
