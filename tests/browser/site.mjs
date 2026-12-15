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
