// Browser walk-through of Knook's "Find a pro nearby", against scripts/passport-dev.mjs.
// Run the dev server twice to see both states: without a key (map search only) and with PASSPORT_DEV_FAKE_PLACES=1.
// node scripts/passport-pros-e2e.mjs [baseUrl] [outDir] [withRatings=1]
import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
const base = process.argv[2] || "http://localhost:8787", out = process.argv[3] || "/tmp/pp", rated = process.argv[4] !== "0";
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
  const id = await page.evaluate(async () => {
    const s = JSON.parse(localStorage.getItem("hommely-passport-session-v1")), post = (b) => fetch("/api/passport", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...s, ...b }) }).then((r) => r.json());
    const v = (await post({ op: "load" })).vault, p = v.property[0];
    await post({ op: "put", kind: "property", record: { ...p, city: "Toronto", country: "Canada", address: "1 Private Lane" } });
    return (await post({ op: "put", kind: "item", record: { name: "Dishwasher", category: "appliance", propertyId: p.id } })).record.id;
  });
  await page.goto(base + "/passport/#/item/" + id + "/call"); await page.reload();
  await page.click(`a[href="#/pros?item=${id}"] >> nth=0`);
  await page.waitForSelector("form[data-form=pros]");
  assert.equal(await page.inputValue("input[name=area]"), "Toronto, Canada", "area is city and country only");
  assert.equal(await page.inputValue("select[name=trade]"), "appliance");
  const href = await page.getAttribute("a[data-maps]", "href");
  assert.match(href, /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/); assert.doesNotMatch(href, /Private|Dishwasher/);
  if (rated) {
    await page.click("form[data-form=pros] button.pri");
    await page.waitForSelector(".pro");
    const names = await page.locator(".pro b:first-child").allTextContents();
    assert.match(names[0], /Sample Repairs B/, "many good reviews first");
    await page.screenshot({ path: `${out}/${name}-pros.png`, fullPage: true });
    await page.click(".pro >> nth=0 >> [data-act=prosSave]");
    await page.waitForURL(/\/call$/); await page.waitForSelector("text=Sample Repairs B");
  } else {
    assert.equal(await page.locator("form[data-form=pros] button.pri").count(), 0, "no fake results without a key");
    await page.screenshot({ path: `${out}/${name}-pros-nokey.png`, fullPage: true });
  }
  await ctx.close();
}
await run("desk-en", { viewport: { width: 1280, height: 900 } }, "en");
await run("phone-es", devices["iPhone 13"], "es");
await browser.close();
assert.deepEqual(errors, [], "no console errors");
console.log(`pros e2e ok (${rated ? "with ratings" : "map search only"})`);
