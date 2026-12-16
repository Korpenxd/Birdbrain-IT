import assert from "node:assert/strict";
import test from "node:test";

import { WEBSITE_PACKAGES } from "../app/lib/packages.ts";
import { calculateValue, EXAMPLE_ASSUMPTIONS, paybackOutcome } from "../app/lib/value-model.ts";

// The calculator on /paket starts from the example with half the customers attributed to the website.
const calculator = { ...EXAMPLE_ASSUMPTIONS, websiteShare: 50 };

test("ordinary assumptions: threshold and projected payback agree with the arithmetic", () => {
  const result = calculateValue(calculator);
  assert.equal(result.enquiries, 12);
  assert.equal(result.customers, 3);
  assert.equal(result.websiteCustomers, 1.5);
  assert.equal(result.revenue, 12_000);
  assert.equal(result.contribution, 4_800);
  assert.equal(result.contributionPerCustomer, 3_200);
  assert.equal(result.customersToCover, 4);
  assert.ok(Math.abs(result.monthsToCover - 11_900 / 4_800) < 1e-9);
  assert.equal(paybackOutcome(result), "projected");
});

test("zero customers attributed to the website: a threshold exists but nothing is recovered", () => {
  const result = calculateValue({ ...calculator, websiteShare: 0 });
  assert.equal(result.websiteCustomers, 0);
  assert.equal(result.contribution, 0);
  assert.equal(result.customersToCover, 4, "the theoretical threshold does not depend on volume");
  assert.equal(result.monthsToCover, null);
  assert.equal(paybackOutcome(result), "no-contribution");
});

test("zero visitors, enquiries or closed deals are not recovered either", () => {
  for (const key of ["visitorsPerMonth", "enquiryRate", "closeRate"]) {
    const result = calculateValue({ ...calculator, [key]: 0 });
    assert.equal(result.monthsToCover, null, key);
    assert.equal(paybackOutcome(result), "no-contribution", key);
  }
});

test("zero margin or customer value means no number of customers covers the cost", () => {
  for (const key of ["contributionMargin", "valuePerCustomer"]) {
    const result = calculateValue({ ...calculator, [key]: 0 });
    assert.equal(result.customersToCover, null, key);
    assert.equal(result.monthsToCover, null, key);
    assert.equal(paybackOutcome(result), "no-margin", key);
  }
});

test("negative and non-numeric inputs are treated as zero, never as negative contribution", () => {
  const negative = calculateValue({ ...calculator, websiteShare: -50 });
  assert.equal(negative.contribution, 0);
  assert.equal(paybackOutcome(negative), "no-contribution");
  const negativeMargin = calculateValue({ ...calculator, contributionMargin: -10 });
  assert.equal(negativeMargin.contribution, 0);
  assert.equal(paybackOutcome(negativeMargin), "no-margin");
  const nan = calculateValue({ ...calculator, visitorsPerMonth: Number.NaN });
  assert.equal(nan.contribution, 0);
  for (const value of Object.values(calculateValue({ ...calculator, visitorsPerMonth: -1, valuePerCustomer: -1 }))) {
    assert.ok(value === null || value >= 0);
  }
});

test("boundaries: percentages are capped at 100 and the threshold rounds up", () => {
  const capped = calculateValue({ ...calculator, enquiryRate: 150, closeRate: 100, websiteShare: 100 });
  assert.equal(capped.enquiries, 400);
  // Exactly divisible: 11 900 / (11 900 × 100 %) = 1 customer.
  const exact = calculateValue({ ...calculator, valuePerCustomer: 11_900, contributionMargin: 100 });
  assert.equal(exact.customersToCover, 1);
  // Just short of exact needs one more.
  const short = calculateValue({ ...calculator, valuePerCustomer: 11_899, contributionMargin: 100 });
  assert.equal(short.customersToCover, 2);
  // A tiny contribution is still a (long) projected payback, not "never".
  const tiny = calculateValue({ ...calculator, visitorsPerMonth: 1, enquiryRate: 1, closeRate: 1, websiteShare: 1 });
  assert.equal(paybackOutcome(tiny), "projected");
  assert.ok(tiny.monthsToCover > 1_000);
});

test("changing package changes only the investment-dependent results", () => {
  const [basic, plus] = WEBSITE_PACKAGES.map((item) => calculateValue({ ...calculator, investment: item.priceExVatValue }));
  assert.equal(basic.contribution, plus.contribution);
  assert.equal(basic.customersToCover, 4);
  assert.equal(plus.customersToCover, 7);
  assert.ok(Math.abs(plus.monthsToCover - 21_900 / 4_800) < 1e-9);
});
