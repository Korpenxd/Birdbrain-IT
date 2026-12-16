import assert from "node:assert/strict";
import test from "node:test";

import { PREFILL_BUDGET } from "../app/lib/contact-fields.ts";
import { buildContactPrefill, contactLinkContext } from "../app/lib/contact-link.ts";
import { WEBSITE_PACKAGES } from "../app/lib/packages.ts";

// The whole contact-link contract, by combination. Refused values carry the
// marker "ZZ", which must never reach the message.

const enc = encodeURIComponent;
const shortSummary = "https://planner.birdbrain.it/s/K7f2Qa";
const longSummary = `https://planner.birdbrain.it/?step=summary#plan=${"a".repeat(7_900)}`;

const PAKET = {
  absent: [],
  empty: ["paket="],
  bare: ["paket"],
  valid: ["paket=webbpaket-plus"],
  invalid: ["paket=ZZBADPKG"],
  repeated: ["paket=webbpaket", "paket=webbpaket-plus"],
  excess: ["paket=webbpaket", "paket=webbpaket-plus", "paket=webbpaket", "paket=ZZBADPKG"],
};
const SCOPE = {
  absent: [],
  empty: ["scope="],
  bare: ["scope"],
  valid: [`scope=${enc("Två sidor")}`],
  invalid: ["scope=ZZBADSCOPE"],
  repeated: [`scope=${enc("En sida")}`, `scope=${enc("6–10 sidor")}`],
  excess: [`scope=${enc("En sida")}`, `scope=${enc("Två sidor")}`, `scope=${enc("3–5 sidor")}`, "scope=ZZBADSCOPE"],
};
const SUMMARY = {
  absent: [],
  empty: ["planner="],
  valid: [`planner=${enc(shortSummary)}`],
  oversized: [`planner=${enc(longSummary)}`],
};
const AUDIT = {
  absent: [],
  empty: ["source="],
  valid: ["source=audit", `site=${enc("https://example.com/")}`, "score=82", "finding=Titel"],
  invalid: ["source=audit", `site=${enc("javascript:ZZBADSITE")}`, "score=82"],
};

function* combinations() {
  for (const [paket, p] of Object.entries(PAKET))
    for (const [scope, s] of Object.entries(SCOPE))
      for (const [summary, l] of Object.entries(SUMMARY))
        for (const [audit, a] of Object.entries(AUDIT))
          yield { paket, scope, summary, audit, query: `?${[...a, ...s, ...l, ...p].join("&")}` };
}

test("every combination of package, Planner and Audit parameter states keeps the contract", () => {
  let count = 0;
  for (const c of combinations()) {
    count += 1;
    const tag = JSON.stringify(c).slice(0, 200);
    const planner = c.scope !== "absent" || c.summary !== "absent";
    const audit = c.audit !== "absent";
    const context = contactLinkContext(c.query, WEBSITE_PACKAGES);
    const result = buildContactPrefill(c.query, WEBSITE_PACKAGES);
    const text = result?.text ?? "";

    // 1. Integration by presence; only a lone valid package link selects anything.
    if (planner || audit) assert.deepEqual(context, { kind: "integration", audit, planner }, tag);
    else if (c.paket === "valid") assert.deepEqual(context, { kind: "website-package", packageId: "webbpaket-plus" }, tag);
    else assert.deepEqual(context, { kind: "none" }, tag);

    // 2. Within budget, leaving at least 1,000 characters for the customer, and never echoing a refused value.
    assert.ok(text.length <= PREFILL_BUDGET && 5_000 - text.length >= 1_000, `${tag} ${text.length}`);
    assert.doesNotMatch(text, /ZZ/, tag);

    // 3. Nothing to say only for an ordinary link with an empty, bare or valid package, or none.
    const silent = !planner && !audit && ["absent", "empty", "bare", "valid"].includes(c.paket);
    assert.equal(result === null, silent, tag);
    if (silent) continue;

    // 4. Package values: a preference in a Planner handoff, otherwise only named; refused and excess disclosed.
    const packageLabel = planner ? "Paket som önskas i planeraren" : "Paket som nämns i länken";
    if (c.paket === "valid") assert.ok(text.includes(`${packageLabel}: Webbpaket Plus`), tag);
    if (c.paket === "repeated" || c.paket === "excess") assert.ok(text.includes(`${packageLabel} (flera värden i länken):\nWebbpaket\nWebbpaket Plus`), tag);
    if (c.paket === "invalid") assert.match(text, /som inte kunde läsas och inte togs med: [^\n]*paket/, tag);
    if (c.paket === "excess") assert.match(text, /bara de tre första lästes: [^\n]*paket/, tag);
    assert.doesNotMatch(text, /Valt paket/, tag);

    // 5. Planner fields.
    if (c.scope === "valid") assert.ok(text.includes("Omfattning: Två sidor"), tag);
    if (c.scope === "repeated") assert.ok(text.includes("Omfattning (flera värden i länken):\nEn sida\n6–10 sidor"), tag);
    if (c.scope === "invalid") assert.match(text, /från planeraren som inte kunde läsas och inte togs med: [^\n]*omfattning/, tag);
    if (c.scope === "excess") {
      assert.ok(text.includes("Omfattning (flera värden i länken):\nEn sida\nTvå sidor\n3–5 sidor"), tag);
      assert.match(text, /bara de tre första lästes: [^\n]*omfattning/, tag);
    }
    if (c.summary === "valid") assert.ok(text.includes(`Delbar sammanfattning:\n${shortSummary}`), tag);
    if (c.summary === "oversized") {
      assert.ok(!text.includes(longSummary.slice(0, 200)), tag);
      assert.match(text, /Utelämnat för att meddelandet inte skulle bli för långt: länk till sammanfattningen\./, tag);
    }

    // 6. Audit details, kept alongside the Planner's, under separate headings.
    if (c.audit === "valid") assert.ok(text.includes("Webbplats:\nhttps://example.com/") && text.includes("• Titel"), tag);
    if (c.audit === "invalid") assert.match(text, /från webbplatsanalysen som inte kunde läsas och inte togs med: webbplats, totalpoäng\./, tag);
    if (c.audit === "empty") assert.match(text, /från webbplatsanalysen som inte kunde läsas och inte togs med: källa, webbplats\./, tag);
    if (audit && planner) {
      const a = text.indexOf("Från webbplatsanalysen:");
      const p = text.indexOf("Från Webbplatsplaneraren:");
      assert.ok(a > 0 && p > a, tag);
    }

    // 7. The summary reports what the text holds.
    assert.equal(result.included.includes("audit"), c.audit === "valid", tag);
    const plannerContent = ["valid", "repeated", "excess"].includes(c.scope) || c.summary === "valid" || (planner && ["valid", "repeated", "excess"].includes(c.paket));
    assert.equal(result.included.includes("planner"), plannerContent, tag);
  }
  assert.equal(count, 7 * 7 * 4 * 4);
});

test("English links keep the same invariants", () => {
  for (const c of combinations()) {
    const query = `${c.query}&lang=en`;
    const text = buildContactPrefill(query, WEBSITE_PACKAGES)?.text ?? "";
    assert.ok(text.length <= PREFILL_BUDGET, query.slice(0, 120));
    const ordinary = c.paket === "valid" && c.scope === "absent" && c.summary === "absent" && c.audit === "absent";
    assert.doesNotMatch(text, ordinary ? /ZZ|Valt paket/ : /ZZ|Valt paket|Selected package/, query.slice(0, 120));
    // Labels and notices are English; allowlisted Swedish values are passed on as sent.
    assert.doesNotMatch(text, /Omfattning|Uppgifter|Paket som|Utelämnat|Fler än|Webbplats:|Övrig/, query.slice(0, 120));
  }
});

test("the worst case of both integrations at every limit stays within budget and says what was left out", () => {
  const fill = (name, value) => Array.from({ length: 4 }, () => `${name}=${enc(value)}`);
  const query = `?${[
    "source=audit", `site=${enc(`https://${"a".repeat(60)}.example/`)}`,
    ...fill("score", "100"), ...["performance", "seo", "accessibility", "technical"].flatMap((name) => fill(name, "100")),
    ...["Ett", "Två", "Tre", "Fyra"].map((word) => `finding=${enc(`${word} ${"f".repeat(150)}`)}`),
    ...fill("type", "Medlems- eller kundportal"), ...fill("scope", "11–20 sidor"), ...fill("direction", "Varmt & redaktionellt"),
    ...fill("paket", "webbpaket-plus"),
    ...["9", "8", "7", "6"].map((digit) => `estimate=${digit.repeat(180)}`),
    ...[1, 2, 3, 4].map((n) => `planner=${enc(`${longSummary}${n}`)}`),
  ].join("&")}`;
  const result = buildContactPrefill(query, WEBSITE_PACKAGES);
  assert.ok(result.text.length <= PREFILL_BUDGET, String(result.text.length));
  assert.equal(result.incomplete, true);
  assert.match(result.text, /Utelämnat för att meddelandet inte skulle bli för långt: länk till sammanfattningen\./);
  assert.match(result.text, /Fler än tre värden skickades, och bara de tre första lästes: totalpoäng, prestanda, SEO, tillgänglighet, teknik, viktiga punkter\./);
  assert.match(result.text, /Fler än tre värden skickades, och bara de tre första lästes: webbplatstyp, omfattning, visuell riktning, paket, uppskattning, länk till sammanfattningen\./);
  // Audit details survive beside the Planner's.
  assert.match(result.text, /Webbplats:\nhttps:\/\/a{60}\.example\//);
  assert.match(result.text, /Paket som önskas i planeraren \(flera värden i länken\): Webbpaket Plus/);
});

test("omission is deterministic: the long summary link goes first and everything else stays", () => {
  const finding = (word) => `finding=${enc(`${word} ${"f".repeat(150)}`)}`;
  const estimates = ["9", "8", "7"].map((digit) => `estimate=${digit.repeat(180)}`);
  const base = ["source=audit", `site=${enc("https://example.com/")}`, finding("Ett"), finding("Två"), finding("Tre"), ...estimates];
  // Only the long summary link needs to go.
  const one = buildContactPrefill(`?${[...base, `planner=${enc(longSummary)}`].join("&")}`, WEBSITE_PACKAGES).text;
  assert.match(one, /• Ett f+/);
  assert.match(one, /9{180}/);
  assert.match(one, /för långt: länk till sammanfattningen\./);
  assert.match(one, /• Tre f+/);
  assert.match(one, /7{180}/);
  assert.equal(buildContactPrefill(`?${[...base, `planner=${enc(longSummary)}`].join("&")}`, WEBSITE_PACKAGES).text, one);
});
