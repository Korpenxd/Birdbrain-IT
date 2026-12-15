import assert from "node:assert/strict";
import test from "node:test";

import {
  isConfirmationDate,
  isSwedishOrganisationNumber,
  LEGAL_ENTITY,
  legalReleaseBlockers,
  PRIVACY_POLICY_EFFECTIVE,
  RELEASE_CONFIRMATIONS,
} from "../app/lib/company.ts";

// Synthetic values with a valid check digit. Not a real company.
const today = new Date("2027-03-01T12:00:00Z");
const done = "2027-02-15";
const valid = {
  legalName: "Exempelbolaget i Väst AB",
  organisationNumber: "556999-0004",
  vatNumber: "SE556999000401",
  registeredMunicipality: "Alingsås",
  businessAddress: "Box 1, 441 00 Alingsås",
};

function config(overrides = {}, { policy = "2027-03-01", confirmed = done } = {}) {
  const entity = Object.fromEntries(Object.entries(LEGAL_ENTITY).map(([id, field]) => {
    const value = id in overrides ? overrides[id] : valid[id];
    const confirmedOn = overrides[`${id}ConfirmedOn`] !== undefined ? overrides[`${id}ConfirmedOn`] : value ? done : null;
    return [id, { ...field, value, confirmedOn }];
  }));
  const confirmations = Object.fromEntries(Object.entries(RELEASE_CONFIRMATIONS).map(([id, item]) => [id, { ...item, confirmedOn: typeof confirmed === "function" ? confirmed(id) : confirmed }]));
  return { entity, policyEffective: { ...PRIVACY_POLICY_EFFECTIVE, value: policy, confirmedOn: policy }, confirmations, today };
}

test("the shipped configuration has the twelve unresolved prerequisites", () => {
  const blockers = legalReleaseBlockers();
  assert.equal(blockers.length, 12, blockers.join("\n"));
  for (const id of Object.keys(RELEASE_CONFIRMATIONS)) assert.equal(RELEASE_CONFIRMATIONS[id].confirmedOn, null, id);
  for (const field of Object.values(LEGAL_ENTITY)) assert.equal(field.value, null);
  assert.equal(PRIVACY_POLICY_EFFECTIVE.value, null);
});

test("a complete, well-formed configuration passes", () => {
  assert.deepEqual(legalReleaseBlockers(config()), []);
});

test("missing items are reported one by one", () => {
  assert.deepEqual(legalReleaseBlockers(config({ businessAddress: null })), ["Postal address is not confirmed"]);
  assert.deepEqual(legalReleaseBlockers(config({}, { policy: null })), ["Privacy policy effective date is not set"]);
  const oneOpen = legalReleaseBlockers(config({}, { confirmed: (id) => id === "vercelPlan" ? null : done }));
  assert.equal(oneOpen.length, 1);
  assert.match(oneOpen[0], /Vercel plan/);
});

test("an incomplete configuration lists everything still open", () => {
  const blockers = legalReleaseBlockers(config({ vatNumber: null, registeredMunicipality: null }, { confirmed: null }));
  assert.equal(blockers.length, 2 + Object.keys(RELEASE_CONFIRMATIONS).length);
});

test("malformed company details are rejected", () => {
  const problem = (overrides) => legalReleaseBlockers(config(overrides));
  assert.match(problem({ legalName: "Birdbrain IT" })[0], /brand, not a registered company name/);
  assert.match(problem({ legalName: "Exempelbolaget i Väst" })[0], /must contain "AB" or "aktiebolag"/);
  assert.match(problem({ legalName: "Utveckling: Registrerat företagsnamn (AB)" })[0], /placeholder/);
  assert.match(problem({ legalName: " Exempelbolaget AB" })[0], /spaces/);
  assert.match(problem({ legalName: "   " })[0], /not confirmed/);
  assert.match(problem({ organisationNumber: "5569990004", vatNumber: "SE556999000401" })[0], /NNNNNN-NNNN/);
  assert.match(problem({ organisationNumber: "556999-0005" })[0], /check digit/);
  assert.match(problem({ vatNumber: "SE5569990004" })[0], /SE followed by 12 digits/);
  assert.match(problem({ vatNumber: "SE556999000501" })[0], /does not match the organisation number/);
  assert.match(problem({ businessAddress: "TBD" })[0], /placeholder/);
});

test("confirmation dates must be real, past dates", () => {
  assert.equal(isConfirmationDate("2027-02-30", today), false);
  assert.equal(isConfirmationDate("15/02/2027", today), false);
  assert.equal(isConfirmationDate("2027-03-02", today), false);
  assert.equal(isConfirmationDate("2027-03-01", today), true);
  assert.match(legalReleaseBlockers(config({ legalNameConfirmedOn: null }))[0], /no valid confirmation date/);
  assert.match(legalReleaseBlockers(config({ legalNameConfirmedOn: "yesterday" }))[0], /no valid confirmation date/);
  assert.match(legalReleaseBlockers(config({}, { confirmed: (id) => id === "processorAgreements" ? "2028-01-01" : done }))[0], /Invalid confirmation date/);
  assert.match(legalReleaseBlockers(config({}, { policy: "1 March 2027" }))[0], /effective date must be YYYY-MM-DD/);
});

test("organisation number check digit", () => {
  assert.equal(isSwedishOrganisationNumber("556999-0004"), true);
  assert.equal(isSwedishOrganisationNumber("556999-0003"), false);
  assert.equal(isSwedishOrganisationNumber("556999-000"), false);
});
