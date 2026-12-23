// Renders the raven drawings in public/images from their SVG originals.
// The originals hold 1.6 to 3 MB of traced paths each, so pages serve these
// images instead: AVIF for phones (800 px) and larger screens (1240 px), and
// one WebP for browsers without AVIF. Run again after changing an SVG:
//   BROWSER_PATH_CHROMIUM=<path> node scripts/render-ravens.mjs
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import sharp from "sharp";

const names = ["ruven", "raven-about-heart", "raven-contact-message", "raven-insights-brain", "raven-services-question", "about-raven"];
const images = new URL("../public/images/", import.meta.url);
const executablePath = process.env.BROWSER_PATH_CHROMIUM;
const browser = await chromium.launch(executablePath ? { executablePath } : {});

for (const name of names) {
  const svg = await readFile(new URL(`${name}.svg`, images));
  const [, , boxWidth, boxHeight] = /viewBox="([^"]+)"/.exec(svg.toString())[1].split(/\s+/).map(Number);
  const width = 1240;
  const height = Math.round((width * boxHeight) / boxWidth);
  const page = await browser.newPage({ viewport: { width, height } });
  await page.route("http://raven.test/**", (route) => route.fulfill(route.request().url().endsWith(".svg")
    ? { body: svg, contentType: "image/svg+xml" }
    : { body: `<style>body{margin:0}img{display:block;width:${width}px;height:${height}px}</style><img src="/raven.svg">`, contentType: "text/html" }));
  await page.goto("http://raven.test/");
  await page.locator("img").evaluate((image) => image.decode());
  const png = await page.screenshot({ omitBackground: true });
  await page.close();
  const file = (suffix) => decodeURIComponent(new URL(`${name}${suffix}`, images).pathname).replace(/^\/([A-Za-z]:)/, "$1");
  // The About raven sits inside an inline SVG, which takes one file and no <source> choice.
  const avif = name !== "about-raven";
  const written = await Promise.all([
    ...(avif ? [
      sharp(png).avif({ quality: 60 }).toFile(file("-1240.avif")),
      sharp(png).resize({ width: 800 }).avif({ quality: 60 }).toFile(file("-800.avif")),
    ] : []),
    sharp(png).resize({ width: 800 }).webp({ quality: 82 }).toFile(file("-800.webp")),
  ]);
  console.log(`${name}: ${written.map((image) => `${image.width} px ${image.format} ${Math.round(image.size / 1024)} kB`).join(", ")}`);
}
await browser.close();
