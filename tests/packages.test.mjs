import assert from "node:assert/strict";
import test from "node:test";

import { commercialContract, COMMERCIAL_PACKAGES_VERSION, getWebsitePackage, WEBSITE_PACKAGES } from "../app/lib/packages.ts";
import { calculateValue, EXAMPLE_ASSUMPTIONS } from "../app/lib/value-model.ts";

test("website package IDs resolve only known package selections", () => {
  assert.equal(WEBSITE_PACKAGES.length, 2);
  assert.equal(getWebsitePackage("anything-else"), undefined);
  assert.equal(getWebsitePackage(null), undefined);
});

test("package prices, scope and revision rounds match the approved structure", () => {
  const base = getWebsitePackage("webbpaket");
  const plus = getWebsitePackage("webbpaket-plus");
  assert.equal(base?.priceExVatValue, 11_900);
  assert.equal(base?.priceExVat, "11 900 kr");
  assert.equal(base?.priceIncVat, "14 875 kr");
  assert.equal(base?.pages.sv, "1–2 sidor");
  assert.equal(base?.revisionRounds, 1);
  assert.equal(plus?.priceExVatValue, 21_900);
  assert.equal(plus?.priceExVat, "21 900 kr");
  assert.equal(plus?.priceIncVat, "27 375 kr");
  assert.equal(plus?.pages.sv, "Upp till 10 sidor");
  assert.equal(plus?.revisionRounds, 2);
  assert.equal(base?.contactHref, "/kontakt?paket=webbpaket");
  assert.equal(plus?.contactHref, "/kontakt?paket=webbpaket-plus");
});

test("the value model separates revenue from what is left after costs", () => {
  const example = calculateValue(EXAMPLE_ASSUMPTIONS);
  assert.equal(example.enquiries, 12);
  assert.equal(example.customers, 3);
  assert.equal(example.revenue, 24_000);
  assert.equal(example.contribution, 9_600);
  assert.equal(example.customersToCover, 4);
  assert.ok(Math.abs(example.monthsToCover - 11_900 / 9_600) < 1e-9);

  const half = calculateValue({ ...EXAMPLE_ASSUMPTIONS, websiteShare: 50 });
  assert.equal(half.websiteCustomers, 1.5);
  assert.equal(half.revenue, 12_000);
});

test("the value model handles impossible or hostile input without a false result", () => {
  const noMargin = calculateValue({ ...EXAMPLE_ASSUMPTIONS, contributionMargin: 0 });
  assert.equal(noMargin.customersToCover, null);
  assert.equal(noMargin.monthsToCover, null);
  const noVisitors = calculateValue({ ...EXAMPLE_ASSUMPTIONS, visitorsPerMonth: 0 });
  assert.equal(noVisitors.monthsToCover, null);
  assert.equal(noVisitors.customersToCover, 4);
  const hostile = calculateValue({ ...EXAMPLE_ASSUMPTIONS, enquiryRate: 500, closeRate: -20, visitorsPerMonth: Number.NaN });
  assert.equal(hostile.enquiries, 0);
  assert.equal(hostile.customers, 0);
  const capped = calculateValue({ ...EXAMPLE_ASSUMPTIONS, enquiryRate: 500 });
  assert.equal(capped.enquiries, 400);
});

test("the commercial contract shared with the planner is stable", () => {
  assert.equal(COMMERCIAL_PACKAGES_VERSION, "2026-12-15");
  assert.deepEqual(commercialContract(), [
    { id: "webbpaket", priceExVat: 11_900, maxPages: 2, revisionRounds: 1, editableContent: "by-agreement", enquiryTracking: "form", motion: "standard" },
    { id: "webbpaket-plus", priceExVat: 21_900, maxPages: 10, revisionRounds: 2, editableContent: "selected-areas", enquiryTracking: "per-page", motion: "enhanced" },
  ]);
});
