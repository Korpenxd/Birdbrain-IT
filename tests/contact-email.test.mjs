import assert from "node:assert/strict";
import test from "node:test";

import {
  DEVELOPMENT_FALLBACK_FROM,
  errorType,
  providerErrorSummary,
  readContactConfig,
  senderAddress,
} from "../app/lib/contact-email.ts";

const valid = {
  RESEND_API_KEY: "re_test_key",
  CONTACT_TO: "hello@birdbrain.it",
  CONTACT_FROM: "Birdbrain IT <contact@forms.birdbrain.it>",
};

test("the live configuration is accepted unchanged", () => {
  const result = readContactConfig(valid, true);
  assert.deepEqual(result, {
    ok: true,
    config: { apiKey: "re_test_key", to: "hello@birdbrain.it", from: "Birdbrain IT <contact@forms.birdbrain.it>" },
  });
});

test("every missing variable is named, in production", () => {
  const result = readContactConfig({}, true);
  assert.equal(result.ok, false);
  assert.deepEqual(result.problems, [
    { name: "RESEND_API_KEY", reason: "missing" },
    { name: "CONTACT_TO", reason: "missing" },
    { name: "CONTACT_FROM", reason: "missing" },
  ]);
});

test("the Resend test sender is only a development fallback", () => {
  const development = readContactConfig({ ...valid, CONTACT_FROM: undefined }, false);
  assert.equal(development.ok, true);
  assert.equal(development.config.from, DEVELOPMENT_FALLBACK_FROM);

  for (const from of [undefined, "", "  ", DEVELOPMENT_FALLBACK_FROM, "x@resend.dev", "Name <X@RESEND.DEV>"]) {
    const production = readContactConfig({ ...valid, CONTACT_FROM: from }, true);
    assert.equal(production.ok, false, String(from));
    assert.equal(production.problems[0].name, "CONTACT_FROM");
  }
});

test("problems carry names and reasons, never values", () => {
  const result = readContactConfig(
    { RESEND_API_KEY: "re_secret value", CONTACT_TO: "a@b", CONTACT_FROM: "Name <bad>" },
    true,
  );
  assert.equal(result.ok, false);
  assert.ok(!JSON.stringify(result).includes("secret"));
  assert.ok(!JSON.stringify(result).includes("a@b"));
  assert.deepEqual(result.problems.map((problem) => `${problem.name}:${problem.reason}`), [
    "RESEND_API_KEY:invalid",
    "CONTACT_TO:invalid",
    "CONTACT_FROM:invalid",
  ]);
});

test("sender addresses are parsed strictly", () => {
  assert.equal(senderAddress("Birdbrain IT <contact@forms.birdbrain.it>"), "contact@forms.birdbrain.it");
  assert.equal(senderAddress("contact@forms.birdbrain.it"), "contact@forms.birdbrain.it");
  for (const value of ["Birdbrain IT", "<>", "a <b@c.d> e", "Name\n<x@y.se>", "x@y.se, z@y.se"]) {
    assert.equal(senderAddress(value), null, value);
  }
});

test("logged error details are reduced to safe codes", () => {
  assert.deepEqual(providerErrorSummary({ name: "validation_error", statusCode: 403, message: "owner@x.se" }), {
    providerError: "validation_error",
    providerStatus: 403,
  });
  assert.deepEqual(providerErrorSummary({ name: "Contains owner@x.se", statusCode: "403" }), {
    providerError: "unknown",
    providerStatus: null,
  });
  assert.equal(errorType(new TypeError("secret text")), "TypeError");
  const odd = new Error("x");
  odd.name = "name with private@data.se";
  assert.equal(errorType(odd), "unknown");
  assert.equal(errorType("a string"), "string");
});
