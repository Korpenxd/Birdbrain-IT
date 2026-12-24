import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
const { default: worker } = await import(workerUrl.href);

async function fetchPath(pathname) {
  return worker.fetch(
    new Request(`http://localhost${pathname}`, {
      // As every browser and crawler does, the request says who it is.
      headers: { accept: "text/html", "user-agent": "Mozilla/5.0 (rendered-html test)" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

async function render(pathname) {
  const response = await fetchPath(pathname);

  assert.equal(response.status, 200, pathname);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  return response.text();
}

test("all public routes render successfully", async () => {
  const publicRoutes = [
    "/", "/tjanster", "/paket", "/arbete", "/arbete/btc-backtest-hub",
    "/arbete/pixelmagi", "/arbete/pixelmani", "/arbete/webbplatsplaneraren", "/arbete/birdbrain-invoice", "/arbete/webbplatsanalysen", "/arbete/nutcracker", "/arbete/purripheral", "/arbete/goldmind", "/om-mig",
    "/insikter", "/insikter/5-saker-innan-ett-nytt-projekt",
    "/insikter/darfor-enkel-design-ar-bast", "/insikter/driva-eget-som-utvecklare",
    "/verktyg", "/kontakt", "/kontakt?paket=webbpaket",
    "/kontakt?paket=webbpaket-plus", "/kontakt?paket=unknown", "/integritet",
  ];

  for (const pathname of publicRoutes) await render(pathname);
  assert.equal((await fetchPath("/arbete/finns-inte")).status, 404, "an unknown project is not found");
});

function titleFrom(html) {
  return html.match(/<title>(.*?)<\/title>/s)?.[1].replaceAll("&amp;", "&") ?? "";
}

function jsonLdFrom(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
    ([, json]) => JSON.parse(json),
  );
}

test("renders route-specific SEO metadata and valid structured data", async () => {
  const routes = [
    ["/", "Webbutveckling i Alingsås | Birdbrain IT"],
    ["/tjanster", "Webbdesign & webbutveckling i Alingsås | Birdbrain IT"],
    ["/paket", "Webbpaket med fast pris | Birdbrain IT"],
    ["/arbete", "Webbprojekt & tidigare arbete | Birdbrain IT"],
    ["/arbete/btc-backtest-hub", "BTC Backtest Hub – webbapp & produktdesign | Birdbrain IT"],
    ["/insikter", "Webbutveckling, design & företagande – Insikter | Birdbrain IT"],
    ["/insikter/5-saker-innan-ett-nytt-projekt", "5 saker jag tänker på innan jag börjar ett nytt projekt | Birdbrain IT"],
    ["/kontakt", "Kontakta Birdbrain IT | Webbutvecklare i Alingsås"],
  ];

  for (const [pathname, expectedTitle] of routes) {
    const html = await render(pathname);
    const canonical = pathname === "/" ? "https://birdbrain.it" : `https://birdbrain.it${pathname}`;
    const title = titleFrom(html);

    assert.equal(title, expectedTitle, pathname);
    assert.equal((title.match(/Birdbrain IT/g) ?? []).length, 1, pathname);
    assert.match(html, new RegExp(`<link rel="canonical" href="${canonical}"`));
    assert.doesNotMatch(html, /https:\/\/www\.birdbrain\.it/i);
    assert.match(html, /<meta property="og:site_name" content="Birdbrain IT"\/>/);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image"\/>/);

    for (const structuredData of jsonLdFrom(html)) {
      assert.equal(structuredData["@context"], "https://schema.org");
    }
  }

  const homeSchema = jsonLdFrom(await render("/")).flatMap((data) => data["@graph"] ?? [data]);
  assert.ok(homeSchema.some((item) => item["@type"] === "WebSite"));
  assert.ok(homeSchema.some((item) => item["@type"] === "Organization"));

  const projectSchema = jsonLdFrom(await render("/arbete/btc-backtest-hub")).flatMap(
    (data) => data["@graph"] ?? [data],
  );
  assert.ok(projectSchema.some((item) => item["@type"] === "BreadcrumbList"));

  const articleHtml = await render("/insikter/5-saker-innan-ett-nytt-projekt");
  const articleSchema = jsonLdFrom(articleHtml).flatMap((data) => data["@graph"] ?? [data]);
  assert.ok(articleSchema.some((item) => item["@type"] === "BlogPosting"));
  assert.ok(articleSchema.some((item) => item["@type"] === "BreadcrumbList"));
  assert.match(articleHtml, /<time dateTime="2026-05-12">/);
});

test("package route exposes its offer, links and SEO metadata", async () => {
  const html = await render("/paket");
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
  assert.match(html, /<link rel="canonical" href="https:\/\/birdbrain\.it\/paket"/);
  assert.match(html, /<meta property="og:image" content="https:\/\/birdbrain\.it\/images\/birdbrain-og\.png"/);
  assert.match(html, /11 900 kr/);
  assert.match(html, /14 875 kr/);
  assert.match(html, /21 900 kr/);
  assert.match(html, /27 375 kr/);
  assert.doesNotMatch(html, /16 900|21 125|Upp till 5 sidor|2–4 veckor/);
  assert.match(html, /1 i Webbpaket, 2 i Plus/);
  assert.match(html, /Fel som jag rättar räknas inte som revision/);
  assert.match(html, /Paketpriset betalas en gång/);
  assert.match(html, /50 % vid start/);
  assert.match(html, /50 % före lansering/);
  assert.doesNotMatch(html, /Priset är fast, designen är din egen/);
  assert.match(html, /id="process"/);
  assert.match(html, /Skräddarsytt/);
  assert.match(html, /Begär offert/);
  assert.doesNotMatch(html, /Det här ingår inte/);
  assert.match(html, /offereras individuellt utifrån vad som kan återanvändas/);
  assert.match(html, /id="varde"/);
  // The cards are the only comparison: no table, guide, calculator or step list.
  assert.doesNotMatch(html, /Paketen i korthet|Vilket paket passar|value-calculator|Från val till lansering|class="package-table/);
  assert.match(html, /Vad en bättre webbplats har gett andra/);
  assert.match(html, /90 bokningar/);
  assert.match(html, /Birdbrain IT har inte tagit fram dem/);
  assert.match(html, /href="https:\/\/web\.dev\/case-studies\/vodafone"/);
  assert.match(html, /href="https:\/\/web\.dev\/case-studies\/rakuten"/);
  assert.match(html, /href="https:\/\/anchoradesign\.com\/jennifer-schultz-photography-case-study\/"/);
  assert.match(html, /href="\/kontakt\?paket=webbpaket"/);
  assert.match(html, /href="\/kontakt\?paket=webbpaket-plus"/);
  assert.match(html, /href="\/verktyg"/);

  const sitemapResponse = await fetchPath("/sitemap.xml");
  assert.equal(sitemapResponse.status, 200);
  assert.match(await sitemapResponse.text(), /https:\/\/birdbrain\.it\/paket/);
});

async function imageSize(path) {
  const file = await readFile(new URL(`../public${path}`, import.meta.url));
  if (file.toString("latin1", 1, 4) === "PNG") return [file.readUInt32BE(16), file.readUInt32BE(20)];

  const format = file.toString("latin1", 12, 16);
  if (format === "VP8 ") return [file.readUInt16LE(26) & 0x3fff, file.readUInt16LE(28) & 0x3fff];
  if (format === "VP8X") return [file.readUIntLE(24, 3) + 1, file.readUIntLE(27, 3) + 1];
  const bits = file.readUInt32LE(21);
  return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
}

test("share images declare the size of the actual file", async () => {
  const routes = [
    "/",
    "/arbete",
    "/arbete/btc-backtest-hub",
    "/arbete/pixelmani",
    "/arbete/pixelmagi",
    "/arbete/webbplatsplaneraren",
    "/arbete/birdbrain-invoice",
    "/arbete/webbplatsanalysen",
    "/arbete/nutcracker",
    "/arbete/purripheral",
    "/arbete/goldmind",
    "/insikter/5-saker-innan-ett-nytt-projekt",
    "/insikter/darfor-enkel-design-ar-bast",
    "/insikter/driva-eget-som-utvecklare",
  ];

  for (const pathname of routes) {
    const html = await render(pathname);
    const meta = (property) => html.match(new RegExp(`<meta property="${property}" content="([^"]+)"`))?.[1];
    const declared = [Number(meta("og:image:width")), Number(meta("og:image:height"))];
    assert.deepEqual(declared, await imageSize(new URL(meta("og:image")).pathname), pathname);
  }
});

test("pages send the security headers", async () => {
  for (const pathname of ["/", "/kontakt", "/finns-inte"]) {
    const { headers } = await fetchPath(pathname);
    assert.equal(headers.get("x-content-type-options"), "nosniff", pathname);
    assert.equal(headers.get("x-frame-options"), "SAMEORIGIN", pathname);
    assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin", pathname);
    const policy = headers.get("content-security-policy") ?? "";
    for (const rule of ["default-src 'self'", "object-src 'none'", "base-uri 'self'", "frame-ancestors 'self'"]) {
      assert.ok(policy.includes(rule), `${pathname}: ${rule}`);
    }
    assert.doesNotMatch(policy, /https?:/);
  }
});

test("every project brings its own outline colours to the home page and the work index", async () => {
  const [home, index] = [await render("/"), await render("/arbete")];
  const accents = (html) => [...html.matchAll(/--project-from:\s*([^;"]+);\s*--project-to:\s*([^;"]+)/g)].map((match) => `${match[1]} ${match[2]}`);

  assert.equal(accents(home).length, 3);
  assert.equal(new Set(accents(home)).size, 3);
  assert.equal(new Set(accents(index)).size, 8);
  assert.deepEqual(accents(home), accents(index).slice(0, 3));

  const css = await readFile(new URL("../app/components.css", import.meta.url), "utf8");
  assert.doesNotMatch(css, /\.project[^{,]*:nth-/);
});

test("project pictures are hidden duplicate links and the only hover target", async () => {
  const html = await render("/arbete");
  const media = [...html.matchAll(/<a[^>]*class="project-media"[^>]*>/g)].map((match) => match[0]);
  assert.equal(media.length, 8, "every project has a picture link");
  for (const tag of media) {
    assert.match(tag, /tabindex="-1"/);
    assert.match(tag, /aria-hidden="true"/);
    assert.match(tag, /href="\/arbete\/[a-z-]+"/);
  }

  const css = await readFile(new URL("../app/components.css", import.meta.url), "utf8");
  assert.doesNotMatch(css, /\.project:hover \.project-media/);
  assert.match(css, /\.project-media:hover::after/);
  assert.match(css, /\.project:has\(h3 a:focus-visible\) \.project-media::after/);
  assert.match(css, /--project-line: linear-gradient\(to bottom right/);
});

test("the primary button moves the same way on hover and keyboard focus", async () => {
  const css = await readFile(new URL("../app/components.css", import.meta.url), "utf8");
  assert.match(css, /\.button:not\(:disabled\):focus-visible \{\s+--facet: -34px;/);
  assert.match(css, /\.button:not\(:disabled\):hover \{\s+--facet: -34px;/);
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]*transition-property: filter, border-color/);
});

test("the about story keeps its text and marks emphasis semantically", async () => {
  const html = await render("/om-mig");
  assert.match(html, /<em>bygga saker och lösa problem<\/em>/);
  assert.match(html, /<strong>Du har direktkontakt med mig hela vägen<\/strong>/);
  assert.match(html, /class="about-story-note"/);
});

test("home page leads with outcomes and a short introduction", async () => {
  const html = await render("/");
  assert.match(html, /Lätt att hitta\./);
  assert.match(html, /Lätt att välja\./);
  assert.match(html, /Webbplatser och webbappar för småföretag, byggda i Alingsås\./);
  assert.doesNotMatch(html, /Påhittat exempel|Från besökare till kund|Ansvaret för resultatet är mitt/);
  assert.match(html, /11 900 kr/);
  assert.doesNotMatch(html, /16 900|2–4 veckor|Upp till 5 sidor/);
});

test("the old process address points to the process on the packages page", async () => {
  const response = await fetchPath("/process");
  assert.ok([301, 307, 308].includes(response.status), `status ${response.status}`);
  assert.match(response.headers.get("location") ?? "", /\/paket#process$/);
  assert.doesNotMatch(await (await fetchPath("/sitemap.xml")).text(), /\/process</);
});

test("services and process content talk about outcomes and conditional timing", async () => {
  const services = await render("/tjanster");
  assert.match(services, /Målet är att fler hittar dig, litar på dig och hör av sig/);
  const process = await render("/paket");
  assert.match(process, /Hur lång tid det tar beror på omfattningen, materialet och din återkoppling/);
  assert.match(process, /Vi pratar om dina kunder/);
});

test("production pages never show development placeholders for company details", async () => {
  for (const pathname of ["/", "/kontakt", "/integritet"]) {
    const html = await render(pathname);
    assert.doesNotMatch(html, /data-dev-placeholder|Utveckling: |Development: /, pathname);
    assert.doesNotMatch(html, /Birdbrain IT AB/, pathname);
  }
});

test("the privacy policy is linked from the footer and the contact form", async () => {
  const html = await render("/kontakt");
  assert.match(html, /class="form-privacy-note"[\s\S]*?href="\/integritet"/);
  assert.match(html, /class="footer-legal"[\s\S]*?href="\/integritet"/);
  const policy = await render("/integritet");
  for (const heading of ["Vem som ansvarar", "Rätt att invända mot marknadsföring", "Dina rättigheter", "Kakor och lagring i webbläsaren"]) {
    assert.match(policy, new RegExp(heading), heading);
  }
  assert.match(policy, /imy\.se/);
});
