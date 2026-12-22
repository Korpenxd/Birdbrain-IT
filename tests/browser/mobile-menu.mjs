/*
 * Keyboard and focus regression checks for the mobile menu, in a real browser.
 *
 * Runs in `npm run test:browser` (and CI) for all three engines. To run alone:
 *   1. Serve a production build:  npx next build && npx next start -p 3000
 *   2. BASE_URL=http://localhost:3000 node tests/browser/mobile-menu.mjs [chromium|firefox|webkit]
 * Optional: BROWSER_PATH or BROWSER_PATH_<ENGINE> points at a browser binary;
 * PLAYWRIGHT_MODULE points at another playwright-core build.
 */
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const modulePath = process.env.PLAYWRIGHT_MODULE;
const playwright = await import(modulePath ? pathToFileURL(modulePath).href : "playwright-core");
const baseUrl = process.env.BASE_URL ?? "http://localhost:3000";
const engine = process.argv[2] ?? "chromium";
const browser = await playwright[engine].launch(
  (() => {
    const executablePath = process.env.BROWSER_PATH ?? process.env[`BROWSER_PATH_${engine.toUpperCase()}`];
    return executablePath ? { executablePath } : {};
  })(),
);

const forward = "Tab";
const backward = "Shift+Tab";

const viewports = [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
  { width: 768, height: 1024 },
  { width: 667, height: 375 },
  { width: 844, height: 390 },
];

let failures = 0;

async function check(name, viewport, run) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  try {
    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
    await run(page);
    console.log(`PASS ${engine} ${viewport.width}x${viewport.height} ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL ${engine} ${viewport.width}x${viewport.height} ${name}: ${error.message.split("\n").slice(0, 6).join(" ")}`);
  } finally {
    await context.close();
  }
}

const focused = (page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    if (element.matches(".menu-button")) return "trigger";
    if (element.matches(".wordmark")) return "logo";
    if (element.id === "main-content") return "main";
    if (element.matches(".main-nav > a")) return `link:${element.getAttribute("href")}`;
    return element.closest(".main-nav") ? `menu:${element.className}` : element.tagName.toLowerCase();
  });
const expanded = (page) => page.getAttribute(".menu-button", "aria-expanded");
const inertCount = (page) => page.evaluate(() => document.querySelectorAll("[inert]").length);

async function open(page) {
  await page.focus(".menu-button");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.activeElement?.matches(".main-nav > a"));
}

async function expectClosed(page) {
  await page.waitForFunction(() => !document.body.classList.contains("mobile-menu-open"));
  assert.equal(await expanded(page), "false");
  assert.equal(await inertCount(page), 0, "the page behind must be usable again");
}

for (const viewport of viewports) {
  await check("opening moves focus to the current page's link", viewport, async (page) => {
    await open(page);
    assert.equal(await focused(page), "link:/");
    assert.equal(await expanded(page), "true");
    assert.ok((await inertCount(page)) > 0);
  });

  for (const [direction, key] of [["forward", forward], ["backward", backward]]) {
    await check(`Tab ${direction} visits every control and stays inside`, viewport, async (page) => {
      await open(page);
      const start = await focused(page);
      const visited = [start];
      for (let step = 0; step < 30; step += 1) {
        await page.keyboard.press(key);
        assert.ok(
          await page.evaluate(() => Boolean(document.activeElement.closest(".site-header"))),
          `focus left the menu after ${visited.join(", ")}`,
        );
        const current = await focused(page);
        if (current === start) break;
        visited.push(current);
      }
      // Logo, five links, theme, language, e-mail and the close button.
      assert.equal(visited.length, 10, visited.join(", "));
      assert.equal(new Set(visited).size, 10, visited.join(", "));
    });
  }

  await check("Escape closes and returns focus to the trigger", viewport, async (page) => {
    await open(page);
    await page.keyboard.press(forward);
    await page.keyboard.press("Escape");
    await expectClosed(page);
    assert.equal(await focused(page), "trigger");
  });

  await check("the close button returns focus to itself", viewport, async (page) => {
    await open(page);
    await page.click(".menu-button");
    await expectClosed(page);
    assert.equal(await focused(page), "trigger");
  });

  await check("choosing the current page closes and restores focus", viewport, async (page) => {
    await open(page);
    await page.keyboard.press("Enter");
    await expectClosed(page);
    assert.equal(await focused(page), "trigger");
  });

  await check("choosing another page moves focus to its content, from the top", viewport, async (page) => {
    await page.evaluate(() => window.scrollTo(0, 900));
    await open(page);
    await page.focus('.main-nav > a[href="/paket"]');
    await page.keyboard.press("Enter");
    await page.waitForURL("**/paket");
    await page.waitForFunction(() => document.activeElement?.id === "main-content");
    await expectClosed(page);
    assert.equal(await page.evaluate(() => window.scrollY), 0);
  });

  await check("browser Back closes the menu", viewport, async (page) => {
    await page.click(".site-footer a[href='/verktyg']");
    await page.waitForURL("**/verktyg");
    await open(page);
    await page.goBack();
    await page.waitForFunction(() => location.pathname === "/");
    await expectClosed(page);
    assert.equal(await focused(page), "main");
  });

  await check("every menu item fits or can be scrolled to, without overlap", viewport, async (page) => {
    await open(page);
    await page.waitForTimeout(600);
    const problems = await page.evaluate(() => {
      const menu = document.querySelector(".main-nav");
      const items = [...menu.querySelectorAll(":scope > a, .theme-toggle, .language-toggle, .mobile-nav-email")];
      const found = [];
      menu.scrollLeft = 50;
      if (menu.scrollLeft && getComputedStyle(menu).overflowX !== "hidden") found.push("scrolls sideways");
      menu.scrollLeft = 0;
      if (innerHeight > 560 && menu.scrollHeight > menu.clientHeight + 1) found.push(`scrolls ${menu.scrollHeight - menu.clientHeight}px for no reason`);
      const boxes = items.map((item) => {
        item.scrollIntoView({ block: "nearest" });
        const box = item.getBoundingClientRect();
        if (box.top < 0 || box.bottom > innerHeight + 1) found.push(`out of reach: ${item.textContent}`);
        return { item, left: box.left, right: box.right, top: box.top + menu.scrollTop, bottom: box.bottom + menu.scrollTop };
      });
      boxes.forEach((a, index) => boxes.slice(index + 1).forEach((b) => {
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) {
          found.push(`${a.item.textContent} overlaps ${b.item.textContent}`);
        }
      }));
      return found;
    });
    assert.deepEqual(problems, []);
  });
}

await check("widening the window closes the menu and keeps focus visible", viewports[2], async (page) => {
  await open(page);
  await page.focus(".menu-button");
  await page.setViewportSize({ width: 1200, height: 800 });
  await expectClosed(page);
  await page.waitForFunction(() => document.activeElement?.matches(".wordmark"));
});

await check("rotating the phone keeps the menu open and focus in it", viewports[1], async (page) => {
  await open(page);
  await page.setViewportSize({ width: 812, height: 375 });
  await page.waitForTimeout(100);
  assert.equal(await expanded(page), "true");
  assert.equal(await focused(page), "link:/");
});

await browser.close();
console.log(failures ? `${failures} failed` : "All menu checks passed");
process.exitCode = failures ? 1 : 0;
