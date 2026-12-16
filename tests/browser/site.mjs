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

const pages = ["/", "/tjanster", "/paket", "/arbete", "/arbete/pixelmani", "/om-mig", "/process", "/insikter", "/insikter/darfor-enkel-design-ar-bast", "/verktyg", "/kontakt", "/integritet"];
const headings = { "/integritet": { sv: "Integritetspolicy", en: "Privacy policy" } };
const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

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
    await page.fill('input[name="name"]', "Testperson");
    await page.fill('input[name="email"]', "test@example.com");
    await page.fill('textarea[name="message"]', "Ett testmeddelande från webbläsartesterna.");
    await page.click('button[type="submit"]');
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

  // Planner handoffs: a package choice is confirmed only by today's price for
  // that package. Anything else stays unchanged in the message, is labelled,
  // and is never submitted as a current package selection.
  const planner = "https://planner.birdbrain.it/s/K7f2Qa";
  const handoffs = [
    { name: "legacy sv", lang: "sv", params: { planner, lang: "sv", type: "Företagswebbplats", scope: "Upp till 5 sidor", estimate: "16 900 kr", paket: "webbpaket" }, unverified: true, packageId: null, text: ["Omfattning: Upp till 5 sidor", "Uppskattning från planeraren, inte bindande:\n16 900 kr"] },
    { name: "legacy en", lang: "en", params: { planner, lang: "en", type: "Business website", scope: "Up to 5 pages", estimate: "16 900 kr", paket: "webbpaket" }, unverified: true, packageId: null, text: ["Scope: Up to 5 pages", "Planner estimate, not binding:\n16 900 kr"] },
    { name: "old and new price mixed", lang: "en", params: { planner, lang: "en", scope: "One page", estimate: "14 875 kr – 16 900 kr (incl. VAT)", paket: "webbpaket" }, unverified: true, packageId: null, text: ["Planner estimate, not binding:\n14 875 kr – 16 900 kr"] },
    { name: "package without estimate", lang: "sv", params: { planner, lang: "sv", scope: "En sida", paket: "webbpaket" }, unverified: true, packageId: null, text: ["Paket valt i planeraren (stämmer inte med dagens paket): Webbpaket"] },
    { name: "saved legacy plan reopened with Plus", lang: "en", params: { planner, lang: "en", scope: "Up to 5 pages", estimate: "Fixed package price 21 900 kr (excl. VAT)", paket: "webbpaket-plus" }, unverified: false, packageId: "webbpaket-plus", text: ["Selected package: Website Package Plus", "Estimated project cost:\nFixed package price 21 900 kr"] },
    { name: "current sv", lang: "sv", params: { planner, lang: "sv", scope: "Två sidor", estimate: "Fast paketpris 14 875 kr (inkl. moms)", paket: "webbpaket" }, unverified: false, packageId: "webbpaket", text: ["Valt paket: Webbpaket", "Uppskattad projektkostnad:"] },
    { name: "website package link", lang: "sv", params: { paket: "webbpaket-plus" }, unverified: false, packageId: "webbpaket-plus", text: [] },
  ];
  for (const handoff of handoffs) {
    const context = await newContext(browser, { lang: "sv", theme: "dark", width: 390 });
    const page = await context.newPage();
    let received = null;
    await page.route("**/api/contact", async (route) => {
      received = route.request().postDataJSON();
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
    });
    await page.goto(`${baseUrl}/kontakt?${new URLSearchParams(handoff.params)}`, { waitUntil: "networkidle" });
    const tag = `${engine} planner handoff ${handoff.name}`;
    const message = await page.inputValue('textarea[name="message"]');
    for (const text of handoff.text) check(message.includes(text), `${tag}: message has "${text.split("\n")[0]}"`);
    check(await page.evaluate(() => document.documentElement.lang) === handoff.lang, `${tag}: page language ${handoff.lang}`);
    const note = await page.locator(".contact-unverified-plan").count();
    check(note === (handoff.unverified ? 1 : 0), `${tag}: package note ${handoff.unverified ? "shown" : "absent"}`);
    if (handoff.unverified) {
      const noteText = await page.locator(".contact-unverified-plan").innerText();
      check(noteText.includes("11 900 kr") && noteText.includes("21 900 kr"), `${tag}: today's packages shown separately`);
      check(!message.includes("11 900"), `${tag}: message keeps the plan's own figures only`);
    }
    if (engine === "chromium") {
      await page.addScriptTag({ content: axeSource });
      const violations = await page.evaluate(async () => (await window.axe.run({ runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] })).violations.map((item) => item.id));
      check(violations.length === 0, `${tag}: axe WCAG 2.1 AA ${violations.join(" ")}`);
    }
    await page.fill('input[name="name"]', "Testperson");
    await page.fill('input[name="email"]', "test@example.com");
    if (!message) await page.fill('textarea[name="message"]', "Ett testmeddelande från webbläsartesterna.");
    await page.click('button[type="submit"]');
    await page.waitForSelector(".form-note-success", { timeout: 10000 }).catch(() => {});
    check(received?.packageId === handoff.packageId, `${tag}: submits package ${handoff.packageId}`);
    check(handoff.text.every((text) => received?.message?.includes(text)), `${tag}: submitted message unchanged`);
    await context.close();
  }

  // Value calculator: the break-even point is separate from projected payback.
  for (const lang of ["sv", "en"]) {
    const context = await newContext(browser, { lang, theme: "light", width: 390 });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/paket`, { waitUntil: "networkidle" });
    const calculator = page.locator("details", { has: page.locator(".value-outputs") });
    await calculator.locator("summary").click();
    const cover = () => calculator.locator(".value-cover").allInnerTexts();
    const tag = `${engine} ${lang} calculator`;
    const ordinary = await cover();
    check(ordinary.length === 2 && /\b4\b/.test(ordinary[0]) && /2[,.]5/.test(ordinary[1]), `${tag}: break-even 4 customers, about 2.5 months`);
    const inputs = calculator.locator('input[type="number"]');
    await inputs.nth(3).fill("0");
    const zeroShare = await cover();
    check(zeroShare.length === 2 && /\b4\b/.test(zeroShare[0]) && /täcks inte|not recovered/.test(zeroShare[1]) && !/månader|months/.test(zeroShare[1]), `${tag}: zero attribution says the cost is not recovered`);
    await inputs.nth(3).fill("50");
    await inputs.nth(5).fill("0");
    const zeroMargin = await cover();
    check(zeroMargin.length === 1 && /oavsett antal kunder|any number of customers/.test(zeroMargin[0]), `${tag}: zero margin has no break-even point`);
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
