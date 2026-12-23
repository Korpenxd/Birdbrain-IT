/*
 * The guided questions on the contact page, against a production build: every
 * kind of enquiry, going back, changing answers, skipping, keyboard, language,
 * layout, and that nothing leaves the page before the visitor sends.
 *
 *   BASE_URL=http://localhost:3000 node tests/browser/contact-guide.mjs [chromium firefox webkit]
 *
 * The contact API is always mocked and every value is synthetic: no email is sent.
 */
import { readFile } from "node:fs/promises";
import * as playwright from "playwright-core";

const { CAPABILITIES } = await import("../../app/lib/release-profile.ts");
const sendsEnquiries = CAPABILITIES.contactSubmissions;
const baseUrl = process.env.BASE_URL ?? "http://localhost:3000";
const engines = process.argv.slice(2).length ? process.argv.slice(2) : ["chromium"];
const axeSource = await readFile(new URL("../../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const PLANNER = `?planner=${encodeURIComponent("https://planner.birdbrain.it/s/K7f2Qa")}&scope=${encodeURIComponent("Två sidor")}`;
const AUDIT = `?source=audit&site=${encodeURIComponent("https://example.com/")}&score=82`;

let passed = 0;
let failed = 0;
function check(ok, label) {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${label}`);
}

const step = (page) => page.evaluate(() => document.querySelector("[data-guide-step]")?.dataset.guideStep ?? (document.querySelector(".guide-done") ? "sent" : "details"));
async function at(page, expected) {
  await page.waitForFunction((name) => (document.querySelector("[data-guide-step]")?.dataset.guideStep ?? (document.querySelector(".guide-done") ? "sent" : "details")) === name, expected, { timeout: 5_000 });
}
async function pick(page, option, then) {
  await page.click(`[data-option="${option}"]`);
  if (then) await at(page, then);
}
const skip = (page) => page.click(".guide-skip");
const back = (page) => page.locator(".guide-back:visible").click();
const next = (page) => page.click(".guide-continue");
const rows = (page) => page.locator(".guide-summary dl > div").evaluateAll((items) => items.map((item) => `${item.querySelector("dt").textContent}: ${item.querySelector("dd").textContent}`));
async function person(page) {
  await page.fill('input[name="name"]', "Testperson");
  await page.fill('input[name="email"]', "test@example.com");
}
async function send(page) {
  await page.click('button[type="submit"]');
  await page.waitForSelector(".form-note-success", { timeout: 10_000 });
  return page.received.at(-1);
}
async function website(page) {
  await pick(page, "website", "site");
  await pick(page, "no", "goal");
  await pick(page, "customers", "brand");
  await pick(page, "partly", "start");
  await pick(page, "flexible", "budget");
}

const sequences = {
  async "website enquiry with every optional field"(page, tag) {
    await pick(page, "website", "site");
    await pick(page, "yes");
    await page.waitForTimeout(400);
    check(await step(page) === "site", `${tag}: an answer with an optional field waits`);
    await page.fill(".guide-extra input", "exempel.se");
    await next(page);
    await at(page, "goal");
    await pick(page, "customers", "brand");
    await pick(page, "partly", "start");
    await pick(page, "flexible", "budget");
    await pick(page, "yes");
    await page.fill(".guide-extra input", "25000 kr");
    check((await page.inputValue(".guide-extra input")) === "25 000", `${tag}: the budget shows digits only, grouped`);
    await page.press(".guide-extra input", "Enter");
    await at(page, "details");
    check((await rows(page)).join("|") === "Gäller: En hemsida|Hemsida idag: Ja, exempel.se|Främsta mål: Nå fler kunder|Grafisk profil: Delvis|Start: Jag är flexibel|Budget: cirka 25 000 kr exkl. moms", `${tag}: the summary has every answer`);
    check(await page.inputValue('textarea[name="message"]') === "", `${tag}: the answers are not put in the visitor's message`);
    await person(page);
    await page.fill('textarea[name="message"]', "Hej!");
    const payload = await send(page);
    if (sendsEnquiries) {
      check(payload.message === "Svar på frågorna i kontaktformuläret:\nGäller: En hemsida\nHemsida idag: Ja, exempel.se\nFrämsta mål: Nå fler kunder\nGrafisk profil: Delvis\nStart: Jag är flexibel\nBudget: cirka 25 000 kr exkl. moms\n\nMeddelande:\nHej!", `${tag}: one request with the answers, then the message`);
      check(payload.packageId === null && Object.keys(payload).sort().join() === "email,message,name,packageId,website", `${tag}: the payload has the accepted shape`);
    }
    await at(page, "sent");
    check(await page.waitForFunction(() => Boolean(document.activeElement?.closest(".guide-done")), null, { timeout: 3_000 }).then(() => true, () => false), `${tag}: focus moves to the confirmation`);
    await page.locator(".contact-handoff-add").click();
    await at(page, "type");
    check(await page.locator('[aria-pressed="true"].guide-option').count() === 0, `${tag}: a new enquiry starts without the old answers`);
  },
  async "digital solution, no message or budget"(page, tag) {
    await pick(page, "digital", "solution");
    check(await page.locator(".guide-option").evaluateAll((items) => items.map((item) => item.dataset.option).join()) === "system,tool,automation,unsure", `${tag}: asks what kind of solution`);
    await pick(page, "automation", "goal");
    check(await page.locator('[data-option="time"]').count() === 1 && await page.locator('[data-option="customers"]').count() === 0, `${tag}: its own goals`);
    await pick(page, "time", "start");
    await pick(page, "exploring", "budget");
    await pick(page, "skip", "details");
    await person(page);
    const payload = await send(page);
    if (sendsEnquiries) check(payload.message.endsWith("Gäller: System, verktyg eller automatiseringar\nTyp av lösning: En automatisering\nFrämsta mål: Mindre manuellt arbete och dubbelarbete\nStart: Jag undersöker mina möjligheter"), `${tag}: sends without a message, and no skipped budget`);
  },
  async "skip without answers"(page, tag) {
    check((await page.locator(".guide-option strong").allInnerTexts()).join("|") === "En hemsida|System, verktyg eller automatiseringar|Hoppa till kontaktuppgifter" && await page.locator(".guide-skip").count() === 1, `${tag}: three clear choices, and one way to skip`);
    await skip(page);
    await at(page, "details");
    check((await page.getAttribute('textarea[name="message"]', "placeholder")).startsWith("Vad undrar du"), `${tag}: the prompt fits any question`);
    await person(page);
    await page.click('button[type="submit"]');
    check(await page.locator("#contact-message-error").isVisible() && page.received.length === 0, `${tag}: a message is asked for when nothing else says what it is about`);
    await page.fill('textarea[name="message"]', "Hej, jag har en fråga.");
    const payload = await send(page);
    if (sendsEnquiries) check(payload.message === "Hej, jag har en fråga.", `${tag}: the message is sent exactly as written`);
  },
  async "skip instead of an earlier choice"(page, tag) {
    await website(page);
    await skip(page);
    await at(page, "details");
    check((await rows(page)).length === 5, `${tag}: skipping a later question keeps the answers`);
    await page.locator(".guide-summary button").first().click();
    await at(page, "type");
    await skip(page);
    await at(page, "details");
    check(await page.locator(".guide-summary").count() === 0, `${tag}: chosen in the first question, it replaces the earlier choice`);
  },
  async "back, changed answers and the summary"(page, tag) {
    await website(page);
    await back(page);
    await at(page, "start");
    check(await page.getAttribute('[data-option="flexible"]', "aria-pressed") === "true", `${tag}: the earlier answer is still chosen`);
    await next(page);
    await at(page, "budget");
    await pick(page, "advice", "details");
    await page.locator(".guide-summary button").nth(3).click();
    await at(page, "brand");
    await pick(page, "yes", "details");
    check((await rows(page))[3] === "Grafisk profil: Ja, den är etablerad", `${tag}: one answer changed, straight back to the summary`);
    await page.locator(".guide-summary button").first().click();
    await at(page, "type");
    await pick(page, "digital", "solution");
    await pick(page, "tool", "goal");
    await pick(page, "overview", "details");
    check((await rows(page)).join("|") === "Gäller: System, verktyg eller automatiseringar|Typ av lösning: Ett verktyg|Främsta mål: Kunder, bokningar och ordrar på ett ställe|Start: Jag är flexibel|Budget: Jag vill ha en rekommendation", `${tag}: irrelevant answers are gone, the others kept`);
  },
  async "the browser's back button goes through the questions"(page, tag) {
    await website(page);
    await pick(page, "yes");
    await page.fill(".guide-extra input", "30000");
    await next(page);
    await at(page, "details");
    await person(page);
    await page.fill('textarea[name="message"]', "Min text.");
    for (const expected of ["budget", "start", "brand", "goal", "site", "type"]) {
      await page.goBack();
      await at(page, expected);
      check(new URL(page.url()).pathname === "/kontakt" && await page.locator('[aria-pressed="true"].guide-option').count() === 1, `${tag}: back to "${expected}", its answer still chosen`);
    }
    for (const expected of ["site", "goal", "brand", "start", "budget", "details"]) {
      await page.goForward();
      await at(page, expected);
    }
    check((await rows(page)).length === 6 && await page.inputValue('textarea[name="message"]') === "Min text." && await page.inputValue('input[name="name"]') === "Testperson", `${tag}: forward again, and everything is still there`);
    const payload = await send(page);
    if (sendsEnquiries) check(page.received.length === 1 && payload.message.includes("cirka 30 000 kr") && payload.message.endsWith("Min text."), `${tag}: sends normally afterwards`);
  },
  async "back from the first question leaves, and returning keeps everything"(page, tag) {
    await page.locator('header a[href="/arbete"]').first().click();
    await page.waitForURL("**/arbete");
    await page.locator('header a[href="/kontakt"]').first().click();
    await page.waitForURL("**/kontakt");
    await at(page, "type");
    await pick(page, "digital", "solution");
    await pick(page, "system", "goal");
    await page.goBack();
    await at(page, "solution");
    await page.goBack();
    await at(page, "type");
    await page.goBack();
    await page.waitForURL("**/arbete");
    check(true, `${tag}: three presses back from the third question`);
    await page.goForward();
    await page.waitForURL("**/kontakt");
    await at(page, "type");
    check(await page.getAttribute('[data-option="digital"]', "aria-pressed") === "true", `${tag}: the answers are kept`);
    await next(page);
    await at(page, "goal");
    check(true, `${tag}: Continue goes to the first question not answered`);
  },
  async "leaving from the middle and coming back"(page, tag) {
    await website(page);
    await page.locator('header a[href="/arbete"]').first().click();
    await page.waitForURL("**/arbete");
    await page.goBack();
    await page.waitForURL("**/kontakt");
    await at(page, "budget");
    await page.goBack();
    await at(page, "start");
    check(await page.getAttribute('[data-option="flexible"]', "aria-pressed") === "true", `${tag}: same question, and back continues from there`);
  },
  async "the page's own Back and the browser's agree"(page, tag) {
    await website(page);
    const length = await page.evaluate(() => history.length);
    await back(page);
    await at(page, "start");
    await page.waitForTimeout(150);
    await page.goBack();
    await at(page, "brand");
    check(true, `${tag}: one press each, no repeated question`);
    await pick(page, "no", "budget");
    await pick(page, "advice", "details");
    await page.locator(".guide-summary button").nth(1).click();
    await at(page, "site");
    await pick(page, "building", "details");
    await page.waitForTimeout(150);
    await page.goBack();
    await at(page, "budget");
    check(await page.evaluate(() => history.length) <= length + 2, `${tag}: changing an answer leaves no extra steps behind`);
  },
  async "quick presses on Back"(page, tag) {
    await website(page);
    await page.evaluate(async () => {
      for (let i = 0; i < 3; i += 1) {
        document.querySelector("[data-guide-step] .guide-back").click();
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    });
    await at(page, "goal");
    await page.waitForTimeout(400);
    check(await step(page) === "goal", `${tag}: three presses, three questions back`);
    await page.goBack();
    await at(page, "site");
    check(true, `${tag}: the browser's history has caught up`);
  },
  async "back after sending"(page, tag) {
    await pick(page, "digital", "solution");
    await pick(page, "unsure", "goal");
    await pick(page, "time", "start");
    await pick(page, "soon", "budget");
    await pick(page, "skip", "details");
    await person(page);
    await send(page);
    await at(page, "sent");
    await page.goBack();
    await at(page, "type");
    check(await page.locator(".form-note-success").isVisible() && await page.locator('[aria-pressed="true"].guide-option').count() === 0, `${tag}: one press to a fresh start, the confirmation still shown`);
    // Leftover entries are passed in the background; a new enquiry works from here either way.
    await page.waitForTimeout(1_000);
    check(await step(page) === "type", `${tag}: stays there`);
    await skip(page);
    await at(page, "details");
    await page.goBack();
    await at(page, "type");
    check(page.received.length === (sendsEnquiries ? 1 : 0), `${tag}: back works in the next enquiry, and nothing is sent again`);
  },
  async "quick presses on back after sending"(page, tag) {
    await website(page);
    await pick(page, "skip", "details");
    await person(page);
    await send(page);
    await at(page, "sent");
    await page.goBack();
    await at(page, "type");
    // No waiting: the old entries are still being passed, and the new step has only just appeared.
    await skip(page);
    await at(page, "details");
    await page.goBack();
    await at(page, "type");
    check(new URL(page.url()).pathname === "/kontakt", `${tag}: no press is lost, and none leaves the page`);
  },
  async "keyboard only"(page, tag) {
    await page.locator('[data-option="website"]').focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.waitForTimeout(350);
    check(await step(page) === "type" && await page.locator('[aria-pressed="true"].guide-option').count() === 0, `${tag}: focus alone chooses nothing`);
    await page.locator('[data-option="website"]').focus();
    await page.keyboard.press("Enter");
    await at(page, "site");
    check(await page.waitForFunction(() => document.activeElement?.id === "guide-question", null, { timeout: 3_000 }).then(() => true, () => false), `${tag}: focus moves to the next question`);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    check(await page.locator(".guide-extra").count() === 1, `${tag}: Space chooses`);
    await page.locator(".guide-extra input").focus();
    await page.keyboard.press("Enter");
    await at(page, "goal");
    check(page.received.length === 0, `${tag}: Enter in a question's field never submits`);
  },
  async "double click answers one question"(page, tag) {
    await page.dblclick('[data-option="website"]');
    await page.waitForTimeout(500);
    check(await step(page) === "site" && await page.locator('[aria-pressed="true"].guide-option').count() === 0, `${tag}: the next question is untouched`);
  },
  async "language change in the middle"(page, tag) {
    await pick(page, "website", "site");
    await pick(page, "yes");
    await page.fill(".guide-extra input", "exempel.se");
    await page.locator(".desktop-language .language-toggle").click();
    await page.waitForFunction(() => document.documentElement.lang === "en");
    check(await page.locator("#guide-question").innerText() === "Do you have a website today?" && await page.inputValue(".guide-extra input") === "exempel.se", `${tag}: same question and answer, in English`);
    await skip(page);
    check((await rows(page)).join("|") === "Regarding: A website|Website today: Yes, exempel.se", `${tag}: the summary is in English`);
    await person(page);
    const payload = await send(page);
    if (sendsEnquiries) check(payload.message.startsWith("Answers to the questions in the contact form:\nRegarding: A website"), `${tag}: sent in the language shown`);
  },
  async "answers and draft survive leaving the page"(page, tag) {
    await pick(page, "digital", "solution");
    await skip(page);
    await person(page);
    await page.fill('textarea[name="message"]', "Min egen text.");
    await page.locator('header a[href="/arbete"]').first().click();
    await page.waitForURL("**/arbete");
    await page.locator('header a[href="/kontakt"]').first().click();
    await page.waitForURL("**/kontakt");
    await page.waitForFunction(() => document.querySelector("form.contact-form")?.dataset.contactReady === "true");
    check(await step(page) === "details" && (await rows(page)).join() === "Gäller: System, verktyg eller automatiseringar" && await page.inputValue('textarea[name="message"]') === "Min egen text." && await page.inputValue('input[name="name"]') === "Testperson", `${tag}: everything is kept in the tab`);
    await page.reload();
    await page.waitForFunction(() => document.querySelector("form.contact-form")?.dataset.contactReady === "true");
    check(await page.locator(".guide-summary").count() === 0, `${tag}: a reload ends the answers, nothing was stored`);
  },
  async "nothing leaves the page before sending"(page, tag) {
    const outgoing = [];
    page.on("request", (request) => outgoing.push(`${request.method()} ${request.url()} ${request.postData() ?? ""}`));
    await pick(page, "website", "site");
    await pick(page, "yes");
    await page.fill(".guide-extra input", "sentinel-site.example");
    await next(page);
    await pick(page, "unsure", "brand");
    await skip(page);
    await page.fill('input[name="name"]', "Sentinelperson");
    await page.fill('input[name="email"]', "sentinel@example.com");
    await page.fill('textarea[name="message"]', "Sentineltext");
    await page.locator('header a[href="/arbete"]').first().click();
    await page.waitForURL("**/arbete");
    await page.waitForTimeout(300);
    check(outgoing.every((entry) => !/sentinel/i.test(entry) && entry.startsWith("GET ")), `${tag}: no request carries an answer or a contact detail`);
    check(page.received.length === 0, `${tag}: the contact API was never called`);
    const stored = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie, location.href]));
    check(!/sentinel|unsure/i.test(stored), `${tag}: nothing in storage, cookies or the address`);
  },
  async "answers with a message near the limit"(page, tag) {
    await website(page);
    await pick(page, "skip", "details");
    await person(page);
    await page.fill('textarea[name="message"]', "k".repeat(4_980));
    await page.click('button[type="submit"]');
    check(await page.locator('.guide-details .field-error[role="alert"]').isVisible() && page.received.length === 0, `${tag}: refused with an explanation, never cut`);
    await page.fill('textarea[name="message"]', "k".repeat(4_800));
    const payload = await send(page);
    if (sendsEnquiries) check(payload.message.endsWith("k".repeat(4_800)) && payload.message.length <= 5_000, `${tag}: sent whole once it fits`);
  },
  async "a failed request keeps the answers and can be copied"(page, tag) {
    if (!sendsEnquiries) return;
    page.failNext = true;
    await website(page);
    await pick(page, "skip", "details");
    await person(page);
    await page.click('button[type="submit"]');
    await page.waitForSelector(".contact-fallback");
    check((await rows(page)).length === 5 && await page.inputValue('input[name="name"]') === "Testperson", `${tag}: answers and details kept`);
    const payload = await send(page);
    check(page.received.length === 2 && payload.message.endsWith("Start: Jag är flexibel"), `${tag}: sending again works`);
  },
  async "an answer changed while sending"(page, tag) {
    if (!sendsEnquiries) return;
    page.hold = true;
    await pick(page, "website", "site");
    await skip(page);
    await at(page, "details");
    await person(page);
    await page.click('button[type="submit"]');
    await page.waitForFunction(() => document.querySelector('button[type="submit"]').disabled);
    await page.locator(".guide-summary button").first().click();
    await pick(page, "digital", "solution");
    while (!page.release.length) await page.waitForTimeout(20);
    page.release.shift()();
    await page.waitForTimeout(200);
    await skip(page);
    check((await page.locator(".form-note-success").innerText()).includes("har inte skickats"), `${tag}: says the change was not sent`);
    check(page.received.length === 1 && page.received[0].message.endsWith("Gäller: En hemsida") && (await rows(page)).join() === "Gäller: System, verktyg eller automatiseringar", `${tag}: one request, the new answer kept`);
  },
};

const linked = {
  "package link goes straight to the form": ["?paket=webbpaket-plus", async (page, tag) => {
    check(await step(page) === "details" && await page.locator('input[name="name"]').isVisible(), `${tag}: no questions first`);
    check(await page.locator(".contact-package-selection").isVisible(), `${tag}: the package is shown`);
    check(await page.locator(".guide-top, .guide-back:visible").count() === 0, `${tag}: no progress, and no way into the questions`);
    await person(page);
    await page.fill('textarea[name="message"]', "Hej, jag vill ha paketet.");
    const payload = await send(page);
    if (sendsEnquiries) check(payload.packageId === "webbpaket-plus" && payload.message === "Hej, jag vill ha paketet.", `${tag}: the package and the message exactly as written`);
    await page.locator(".contact-handoff-add").click();
    await page.locator('input[name="name"]').waitFor();
    check(await step(page) === "details", `${tag}: a new message also starts at the form`);
  }],
  "answers, then a package": ["", async (page, tag) => {
    await website(page);
    await page.locator('header a[href="/paket"]').first().click();
    await page.waitForURL("**/paket");
    await page.locator('a[href="/kontakt?paket=webbpaket"]').first().click();
    await page.waitForURL("**/kontakt?paket=webbpaket");
    await at(page, "details");
    check((await rows(page)).join("|") === "Hemsida idag: Nej|Främsta mål: Nå fler kunder|Grafisk profil: Delvis|Start: Jag är flexibel", `${tag}: the answers that still apply come along`);
  }],
  "Planner link asks nothing again": [PLANNER, async (page, tag) => {
    check(await step(page) === "details" && await page.locator(".guide-back:visible").count() === 0, `${tag}: straight to the contact details`);
    const imported = await page.inputValue('textarea[name="message"]');
    await person(page);
    const payload = await send(page);
    if (sendsEnquiries) check(payload.message === imported && imported.includes("Två sidor"), `${tag}: the import is sent unchanged`);
  }],
  "Audit link asks nothing again": [AUDIT, async (page, tag) => {
    check(await step(page) === "details" && (await page.inputValue('textarea[name="message"]')).includes("https://example.com/"), `${tag}: straight to the contact details with the import`);
  }],
};

async function open(browser, query = "", options = {}) {
  const context = await browser.newContext({ viewport: { width: options.width ?? 1366, height: options.height ?? 768 }, reducedMotion: options.reducedMotion ?? "no-preference", colorScheme: "dark" });
  await context.addInitScript(([lang, theme]) => {
    if (sessionStorage.getItem("seeded")) return;
    localStorage.setItem("birdbrain-language", lang);
    localStorage.setItem("birdbrain-theme", theme);
    sessionStorage.setItem("seeded", "1");
  }, [options.lang ?? "sv", options.theme ?? "dark"]);
  const page = await context.newPage();
  page.received = [];
  page.release = [];
  await page.route("**/api/contact", async (route) => {
    page.received.push(route.request().postDataJSON());
    const failing = page.failNext;
    page.failNext = false;
    if (page.hold) await new Promise((resolve) => page.release.push(resolve));
    await route.fulfill(failing ? { status: 502, json: { error: "x" } } : { status: 200, json: { success: true } });
  });
  await page.goto(`${baseUrl}/kontakt${query}`);
  await page.waitForFunction(() => document.querySelector("form.contact-form")?.dataset.contactReady === "true");
  // The saved language is applied in its own effect, just after the form is ready.
  await page.waitForFunction((lang) => document.documentElement.lang === lang, options.lang ?? "sv");
  return { context, page };
}

/** Every step at one size: no sideways scroll, stable position, tap sizes, and axe in Chromium. */
async function layout(browser, engine, { width, height, theme, lang }) {
  const tag = `${engine} guide ${width}×${height} ${theme} ${lang}`;
  const { context, page } = await open(browser, "", { width, height, theme, lang });
  const bottoms = [];
  const inspect = async (name) => {
    await page.waitForTimeout(260);
    const state = await page.evaluate(() => ({
      sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      small: [...document.querySelectorAll(".contact-form button, .contact-form input:not([tabindex='-1'])")].filter((item) => item.offsetParent && item.getBoundingClientRect().height < 44).length,
      nav: document.querySelector("[data-guide-step] .guide-nav")?.getBoundingClientRect().bottom,
      heading: document.querySelector(".guide-step:not([hidden]) h2").getBoundingClientRect().top,
    }));
    check(state.sideways === 0 && state.small === 0, `${tag} ${name}: fits the width, controls at least 44 px high`);
    check(state.heading >= 60 && state.heading < height * 0.7, `${tag} ${name}: the question is in view (${Math.round(state.heading)})`);
    if (state.nav) bottoms.push(state.nav + await page.evaluate(() => scrollY));
    if (engine === "chromium") {
      await page.addScriptTag({ content: axeSource });
      const violations = await page.evaluate(async () => (await window.axe.run({ runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] })).violations.map((item) => `${item.id} ${item.nodes[0].target}`));
      check(violations.length === 0, `${tag} ${name}: axe WCAG 2.1 AA ${violations.join(" ")}`);
    }
  };
  await inspect("type");
  await pick(page, "digital", "solution");
  await inspect("solution");
  await back(page);
  await at(page, "type");
  await pick(page, "website", "site");
  await pick(page, "yes");
  await inspect("site");
  await next(page);
  await at(page, "goal");
  await inspect("goal");
  await pick(page, "simplify", "brand");
  await inspect("brand");
  await pick(page, "partly", "start");
  await inspect("start");
  await pick(page, "soon", "budget");
  await pick(page, "yes");
  await inspect("budget");
  await next(page);
  await at(page, "details");
  await inspect("details");
  if (width >= 1000) {
    check(Math.max(...bottoms) - Math.min(...bottoms) <= 1, `${tag}: Back and Continue stay at the same height (${bottoms.map(Math.round)})`);
    check(Math.max(...bottoms) <= height, `${tag}: every question fits the screen`);
  }
  await context.close();
}

async function guarded(label, work) {
  try {
    await work();
  } catch (error) {
    check(false, `${label}: ${error instanceof Error ? error.message.split("\n")[0] : error}`);
  }
}

for (const engine of engines) {
  const executablePath = process.env[`BROWSER_PATH_${engine.toUpperCase()}`];
  const browser = await playwright[engine].launch(executablePath ? { executablePath } : {});
  const all = [...Object.entries(sequences).map(([name, run]) => [name, "", run]), ...Object.entries(linked).map(([name, [query, run]]) => [name, query, run])];
  for (const [name, query, run] of all) {
    const tag = `${engine} guide ${name}`;
    await guarded(tag, async () => {
      const { context, page } = await open(browser, query);
      try {
        await run(page, tag);
        if (!sendsEnquiries) check(page.received.length === 0, `${tag}: evaluation, no request`);
      } finally {
        await context.close();
      }
    });
  }
  await guarded(`${engine} guide reduced motion`, async () => {
    const { context, page } = await open(browser, "", { reducedMotion: "reduce" });
    await pick(page, "website", "site");
    const running = await page.evaluate(() => document.querySelector(".contact-form").getAnimations({ subtree: true }).length);
    check(running === 0, `${engine} guide reduced motion: no animation between questions (${running})`);
    await context.close();
  });
  const sizes = [
    { width: 1366, height: 768, theme: "dark", lang: "sv" }, { width: 1366, height: 768, theme: "light", lang: "en" },
    { width: 820, height: 1180, theme: "light", lang: "sv" }, { width: 390, height: 844, theme: "dark", lang: "sv" }, { width: 320, height: 640, theme: "light", lang: "en" },
  ];
  for (const size of sizes) await guarded(`${engine} guide ${size.width}`, () => layout(browser, engine, size));
  await browser.close();
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
