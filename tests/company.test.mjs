import assert from "node:assert/strict";
import test from "node:test";

import { BRAND, LEGAL_ENTITY, MANDATORY_DISCLOSURES, missingMandatoryDisclosures, organizationStructuredData } from "../app/lib/company.ts";

test("the brand stays separate from the registered company", () => {
  assert.equal(BRAND.name, "Birdbrain IT");
  for (const field of Object.values(LEGAL_ENTITY)) {
    assert.notEqual(field.value, "Birdbrain IT AB", "the brand must not be presented as a registered company name");
  }
});

test("a confirmed value always records when it was confirmed", () => {
  for (const [id, field] of Object.entries(LEGAL_ENTITY)) {
    assert.equal(Boolean(field.value), Boolean(field.confirmedOn), id);
  }
});

test("missing mandatory disclosures are listed until they are confirmed", () => {
  const empty = Object.fromEntries(Object.entries(LEGAL_ENTITY).map(([id, field]) => [id, { ...field, value: null }]));
  assert.deepEqual(missingMandatoryDisclosures(empty), [...MANDATORY_DISCLOSURES]);
  const filled = Object.fromEntries(Object.entries(LEGAL_ENTITY).map(([id, field]) => [id, { ...field, value: "x" }]));
  assert.deepEqual(missingMandatoryDisclosures(filled), []);
});

test("structured data uses the brand and adds only confirmed registered details", () => {
  const data = organizationStructuredData();
  assert.equal(data.name, BRAND.name);
  assert.equal(data.email, BRAND.email);
  for (const [key, id] of [["legalName", "legalName"], ["taxID", "organisationNumber"], ["vatID", "vatNumber"]]) {
    assert.equal(data[key], LEGAL_ENTITY[id].value ?? undefined, key);
  }
  assert.ok(!JSON.stringify(data).includes("Utveckling:") && !JSON.stringify(data).includes("Development:"));
});
