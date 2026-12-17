/*
 * Contact form state transitions against a production build: navigation,
 * back and forward, language changes, drafts and imports. After every step the
 * test waits for the form's own readiness signal (data-contact-search equals
 * the current URL query), then checks the banner, note, textarea and html
 * language; sequences end by checking the payload the form actually submits.
 *
 *   BASE_URL=http://localhost:3000 node tests/browser/contact-flow.mjs [chromium firefox webkit]
 *
 * BROWSER_PATH_<ENGINE> may point at a browser binary. The contact API is
 * always mocked: no email is sent.
 */
import * as playwright from "playwright-core";

const baseUrl = process.env.BASE_URL ?? "http://localhost:3000";
const engines = process.argv.slice(2).length ? process.argv.slice(2) : ["chromium"];
const enc = encodeURIComponent;
const summary = "https://planner.birdbrain.it/s/K7f2Qa";
const PLANNER = `?planner=${enc(summary)}&scope=${enc("Två sidor")}&paket=webbpaket`;
const AUDIT = `?source=audit&site=${enc("https://example.com/")}&score=82`;
const COMBINED = `${AUDIT}&planner=${enc(summary)}&scope=${enc("En sida")}&paket=webbpaket-plus`;

let passed = 0;
let failed = 0;
function check(ok, label) {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${label}`);
}

/** Waits until the form has applied the URL now in the address bar. */
async function ready(page) {
  await page.waitForFunction(() => {
    const form = document.querySelector("form.contact-form");
    return form?.dataset.contactReady === "true" && form.dataset.contactSearch === new URLSearchParams(location.search).toString();
  }, null, { timeout: 10_000 });
}

async function start(browser, query, { lang = "sv", width = 1280 } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  // The saved preference is set once, as a returning visitor's would be; later reloads keep what the page stored.
  await context.addInitScript((language) => {
    if (!sessionStorage.getItem("seeded")) {
      localStorage.setItem("birdbrain-language", language);
      sessionStorage.setItem("seeded", "1");
    }
  }, lang);
  const page = await context.newPage();
  page.received = [];
  await page.route("**/api/contact", async (route) => {
    page.received.push(route.request().postDataJSON());
    await route.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' });
  });
  await page.goto(`${baseUrl}/kontakt${query}`);
  await ready(page);
  return { context, page };
}

/** Same-document navigation, as the router performs it. */
async function go(page, query) {
  await page.evaluate((target) => history.pushState(null, "", target), `/kontakt${query}`);
  await ready(page);
}

async function observe(page) {
  return page.evaluate(() => ({
    banner: [...document.querySelectorAll(".contact-package-selection strong")].map((node) => node.textContent),
    note: document.querySelector(".contact-handoff")?.innerText ?? null,
    addButton: document.querySelectorAll(".contact-handoff-add").length,
    message: document.querySelector('textarea[name="message"]').value,
    htmlLang: document.documentElement.lang,
    toggleEnglish: document.querySelector(".desktop-language .language-toggle")?.getAttribute("aria-pressed") === "true",
    heading: document.querySelector("h1")?.textContent ?? "",
  }));
}

async function submit(page, fallback = "Ett testmeddelande från flödestesterna.") {
  await page.fill('input[name="name"]', "Testperson");
  await page.fill('input[name="email"]', "test@example.com");
  if (!(await page.inputValue('textarea[name="message"]'))) await page.fill('textarea[name="message"]', fallback);
  const shown = await page.inputValue('textarea[name="message"]');
  const before = page.received.length;
  await page.click('button[type="submit"]');
  await page.waitForSelector(".form-note-success", { timeout: 10_000 });
  return { payload: page.received[before], shown };
}

async function toggleLanguage(page) {
  const before = await page.evaluate(() => document.documentElement.lang);
  await page.locator(".desktop-language .language-toggle").click();
  await page.waitForFunction((previous) => document.documentElement.lang !== previous, before);
}

const sequences = {
  async "package A → no package → package B"(page, tag) {
    check((await observe(page)).banner.join() === "Webbpaket", `${tag}: A selected`);
    await go(page, "");
    let state = await observe(page);
    check(state.banner.length === 0 && state.note === null && state.message === "", `${tag}: no package clears the banner`);
    await go(page, "?paket=webbpaket-plus");
    state = await observe(page);
    check(state.banner.join() === "Webbpaket Plus", `${tag}: B selected`);
    const { payload } = await submit(page);
    check(payload?.packageId === "webbpaket-plus", `${tag}: submits B`);
  },
  async "package link → Planner link"(page, tag) {
    await go(page, PLANNER);
    const state = await observe(page);
    check(state.banner.length === 0, `${tag}: no structured selection`);
    check(state.note?.includes("Meddelandet nedan har fyllts i med uppgifter från planeraren."), `${tag}: note describes the import`);
    check(state.message.includes("Paket som önskas i planeraren: Webbpaket"), `${tag}: preference in the message`);
    const { payload, shown } = await submit(page);
    check(payload?.packageId === null && payload?.message === shown, `${tag}: submits no package, the message as shown`);
  },
  async "Planner link → Audit link"(page, tag) {
    await go(page, AUDIT);
    const state = await observe(page);
    check(state.message.startsWith("Jag körde Birdbrains webbplatsanalys") && !state.message.includes("Omfattning"), `${tag}: untouched import follows the URL`);
    check(state.note?.includes("uppgifter från webbplatsanalysen."), `${tag}: note names the audit`);
    check(!state.note?.includes("Paketen i dag"), `${tag}: no Planner terms for an Audit link`);
  },
  async "combined link → ordinary page by the header link, then back and forward"(page, tag) {
    let state = await observe(page);
    check(state.message.includes("Från webbplatsanalysen:") && state.message.includes("Från Webbplatsplaneraren:"), `${tag}: both contexts imported`);
    check(state.banner.length === 0, `${tag}: no structured selection`);
    await page.locator('header a[href="/kontakt"]').first().click();
    await page.waitForURL(/\/kontakt$/);
    await ready(page);
    state = await observe(page);
    check(state.message === "" && state.note === null && state.banner.length === 0, `${tag}: ordinary page has no import, note or banner`);
    await page.goBack();
    await ready(page);
    state = await observe(page);
    check(state.message.includes("Från Webbplatsplaneraren:") && state.banner.length === 0, `${tag}: back restores the import, still no selection`);
    await page.goForward();
    await ready(page);
    state = await observe(page);
    check(state.message === "" && state.banner.length === 0, `${tag}: forward returns to the ordinary page`);
    const { payload } = await submit(page);
    check(payload?.packageId === null, `${tag}: submits no package`);
  },
  async "package link → header link → back → forward"(page, tag) {
    await page.locator('header a[href="/kontakt"]').first().click();
    await page.waitForURL(/\/kontakt$/);
    await ready(page);
    check((await observe(page)).banner.length === 0, `${tag}: header link clears the selection`);
    await page.goBack();
    await ready(page);
    check((await observe(page)).banner.join() === "Webbpaket", `${tag}: back restores it`);
    await page.goForward();
    await ready(page);
    check((await observe(page)).banner.length === 0, `${tag}: forward clears it`);
    await page.goBack();
    await ready(page);
    const { payload } = await submit(page);
    check(payload?.packageId === "webbpaket", `${tag}: submits the package of the current URL`);
  },
  async "Swedish → English → Swedish after an import"(page, tag) {
    const before = await observe(page);
    await toggleLanguage(page);
    let state = await observe(page);
    check(state.htmlLang === "en" && state.toggleEnglish && state.heading.startsWith("Tell me"), `${tag}: English interface and document`);
    check(state.message === before.message, `${tag}: message unchanged in English`);
    check(state.note?.includes("The message below has been filled in with details from the Planner."), `${tag}: note in English describes the message`);
    await toggleLanguage(page);
    state = await observe(page);
    check(state.htmlLang === "sv" && !state.toggleEnglish && state.heading.startsWith("Berätta"), `${tag}: back to Swedish`);
    check(state.message === before.message, `${tag}: message unchanged after the round trip`);
  },
  async "explicit language choice wins over the URL hint"(page, tag) {
    check((await observe(page)).htmlLang === "en", `${tag}: the URL hint applies on arrival`);
    await toggleLanguage(page);
    await page.fill('textarea[name="message"]', "Ett meddelande skrivet efter bytet.");
    await page.fill('input[name="name"]', "Testperson");
    const state = await observe(page);
    check(state.htmlLang === "sv" && !state.toggleEnglish && state.heading.startsWith("Berätta"), `${tag}: Swedish stays chosen after further renders`);
    check(state.banner.join() === "Webbpaket", `${tag}: selection kept`);
    await go(page, "?paket=webbpaket-plus");
    check((await observe(page)).htmlLang === "sv", `${tag}: a later link without a hint keeps the choice`);
    await go(page, "?paket=webbpaket&lang=en");
    check((await observe(page)).htmlLang === "sv", `${tag}: a later English hint is ignored after a choice`);
    await page.goBack();
    await ready(page);
    await page.goBack();
    await ready(page);
    let after = await observe(page);
    check(after.htmlLang === "sv" && after.heading.startsWith("Berätta"), `${tag}: back to the original lang=en link keeps the choice`);
    await page.goForward();
    await ready(page);
    await page.goForward();
    await ready(page);
    check((await observe(page)).htmlLang === "sv", `${tag}: forward to a hinted link keeps the choice`);
    await page.reload();
    await ready(page);
    after = await observe(page);
    check(after.htmlLang === "sv" && !after.toggleEnglish && after.banner.join() === "Webbpaket", `${tag}: a reload in the same tab keeps the choice`);
  },
  async "URL hints decide while no language has been chosen"(page, tag) {
    check((await observe(page)).htmlLang === "en", `${tag}: English from the hint`);
    await go(page, "?paket=webbpaket-plus&lang=sv");
    let state = await observe(page);
    check(state.htmlLang === "sv" && state.heading.startsWith("Berätta"), `${tag}: Swedish from the next hint`);
    await page.goBack();
    await ready(page);
    state = await observe(page);
    check(state.htmlLang === "en" && state.banner.join() === "Website Package", `${tag}: back applies the English hint again`);
    await page.goForward();
    await ready(page);
    check((await observe(page)).htmlLang === "sv", `${tag}: forward applies the Swedish hint again`);
  },
  async "deleted import stays out of this draft, returns in the next enquiry"(page, tag) {
    const own = "Jag skriver hellre själv om projektet.";
    await page.fill('textarea[name="message"]', own);
    await go(page, "");
    await go(page, PLANNER);
    let state = await observe(page);
    check(state.message === own && state.addButton === 0, `${tag}: within the draft the deleted details stay out`);
    const { payload } = await submit(page);
    check(payload?.message === own && payload?.packageId === null, `${tag}: submits the customer's text`);
    await go(page, "");
    await go(page, PLANNER);
    state = await observe(page);
    check(state.message.includes("Omfattning: Två sidor") && state.note?.includes("har fyllts i med uppgifter från planeraren"), `${tag}: the next enquiry imports again`);
  },
  async "deleted import returns after a reload"(page, tag) {
    await page.fill('textarea[name="message"]', "");
    await page.reload();
    await ready(page);
    const state = await observe(page);
    check(state.message.includes("Omfattning: Två sidor"), `${tag}: a new page load is a new draft`);
  },
  async "language change after customer edits"(page, tag) {
    await page.fill('textarea[name="message"]', "Mitt eget meddelande i stället.");
    let state = await observe(page);
    check(state.note?.includes("du har ändrat det sedan dess"), `${tag}: note says the customer changed it`);
    await toggleLanguage(page);
    state = await observe(page);
    check(state.message === "Mitt eget meddelande i stället.", `${tag}: edit kept in English`);
    check(state.note?.includes("and you have changed it since"), `${tag}: note in English`);
    const { payload } = await submit(page);
    check(payload?.message === "Mitt eget meddelande i stället." && payload?.packageId === null, `${tag}: submits the edit`);
  },
  async "existing draft, then a handoff"(page, tag) {
    const draft = "Hej, jag undrar över priser för en liten sajt.";
    await page.fill('textarea[name="message"]', draft);
    await go(page, PLANNER);
    let state = await observe(page);
    check(state.message === draft, `${tag}: draft kept`);
    check(state.note?.includes("har inte lagts till") && state.addButton === 1, `${tag}: incoming details offered, not added`);
    await page.click(".contact-handoff-add");
    state = await observe(page);
    check(state.message.startsWith(`${draft}\n\nHej!`) && state.addButton === 0, `${tag}: added after the draft on request`);
    const added = state.message;
    await go(page, "");
    await go(page, PLANNER);
    state = await observe(page);
    check(state.message === added && state.addButton === 0, `${tag}: returning to the link adds nothing again`);
    check((state.message.match(/Omfattning: Två sidor/g) ?? []).length === 1, `${tag}: imported once`);
    const { payload, shown } = await submit(page);
    check(payload?.message === shown && payload?.packageId === null, `${tag}: submits draft and import`);
  },
  async "customer deletes imported content"(page, tag) {
    await page.fill('textarea[name="message"]', "");
    await go(page, "");
    await go(page, PLANNER);
    const state = await observe(page);
    check(state.message === "" && state.addButton === 0, `${tag}: deleted content is not re-added`);
    check(state.note?.includes("du har ändrat det sedan dess"), `${tag}: note says the customer changed it`);
  },
  async "repeated navigation to the same handoff"(page, tag) {
    const before = await observe(page);
    await go(page, PLANNER);
    await go(page, PLANNER);
    const state = await observe(page);
    check(state.message === before.message, `${tag}: no duplicate import`);
  },
  async "rejected Audit group with excess values"(page, tag) {
    const state = await observe(page);
    check(state.message.includes("inte kunde läsas och inte togs med: webbplats, totalpoäng, viktiga punkter."), `${tag}: rejection named`);
    check(state.message.includes("Fler än tre värden skickades, och bara de tre första lästes: totalpoäng, viktiga punkter."), `${tag}: excess named`);
    check(!state.message.includes("ZZ"), `${tag}: no refused value shown`);
    check(state.note?.includes("Det som inte kunde tas med anges i meddelandet."), `${tag}: note says something was left out`);
  },
  async "near the message limit"(page, tag) {
    const draft = "k".repeat(4_950);
    await page.fill('textarea[name="message"]', draft);
    await go(page, COMBINED);
    const state = await observe(page);
    check(state.message === draft && state.addButton === 0, `${tag}: no addition offered past the limit`);
    check(state.note?.includes("längre än 5 000 tecken"), `${tag}: note says why`);
    const { payload } = await submit(page);
    check(payload?.message === draft && payload?.packageId === null, `${tag}: submits the draft unchanged`);
  },
};

const starts = {
  "package A → no package → package B": "?paket=webbpaket",
  "package link → Planner link": "?paket=webbpaket",
  "Planner link → Audit link": PLANNER,
  "combined link → ordinary page by the header link, then back and forward": COMBINED,
  "package link → header link → back → forward": "?paket=webbpaket",
  "Swedish → English → Swedish after an import": PLANNER,
  "explicit language choice wins over the URL hint": "?paket=webbpaket&lang=en",
  "URL hints decide while no language has been chosen": "?paket=webbpaket&lang=en",
  "deleted import stays out of this draft, returns in the next enquiry": PLANNER,
  "deleted import returns after a reload": PLANNER,
  "language change after customer edits": PLANNER,
  "existing draft, then a handoff": "",
  "customer deletes imported content": PLANNER,
  "repeated navigation to the same handoff": PLANNER,
  "rejected Audit group with excess values": `?source=audit${"&finding=ZZ".repeat(5)}${"&score=1".repeat(4)}`,
  "near the message limit": "",
};

for (const engine of engines) {
  const executablePath = process.env[`BROWSER_PATH_${engine.toUpperCase()}`];
  const browser = await playwright[engine].launch(executablePath ? { executablePath } : {});
  for (const [name, sequence] of Object.entries(sequences)) {
    const { context, page } = await start(browser, starts[name]);
    try {
      await sequence(page, `${engine} flow ${name}`);
    } catch (error) {
      check(false, `${engine} flow ${name}: ${error instanceof Error ? error.message.split("\n")[0] : error}`);
    }
    await context.close();
  }
  await browser.close();
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
