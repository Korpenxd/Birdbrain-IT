import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { assertLegalReleaseReady, isProductionRelease, legalReleaseBlockers, OPERATIONAL_DEFAULTS } from "../app/lib/company.ts";

test("only production releases are gated", () => {
  assert.equal(isProductionRelease({ VERCEL_ENV: "production" }), true);
  assert.equal(isProductionRelease({ LEGAL_RELEASE: "production" }), true);
  assert.equal(isProductionRelease({ VERCEL_ENV: "preview" }), false);
  assert.equal(isProductionRelease({}), false);
});

test("the gate fails closed on Vercel unless the build is positively a preview", () => {
  // Git deployments and promotions rebuild with production variables.
  assert.equal(isProductionRelease({ VERCEL: "1", VERCEL_ENV: "production" }), true);
  assert.equal(isProductionRelease({ VERCEL_TARGET_ENV: "production" }), true);
  assert.equal(isProductionRelease({ NEXT_PUBLIC_VERCEL_ENV: "production" }), true);
  // `vercel build --prod` for a prebuilt deploy may lack system variables.
  assert.equal(isProductionRelease({ VERCEL: "1" }), true);
  assert.equal(isProductionRelease({ VERCEL: "1", VERCEL_ENV: "" }), true);
  assert.equal(isProductionRelease({ VERCEL: "1", VERCEL_ENV: "staging" }), true);
  // A preview cannot be marked production in any other way and still pass.
  assert.equal(isProductionRelease({ VERCEL: "1", VERCEL_ENV: "preview", VERCEL_TARGET_ENV: "production" }), true);
  assert.equal(isProductionRelease({ VERCEL: "1", VERCEL_ENV: "preview" }), false);
  assert.equal(isProductionRelease({ VERCEL: "1", VERCEL_ENV: "development" }), false);
});

test("the Vercel plan stays an unresolved release prerequisite", () => {
  assert.ok(legalReleaseBlockers().some((item) => item.includes("Vercel plan permits commercial use")));
});

test("an incomplete legal configuration blocks a production release but not previews", () => {
  assert.ok(legalReleaseBlockers().length > 0, "the shipped configuration is still incomplete");
  assert.throws(() => assertLegalReleaseReady({ VERCEL_ENV: "production" }), /Production release blocked/);
  assert.doesNotThrow(() => assertLegalReleaseReady({ VERCEL_ENV: "preview" }));
  assert.doesNotThrow(() => assertLegalReleaseReady({}));
});

test("both build configurations report open legal items (owner decision: warn, not refuse)", async () => {
  for (const file of ["next.config.ts", "vite.config.ts"]) {
    const source = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
    assert.match(source, /reportLegalReleaseGaps\(process\.env\)/, file);
  }
});

test("the proposed operational defaults", () => {
  assert.deepEqual(OPERATIONAL_DEFAULTS, {
    enquiryRetentionMonths: 6,
    outreachRetentionMonths: 6,
    maxOutreachFollowUps: 1,
    plannerShareLinkDays: 90,
    emailTracking: false,
  });
});

test("functions are pinned to Stockholm", async () => {
  const config = JSON.parse(await readFile(new URL("../vercel.json", import.meta.url), "utf8"));
  assert.deepEqual(config.regions, ["arn1"]);
});
