import assert from "node:assert/strict";
import test from "node:test";

import { validateAuditSite } from "../app/lib/audit-contact.ts";
import { buildContactPrefill, contactLinkContext } from "../app/lib/contact-link.ts";
import { WEBSITE_PACKAGES } from "../app/lib/packages.ts";

const prefill = (value) => buildContactPrefill(value, WEBSITE_PACKAGES);
const message = (value) => prefill(value)?.text ?? "";
const context = (value) => contactLinkContext(value, WEBSITE_PACKAGES);

function search(values) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    for (const item of Array.isArray(value) ? value : [value]) params.append(key, item);
  }
  return `?${params}`;
}

const validAudit = search({
  source: "audit",
  site: "https://example.com/public/path",
  score: "82",
  performance: "76",
  seo: "91",
  accessibility: "88",
  technical: "73",
  finding: ["Sidtitel: Lägg till en tydlig titel.", "Bildladdning: Lazy-loada bilder längre ned."],
  lang: "sv",
});

test("valid Audit context creates a Swedish plain-text contact prefill", () => {
  assert.equal(message(validAudit), [
    "Jag körde Birdbrains webbplatsanalys och vill gärna ha hjälp med resultatet.",
    "",
    "Webbplats:",
    "https://example.com/",
    "",
    "Auditresultat:",
    "82/100",
    "Prestanda: 76/100",
    "SEO: 91/100",
    "Tillgänglighet: 88/100",
    "Teknik: 73/100",
    "",
    "Några viktiga punkter:",
    "• Sidtitel: Lägg till en tydlig titel.",
    "• Bildladdning: Lazy-loada bilder längre ned.",
    "",
    "Övrig information:",
    "",
  ].join("\n"));
  assert.deepEqual(prefill(validAudit), { text: message(validAudit), included: ["audit"], incomplete: false });
});

test("English Audit context creates an English prefill", () => {
  const text = message(search({ source: "audit", site: "https://example.com/", score: "67", finding: "Page title: Add a clear title.", lang: "en" }));
  assert.match(text, /I ran the Birdbrain website audit/);
  assert.match(text, /Audit result:\n67\/100/);
  assert.match(text, /A few important findings:/);
  assert.match(text, /Additional information:/);
});

test("an Audit link that cannot be tied to an audit names what was wrong and echoes nothing", () => {
  const cases = [
    [search({ source: "planner", site: "https://example.com/", score: "80" }), "källa, totalpoäng"],
    [search({ source: "audit", site: "javascript:alert(1)" }), "webbplats"],
    [search({ source: "audit", site: "data:text/html,hello" }), "webbplats"],
    [search({ source: "audit", site: "http://localhost/private" }), "webbplats"],
    [search({ source: "audit" }), "webbplats"],
    [search({ source: "audit", site: ["https://example.com/", "https://other.example/"] }), "webbplats"],
    [search({ source: ["audit", "audit"], site: "https://example.com/" }), "källa"],
    [search({ site: "https://example.com/", finding: "Titel" }), "källa, viktiga punkter"],
  ];
  for (const [value, names] of cases) {
    assert.deepEqual(context(value), { kind: "integration", audit: true, planner: false }, value);
    const text = message(value);
    assert.ok(text.includes(`Uppgifter från webbplatsanalysen som inte kunde läsas och inte togs med: ${names}.`), `${value}\n${text}`);
    assert.doesNotMatch(text, /Webbplats:|example\.com|javascript|localhost|80\/100|Titel/, value);
  }
  assert.equal(validateAuditSite("not a URL"), null);
});

test("website credentials are rejected and query secrets are stripped", () => {
  assert.equal(validateAuditSite("https://user:pass@example.com/page?token=secret#fragment"), null);
  assert.equal(validateAuditSite("http://[fc00::1]/"), null);
  assert.equal(validateAuditSite("https://fc-example.com/path"), "https://fc-example.com/");
  const text = message(search({ source: "audit", site: "https://example.com/page?token=secret#fragment" }));
  assert.match(text, /https:\/\/example\.com\//);
  assert.doesNotMatch(text, /token|secret|fragment/);
});

test("scores are bounded, optional, and named when refused or repeated", () => {
  const valid = message(search({ source: "audit", site: "https://example.com", score: "100", seo: "0" }));
  assert.match(valid, /Auditresultat:\n100\/100\nSEO: 0\/100/);
  const invalid = message(search({ source: "audit", site: "https://example.com", score: "101", seo: "-1", performance: "NaN" }));
  assert.doesNotMatch(invalid, /101|-1|NaN|Auditresultat/);
  assert.match(invalid, /inte kunde läsas och inte togs med: totalpoäng, prestanda, SEO\./);
  const repeated = message(search({ source: "audit", site: "https://example.com", score: ["80", "40"], seo: ["70", "70"] }));
  assert.match(repeated, /Auditresultat:\n80\/100, 40\/100 \(flera värden i länken\)\nSEO \(flera värden i länken\): 70\/100/);
});

test("findings are plain and bounded; refused and excess findings are disclosed, not silently dropped", () => {
  const text = message(search({
    source: "audit",
    site: "https://example.com",
    finding: ["First\u0000 finding", "<script>alert(1)</script>", "x".repeat(161), "Second", "Third", "Fourth"],
  }));
  assert.match(text, /Några viktiga punkter:\n• First finding\n\n/);
  assert.doesNotMatch(text, /script|xxxx|Second|Fourth/);
  assert.match(text, /inte kunde läsas och inte togs med: viktiga punkter\./);
  assert.match(text, /Fler än tre värden skickades, och bara de tre första lästes: viktiga punkter\./);
  // A long query is no longer dropped wholesale: an over-long finding is named.
  const long = message(`?source=audit&site=https://example.com&finding=${"x".repeat(2_100)}`);
  assert.match(long, /Webbplats:\nhttps:\/\/example\.com\//);
  assert.match(long, /inte kunde läsas och inte togs med: viktiga punkter\./);
});

test("Audit parameters are recognised by presence, so a package beside them is never a selection", () => {
  for (const value of ["?source=&paket=webbpaket", "?source&paket=webbpaket", "?site=&paket=webbpaket", "?score&paket=webbpaket", "?finding=%20&paket=webbpaket", "?technical=&technical=&paket=webbpaket"]) {
    assert.deepEqual(context(value), { kind: "integration", audit: true, planner: false }, value);
    const text = message(value);
    assert.match(text, /Övrigt i länken:\n\nPaket som nämns i länken: Webbpaket/, value);
    assert.doesNotMatch(text, /Valt paket/, value);
  }
});

test("Round 3 finding: Audit and Planner details together are both kept, under their own headings", () => {
  const value = `${validAudit}&planner=${encodeURIComponent("https://planner.birdbrain.it/s/K7f2Qa")}&scope=${encodeURIComponent("Två sidor")}&paket=webbpaket&estimate=${encodeURIComponent("11 900 kr")}`;
  assert.deepEqual(context(value), { kind: "integration", audit: true, planner: true });
  const result = prefill(value);
  assert.deepEqual(result.included, ["audit", "planner"]);
  assert.equal(result.incomplete, false);
  const text = result.text;
  assert.match(text, /^Hej!\n\nJag har använt Birdbrains webbplatsanalys och Webbplatsplaneraren/);
  const audit = text.indexOf("Från webbplatsanalysen:");
  const planner = text.indexOf("Från Webbplatsplaneraren:");
  assert.ok(audit > 0 && planner > audit);
  assert.ok(text.indexOf("Prestanda: 76/100") > audit && text.indexOf("Prestanda: 76/100") < planner);
  assert.ok(text.indexOf("Paket som önskas i planeraren: Webbpaket") > planner);
  assert.ok(text.indexOf("Delbar sammanfattning:\nhttps://planner.birdbrain.it/s/K7f2Qa") > planner);
});

test("the website package link and empty searches keep their earlier behaviour", () => {
  assert.match(message("?paket=webbpaket&lang=sv"), /Valt paket: Webbpaket/);
  assert.equal(prefill(""), null);
  assert.equal(prefill("?paket=webbpaket"), null);
  assert.equal(prefill("?lang=en"), null);
});
