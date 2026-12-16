import assert from "node:assert/strict";
import test from "node:test";

import {
  buildPlannerContactPrefill as buildWith,
  plannerHandoffStatus,
  validatePlannerSummaryUrl,
} from "../app/lib/planner-contact.ts";
import { WEBSITE_PACKAGES } from "../app/lib/packages.ts";

const buildPlannerContactPrefill = (search, currentValue) => buildWith(search, WEBSITE_PACKAGES, currentValue);

const plannerUrl = "https://planner.birdbrain.it/?step=summary#plan=exact-reference";
const shortPlannerUrl = "https://planner.birdbrain.it/s/K7f2Qa";

test("valid Planner handoff creates an editable localized plain-text prefill", () => {
  const params = new URLSearchParams({
    planner: plannerUrl,
    lang: "sv",
    type: "Webbutik",
    scope: "6–10 sidor",
    direction: "Modigt & modernt",
    estimate: "13 125 kr – 17 125 kr (inkl. moms)",
  });
  const message = buildPlannerContactPrefill(`?${params}`);

  assert.match(message, /Webbplatstyp: Webbutik/);
  assert.match(message, /Modigt & modernt/);
  assert.match(message, /13 125 kr – 17 125 kr/);
  assert.match(message, new RegExp(plannerUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.equal(message.includes("<script>"), false);
});

test("invalid Planner references safely preserve the normal empty form", () => {
  assert.equal(buildPlannerContactPrefill("?planner=javascript%3Aalert(1)"), "");
  assert.equal(buildPlannerContactPrefill("?planner=https%3A%2F%2Fevil.example%2F%3Fstep%3Dsummary%23plan%3Dx"), "");
  assert.equal(validatePlannerSummaryUrl("not a URL"), null);
  assert.equal(validatePlannerSummaryUrl("http://localhost:3000/?step=summary#plan=x"), null);
});

test("trusted first-party short Planner links are accepted without weakening URL validation", () => {
  assert.equal(validatePlannerSummaryUrl(shortPlannerUrl), shortPlannerUrl);
  assert.match(buildPlannerContactPrefill(`?${new URLSearchParams({ planner: shortPlannerUrl })}`), /https:\/\/planner\.birdbrain\.it\/s\/K7f2Qa/);
  assert.equal(validatePlannerSummaryUrl("https://planner.birdbrain.it/s/too-short-code"), null);
  assert.equal(validatePlannerSummaryUrl("https://planner.birdbrain.it/s/K7f2Qa?next=https://evil.example"), null);
});

test("existing user-entered content is never overwritten", () => {
  const params = new URLSearchParams({ planner: plannerUrl, type: "Online store" });
  assert.equal(buildPlannerContactPrefill(`?${params}`, "My existing message"), "My existing message");
});

test("canonical long Planner links remain accepted", () => {
  assert.equal(validatePlannerSummaryUrl(plannerUrl), plannerUrl);
});

test("a malformed Planner URL does not erase independently valid structured context", () => {
  const params = new URLSearchParams({
    planner: "http://localhost:3000/s/K7f2Qa",
    lang: "sv",
    type: "Webbutik",
    scope: "6–10 sidor",
    estimate: "Fast paketpris 27 375 kr (inkl. moms)",
    paket: "webbpaket-plus",
  });
  const message = buildPlannerContactPrefill(`?${params}`);

  assert.match(message, /Webbplatstyp: Webbutik/);
  assert.match(message, /Omfattning: 6–10 sidor/);
  assert.match(message, /Valt paket: Webbpaket Plus/);
  assert.match(message, /Fast paketpris 27 375 kr/);
  assert.doesNotMatch(message, /Delbar sammanfattning/);
  assert.doesNotMatch(message, /localhost/);
});

test("unknown enum and package values are omitted rather than trusted", () => {
  const params = new URLSearchParams({
    planner: plannerUrl,
    type: "<script>alert(1)</script>",
    scope: "Unlimited pages",
    direction: "javascript:alert(1)",
    paket: "enterprise",
  });
  const message = buildPlannerContactPrefill(`?${params}`);

  assert.doesNotMatch(message, /<script>|Unlimited pages|javascript:|enterprise/);
  assert.match(message, /Delbar sammanfattning/);
});

test("new Planner page scopes and the legacy scope label all prefill, with the package price", () => {
  for (const [lang, scope] of [["sv", "Två sidor"], ["en", "Two pages"], ["sv", "3–5 sidor"], ["en", "3–5 pages"], ["sv", "Upp till 5 sidor"], ["en", "Up to 5 pages"], ["sv", "En sida"]]) {
    const message = buildPlannerContactPrefill(`?${new URLSearchParams({ planner: shortPlannerUrl, lang, scope })}`);
    assert.match(message, new RegExp(`(Omfattning|Scope): ${scope}`));
  }
  const chosen = buildPlannerContactPrefill(`?${new URLSearchParams({ planner: shortPlannerUrl, lang: "sv", scope: "En sida", paket: "webbpaket", estimate: "Fast paketpris 14 875 kr + tillval som offereras separat (inkl. moms)" })}`);
  assert.match(chosen, /Valt paket: Webbpaket/);
  assert.match(chosen, /Fast paketpris 14 875 kr \+ tillval som offereras separat \(inkl\. moms\)/);
});

// The handoff the Planner before December 2026 (beaa92d) sends: SEK 16,900 for
// the basic package with "up to 5 pages". Same parameters as the Phase 4D probe.
const legacy = {
  sv: { planner: shortPlannerUrl, lang: "sv", type: "Företagswebbplats", scope: "Upp till 5 sidor", estimate: "16 900 kr", paket: "webbpaket" },
  en: { planner: shortPlannerUrl, lang: "en", type: "Business website", scope: "Up to 5 pages", estimate: "16 900 kr", paket: "webbpaket" },
};

test("a legacy Planner handoff is kept unchanged and labelled historical in both languages", () => {
  const sv = buildPlannerContactPrefill(`?${new URLSearchParams(legacy.sv)}`);
  assert.match(sv, /tidigare version av planeraren/);
  assert.match(sv, /Webbplatstyp: Företagswebbplats/);
  assert.match(sv, /Omfattning: Upp till 5 sidor/);
  assert.match(sv, /Paket valt i planeraren \(tidigare erbjudande\): Webbpaket/);
  assert.match(sv, /Historisk uppskattning från planeraren, inte bindande:\n16 900 kr/);
  assert.doesNotMatch(sv, /Valt paket:|Uppskattad projektkostnad|11 900/);
  assert.match(sv, /Delbar sammanfattning:\nhttps:\/\/planner\.birdbrain\.it\/s\/K7f2Qa/);

  const en = buildPlannerContactPrefill(`?${new URLSearchParams(legacy.en)}`);
  assert.match(en, /earlier version of the Planner/);
  assert.match(en, /Scope: Up to 5 pages/);
  assert.match(en, /Package chosen in the Planner \(earlier offer\): Website Package/);
  assert.match(en, /Historical Planner estimate, not binding:\n16 900 kr/);
  assert.doesNotMatch(en, /Selected package:|Estimated project cost|11 900/);
});

test("handoffs are classified as historical only when they do not match today's packages", () => {
  const status = (params) => plannerHandoffStatus(`?${new URLSearchParams(params)}`, WEBSITE_PACKAGES);
  assert.equal(status(legacy.sv), "historical");
  assert.equal(status(legacy.en), "historical");
  // Legacy scope alone, without a package.
  assert.equal(status({ planner: shortPlannerUrl, scope: "Up to 5 pages", estimate: "SEK 20,000" }), "historical");
  // A scope larger than the package allows.
  assert.equal(status({ planner: shortPlannerUrl, scope: "3–5 sidor", paket: "webbpaket" }), "historical");
  // The old basic package price, even with a scope the new package covers.
  assert.equal(status({ planner: shortPlannerUrl, scope: "En sida", paket: "webbpaket", estimate: "16 900 kr (exkl. moms)" }), "historical");
  // Today's prices, excluding or including VAT, with any digit grouping.
  assert.equal(status({ planner: shortPlannerUrl, scope: "Två sidor", paket: "webbpaket", estimate: "Fast paketpris 11 900 kr (exkl. moms)" }), "current");
  assert.equal(status({ planner: shortPlannerUrl, scope: "Two pages", paket: "webbpaket", estimate: "Fixed package price 14,875 kr (incl. VAT)" }), "current");
  assert.equal(status({ planner: shortPlannerUrl, scope: "6–10 pages", paket: "webbpaket-plus", estimate: "Fixed package price 21\u00a0900 kr + additions quoted separately (excl. VAT)" }), "current");
  // A custom estimate without a package cannot be compared and is left as it is.
  assert.equal(status({ planner: shortPlannerUrl, scope: "11–20 sidor", estimate: "35 000 kr – 40 000 kr (exkl. moms)" }), "current");
  // No Planner context at all, such as a package link from the website itself.
  assert.equal(status({ paket: "webbpaket" }), "none");
  assert.equal(status({}), "none");
});

test("a current Planner handoff keeps its existing wording", () => {
  const params = { planner: shortPlannerUrl, lang: "en", scope: "Two pages", paket: "webbpaket", estimate: "Fixed package price 14 875 kr (incl. VAT)" };
  const message = buildPlannerContactPrefill(`?${new URLSearchParams(params)}`);
  assert.match(message, /Selected package: Website Package/);
  assert.match(message, /Estimated project cost:\nFixed package price 14 875 kr/);
  assert.doesNotMatch(message, /earlier version|historical/i);
});

test("a legacy handoff never overwrites text the visitor already wrote", () => {
  assert.equal(buildPlannerContactPrefill(`?${new URLSearchParams(legacy.sv)}`, "Mitt eget meddelande"), "Mitt eget meddelande");
});
