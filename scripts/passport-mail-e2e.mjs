// Browser walk-through of Email check with an uploaded email file, against scripts/passport-dev.mjs.
// node scripts/passport-mail-e2e.mjs [baseUrl] [outDir]. Uses only synthetic emails.
import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("playwright");
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { makePdf } from "../site/passport/lib/pdf.mjs";
const base = process.argv[2] || "http://localhost:8787", out = process.argv[3] || "/tmp/pp";
const receipt = Buffer.from(makePdf([{ t: "h1", text: "SAMPLE ELECTRONICS CO." }, { t: "p", text: "Samplevision SV55-4K  Total CAD 899.99" }], { footer: "SYNTHETIC SAMPLE" }));
const eml = ["From: Sample Electronics <orders@sample-electronics.test>", "Subject: Your order SE-448812 is confirmed", "Date: Fri, 27 Nov 2026 10:00:00 -0500", "MIME-Version: 1.0", 'Content-Type: multipart/mixed; boundary="B"', "", "--B", "Content-Type: text/plain; charset=utf-8", "", "Thanks for your order SE-448812. Samplevision SV55-4K TV. Order total: CA$899.99. Paid with Visa ending in 4242.", "--B", 'Content-Type: application/pdf; name="receipt.pdf"', 'Content-Disposition: attachment; filename="receipt.pdf"', "Content-Transfer-Encoding: base64", "", receipt.toString("base64"), "--B--"].join("\r\n");
await writeFile(out + "/order.eml", eml);
const errors = [];
const browser = await chromium.launch();
async function run(name, ctxOpts, lang) {
  const ctx = await browser.newContext({ ...ctxOpts, timezoneId: "America/Toronto", locale: lang === "es" ? "es-CO" : "en-CA" });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") errors.push(name + ": " + m.text()); });
  page.on("pageerror", (e) => errors.push(name + ": " + e.message));
  const email = `${name}-${Date.now()}@example.test`;
  await page.goto(base + "/passport/" + (lang === "es" ? "?lang=es" : ""));
  await page.fill("input[name=email]", email); await page.click("form[data-form=email] button");
  await page.waitForSelector("input[name=code]");
  await page.fill("input[name=code]", await (await fetch(base + "/__dev/code?email=" + encodeURIComponent(email))).text()); await page.click("form[data-form=code] button.pri");
  await page.waitForSelector("form[data-form=onboard]"); await page.fill("input[name=home]", "Home"); await page.click("form[data-form=onboard] button.pri");
  await page.waitForSelector(".welcome");
  // A belonging the email should be matched to.
  await page.evaluate(async () => { const s = JSON.parse(localStorage.getItem("hommely-passport-session-v1")); await fetch("/api/passport", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "put", ...s, kind: "item", record: { name: "Living room TV", brand: "Samplevision", model: "SV55-4K" } }) }); });
  await page.goto(base + "/passport/#/email"); await page.reload();
  await page.waitForSelector("[data-act=mcFile]");
  assert.ok(await page.locator("text=" + (lang === "es" ? "Todavía no disponible" : "Not available yet")).count() >= 1, "mailbox shows unavailable honestly");
  await page.screenshot({ path: `${out}/${name}-mail-1.png`, fullPage: true });
  const fc = page.waitForEvent("filechooser"); await page.click("[data-act=mcFile]"); await (await fc).setFiles(out + "/order.eml");
  await page.waitForSelector(".mcf");
  assert.equal(await page.locator(".mcf select[name=itemId]").inputValue() !== "", true, "belonging suggested");
  assert.ok(await page.locator(".mcf .hint").count() === 1, "card line shown");
  await page.screenshot({ path: `${out}/${name}-mail-2.png`, fullPage: true });
  await page.click(".mcf button.pri");
  await page.waitForSelector(".toast.on");
  await page.waitForFunction(() => !document.querySelector(".mcf"));
  await page.goto(base + "/passport/#/documents"); await page.waitForSelector(".docs");
  assert.ok(await page.locator(".docs >> text=receipt.pdf").count() === 1, "email attachment saved as a document");
  await page.goto(base + "/passport/#/belongings"); await page.click(".irow >> nth=0"); await page.waitForSelector(".acts");
  await page.screenshot({ path: `${out}/${name}-mail-3-item.png`, fullPage: true });
  await ctx.close();
}
await run("desk-en", { viewport: { width: 1280, height: 900 } }, "en");
await run("phone-es", devices["iPhone 13"], "es");
await browser.close();
assert.deepEqual(errors, [], "no console errors");
console.log("mail e2e ok");
