// Browser walk-through of home bills, cards and sorting, on a phone. First run:
// PASSPORT_DEV_FAKE_AI=1 PASSPORT_DEV_FAKE_KIND=bill node scripts/passport-dev.mjs
import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("playwright");
import assert from "node:assert/strict";
const base = process.argv[2] || "http://localhost:8787", out = process.argv[3] || "/tmp/pp", errors = [];
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const b = await chromium.launch(), p = await (await b.newContext({ ...devices["iPhone 13"], locale: "en-CA", timezoneId: "America/Toronto" })).newPage();
p.on("pageerror", (e) => errors.push(e.message)); p.setDefaultTimeout(12000);
const shot = (n) => p.screenshot({ path: `${out}/home-${n}.png`, fullPage: true }), hash = () => p.evaluate(() => location.hash);
const email = `h${Date.now()}@example.test`; await p.goto(base + "/passport/");
await p.fill("input[name=email]", email); await p.click("form[data-form=email] button"); await p.waitForSelector("input[name=code]");
await p.fill("input[name=code]", await (await fetch(base + "/__dev/code?email=" + encodeURIComponent(email))).text()); await p.click("form[data-form=code] button.pri");
await p.fill("input[name=home]", "Loretto"); await p.click("form[data-form=onboard] button.pri"); await p.waitForSelector(".welcome"); await shot("1-start");
// A bill from the general photo button files itself under Hydro.
const fc = p.waitForEvent("filechooser"); await p.click(".welcome [data-act=photo]"); await (await fc).setFiles({ name: "bill.png", mimeType: "image/png", buffer: png });
await p.waitForSelector("form[data-form=hbBill]"); assert.match(await hash(), /^#\/home\/\w+\/hydro$/); assert.match(await p.textContent(".banner.good"), /Filed for you under Hydro/);
assert.equal(await p.inputValue("[name=amount]"), "132.4"); assert.equal(await p.inputValue("[name=month]"), "2026-12"); assert.equal(await p.inputValue("[name=provider]"), "Sample Hydro"); await shot("2-bill");
await p.click("form[data-form=hbBill] button.pri"); await p.waitForSelector(".bars li");
await p.click("details:has(form[data-form=hbBill]) > summary"); await p.fill("[name=month]", "2026-11"); await p.fill("[name=amount]", "110.40"); await p.click("form[data-form=hbBill] button.pri");
await p.waitForFunction(() => document.querySelectorAll(".bars li").length === 2); assert.match(await p.textContent("#main"), /22\.00 more than the month before/); await shot("3-compare");
await p.click(".crumb"); await p.waitForSelector("#home-bills"); await shot("4-property");
const pid = (await hash()).split("/")[2];
// Added under Water by mistake: Passport moves it to Hydro and says so.
await p.goto(base + `/passport/#/home/${pid}/water`); await p.waitForSelector("[data-act=hbFile]"); const f2 = p.waitForEvent("filechooser"); await p.click("[data-act=hbFile]"); await (await f2).setFiles({ name: "wrong.png", mimeType: "image/png", buffer: Buffer.concat([png, Buffer.from("2")]) });
await p.waitForFunction(() => /\/hydro$/.test(location.hash)); await p.waitForSelector(".banner.good"); assert.match(await p.textContent(".banner.good"), /moved there for you/); assert.match(await p.textContent("#main"), /Papers \(2\)/); await shot("10-moved");
await p.goto(base + `/passport/#/home/${pid}/water`); await p.waitForFunction(() => /Papers \(0\)/.test(document.querySelector("#main").textContent));
// A household card refuses anything but four digits.
await p.goto(base + "/passport/#/card/new?u=household"); await p.waitForSelector("form[data-form=cdCard]"); await p.fill("[name=name]", "Blue Visa"); await p.fill("[name=last4]", "12"); await p.click("form[data-form=cdCard] button.pri");
assert.match(await p.textContent("[data-err]"), /last 4/); await p.fill("[name=last4]", "4242"); await p.click("form[data-form=cdCard] button.pri"); await p.waitForFunction(() => /^#\/card\/\w{8,}$/.test(location.hash)); await shot("5-card");
// Choosing Amex fills in the company, phone and website; a typed number is kept.
await p.goto(base + "/passport/#/card/new?u=travel"); await p.waitForSelector("form[data-form=cdCard]"); await p.selectOption("[name=network]", "Amex");
assert.equal(await p.inputValue("[name=issuer]"), "American Express"); assert.equal(await p.inputValue("[name=phone]"), "1-800-869-3016"); assert.match(await p.inputValue("[name=url]"), /americanexpress\.com/); await shot("11-amex");
await p.selectOption("[name=network]", "Visa"); assert.equal(await p.inputValue("[name=phone]"), ""); await p.fill("[name=phone]", "1-888-000-0000"); await p.fill("[name=issuer]", "TD"); await p.dispatchEvent("[name=issuer]", "change"); assert.equal(await p.inputValue("[name=phone]"), "1-888-000-0000"); assert.match(await p.inputValue("[name=url]"), /td\.com/);
await p.goto(base + "/passport/#/travel"); await p.waitForSelector("[data-act=cdTravelIns]"); await shot("6-travel");
await p.goto(base + "/passport/#/policy/new?type=travel"); await p.waitForSelector("form[data-form=policy]"); assert.equal(await p.inputValue("[name=type]"), "travel"); await p.fill("[name=insurer]", "Sample Travel"); await p.click("form[data-form=policy] button.pri"); await p.waitForFunction(() => /^#\/policy\/\w{8,}$/.test(location.hash));
await p.goto(base + "/passport/#/travel"); await p.waitForSelector("a.card.prop"); assert.match(await p.textContent("#main"), /Sample Travel/);
await p.goto(base + "/passport/#/claims"); await p.waitForSelector("a[href='#/email?f=claim']"); assert.match(await p.textContent("#main"), /Pending \(0\)/); await p.click("a[href='#/email?f=claim']"); await p.waitForSelector(".tabs"); await shot("12-email");
await p.goto(base + "/passport/#/documents"); await p.waitForSelector(".docs.big"); assert.match(await p.textContent("#main"), /Property documents \(2\)/); await shot("7-documents");
await p.goto(base + "/passport/#/"); await p.waitForSelector(".hbs"); await shot("8-overview"); await p.reload(); await p.waitForSelector(".hbs"); assert.match(await p.textContent("#main"), /Household cards \(1\)/);
assert.ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, "no sideways scroll");
await p.goto(base + `/passport/?lang=es#/property/${pid}`); await p.waitForSelector("#home-bills"); await shot("9-es");
assert.deepEqual(errors, []); await b.close(); console.log("passport home walk-through: ok");
