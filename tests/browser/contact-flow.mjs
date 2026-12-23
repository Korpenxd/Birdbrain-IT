/*
 * Contact form state transitions against a production build: navigation,
 * back and forward, language changes, drafts and imports. After every step the
 * test waits for the form's own readiness signal (data-contact-search equals
 * the current URL query), then checks the banner, note, textarea and html
 * language; sequences end by checking the payload the form actually submits.
 *
 * The submission sequences do not wait for readiness where it matters: they
 * submit in the same task as a navigation, from a popstate handler, by
 * keyboard and while a request is in flight. Every call of fetch to the
 * contact API is recorded in the page, synchronously, with the address at
 * that moment, so "no request" is checked exactly rather than by waiting.
 *
 *   BASE_URL=http://localhost:3000 node tests/browser/contact-flow.mjs [chromium firefox webkit]
 *
 * BROWSER_PATH_<ENGINE> may point at a browser binary. The contact API is
 * always mocked: no email is sent.
 */
import * as playwright from "playwright-core";
import { contactLinkContext } from "../../app/lib/contact-link.ts";
import { WEBSITE_PACKAGES } from "../../app/lib/packages.ts";

// Evaluation branch: with enquiries switched off by the release profile, the commercial submission
// lifecycle sequences cannot run (no request ever starts). They run unchanged on the commercial
// profile; here evaluationSequences check the same paths and require zero requests.
const { CAPABILITIES } = await import("../../app/lib/release-profile.ts");
const sendsEnquiries = CAPABILITIES.contactSubmissions;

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
  // Every request the page starts to the contact API, recorded when fetch is called.
  await context.addInitScript(() => {
    window.__contactRequests = [];
    const original = window.fetch.bind(window);
    window.fetch = (input, init) => {
      if (String(input).includes("/api/contact")) {
        window.__contactRequests.push({ address: new URLSearchParams(location.search).toString(), path: location.pathname, body: JSON.parse(String(init?.body)) });
      }
      return original(input, init);
    };
  });
  const page = await context.newPage();
  page.received = [];
  // hold: responses wait for page.release; failNext: the next response is an error.
  page.hold = false;
  page.failNext = false;
  page.release = [];
  await page.route("**/api/contact", async (route) => {
    page.received.push(route.request().postDataJSON());
    const failing = page.failNext;
    page.failNext = false;
    if (page.hold) await new Promise((resolve) => page.release.push(resolve));
    await route.fulfill(failing
      ? { status: 500, contentType: "application/json", body: '{"ok":false}' }
      : { status: 200, contentType: "application/json", body: '{"ok":true}' });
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

/** Shows the contact details when the questions or the confirmation are shown instead. No answer is given. */
async function openDetails(page) {
  await page.waitForFunction(() => document.querySelector("form.contact-form")?.dataset.contactReady === "true");
  if (await page.locator('input[name="name"]').isVisible()) return;
  const again = page.locator(".guide-done ~ p .contact-handoff-add");
  if (await again.count()) await again.click();
  if (!(await page.locator('input[name="name"]').isVisible())) await page.click(".guide-top .guide-link");
  await page.locator('input[name="name"]').waitFor();
}

async function submit(page, fallback = "Ett testmeddelande från flödestesterna.") {
  await openDetails(page);
  await page.fill('input[name="name"]', "Testperson");
  await page.fill('input[name="email"]', "test@example.com");
  if (!(await page.inputValue('textarea[name="message"]'))) await page.fill('textarea[name="message"]', fallback);
  const shown = await page.inputValue('textarea[name="message"]');
  const before = page.received.length;
  await page.click('button[type="submit"]');
  await page.waitForSelector(".form-note-success", { timeout: 10_000 });
  return { payload: page.received[before], shown };
}

/** The requests the page has started, as recorded at the moment fetch was called. */
const requests = (page) => page.evaluate(() => window.__contactRequests);

/** The selection an address makes, by the site's own rule. */
function selectionFor(address) {
  const context = contactLinkContext(address, WEBSITE_PACKAGES);
  return context.kind === "website-package" ? context.packageId : null;
}

/** Every request carried the selection of the address it was sent from, and a message the form showed. */
async function consistent(page, tag) {
  for (const [index, request] of (await requests(page)).entries()) {
    check(request.path === "/kontakt" && request.body.packageId === selectionFor(request.address), `${tag}: request ${index + 1} carries the selection of its address (${request.address || "no query"})`);
  }
}

async function fillContact(page, message) {
  await openDetails(page);
  await page.fill('input[name="name"]', "Testperson");
  await page.fill('input[name="email"]', "test@example.com");
  if (message !== undefined) await page.fill('textarea[name="message"]', message);
}

const NOT_READY = "Meddelandet skickades inte, eftersom formuläret just uppdaterades";

/**
 * Navigates and submits in the same task, before React can render, then
 * checks that nothing was sent, that the visitor is told, that the draft is
 * intact, and that sending again once the form is ready sends the new state.
 */
async function boundary(page, tag, navigate, expected) {
  const draft = "Ett meddelande skrivet före navigeringen.";
  await fillContact(page, draft);
  const sentAtOnce = await page.evaluate((how) => {
    const form = document.querySelector("form.contact-form");
    if (how.push !== undefined) history.pushState(null, "", how.push);
    if (how.click) document.querySelector(how.click).click();
    form.requestSubmit();
    return window.__contactRequests.length;
  }, navigate);
  check(sentAtOnce === 0, `${tag}: no request in the navigation task`);
  await ready(page);
  const state = await observe(page);
  check((await requests(page)).length === 0, `${tag}: no request after the form caught up`);
  check(state.message === draft, `${tag}: the draft is intact`);
  check((await page.locator(".form-note-error").innerText()).startsWith(NOT_READY), `${tag}: the visitor is told to send again`);
  check(await page.inputValue('input[name="name"]') === "Testperson" && await page.inputValue('input[name="email"]') === "test@example.com", `${tag}: name and email intact`);
  await page.click('button[type="submit"]');
  await page.waitForSelector(".form-note-success");
  const [request] = await requests(page);
  check(request?.body.packageId === expected && request?.body.message === draft, `${tag}: sending again sends ${expected ?? "no package"} with the draft`);
  await consistent(page, tag);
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
    await openDetails(page);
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
    await openDetails(page);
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
    await openDetails(page);
    await page.fill('textarea[name="message"]', draft);
    await go(page, COMBINED);
    const state = await observe(page);
    check(state.message === draft && state.addButton === 0, `${tag}: no addition offered past the limit`);
    check(state.note?.includes("längre än 5 000 tecken"), `${tag}: note says why`);
    const { payload } = await submit(page);
    check(payload?.message === draft && payload?.packageId === null, `${tag}: submits the draft unchanged`);
  },
};

Object.assign(sequences, {
  async "submit boundary: package A → Planner"(page, tag) {
    await boundary(page, tag, { push: `/kontakt${PLANNER}` }, null);
  },
  async "submit boundary: package A → Audit"(page, tag) {
    await boundary(page, tag, { push: `/kontakt${AUDIT}` }, null);
  },
  async "submit boundary: package A → package B"(page, tag) {
    await boundary(page, tag, { push: "/kontakt?paket=webbpaket-plus" }, "webbpaket-plus");
  },
  async "submit boundary: package A → queryless Contact"(page, tag) {
    await boundary(page, tag, { push: "/kontakt" }, null);
  },
  async "submit boundary: rapid navigation"(page, tag) {
    await fillContact(page, "Ett meddelande under snabb navigering.");
    // Every address differs from the one the form reflects (package A).
    const sentAtOnce = await page.evaluate((targets) => {
      const form = document.querySelector("form.contact-form");
      for (const target of targets) {
        history.pushState(null, "", `/kontakt${target}`);
        form.requestSubmit();
      }
      return window.__contactRequests.length;
    }, ["?paket=webbpaket-plus", "", AUDIT, PLANNER, "?paket=webbpaket-plus"]);
    check(sentAtOnce === 0, `${tag}: no request while the address keeps changing`);
    await ready(page);
    check((await observe(page)).banner.join() === "Webbpaket Plus", `${tag}: the form settles on the last address`);
    await page.click('button[type="submit"]');
    await page.waitForSelector(".form-note-success");
    check((await requests(page)).length === 1, `${tag}: one request when sent again`);
    await consistent(page, tag);
  },
  async "submit boundary: back and forward, submitted from popstate"(page, tag) {
    // At popstate the address has changed; whether the form has caught up
    // depends on the engine. A request may leave only if it matches the address.
    await go(page, "?paket=webbpaket-plus");
    for (const move of ["back", "forward"]) {
      await fillContact(page, `Ett meddelande före ${move}.`);
      const before = (await requests(page)).length;
      const sentAtOnce = await page.evaluate((direction) => new Promise((resolve) => {
        addEventListener("popstate", () => {
          document.querySelector("form.contact-form").requestSubmit();
          resolve(window.__contactRequests.length);
        }, { once: true, capture: true });
        history[direction]();
      }), move);
      await ready(page);
      if (sentAtOnce > before) {
        await page.waitForSelector(".form-note-success");
        check(true, `${tag}: sent at popstate (${move}), the form had applied the address`);
      } else {
        check((await page.locator(".form-note-error").innerText()).startsWith(NOT_READY), `${tag}: refused at popstate (${move}), the visitor is told to send again`);
        check((await observe(page)).message === `Ett meddelande före ${move}.`, `${tag}: draft intact (${move})`);
        await page.click('button[type="submit"]');
        await page.waitForSelector(".form-note-success");
      }
    }
    const sent = await requests(page);
    check(sent.length === 2 && sent[0].body.packageId === "webbpaket" && sent[1].body.packageId === "webbpaket-plus", `${tag}: each request carries the package of the page it was sent from`);
    await consistent(page, tag);
  },
  async "submit boundary: header link clicked and submitted in one task"(page, tag) {
    // The router applies a link click later; whatever is sent must match the address at that moment.
    await fillContact(page, "Ett meddelande före sidhuvudets länk.");
    await page.evaluate(() => {
      document.querySelector('header a[href="/kontakt"]').click();
      document.querySelector("form.contact-form").requestSubmit();
    });
    await ready(page);
    const outcome = await page.locator(".form-note-success, .form-note-error").first().innerText();
    check(outcome.length > 0, `${tag}: the attempt is either sent or refused with a notice`);
    await consistent(page, tag);
  },
  async "submit boundary: Enter pressed right after navigation"(page, tag) {
    await fillContact(page, "Ett meddelande skickat med tangentbordet.");
    await page.focus('input[name="email"]');
    await page.evaluate((target) => history.pushState(null, "", target), `/kontakt${PLANNER}`);
    await page.keyboard.press("Enter");
    await ready(page);
    await page.locator(".form-note-success, .form-note-error").first().waitFor();
    // Sent or refused depends on timing; a stale package never leaves the page.
    const sent = await requests(page);
    check(sent.every((request) => request.body.packageId === null), `${tag}: no request carries package A after the Planner address`);
    await consistent(page, tag);
  },
  async "import A → edit → import B → back to A"(page, tag) {
    await page.fill('textarea[name="message"]', `${await page.inputValue('textarea[name="message"]')}\nMin egen rad.`);
    await go(page, AUDIT);
    await page.click(".contact-handoff-add");
    const withB = (await observe(page)).message;
    await go(page, PLANNER);
    let state = await observe(page);
    check(state.addButton === 0 && state.message === withB, `${tag}: A is neither offered nor repeated`);
    await page.goBack();
    await ready(page);
    state = await observe(page);
    check(state.addButton === 0 && state.message === withB, `${tag}: B is not offered again after back`);
    const { payload } = await submit(page);
    check(payload?.message === withB && (withB.match(/Omfattning: Två sidor/g) ?? []).length === 1, `${tag}: submits A once and B once`);
  },
  async "import A → delete → import B → back to A"(page, tag) {
    await page.fill('textarea[name="message"]', "Jag skriver hellre själv.");
    await go(page, AUDIT);
    await page.click(".contact-handoff-add");
    await go(page, PLANNER);
    const state = await observe(page);
    check(state.addButton === 0 && !state.message.includes("Omfattning"), `${tag}: the deleted A is not offered again`);
    const { payload } = await submit(page);
    check(payload?.message === state.message, `${tag}: submits without A`);
  },
  async "Contact → Packages and Work → back keeps the draft"(page, tag) {
    await fillContact(page, "Text jag inte vill förlora.");
    for (const href of ["/paket", "/arbete"]) {
      await page.locator(`header a[href="${href}"]`).first().click();
      await page.waitForURL(`**${href}`);
      await page.goBack();
      await page.waitForURL("**/kontakt?paket=webbpaket");
      await ready(page);
      const state = await observe(page);
      check(state.message === "Text jag inte vill förlora." && state.banner.join() === "Webbpaket", `${tag}: draft and selection kept after ${href}`);
      check(await page.inputValue('input[name="name"]') === "Testperson" && await page.inputValue('input[name="email"]') === "test@example.com", `${tag}: name and email kept after ${href}`);
    }
    // Returning by the header Contact link reconciles the address: no package, same draft.
    await page.locator('header a[href="/paket"]').first().click();
    await page.waitForURL("**/paket");
    await page.locator('header a[href="/kontakt"]').first().click();
    await ready(page);
    const state = await observe(page);
    check(state.message === "Text jag inte vill förlora." && state.banner.length === 0, `${tag}: the header Contact link keeps the draft without the package`);
    const { payload } = await submit(page);
    check(payload?.packageId === null && payload?.message === "Text jag inte vill förlora.", `${tag}: submits the kept draft for the current address`);
  },
  async "kept import draft is reconciled on return"(page, tag) {
    await page.fill('textarea[name="message"]', `${await page.inputValue('textarea[name="message"]')}\nTillägg.`);
    const edited = (await observe(page)).message;
    await page.locator('header a[href="/arbete"]').first().click();
    await page.waitForURL("**/arbete");
    await page.goBack();
    await ready(page);
    const state = await observe(page);
    check(state.message === edited && state.addButton === 0 && state.note?.includes("du har ändrat det sedan dess"), `${tag}: edited import kept, not re-imported or offered`);
  },
  async "submit → more typing → success"(page, tag) {
    page.hold = true;
    await fillContact(page, "Första versionen.");
    await page.click('button[type="submit"]');
    await page.waitForFunction(() => window.__contactRequests.length === 1);
    await page.locator('textarea[name="message"]').pressSequentially(" Tillägg.");
    page.release.shift()();
    await page.waitForSelector(".form-note-success");
    const note = await page.locator(".form-note-success").innerText();
    check(note.includes("Ändringarna du gjort sedan dess har inte skickats"), `${tag}: says the earlier version was sent and later edits were not`);
    check(await page.inputValue('textarea[name="message"]') === "Första versionen. Tillägg.", `${tag}: later edits kept`);
    check(await page.inputValue('input[name="name"]') === "Testperson", `${tag}: name kept`);
    const sent = await requests(page);
    check(sent.length === 1 && sent[0].body.message === "Första versionen.", `${tag}: the request carried the first version only, and nothing was resent`);
  },
  async "submit → more typing → failure"(page, tag) {
    page.hold = true;
    page.failNext = true;
    await fillContact(page, "Första versionen.");
    await page.click('button[type="submit"]');
    await page.waitForFunction(() => window.__contactRequests.length === 1);
    await page.locator('textarea[name="message"]').pressSequentially(" Tillägg.");
    page.release.shift()();
    await page.waitForSelector(".form-note-error");
    check(await page.inputValue('textarea[name="message"]') === "Första versionen. Tillägg." && await page.inputValue('input[name="email"]') === "test@example.com", `${tag}: everything kept after a failure`);
    page.hold = false;
    await page.click('button[type="submit"]');
    await page.waitForSelector(".form-note-success");
    check((await requests(page)).at(-1)?.body.message === "Första versionen. Tillägg.", `${tag}: sending again sends the current version`);
  },
  async "navigation while a request is in flight"(page, tag) {
    page.hold = true;
    await fillContact(page, "Om webbpaketet.");
    await page.click('button[type="submit"]');
    await page.waitForFunction(() => window.__contactRequests.length === 1);
    await go(page, PLANNER);
    check((await page.locator('button[type="submit"]').isDisabled()), `${tag}: still sending after navigation`);
    await page.locator('header a[href="/paket"]').first().click();
    await page.waitForURL("**/paket");
    page.release.shift()();
    await page.goBack();
    await ready(page);
    await page.waitForSelector(".form-note-success");
    const sent = await requests(page);
    check(sent.length === 1 && sent[0].body.packageId === "webbpaket" && sent[0].address === "paket=webbpaket", `${tag}: the request kept what it was sent with`);
    check((await observe(page)).message === "", `${tag}: the unchanged draft ended when its request succeeded, also off the page`);
  },
  async "repeated submission attempts"(page, tag) {
    page.hold = true;
    await fillContact(page, "Ett meddelande som skickas en gång.");
    const started = await page.evaluate(() => {
      const form = document.querySelector("form.contact-form");
      form.requestSubmit();
      form.requestSubmit();
      document.querySelector('button[type="submit"]').click();
      return window.__contactRequests.length;
    });
    check(started === 1, `${tag}: one request for three attempts in one task`);
    await page.locator('textarea[name="message"]').press("Enter");
    await page.locator('input[name="name"]').press("Enter");
    check((await requests(page)).length === 1, `${tag}: Enter while sending starts nothing`);
    page.release.shift()();
    await page.waitForSelector(".form-note-success");
    check((await requests(page)).length === 1, `${tag}: still one request`);
  },
  async "distinct long Planner references survive canonical identity"(page, tag) {
    const ref = (letter) => `https://planner.birdbrain.it/?step=summary#plan=${letter.repeat(3_799)}`;
    const link = (letter) => "?" + new URLSearchParams({ planner: ref(letter), scope: "Two pages", lang: "en" });
    await go(page, link("x"));
    check((await observe(page)).message.includes(ref("x")), `${tag}: first English reference fits`);
    await fillContact(page, "Customer replaced the earlier link with this message.");
    await go(page, link("y"));
    check((await observe(page)).addButton === 1, `${tag}: distinct reference is offered`);
    await page.click(".contact-handoff-add");
    const { payload, shown } = await submit(page);
    check(payload?.packageId === null && payload.message === shown && shown.includes(ref("y")) && !shown.includes(ref("x")), `${tag}: POST contains only the newly added reference`);
  },
  async "reordered repeated scope values do not repeat an import"(page, tag) {
    await go(page, "?scope=One+page&scope=Two+pages&estimate=25000&lang=en");
    const initial = (await observe(page)).message + "\nCustomer wrote this.";
    await fillContact(page, initial);
    await go(page, "?lang=sv&estimate=25000&scope=Two+pages&scope=One+page");
    check((await observe(page)).addButton === 0, `${tag}: no duplicate offer`);
    const { payload } = await submit(page);
    check(payload?.message === initial && payload.packageId === null, `${tag}: POST contains one import`);
  },
  async "success keeps a newer Audit or Planner offer"(page, tag) {
    for (const link of [AUDIT, PLANNER]) {
      await go(page, "");
      page.hold = true;
      const text = "Meddelande före den nya länken.";
      await fillContact(page, text);
      await page.click('button[type="submit"]');
      for (let i = 0; i < 50 && !page.release.length; i++) await new Promise((resolve) => setTimeout(resolve, 20));
      if (!page.release.length) throw Error("The held request did not arrive.");
      await go(page, link);
      const before = await observe(page);
      page.hold = false;
      page.release.shift()();
      await page.waitForSelector(".form-note-success");
      const after = await observe(page);
      check(before.addButton === 1 && after.addButton === 1 && after.message === "", `${tag}: old message clears and the new offer stays`);
      check(after.note?.includes("i ett nytt meddelande"), `${tag}: notice describes the new draft`);
      await page.click(".contact-handoff-add");
      const { payload, shown } = await submit(page);
      check(payload?.packageId === null && payload.message === shown && !shown.includes(text), `${tag}: a separate POST carries the new import`);
    }
  },
  async "native submission at response completion cannot resend the earlier draft"(page, tag) {
    await fillContact(page, "Den första förfrågan.");
    await page.evaluate(() => {
      const firstFetch = window.fetch;
      window.fetch = (...args) => {
        if (args[0] !== "/api/contact") return firstFetch(...args);
        window.fetch = firstFetch;
        return firstFetch(...args).then((response) => {
          queueMicrotask(() => queueMicrotask(() => {
            const form = document.querySelector("form.contact-form");
            window.__completionRetry = { valid: form.checkValidity(), disabled: form.querySelector('button[type="submit"]').disabled };
            form.requestSubmit();
          }));
          return response;
        });
      };
    });
    await page.click('button[type="submit"]');
    await page.waitForSelector(".form-note-success");
    const retry = await page.evaluate(() => window.__completionRetry);
    check(retry?.valid && retry.disabled && (await requests(page)).length === 1, `${tag}: the native attempt at the response boundary sends nothing`);
    await fillContact(page, "En ny oberoende förfrågan.");
    await page.locator('input[name="email"]').press("Enter");
    await page.waitForFunction(() => window.__contactRequests.length === 2);
    check((await requests(page))[1].body.message === "En ny oberoende förfrågan.", `${tag}: keyboard submits the next enquiry once`);
  },
  async "success, then a genuinely new enquiry"(page, tag) {
    await page.fill('textarea[name="message"]', "Jag skriver hellre själv.");
    const { payload } = await submit(page);
    check(payload?.message === "Jag skriver hellre själv.", `${tag}: first enquiry sent`);
    await go(page, "");
    await go(page, PLANNER);
    const state = await observe(page);
    check(state.message.includes("Omfattning: Två sidor") && state.note?.includes("har fyllts i"), `${tag}: the new enquiry imports the link deleted in the last one`);
    check(await page.inputValue('input[name="name"]') === "", `${tag}: the new enquiry starts without the old name`);
  },
});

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
  "submit boundary: package A → Planner": "?paket=webbpaket",
  "submit boundary: package A → Audit": "?paket=webbpaket",
  "submit boundary: package A → package B": "?paket=webbpaket",
  "submit boundary: package A → queryless Contact": "?paket=webbpaket",
  "submit boundary: rapid navigation": "?paket=webbpaket",
  "submit boundary: back and forward, submitted from popstate": "?paket=webbpaket",
  "submit boundary: header link clicked and submitted in one task": "?paket=webbpaket",
  "submit boundary: Enter pressed right after navigation": "?paket=webbpaket",
  "import A → edit → import B → back to A": PLANNER,
  "import A → delete → import B → back to A": PLANNER,
  "Contact → Packages and Work → back keeps the draft": "?paket=webbpaket",
  "kept import draft is reconciled on return": PLANNER,
  "submit → more typing → success": "",
  "submit → more typing → failure": "",
  "navigation while a request is in flight": "?paket=webbpaket",
  "repeated submission attempts": "",
  "distinct long Planner references survive canonical identity": "",
  "reordered repeated scope values do not repeat an import": "",
  "success keeps a newer Audit or Planner offer": "",
  "native submission at response completion cannot resend the earlier draft": "",
  "success, then a genuinely new enquiry": PLANNER,
};

async function earlyNativeSubmission(browser, engine, mode) {
  const tag = `${engine} flow ${mode} hydration`;
  const context = await browser.newContext();
  const page = await context.newPage();
  const unexpected = [];
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  let scripts = 0;
  try {
    await page.route("**/_next/static/**/*.js", async (route) => {
      const first = scripts++ === 0;
      if (mode === "blocked" || (mode === "interrupted" && !first)) return route.abort();
      if (mode === "delayed") await gate;
      return route.continue();
    });
    let entered = false;
    await page.route("**/kontakt*", async (route) => {
      const request = route.request();
      if (request.method() === "GET" && !request.url().includes("early-private")) {
        if (!request.isNavigationRequest()) return route.continue();
        if (!entered) {
          entered = true;
          return route.continue();
        }
      }
      unexpected.push({ url: request.url(), body: request.postData() });
      return route.fulfill({ status: 204 });
    });
    const sent = [];
    await page.route("**/api/contact", async (route) => {
      sent.push(route.request().postDataJSON());
      return route.fulfill({ status: 200, json: { ok: true } });
    });
    await page.goto(`${baseUrl}/kontakt?paket=webbpaket`, { waitUntil: "commit" });
    await page.locator("form.contact-form").waitFor();
    const early = await page.evaluate(() => {
      const form = document.querySelector("form.contact-form");
      const inputs = [...form.querySelectorAll("input, textarea")];
      const disabled = inputs.every((field) => field.disabled && !field.name);
      const loading = form.querySelector('[role="status"]')?.textContent.includes("laddas");
      const values = ["Early private review", "early-private@example.test", "early-private message fixture"];
      for (const [i, field] of inputs.entries()) field.value = values[i] ?? "";
      form.querySelector('button[type="submit"]').click();
      form.requestSubmit();
      try {
        form.submit();
      } catch (error) {
        // Firefox's direct submit reports failure when a dialog-method form has no dialog.
        // The request interception below verifies that it sends nothing.
        if (form.method !== "dialog" || error.name !== "NS_ERROR_FAILURE") throw error;
      }
      return { disabled, loading, method: form.method };
    });
    check(early.disabled && early.loading && early.method === "dialog", `${tag}: prerendered controls and native method are safe`);
    await page.waitForTimeout(100);
    check(scripts > (mode === "interrupted" ? 1 : 0), `${tag}: intercepted the hydration scripts`);
    check(unexpected.length === 0 && sent.length === 0 && !page.url().includes("early-private"), `${tag}: neither page route nor API receives an early request`);
    if (mode === "delayed") {
      release();
      await ready(page);
      check(sent.length === 0, `${tag}: no early attempt is replayed after hydration`);
      await fillContact(page, "Message after hydration.");
      await page.click('button[type="submit"]');
      await page.waitForSelector(".form-note-success");
      if (sendsEnquiries) check(sent.length === 1 && sent[0].message === "Message after hydration." && sent[0].packageId === "webbpaket", `${tag}: normal submission works after loading`);
      else check(sent.length === 0 && (await page.locator(".form-note-success").innerText()).includes("demonstration"), `${tag}: evaluation submission after loading sends nothing and says so`);
    }
  } catch (error) {
    check(false, `${tag}: ${error instanceof Error ? error.message.split("\n")[0] : error}`);
  } finally {
    release();
    await context.close();
  }
}


/** Evaluation profile: every submission path must start no request and say it was a demonstration. */
async function demoSubmitted(page, tag, how = "click") {
  await fillContact(page, "Ett testmeddelande i utvärderingsläget.");
  if (how === "enter") {
    await page.locator('input[name="name"]').press("Enter");
    await page.locator('input[name="name"]').press("Enter");
  } else if (how === "double") {
    await page.click('button[type="submit"]');
    await page.click('button[type="submit"]', { force: true }).catch(() => {});
  } else {
    await page.click('button[type="submit"]');
  }
  await page.waitForSelector(".form-note-success", { timeout: 10_000 });
  const note = await page.locator(".form-note-success").innerText();
  check(note.includes("demonstration"), `${tag}: confirmation says it was a demonstration`);
  check((await requests(page)).length === 0 && page.received.length === 0, `${tag}: no request to the contact API`);
}

const evaluationStarts = { "package link": "?paket=webbpaket", "Planner link": PLANNER, "Audit link": AUDIT, "combined link": COMBINED, "no link": "" };

const evaluationSequences = {};
for (const [label, query] of Object.entries(evaluationStarts)) {
  for (const lang of ["sv", "en"]) {
    evaluationSequences[`evaluation ${label} ${lang}`] = {
      query, lang,
      async run(page, tag) {
        const state = await observe(page);
        if (label === "package link") check(state.banner.length === 1, `${tag}: package selected from the link`);
        else check(state.banner.length === 0, `${tag}: no package selected`);
        if (label === "Planner link" || label === "Audit link" || label === "combined link") check(state.note !== null && state.message.length > 0, `${tag}: handoff note and prefilled message`);
        if (label === "Audit link") check(state.message.includes("https://example.com/"), `${tag}: Audit site in the message`);
        if (label === "no link") check(state.note === null && state.message === "", `${tag}: empty form`);
        // The saved language is applied in its own effect, which may land just after the form is ready.
        const applied = await page.waitForFunction((expected) => document.documentElement.lang === expected, lang, { timeout: 5_000 }).then(() => true, () => false);
        check(applied, `${tag}: page language ${lang}`);
        await demoSubmitted(page, tag);
      },
    };
  }
}
evaluationSequences["evaluation Enter key twice"] = { query: "?paket=webbpaket", lang: "sv", run: (page, tag) => demoSubmitted(page, tag, "enter") };
evaluationSequences["evaluation repeated clicks"] = { query: PLANNER, lang: "sv", run: (page, tag) => demoSubmitted(page, tag, "double") };
evaluationSequences["evaluation navigation right after submitting"] = {
  query: "?paket=webbpaket", lang: "sv",
  async run(page, tag) {
    await fillContact(page, "Skickat och sedan navigerat.");
    await page.click('button[type="submit"]');
    await go(page, PLANNER);
    await page.waitForTimeout(900);
    check((await requests(page)).length === 0 && page.received.length === 0, `${tag}: no request to the contact API`);
    check((await observe(page)).note !== null, `${tag}: the new address is applied`);
  },
};
evaluationSequences["evaluation language change keeps the draft"] = {
  query: "", lang: "sv",
  async run(page, tag) {
    await fillContact(page, "Text som ska överleva ett språkbyte.");
    await toggleLanguage(page);
    const state = await observe(page);
    check(state.htmlLang === "en" && state.message === "Text som ska överleva ett språkbyte.", `${tag}: English, text kept`);
    await page.click('button[type="submit"]');
    await page.waitForSelector(".form-note-success", { timeout: 10_000 });
    check((await requests(page)).length === 0 && page.received.length === 0, `${tag}: no request to the contact API`);
  },
};

for (const engine of engines) {
  const executablePath = process.env[`BROWSER_PATH_${engine.toUpperCase()}`];
  const browser = await playwright[engine].launch(executablePath ? { executablePath } : {});
  for (const [name, item] of sendsEnquiries ? [] : Object.entries(evaluationSequences)) {
    const { context, page } = await start(browser, item.query, { lang: item.lang });
    try {
      await item.run(page, `${engine} flow ${name}`);
    } catch (error) {
      check(false, `${engine} flow ${name}: ${error instanceof Error ? error.message.split("\n")[0] : error}`);
    }
    await context.close();
  }
  for (const [name, sequence] of sendsEnquiries ? Object.entries(sequences) : []) {
    const { context, page } = await start(browser, starts[name]);
    try {
      await sequence(page, `${engine} flow ${name}`);
    } catch (error) {
      check(false, `${engine} flow ${name}: ${error instanceof Error ? error.message.split("\n")[0] : error}`);
    }
    await context.close();
  }
  for (const mode of ["blocked", "delayed", "interrupted"]) await earlyNativeSubmission(browser, engine, mode);
  await browser.close();
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
