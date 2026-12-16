import assert from "node:assert/strict";
import test from "node:test";

import {
  buildAuditContactPrefill,
  parseAuditContactContext,
  validateAuditSite,
} from "../app/lib/audit-contact.ts";
import { WEBSITE_PACKAGES } from "../app/lib/packages.ts";
import { buildPlannerContactPrefill as buildPlannerPrefill } from "../app/lib/planner-contact.ts";

const buildPlannerContactPrefill = (value) => buildPlannerPrefill(value, WEBSITE_PACKAGES);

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
  const context = parseAuditContactContext(validAudit);
  assert.equal(context?.site, "https://example.com/");
  assert.equal(context?.score, 82);
  assert.deepEqual(context?.categories, { performance: 76, seo: 91, accessibility: 88, technical: 73 });
  const message = buildAuditContactPrefill(validAudit);
  assert.match(message, /Jag körde Birdbrains webbplatsanalys/);
  assert.match(message, /https:\/\/example\.com\//);
  assert.match(message, /82\/100/);
  assert.match(message, /Prestanda: 76\/100/);
  assert.match(message, /• Sidtitel/);
});

test("English Audit context creates an English prefill", () => {
  const message = buildAuditContactPrefill(search({ source: "audit", site: "https://example.com/", score: "67", finding: "Page title: Add a clear title.", lang: "en" }));
  assert.match(message, /I ran the Birdbrain website audit/);
  assert.match(message, /Audit result:\n67\/100/);
  assert.match(message, /A few important findings:/);
  assert.match(message, /Additional information:/);
});

test("invalid sources and malformed websites are ignored safely", () => {
  assert.equal(buildAuditContactPrefill(search({ source: "planner", site: "https://example.com/", score: "80" })), "");
  assert.equal(buildAuditContactPrefill(search({ source: "audit", site: "javascript:alert(1)" })), "");
  assert.equal(buildAuditContactPrefill(search({ source: "audit", site: "data:text/html,hello" })), "");
  assert.equal(buildAuditContactPrefill(search({ source: "audit", site: "http://localhost/private" })), "");
  assert.equal(validateAuditSite("not a URL"), null);
});

test("website credentials are rejected and query secrets are stripped", () => {
  assert.equal(validateAuditSite("https://user:pass@example.com/page?token=secret#fragment"), null);
  assert.equal(validateAuditSite("http://[fc00::1]/"), null);
  assert.equal(validateAuditSite("https://fc-example.com/path"), "https://fc-example.com/");
  const message = buildAuditContactPrefill(search({ source: "audit", site: "https://example.com/page?token=secret#fragment" }));
  assert.match(message, /https:\/\/example\.com\//);
  assert.doesNotMatch(message, /token|secret|fragment/);
});

test("scores are bounded and optional", () => {
  const valid = parseAuditContactContext(search({ source: "audit", site: "https://example.com", score: "100", seo: "0" }));
  assert.equal(valid?.score, 100);
  assert.equal(valid?.categories.seo, 0);
  const invalid = parseAuditContactContext(search({ source: "audit", site: "https://example.com", score: "101", seo: "-1", performance: "NaN" }));
  assert.equal(invalid?.score, null);
  assert.deepEqual(invalid?.categories, {});
  assert.doesNotMatch(buildAuditContactPrefill(search({ source: "audit", site: "https://example.com", score: "101" })), /101\/100/);
});

test("findings are plain, bounded, control-cleaned, and limited to three", () => {
  const longFinding = "x".repeat(161);
  const context = parseAuditContactContext(search({
    source: "audit",
    site: "https://example.com",
    finding: ["First\u0000 finding", "<script>alert(1)</script>", longFinding, "Second", "Third", "Fourth"],
  }));
  assert.deepEqual(context?.findings, ["First finding", "Second", "Third"]);
  assert.equal(context?.findings.length, 3);
});

test("oversized query payloads and existing user messages are preserved safely", () => {
  assert.equal(parseAuditContactContext(`?source=audit&site=https://example.com&finding=${"x".repeat(2_100)}`), null);
  assert.equal(buildAuditContactPrefill(validAudit, "My existing message"), "My existing message");
});

test("Planner, package, and ordinary contact parsing remain independent", () => {
  const planner = buildPlannerContactPrefill("?planner=https%3A%2F%2Fplanner.birdbrain.it%2Fs%2FK7f2Qa&lang=en");
  assert.match(planner, /Planner summary/);
  assert.match(buildPlannerContactPrefill("?paket=webbpaket&lang=sv"), /Valt paket: Webbpaket/);
  assert.equal(buildAuditContactPrefill(""), "");
  assert.equal(buildPlannerContactPrefill(""), "");
});
