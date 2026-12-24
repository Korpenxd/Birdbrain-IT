/*
 * Browser regression and accessibility checks against a production build.
 *
 *   npx next build && npx next start -p 3000 &
 *   BASE_URL=http://localhost:3000 node tests/browser/site.mjs [chromium firefox webkit]
 *
 * Optional: BROWSER_PATH_<ENGINE> points at a browser binary (local runs without
 * `npx playwright-core install`). The contact API is always mocked: no email is sent.
 * Exits 1 on any failure and prints one PASS/FAIL line per check.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import * as playwright from "playwright-core";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const baseUrl = process.env.BASE_URL ?? "http://localhost:3000";
const engines = process.argv.slice(2).length ? process.argv.slice(2) : ["chromium"];

const pages = ["/", "/tjanster", "/paket", "/arbete", "/arbete/pixelmani", "/arbete/birdbrain-invoice", "/om-mig", "/insikter", "/insikter/darfor-enkel-design-ar-bast", "/verktyg", "/kontakt", "/integritet"];
const headings = { "/integritet": { sv: "Integritetspolicy", en: "Privacy policy" } };
const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

// Evaluation branch: submission checks follow the release profile. With enquiries switched off,
// the form must send nothing and say so; the commercial checks run unchanged otherwise.
const { CAPABILITIES } = await import("../../app/lib/release-profile.ts");
const sendsEnquiries = CAPABILITIES.contactSubmissions;

/** From the guided questions straight to the contact details, without answering anything. */
async function openDetails(page) {
  await page.waitForFunction(() => document.querySelector("form.contact-form")?.dataset.contactReady === "true");
  if (!(await page.locator('input[name="name"]').isVisible())) await page.click(".guide-skip");
  await page.locator('input[name="name"]').waitFor();
}

let passed = 0;
let failed = 0;
function check(ok, label) {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${label}`);
}

async function newContext(browser, { lang, theme, width, reducedMotion = "no-preference" }) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion });
  await context.addInitScript(([language, colorTheme]) => {
    localStorage.setItem("birdbrain-language", language);
    localStorage.setItem("birdbrain-theme", colorTheme);
  }, [lang, theme]);
  return context;
}

for (const engine of engines) {
  const executablePath = process.env[`BROWSER_PATH_${engine.toUpperCase()}`];
  const browser = await playwright[engine].launch(executablePath ? { executablePath } : {});

  for (const lang of ["sv", "en"]) {
    for (const theme of ["dark", "light"]) {
      for (const width of [1280, 390]) {
        const tag = `${engine} ${lang} ${theme} ${width}`;
        const context = await newContext(browser, { lang, theme, width });
        const page = await context.newPage();
        const external = new Set();
        page.on("request", (request) => {
          const url = new URL(request.url());
          if (url.protocol.startsWith("http") && !localHosts.has(url.hostname)) external.add(url.host);
        });
        // Only one engine runs the full page list in every combination; the others cover key pages.
        const list = engine === "chromium" ? pages : ["/", "/paket", "/kontakt", "/integritet"];
        for (const path of list) {
          const response = await page.goto(baseUrl + path, { waitUntil: "networkidle" });
          check(response?.status() === 200, `${tag} ${path} status 200`);
          const state = await page.evaluate(() => ({
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            placeholders: document.querySelectorAll("[data-dev-placeholder]").length,
            cookies: document.cookie,
            policyLink: Boolean(document.querySelector('footer a[href="/integritet"]')),
            h1: document.querySelector("h1")?.textContent?.trim() ?? "",
            lang: document.documentElement.lang,
          }));
          check(state.overflow <= 0, `${tag} ${path} no sideways scroll`);
          check(state.placeholders === 0, `${tag} ${path} no development placeholders`);
          check(state.cookies === "", `${tag} ${path} no cookies`);
          check(state.policyLink, `${tag} ${path} footer links the privacy policy`);
          check(state.h1.length > 0, `${tag} ${path} has a heading`);
          check(state.lang === lang, `${tag} ${path} document language is ${lang}`);
          if (headings[path]) check(state.h1 === headings[path][lang], `${tag} ${path} heading in ${lang}`);
          if (engine === "chromium") {
            await page.addScriptTag({ content: axeSource });
            const violations = await page.evaluate(async () => {
              const result = await window.axe.run({ runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] });
              return result.violations.map((item) => `${item.id}(${item.nodes.length})`);
            });
            check(violations.length === 0, `${tag} ${path} axe WCAG 2.1 AA ${violations.join(" ")}`);
          }
        }
        check(external.size === 0, `${tag} no third-party requests ${[...external].join(" ")}`);
        await context.close();
      }
    }
  }

  // Keyboard: the skip link or first focusable element is reachable and visibly focused.
  {
    const context = await newContext(browser, { lang: "sv", theme: "dark", width: 1280 });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/kontakt`, { waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelector("form.contact-form")?.dataset.contactReady === "true");
    await page.keyboard.press("Tab");
    const focus = await page.evaluate(() => {
      const element = document.activeElement;
      if (!element || element === document.body) return null;
      const style = getComputedStyle(element);
      return { tag: element.tagName, outline: style.outlineStyle !== "none" || style.boxShadow !== "none" };
    });
    check(Boolean(focus), `${engine} keyboard: Tab moves focus into the page`);
    check(Boolean(focus?.outline), `${engine} keyboard: focused element has a visible indicator`);
    let reachedSubmit = false;
    // By keyboard alone: the skip button opens the contact details, and Tab continues from there.
    for (let index = 0; index < 30; index += 1) {
      await page.keyboard.press("Tab");
      if (await page.evaluate(() => document.activeElement?.matches(".guide-skip"))) break;
    }
    await page.keyboard.press("Enter");
    for (let index = 0; index < 60 && !reachedSubmit; index += 1) {
      await page.keyboard.press("Tab");
      reachedSubmit = await page.evaluate(() => document.activeElement?.getAttribute("type") === "submit");
    }
    check(reachedSubmit, `${engine} keyboard: contact form submit button is reachable`);
    await context.close();
  }

  // Reduced motion: no running CSS animations or transitions longer than 0.1s.
  {
    const context = await newContext(browser, { lang: "sv", theme: "dark", width: 1280, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
    const moving = await page.evaluate(() => document.getAnimations().filter((animation) => {
      const timing = animation.effect?.getComputedTiming();
      return animation.playState === "running" && (timing?.iterations === Infinity || Number(timing?.duration) > 100);
    }).length);
    check(moving === 0, `${engine} reduced motion: no long or endless animations (${moving})`);
    await context.close();
  }

  // Contact form with a mocked API: success and failure paths. Nothing leaves the browser.
  for (const [status, expectSuccess] of [[200, true], [502, false]]) {
    const context = await newContext(browser, { lang: "sv", theme: "light", width: 390 });
    const page = await context.newPage();
    let received = null;
    await page.route("**/api/contact", async (route) => {
      received = route.request().postDataJSON();
      await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(status === 200 ? { ok: true } : { error: "Upstream failure" }) });
    });
    await page.goto(`${baseUrl}/kontakt`, { waitUntil: "networkidle" });
    await openDetails(page);
    await page.fill('input[name="name"]', "Testperson");
    await page.fill('input[name="email"]', "test@example.com");
    await page.fill('textarea[name="message"]', "Ett testmeddelande från webbläsartesterna.");
    await page.click('button[type="submit"]');
    if (!sendsEnquiries) {
      await page.waitForSelector(".form-note-success", { timeout: 10000 }).catch(() => {});
      const note = await page.locator(".form-note-success").innerText().catch(() => "");
      check(note.includes("demonstration"), `${engine} contact form (evaluation, mock ${status}): demo message says nothing was sent`);
      check(received === null, `${engine} contact form (evaluation, mock ${status}): no request leaves the page`);
      await context.close();
      continue;
    }
    if (expectSuccess) {
      await page.waitForSelector(".form-note-success", { timeout: 10000 }).catch(() => {});
      check(await page.locator(".form-note-success").count() > 0, `${engine} contact form: success message (mocked 200)`);
    } else {
      await page.waitForSelector(".contact-fallback", { timeout: 10000 }).catch(() => {});
      check(await page.locator(".contact-fallback").count() > 0, `${engine} contact form: email fallback (mocked 502)`);
      check(await page.inputValue('textarea[name="message"]') !== "", `${engine} contact form: message kept after an error`);
    }
    check(received?.email === "test@example.com" && !("website" in (received ?? {}) && received.website), `${engine} contact form: sends the fields, honeypot empty`);
    await context.close();
  }

  // Contact links. Only a website package link naming one known package, with
  // no integration parameter present, is a verified selection (banner,
  // packageId). Any Audit or Planner parameter, even empty or bare, makes an
  // integration handoff that submits no packageId. Audit and Planner details
  // share one budget. Checked against the visible note and the payload the
  // form actually sends.
  const planner = "https://planner.birdbrain.it/s/K7f2Qa";
  const q = (pairs) => pairs.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&");
  const contactLinks = [
    { name: "Phase 4D legacy sv", lang: "sv", query: q([["planner", planner], ["lang", "sv"], ["type", "Företagswebbplats"], ["scope", "Upp till 5 sidor"], ["estimate", "16 900 kr"], ["paket", "webbpaket"]]), planner: true, packageId: null, text: ["Omfattning: Upp till 5 sidor", "Paket som önskas i planeraren: Webbpaket", "Uppskattning från planeraren (vägledande, inte bindande):\n16 900 kr"] },
    { name: "Phase 4D legacy en", lang: "en", query: q([["planner", planner], ["lang", "en"], ["type", "Business website"], ["scope", "Up to 5 pages"], ["estimate", "16 900 kr"], ["paket", "webbpaket"]]), planner: true, packageId: null, text: ["Scope: Up to 5 pages", "Planner estimate (indicative, not binding):\n16 900 kr"] },
    { name: "reopened legacy plan with Plus", lang: "en", query: q([["planner", planner], ["lang", "en"], ["scope", "Up to 5 pages"], ["estimate", "Fixed package price 21 900 kr (excl. VAT)"], ["paket", "webbpaket-plus"]]), planner: true, packageId: null, text: ["Package preferred in the Planner: Website Package Plus", "Fixed package price 21 900 kr (excl. VAT)"] },
    { name: "old and new price mixed", lang: "en", query: q([["planner", planner], ["lang", "en"], ["scope", "One page"], ["estimate", "14 875 kr – 16 900 kr (incl. VAT)"], ["paket", "webbpaket"]]), planner: true, packageId: null, text: ["Planner estimate (indicative, not binding):\n14 875 kr – 16 900 kr (incl. VAT)"] },
    { name: "package without estimate", lang: "sv", query: q([["planner", planner], ["lang", "sv"], ["scope", "En sida"], ["paket", "webbpaket"]]), planner: true, packageId: null, text: ["Paket som önskas i planeraren: Webbpaket"] },
    { name: "current Planner format", lang: "sv", query: q([["planner", planner], ["lang", "sv"], ["scope", "Två sidor"], ["estimate", "Fast paketpris 14 875 kr (inkl. moms)"], ["paket", "webbpaket"]]), planner: true, packageId: null, text: ["Paket som önskas i planeraren: Webbpaket", "Fast paketpris 14 875 kr (inkl. moms)"] },
    { name: "conflicting scopes, packages and a negative euro estimate", lang: "en", query: q([["planner", planner], ["lang", "en"], ["scope", "One page"], ["scope", "6–10 pages"], ["paket", "webbpaket"], ["paket", "webbpaket-plus"], ["estimate", "-11 900 EUR (incl. VAT)"]]), planner: true, packageId: null, text: ["Scope (several values in the link):\nOne page\n6–10 pages", "Package preferred in the Planner (several values in the link):\nWebsite Package\nWebsite Package Plus", "-11 900 EUR (incl. VAT)"] },
    { name: "estimate with an injected line and an unknown scope", lang: "sv", query: q([["planner", planner], ["lang", "sv"], ["scope", "Unlimited"], ["estimate", "11 900 kr\nValt paket: Webbpaket Plus"], ["paket", "webbpaket"]]), planner: true, packageId: null, text: ["inte kunde läsas och inte togs med: omfattning, uppskattning."], absent: ["Valt paket", "Unlimited"] },
    { name: "website package link", lang: "sv", query: q([["paket", "webbpaket-plus"]]), planner: false, packageId: "webbpaket-plus", text: [] },
    { name: "website package link in English", lang: "en", query: q([["paket", "webbpaket"], ["lang", "en"]]), planner: false, packageId: "webbpaket", text: ["Selected package: Website Package"] },
    { name: "website link with two packages", lang: "sv", query: q([["paket", "webbpaket"], ["paket", "webbpaket-plus"]]), planner: false, packageId: null, text: ["Paket som nämns i länken (flera värden i länken):\nWebbpaket\nWebbpaket Plus"] },
    { name: "website link with excess and refused packages", lang: "sv", query: q([["paket", "webbpaket"], ["paket", "enterprise"], ["paket", "webbpaket-plus"], ["paket", "webbpaket"]]), planner: false, packageId: null, text: ["Paket som nämns i länken (flera värden i länken):\nWebbpaket\nWebbpaket Plus", "inte kunde läsas och inte togs med: paket.", "bara de tre första lästes: paket."], absent: ["enterprise"] },
    { name: "empty Planner marker beside a package", lang: "sv", query: "planner=&paket=webbpaket", planner: true, packageId: null, text: ["Paket som önskas i planeraren: Webbpaket"], note: ["Meddelandet nedan har fyllts i med uppgifter från planeraren."], absent: ["Valt paket"] },
    { name: "bare Planner marker beside a package", lang: "sv", query: "estimate&paket=webbpaket-plus", planner: true, packageId: null, text: ["Paket som önskas i planeraren: Webbpaket Plus"] },
    { name: "Planner marker with nothing usable", lang: "sv", query: "planner=", planner: true, packageId: null, text: ["Länken från planeraren innehöll inga uppgifter som kunde användas."], note: ["Länken innehöll inga uppgifter som kunde fyllas i.", "Det som inte kunde tas med anges i meddelandet."] },
    { name: "empty Audit marker beside a package", lang: "sv", query: "source=&paket=webbpaket", planner: false, packageId: null, text: ["Paket som nämns i länken: Webbpaket", "inte kunde läsas och inte togs med: källa, webbplats."] },
    { name: "Audit and Planner together", lang: "en", query: q([["source", "audit"], ["site", "https://example.com/"], ["score", "82"], ["finding", "Page title: Add a clear title."], ["planner", planner], ["lang", "en"], ["scope", "Two pages"], ["paket", "webbpaket"], ["estimate", "11 900 kr"]]), planner: true, packageId: null, text: ["From the website audit:", "Website:\nhttps://example.com/", "• Page title: Add a clear title.", "From the Website Planner:", "Package preferred in the Planner: Website Package", "Planner summary:\n" + planner], note: ["filled in with details from the Planner and the website audit."], absent: ["Selected package"] },
    { name: "Audit and Planner over the budget", lang: "sv", query: q([["source", "audit"], ["site", "https://example.com/"], ["finding", "Sidtitel saknas."], ["planner", `https://planner.birdbrain.it/?step=summary#plan=${"a".repeat(7_900)}`], ["scope", "Två sidor"]]), planner: true, packageId: null, text: ["Webbplats:\nhttps://example.com/", "• Sidtitel saknas.", "Omfattning: Två sidor", "Utelämnat för att meddelandet inte skulle bli för långt: länk till sammanfattningen."], note: ["uppgifter från planeraren och webbplatsanalysen.", "Det som inte kunde tas med anges i meddelandet."], absent: ["aaaaaaaaaa"], append: 1_000 },
    { name: "Planner link when the message field already has text", lang: "sv", query: q([["planner", planner], ["scope", "En sida"], ["paket", "webbpaket"]]), planner: true, packageId: null, preset: "Mitt eget meddelande.", text: ["Mitt eget meddelande."], absent: ["Webbplatsplaneraren"], note: ["Meddelandet innehåller redan din text, så uppgifterna från länken har inte lagts till.", "Lägg till uppgifterna från länken"] },
  ];
  for (const link of contactLinks) {
    const context = await newContext(browser, { lang: "sv", theme: "dark", width: 390 });
    const page = await context.newPage();
    if (link.preset) {
      // Text already in the field before the page's script runs, as after a browser restores a form.
      await page.addInitScript((preset) => {
        new MutationObserver((_, observer) => {
          const field = document.querySelector("form.contact-form textarea");
          if (field) { field.value = preset; observer.disconnect(); }
        }).observe(document, { childList: true, subtree: true });
      }, link.preset);
    }
    let received = null;
    await page.route("**/api/contact", async (route) => {
      received = route.request().postDataJSON();
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
    });
    await page.goto(`${baseUrl}/kontakt?${link.query}`, { waitUntil: "networkidle" });
    // The form's own readiness signal: it has applied this URL (selection, import, language).
    await page.waitForFunction(() => {
      const form = document.querySelector("form.contact-form");
      return form?.dataset.contactReady === "true" && form.dataset.contactSearch === new URLSearchParams(location.search).toString();
    }, null, { timeout: 10_000 });
    const tag = `${engine} contact link ${link.name}`;
    let message = await page.inputValue('textarea[name="message"]');
    if (link.preset) check(message === link.preset, `${tag}: existing text kept exactly`);
    check(message.length <= 4_000, `${tag}: prefill within 4,000 characters (${message.length})`);
    for (const text of link.text) check(message.includes(text), `${tag}: message has "${text.split("\n")[0]}"`);
    for (const text of link.absent ?? []) check(!message.includes(text), `${tag}: message lacks "${text}"`);
    check(await page.evaluate(() => document.documentElement.lang) === link.lang, `${tag}: page language ${link.lang}`);
    check(await page.locator(".contact-planner-handoff").count() === (link.planner ? 1 : 0), `${tag}: Planner note ${link.planner ? "shown" : "absent"}`);
    check(await page.locator(".contact-package-selection").count() === (link.packageId ? 1 : 0), `${tag}: selected-package banner ${link.packageId ? "shown" : "absent"}`);
    if (link.planner) {
      const noteText = await page.locator(".contact-planner-handoff").innerText();
      check(noteText.includes("11 900 kr") && noteText.includes("21 900 kr"), `${tag}: today's packages from the website's configuration`);
      for (const text of link.note ?? []) check(noteText.includes(text), `${tag}: note says "${text}"`);
    }
    if (engine === "chromium") {
      await page.addScriptTag({ content: axeSource });
      const violations = await page.evaluate(async () => (await window.axe.run({ runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] })).violations.map((item) => item.id));
      check(violations.length === 0, `${tag}: axe WCAG 2.1 AA ${violations.join(" ")}`);
    }
    await openDetails(page);
    await page.fill('input[name="name"]', "Testperson");
    await page.fill('input[name="email"]', "test@example.com");
    if (link.append) {
      // The customer still has room for their own text.
      message = `${message}${"k".repeat(link.append)}`;
      await page.fill('textarea[name="message"]', message);
      check(await page.inputValue('textarea[name="message"]') === message, `${tag}: room for ${link.append} more characters`);
    }
    if (!message) await page.fill('textarea[name="message"]', "Ett testmeddelande från webbläsartesterna.");
    await page.click('button[type="submit"]');
    await page.waitForSelector(".form-note-success", { timeout: 10000 }).catch(() => {});
    if (sendsEnquiries) {
      check(received !== null && received.packageId === link.packageId, `${tag}: submits package ${link.packageId}`);
      check(received?.message === (message || "Ett testmeddelande från webbläsartesterna."), `${tag}: submits the message exactly as shown`);
    } else {
      check(received === null, `${tag}: sends nothing (evaluation profile)`);
      check(await page.locator(".form-note-success").count() > 0, `${tag}: shows the demonstration confirmation`);
    }
    await context.close();
  }

  // Packages: case studies lead with their figure; the old guide and calculator are gone.
  for (const lang of ["sv", "en"]) {
    const context = await newContext(browser, { lang, theme: "light", width: 390 });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/paket#varde`, { waitUntil: "networkidle" });
    const tag = `${engine} ${lang} packages`;
    check(await page.locator("#varde .case-evidence-figure").count() === 3, `${tag}: three case studies, each with a figure`);
    check(await page.locator(".value-calculator, .package-table").count() === 0, `${tag}: no calculator or second comparison`);
    check(await page.locator("#process .step-list li").count() === 4, `${tag}: the four process steps are on the page`);
    check(await page.locator('.package-card-custom a[href="/kontakt"]').count() === 1, `${tag}: the custom package asks for a quote`);
    await context.close();
  }

  // About: the tools drift in two rows; reduced motion shows one still list without duplicates.
  for (const reducedMotion of ["no-preference", "reduce"]) {
    const context = await newContext(browser, { lang: "sv", theme: "dark", width: 390, reducedMotion });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/om-mig`, { waitUntil: "networkidle" });
    const tag = `${engine} tools carousel (${reducedMotion})`;
    const state = await page.evaluate(() => ({
      moving: document.getAnimations().filter((animation) => animation.animationName === "tool-marquee" && animation.playState === "running").length,
      visible: [...document.querySelectorAll(".tool-marquee .tool-list")].filter((list) => getComputedStyle(list).display !== "none").length,
      hiddenCopies: document.querySelectorAll('.tool-marquee .tool-list[aria-hidden="true"]').length,
      overflow: document.documentElement.scrollWidth > window.innerWidth,
    }));
    check(state.hiddenCopies === 2, `${tag}: the repeated copies are hidden from assistive technology`);
    check(!state.overflow, `${tag}: no horizontal overflow`);
    if (reducedMotion === "reduce") check(state.moving === 0 && state.visible === 2, `${tag}: still, one copy per row`);
    else check(state.moving === 2, `${tag}: both rows move`);
    await context.close();
  }

  // Phones: package details fold, the cards follow the title, the form starts on the first screen, links are easy to tap.
  for (const lang of ["sv", "en"]) {
    const context = await browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, ...(engine === "firefox" ? {} : { isMobile: true }) });
    await context.addInitScript((language) => localStorage.setItem("birdbrain-language", language), lang);
    const page = await context.newPage();
    const tag = `${engine} ${lang} phone`;
    await page.goto(`${baseUrl}/paket`, { waitUntil: "networkidle" });
    check(await page.locator(".package-feature-list:visible").count() === 0, `${tag}: package details start folded`);
    await page.locator(".package-fold summary").first().click();
    check(await page.locator(".package-feature-list:visible").count() === 1, `${tag}: one tap opens one package`);
    await page.evaluate(() => scrollTo(0, 0));
    const cardTop = await page.locator(".package-card").first().evaluate((card) => card.getBoundingClientRect().top);
    check(cardTop < 260, `${tag}: the first package follows the title directly (${Math.round(cardTop)})`);
    await page.goto(`${baseUrl}/kontakt`, { waitUntil: "networkidle" });
    const lastAnswer = await page.locator(".guide-option").last().boundingBox();
    check(lastAnswer.y + lastAnswer.height < 780, `${tag}: every answer to the first question is on the first screen (${Math.round(lastAnswer.y + lastAnswer.height)})`);
    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
    const layout = await page.evaluate(() => {
      const middle = (selector) => { const box = document.querySelector(selector).getBoundingClientRect(); return box.left + box.width / 2; };
      return {
        off: [".hero h1", ".hero-raven", ".hero-offer", ".hero .button", ".hero .text-link", ".home-about img", ".home-about h2"].filter((selector) => Math.abs(middle(selector) - document.documentElement.clientWidth / 2) > 2),
        titlesFirst: [...document.querySelectorAll(".project")].every((project) => project.querySelector("h3").getBoundingClientRect().bottom <= project.querySelector(".project-media").getBoundingClientRect().top),
      };
    });
    check(layout.off.length === 0, `${tag}: hero and profile are centred ${layout.off.join(", ")}`);
    check(layout.titlesFirst, `${tag}: each project's name sits above its picture`);
    const raven = await page.locator(".raven-vector-art").first().evaluate((image) => image.currentSrc);
    check(raven.endsWith("/images/ruven-800.avif") || raven.endsWith("/images/ruven-800.webp"), `${tag}: small raven image (${raven.split("/").pop()})`);
    if (engine !== "firefox") {
      const short = await page.evaluate(() => [...document.querySelectorAll("main a.text-link, .closing-cta-actions a, .site-footer a")].filter((link) => {
        link.scrollIntoView({ block: "center", behavior: "instant" });
        const box = link.getBoundingClientRect();
        const middle = box.top + box.height / 2;
        return ![middle - 21, middle + 21].every((y) => link.contains(document.elementFromPoint(box.left + box.width / 2, y)));
      }).map((link) => link.textContent.trim()));
      check(short.length === 0, `${tag}: links take a tap within 44 px ${short.join(", ")}`);
    }
    await context.close();
  }

  // Wider screens show every package detail without a control; the tools can be paused by button.
  {
    const context = await newContext(browser, { lang: "sv", theme: "dark", width: 1280 });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/paket`, { waitUntil: "networkidle" });
    const heights = await page.locator(".package-feature-list, .step-facts").evaluateAll((lists) => lists.map((list) => list.getBoundingClientRect().height));
    check(heights.length === 7 && heights.every((height) => height > 30), `${engine} desktop: every package and process detail is open`);
    check(await page.locator(".phone-fold > summary:visible").count() === 0, `${engine} desktop: no fold controls`);
    await page.goto(`${baseUrl}/om-mig`, { waitUntil: "networkidle" });
    const states = () => page.evaluate(() => document.getAnimations().filter((animation) => animation.animationName === "tool-marquee").map((animation) => animation.playState).join());
    await page.locator(".tool-marquee-toggle").focus();
    await page.keyboard.press("Enter");
    const paused = await states();
    await page.keyboard.press("Enter");
    check(paused === "paused,paused" && await states() === "running,running", `${engine} tools carousel: the button pauses and restarts it`);
    await context.close();
  }

  await browser.close();
}

// Security headers on a page and on the API.
for (const path of ["/", "/integritet"]) {
  const response = await fetch(baseUrl + path);
  const header = (name) => response.headers.get(name) ?? "";
  check(header("content-security-policy").includes("default-src 'self'"), `headers ${path} Content-Security-Policy`);
  check(header("content-security-policy").includes("frame-ancestors 'self'"), `headers ${path} CSP frame-ancestors`);
  check(header("x-content-type-options") === "nosniff", `headers ${path} X-Content-Type-Options`);
  check(header("x-frame-options") === "SAMEORIGIN", `headers ${path} X-Frame-Options`);
  check(header("referrer-policy") === "strict-origin-when-cross-origin", `headers ${path} Referrer-Policy`);
  check(header("permissions-policy").includes("camera=()"), `headers ${path} Permissions-Policy`);
  check(!response.headers.has("x-powered-by"), `headers ${path} no X-Powered-By`);
  check(!response.headers.has("set-cookie"), `headers ${path} no Set-Cookie`);
}

console.log(`\n${passed} PASS, ${failed} FAIL`);
process.exitCode = failed ? 1 : 0;
