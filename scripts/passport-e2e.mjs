// Browser walk-through of the first full flow, against scripts/passport-dev.mjs (run it first with PASSPORT_DEV_FAKE_AI=1).
// node scripts/passport-e2e.mjs [baseUrl] [outDir]. Uses only synthetic documents.
import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("playwright");
import { writeFile, readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { makePdf } from "../site/passport/lib/pdf.mjs";
import { readZip } from "../site/passport/lib/zip.mjs";
const base = process.argv[2] || "http://localhost:8787", out = process.argv[3] || "/tmp/pp";
await writeFile(out + "/receipt.pdf", makePdf([{ t: "h1", text: "SAMPLE ELECTRONICS CO." }, { t: "p", text: "Date: 2026-11-27  Order SE-448812" }, { t: "p", text: "Samplevision 55in 4K TV SV55-4K 899.99" }, { t: "p", text: "Tilting wall mount 79.99" }, { t: "p", text: "Total CAD 979.98" }, { t: "p", text: "Returns accepted until 2026-12-27" }], { footer: "SYNTHETIC SAMPLE" }));
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
await writeFile(out + "/damage.png", png);
const errors = [];
const browser = await chromium.launch();
async function run(name, ctxOpts, lang) {
  const ctx = await browser.newContext({ ...ctxOpts, acceptDownloads: true, timezoneId: "America/Toronto", locale: lang === "es" ? "es-CO" : "en-CA" });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") errors.push(name + ": " + m.text()); });
  page.on("pageerror", (e) => errors.push(name + ": " + e.message));
  const email = `${name}-${Date.now()}@example.test`;
  await page.goto(base + "/passport/" + (lang === "es" ? "?lang=es" : ""));
  await page.screenshot({ path: `${out}/${name}-1-landing.png`, fullPage: true });
  await page.fill("input[name=email]", email); await page.click("form[data-form=email] button");
  await page.waitForSelector("input[name=code]");
  const code = await (await fetch(base + "/__dev/code?email=" + encodeURIComponent(email))).text();
  await page.fill("input[name=code]", code); await page.click("form[data-form=code] button.pri");
  await page.waitForSelector("form[data-form=onboard]");
  await page.screenshot({ path: `${out}/${name}-2-onboard.png`, fullPage: true });
  await page.fill("input[name=home]", lang === "es" ? "Casa Medellín" : "Loretto house");
  await page.click("form[data-form=onboard] button.pri");
  await page.waitForSelector(".welcome");
  await page.screenshot({ path: `${out}/${name}-3-empty.png`, fullPage: true });
  // Add a receipt
  const fc = page.waitForEvent("filechooser"); await page.click("[data-act=uploadAdd]"); await (await fc).setFiles(out + "/receipt.pdf");
  await page.waitForSelector("form[data-form=review]", { timeout: 15000 });
  await page.screenshot({ path: `${out}/${name}-4-review.png`, fullPage: true });
  assert.equal(await page.locator(".fld.review").count() > 0, true, "uncertain fields highlighted");
  await page.click("form[data-form=review] button.pri");
  await page.waitForURL(/#\/belongings/);
  await page.waitForSelector(".irow");
  assert.equal(await page.locator(".irow").count(), 2, "two items from a two-line receipt");
  await page.screenshot({ path: `${out}/${name}-5-belongings.png`, fullPage: true });
  await page.click(".irow >> nth=0");
  await page.waitForSelector(".acts");
  await page.screenshot({ path: `${out}/${name}-6-item.png`, fullPage: true });
  // Reload: still there, originals too
  await page.reload(); await page.waitForSelector(".acts");
  // Protection panel
  await page.click(".acts a >> nth=1"); await page.waitForSelector("form[data-form=onDate]");
  await page.screenshot({ path: `${out}/${name}-7-protection.png`, fullPage: true });
  // Find receipt panel shows unavailable honestly
  await page.goBack(); await page.click(".acts a >> nth=0"); await page.waitForSelector(".banner");
  await page.screenshot({ path: `${out}/${name}-8-receipt.png`, fullPage: true });
  // Reminder
  await page.goto(base + "/passport/#/reminders"); await page.waitForSelector("form[data-form=reminder]", { state: "attached" });
  await page.click("details:has(form[data-form=reminder]) > summary");
  await page.fill("form[data-form=reminder] input[name=title]", lang === "es" ? "Renovar seguro" : "Renew home insurance");
  await page.fill("form[data-form=reminder] input[name=date]", "2027-06-01");
  await page.click("form[data-form=reminder] button.pri");
  await page.waitForSelector(".occ li");
  await page.screenshot({ path: `${out}/${name}-9-reminders.png`, fullPage: true });
  // Something is wrong → warranty claim
  await page.goto(base + "/passport/#/wrong"); await page.waitForSelector("form[data-form=wiz1]");
  await page.fill("textarea[name=what]", lang === "es" ? "La pantalla se quedó negra." : "The screen went black and won't turn on.");
  await page.fill("input[name=incidentDate]", "2026-12-20");
  await page.locator("input[name=item]").first().check();
  await page.click("form[data-form=wiz1] button.pri");
  await page.waitForSelector(".choices");
  await page.screenshot({ path: `${out}/${name}-10-wrong.png`, fullPage: true });
  await page.click("[data-type=warranty]");
  await page.waitForSelector(".pkg");
  // add a damage photo as evidence
  const fc2 = page.waitForEvent("filechooser"); await page.click("[data-act=claimFiles]"); await (await fc2).setFiles(out + "/damage.png");
  await page.waitForFunction(() => document.querySelectorAll(".pkg ol li").length >= 2);
  await page.screenshot({ path: `${out}/${name}-11-claim.png`, fullPage: true });
  const [pdf] = await Promise.all([page.waitForEvent("download"), page.click("[data-act=claimPdf]")]);
  const pdfBytes = await readFile(await pdf.path()); assert.equal(pdfBytes.subarray(0, 5).toString(), "%PDF-");
  const [zip] = await Promise.all([page.waitForEvent("download"), page.click("[data-act=claimZip]")]);
  const files = readZip(new Uint8Array(await readFile(await zip.path())));
  const names = files.map((f) => f.name);
  assert.ok(names.includes("summary.pdf") && names.includes("summary.txt") && names.includes("attachments/index.csv"));
  const rec = files.find((f) => f.name.endsWith(".pdf") && f.name.startsWith("attachments/"));
  assert.deepEqual(Buffer.from(rec.data), await readFile(out + "/receipt.pdf"), "receipt in ZIP is the original");
  assert.deepEqual(Buffer.from(files.find((f) => f.name.endsWith(".png")).data), png, "photo in ZIP is the original");
  console.log(name, "zip:", names.join(", "));
  await ctx.close();
}
await run("desk-en", { viewport: { width: 1280, height: 860 } }, "en");
await run("phone-es", { ...devices["iPhone 13"] }, "es");
await browser.close();
if (errors.length) { console.log("console errors:\n" + errors.join("\n")); process.exitCode = 1; } else console.log("e2e ok");
