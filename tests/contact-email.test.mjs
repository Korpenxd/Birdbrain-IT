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

import { buildContactEmail, escapeHtml } from "../app/lib/contact-email.ts";

const enquiry = {
  name: "Ada <b>Lovelace</b>",
  email: "ada@example.com",
  message: "Rad ett\n<script>alert('x')</script> & \"citat\"\nRad tre",
  packageName: "Webbpaket",
  receivedAt: new Date("2026-12-15T09:05:00Z"),
};

test("subject is unchanged from the live form", () => {
  assert.equal(buildContactEmail(enquiry).subject, "Ny Webbpaket-förfrågan från Ada <b>Lovelace</b>");
  assert.equal(
    buildContactEmail({ ...enquiry, packageName: undefined }).subject,
    "Ny Birdbrain IT-förfrågan från Ada <b>Lovelace</b>",
  );
});

test("plain text keeps every detail, the message as written and a reply hint", () => {
  const { text } = buildContactEmail(enquiry);
  assert.match(text, /^Namn: Ada <b>Lovelace<\/b>$/m);
  assert.match(text, /^E-post: ada@example\.com$/m);
  assert.match(text, /^Gäller: Webbpaket$/m);
  assert.match(text, /^Mottaget: 2026-12-15 10:05$/m);
  assert.ok(text.includes(enquiry.message));
  assert.match(text, /Svara på det här mejlet för att svara Ada <b>Lovelace<\/b> direkt \(ada@example\.com\)\./);
  assert.doesNotMatch(buildContactEmail({ ...enquiry, packageName: undefined }).text, /Gäller:/);
});

test("HTML escapes every submitted value and loads nothing remote", () => {
  const { html } = buildContactEmail(enquiry);
  assert.ok(!html.includes("<script>"));
  assert.ok(!html.includes("<b>Lovelace"));
  assert.ok(html.includes("&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt; &amp; &quot;citat&quot;"));
  assert.ok(html.includes("Ada &lt;b&gt;Lovelace&lt;/b&gt;"));
  assert.match(html, /white-space:pre-wrap/);
  assert.doesNotMatch(html, /<img|<link|<script|https?:\/\/|url\(/i);
  assert.match(html, /^<!DOCTYPE html><html lang="sv">/);
  assert.equal(escapeHtml(`&<>"'`), "&amp;&lt;&gt;&quot;&#39;");
});

test("the HTML message keeps line breaks for Outlook, after escaping", async () => {
  const { buildContactEmail, escapeHtmlLines } = await import("../app/lib/contact-email.ts");
  assert.equal(escapeHtmlLines("Rad ett\nRad två\r\n\r\nRad fyra\rslut"), "Rad ett<br>Rad två<br><br>Rad fyra<br>slut");
  assert.equal(escapeHtmlLines("<br>\n<b>x</b>"), "&lt;br&gt;<br>&lt;b&gt;x&lt;/b&gt;");

  const { html, text } = buildContactEmail({
    name: "Ada",
    email: "ada@example.org",
    message: "Hej!\nRad två & <i>tre</i>\n\nMvh",
  });
  assert.ok(html.includes("Hej!<br>Rad två &amp; &lt;i&gt;tre&lt;/i&gt;<br><br>Mvh"));
  assert.ok(!/<i>/.test(html));
  assert.ok(text.includes("Hej!\nRad två & <i>tre</i>\n\nMvh"));
});
