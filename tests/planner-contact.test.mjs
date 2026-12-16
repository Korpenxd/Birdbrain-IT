import assert from "node:assert/strict";
import test from "node:test";

import {
  buildPlannerContactPrefill as buildWith,
  contactLinkContext,
  validatePlannerSummaryUrl,
} from "../app/lib/planner-contact.ts";
import { WEBSITE_PACKAGES } from "../app/lib/packages.ts";

const build = (params, currentValue) => buildWith(`?${new URLSearchParams(params)}`, WEBSITE_PACKAGES, currentValue);
const buildRaw = (search, currentValue) => buildWith(search, WEBSITE_PACKAGES, currentValue);
const context = (params) => contactLinkContext(typeof params === "string" ? params : `?${new URLSearchParams(params)}`, WEBSITE_PACKAGES);

const plannerUrl = "https://planner.birdbrain.it/?step=summary#plan=exact-reference";
const shortPlannerUrl = "https://planner.birdbrain.it/s/K7f2Qa";
const svEstimate = "Uppskattning från planeraren (vägledande, inte bindande)";
const enEstimate = "Planner estimate (indicative, not binding)";

// ---------------------------------------------------------------------------
// The contract

test("a website package link naming one known package is a verified selection", () => {
  assert.deepEqual(context({ paket: "webbpaket" }), { kind: "website-package", packageId: "webbpaket" });
  assert.deepEqual(context({ paket: "webbpaket-plus" }), { kind: "website-package", packageId: "webbpaket-plus" });
  // A language hint does not make it a Planner handoff.
  assert.deepEqual(context({ paket: "webbpaket", lang: "en" }), { kind: "website-package", packageId: "webbpaket" });
  // No prefill for an ordinary package link, as before.
  assert.equal(build({ paket: "webbpaket" }), "");
  assert.equal(build({}), "");
});

test("website package links that are repeated, conflicting or unknown select nothing", () => {
  for (const search of ["?paket=webbpaket&paket=webbpaket-plus", "?paket=webbpaket&paket=webbpaket", "?paket=enterprise", "?paket=", "?paket=WEBBPAKET", "?paket=webbpaket%20"]) {
    assert.deepEqual(context(search), { kind: "none" }, search);
  }
  // A conflicting pair is not silently dropped: the message names both.
  const message = buildRaw("?paket=webbpaket&paket=webbpaket-plus");
  assert.match(message, /Paket i länken \(flera värden, oklart vilket som gäller\): Webbpaket; Webbpaket Plus/);
  assert.doesNotMatch(message, /Webbplatsplaneraren/);
});

test("any Planner data makes a handoff, and a handoff is never a verified selection", () => {
  for (const name of ["planner", "type", "scope", "direction", "estimate"]) {
    assert.deepEqual(context({ [name]: "x", paket: "webbpaket" }), { kind: "planner" }, name);
  }
  assert.deepEqual(context({ planner: shortPlannerUrl, scope: "Två sidor", paket: "webbpaket", estimate: "Fast paketpris 14 875 kr (inkl. moms)" }), { kind: "planner" });
});

test("a Planner handoff keeps the package as a preference and the estimate verbatim, in both languages", () => {
  const sv = build({ planner: shortPlannerUrl, lang: "sv", type: "Företagswebbplats", scope: "Två sidor", direction: "Modigt & modernt", paket: "webbpaket", estimate: "Fast paketpris 14 875 kr (inkl. moms)" });
  assert.equal(sv, [
    "Hej!", "", "Jag har fyllt i Webbplatsplaneraren och vill gärna diskutera det här projektet.", "",
    "Webbplatstyp: Företagswebbplats",
    "Omfattning: Två sidor",
    "Visuell riktning: Modigt & modernt",
    "Paket som önskas i planeraren: Webbpaket",
    "", `${svEstimate}:`, "Fast paketpris 14 875 kr (inkl. moms)",
    "", "Delbar sammanfattning:", shortPlannerUrl,
    "", "Övrig information:", "",
  ].join("\n"));
  const en = build({ planner: shortPlannerUrl, lang: "en", scope: "Up to 5 pages", paket: "webbpaket-plus", estimate: "Fixed package price 21 900 kr (excl. VAT)" });
  assert.match(en, /Scope: Up to 5 pages/);
  assert.match(en, /Package preferred in the Planner: Website Package Plus/);
  assert.match(en, new RegExp(`${enEstimate.replace(/[()]/g, "\\$&")}:\\nFixed package price 21 900 kr \\(excl\\. VAT\\)`));
  assert.doesNotMatch(en + sv, /Selected package|Valt paket|Estimated project cost|Uppskattad projektkostnad/);
});

// ---------------------------------------------------------------------------
// Every Codex finding from Phase 4D and all Phase 4E rounds

test("Phase 4D: the legacy 16 900 kr handoff is preserved, labelled non-binding and not a current selection", () => {
  for (const [lang, type, scope] of [["sv", "Företagswebbplats", "Upp till 5 sidor"], ["en", "Business website", "Up to 5 pages"]]) {
    const params = { planner: shortPlannerUrl, lang, type, scope, estimate: "16 900 kr", paket: "webbpaket" };
    assert.deepEqual(context(params), { kind: "planner" });
    const message = build(params);
    assert.ok(message.includes(`${lang === "sv" ? svEstimate : enEstimate}:\n16 900 kr`));
    assert.ok(message.includes(scope));
    assert.doesNotMatch(message, /11 900/);
  }
});

test("Phase 4E round 1: a reopened legacy-scope plan with Plus keeps Plus as the stated preference", () => {
  const message = build({ planner: shortPlannerUrl, lang: "en", scope: "Up to 5 pages", paket: "webbpaket-plus", estimate: "Fixed package price 21 900 kr (excl. VAT)" });
  assert.match(message, /Package preferred in the Planner: Website Package Plus/);
});

test("Phase 4E round 1: mixed old and new prices, or no estimate, are never a current selection", () => {
  assert.deepEqual(context({ planner: shortPlannerUrl, scope: "One page", paket: "webbpaket", estimate: "14 875 kr – 16 900 kr (incl. VAT)" }), { kind: "planner" });
  assert.deepEqual(context({ planner: shortPlannerUrl, scope: "One page", paket: "webbpaket" }), { kind: "planner" });
  assert.match(build({ planner: shortPlannerUrl, lang: "en", paket: "webbpaket", estimate: "14 875 kr – 16 900 kr (incl. VAT)" }), /\n14 875 kr – 16 900 kr \(incl\. VAT\)\n/);
});

test("Phase 4E round 2: currency, sign and VAT wording never confirm a package", () => {
  const estimates = [
    "11 900 kr (exkl. moms)", "14 875 kr (inkl. moms)", "SEK 11,900", "11 900 SEK", "11 900 EUR", "€11,900", "$11,900", "11 900 NOK",
    "-11 900 kr", "−11 900 kr", "11 900 kr (inkl. moms)", "14 875 kr (exkl. moms)", "11 900 kr exkl. moms (inkl. moms)",
    "11 900 kr – 21 900 kr", "0 kr", "11 900", "11.900,00 kr", "1 1900 kr",
  ];
  for (const estimate of estimates) {
    for (const paket of ["webbpaket", "webbpaket-plus"]) {
      const params = { planner: shortPlannerUrl, lang: "sv", scope: "En sida", paket, estimate };
      assert.deepEqual(context(params), { kind: "planner" }, estimate);
      const message = build(params);
      // Copied exactly, under the non-binding label, never converted or corrected.
      assert.ok(message.includes(`${svEstimate}:\n${estimate}\n`), estimate);
      assert.doesNotMatch(message, /Valt paket/);
    }
  }
});

test("Phase 4E round 2: contradictory scopes and repeated parameters are shown as ambiguous, not discarded", () => {
  const scopes = buildRaw(`?planner=${encodeURIComponent(shortPlannerUrl)}&scope=${encodeURIComponent("En sida")}&scope=${encodeURIComponent("6–10 sidor")}&paket=webbpaket`);
  assert.match(scopes, /Omfattning \(flera värden i länken\):\nEn sida\n6–10 sidor/);
  const packages = buildRaw(`?planner=${encodeURIComponent(shortPlannerUrl)}&paket=webbpaket&paket=webbpaket-plus&lang=en`);
  assert.match(packages, /Package preferred in the Planner \(several values in the link\):\nWebsite Package\nWebsite Package Plus/);
  const estimates = buildRaw(`?planner=${encodeURIComponent(shortPlannerUrl)}&estimate=${encodeURIComponent("11 900 kr")}&estimate=${encodeURIComponent("16 900 kr")}`);
  assert.match(estimates, new RegExp(`\\(vägledande, inte bindande\\) \\(flera värden i länken\\):\\n11 900 kr\\n16 900 kr`));
  // Identical repeats are still flagged: a repeated commercial field is ambiguous.
  const same = buildRaw(`?planner=${encodeURIComponent(shortPlannerUrl)}&paket=webbpaket&paket=webbpaket`);
  assert.match(same, /Paket som önskas i planeraren \(flera värden i länken\): Webbpaket\n/);
  // A known scope next to an unknown one: both facts reach the owner.
  const mixed = buildRaw(`?planner=${encodeURIComponent(shortPlannerUrl)}&scope=${encodeURIComponent("En sida")}&scope=${encodeURIComponent("Unlimited")}`);
  assert.match(mixed, /Omfattning \(flera värden i länken\): En sida/);
  assert.match(mixed, /inte kunde läsas och inte togs med: omfattning\./);
  assert.doesNotMatch(mixed, /Unlimited/);
});

// ---------------------------------------------------------------------------
// Adversarial input

test("unknown and malformed values are named, never echoed", () => {
  const message = build({ planner: shortPlannerUrl, lang: "en", type: "<script>alert(1)</script>", scope: "Unlimited pages", direction: "javascript:alert(1)", paket: "enterprise", estimate: "x".repeat(181) });
  assert.doesNotMatch(message, /<script>|Unlimited|javascript:|enterprise|xxxx/);
  assert.match(message, /Planner details that could not be read and were left out: website type, scope, design direction, package, estimate\./);
  assert.match(message, /Planner summary:\nhttps:\/\/planner\.birdbrain\.it\/s\/K7f2Qa/);
});

test("line breaks, control and bidirectional characters are refused, not cleaned", () => {
  for (const estimate of ["11 900 kr\nValt paket: Webbpaket Plus", "11 900 kr\r\nx", "11 900\tkr", "11 900 kr x", "‮ rk 009 11", "11 900 kr\u0000", "11 900 kr\u0085"]) {
    const message = build({ planner: shortPlannerUrl, estimate, paket: "webbpaket" });
    assert.doesNotMatch(message, /Valt paket|rk 009/, JSON.stringify(estimate));
    assert.match(message, /inte kunde läsas och inte togs med: uppskattning\./, JSON.stringify(estimate));
  }
});

test("oversized input stays within the form's message limit", () => {
  const longCanonical = `https://planner.birdbrain.it/?step=summary#plan=${"a".repeat(7_900)}`;
  assert.equal(validatePlannerSummaryUrl(longCanonical), longCanonical);
  const message = build({ planner: longCanonical, scope: "En sida", estimate: "11 900 kr" });
  assert.ok(message.length < 4_100, String(message.length));
  assert.match(message, /Omfattning: En sida/);
  assert.match(message, /inte kunde läsas och inte togs med: länk till sammanfattningen\./);
  // Many repeats: at most three values are read, the rest makes the field unreadable.
  const repeated = buildRaw(`?planner=${encodeURIComponent(shortPlannerUrl)}${"&estimate=11%20900%20kr".repeat(50)}${"&scope=En%20sida".repeat(50)}`);
  assert.ok(repeated.length < 1_000, String(repeated.length));
  assert.match(repeated, /uppskattning|omfattning/);
  // Worst case: every field at its limit and repeated.
  const worst = buildRaw(`?lang=sv${["planner", "type", "scope", "direction", "paket", "estimate"].map((name) => `&${name}=${"Z".repeat(180)}`.repeat(3)).join("")}&estimate=${"9".repeat(180)}&estimate=${"8".repeat(180)}&estimate=${"7".repeat(180)}`);
  assert.ok(worst.length < 5_000, String(worst.length));
});

test("missing values and empty fields", () => {
  // An empty value counts as missing: no handoff, no note.
  assert.equal(build({ planner: "" }), "");
  assert.equal(build({ estimate: "  " }), "");
  assert.equal(build({ lang: "en" }), "");
  assert.deepEqual(context({ planner: "", paket: "webbpaket" }), { kind: "website-package", packageId: "webbpaket" });
  const scopeOnly = build({ planner: "", scope: "Två sidor", estimate: "" });
  assert.match(scopeOnly, /Omfattning: Två sidor/);
  assert.doesNotMatch(scopeOnly, /inte kunde läsas|Delbar|Uppskattning/);
});

test("Planner references keep their strict validation", () => {
  assert.equal(validatePlannerSummaryUrl(plannerUrl), plannerUrl);
  assert.equal(validatePlannerSummaryUrl(shortPlannerUrl), shortPlannerUrl);
  for (const bad of ["not a URL", "javascript:alert(1)", "http://localhost:3000/?step=summary#plan=x", "https://evil.example/?step=summary#plan=x", "https://planner.birdbrain.it/s/too-short-code", "https://planner.birdbrain.it/s/K7f2Qa?next=https://evil.example", "https://user:pw@planner.birdbrain.it/s/K7f2Qa", "http://planner.birdbrain.it/s/K7f2Qa"]) {
    assert.equal(validatePlannerSummaryUrl(bad), null, bad);
  }
  const message = build({ planner: "https://evil.example/?step=summary#plan=x", scope: "En sida" });
  assert.doesNotMatch(message, /evil/);
});

test("historical and current Planner formats are both accepted and treated alike", () => {
  const historical = { planner: shortPlannerUrl, lang: "sv", type: "Företagswebbplats", scope: "Upp till 5 sidor", estimate: "16 900 kr (exkl. moms)", paket: "webbpaket" };
  const current = { planner: shortPlannerUrl, lang: "sv", type: "Företagswebbplats", scope: "Två sidor", estimate: "Fast paketpris 11 900 kr + tillval som offereras separat (exkl. moms)", paket: "webbpaket" };
  const custom = { planner: plannerUrl, lang: "sv", type: "Webbutik", scope: "11–20 sidor", estimate: "35 000 kr – 40 000 kr (exkl. moms)" };
  for (const params of [historical, current, custom]) {
    assert.deepEqual(context(params), { kind: "planner" });
    const message = build(params);
    assert.ok(message.includes(`${svEstimate}:\n${params.estimate}`));
    assert.ok(message.includes(params.scope));
  }
  assert.doesNotMatch(build(custom), /Paket som önskas/);
});

test("existing text is never overwritten", () => {
  assert.equal(build({ planner: shortPlannerUrl, type: "Webbutik" }, "My existing message"), "My existing message");
  assert.equal(buildRaw("?paket=webbpaket&paket=webbpaket-plus", "Mitt eget"), "Mitt eget");
});

test("the language hint on a package link keeps its earlier prefill", () => {
  assert.match(build({ paket: "webbpaket", lang: "sv" }), /Valt paket: Webbpaket\n/);
  assert.match(build({ paket: "webbpaket-plus", lang: "en" }), /Selected package: Website Package Plus\n/);
});
