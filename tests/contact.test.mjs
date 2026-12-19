import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { readFile } from "node:fs/promises";

const originalFetch = globalThis.fetch;
const originalEnvironment = {
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  CONTACT_TO: process.env.CONTACT_TO,
  CONTACT_FROM: process.env.CONTACT_FROM,
};

process.env.RESEND_API_KEY = "re_test_key";
process.env.CONTACT_TO = "recipient@example.com";
process.env.CONTACT_FROM = "Birdbrain IT <sender@birdbrain.it>";

const providerRequests = [];
let providerResponse = { status: 200, body: { id: "mock-email-id" } };

globalThis.fetch = async (input, init) => {
  if (String(input) !== "https://api.resend.com/emails") {
    return originalFetch(input, init);
  }

  providerRequests.push(JSON.parse(String(init?.body ?? "{}")));
  return Response.json(providerResponse.body, { status: providerResponse.status });
};

// Evaluation branch: these tests cover the commercial contact route. They run unchanged whenever
// the release profile sends enquiries, and are skipped in the evaluation profile, whose own
// expectations for the same requests are in tests/evaluation-profile.test.mjs.
const { CAPABILITIES } = await import("../app/lib/release-profile.ts");
const commercialRoute = CAPABILITIES.contactSubmissions ? {} : { skip: "evaluation profile: commercial contact route disabled (see evaluation-profile.test.mjs)" };

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("contact-test", `${process.pid}-${Date.now()}`);
const { default: worker } = await import(workerUrl.href);

function restoreEnvironmentVariable(name, value) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

after(() => {
  globalThis.fetch = originalFetch;
  restoreEnvironmentVariable("RESEND_API_KEY", originalEnvironment.RESEND_API_KEY);
  restoreEnvironmentVariable("CONTACT_TO", originalEnvironment.CONTACT_TO);
  restoreEnvironmentVariable("CONTACT_FROM", originalEnvironment.CONTACT_FROM);
});

beforeEach(() => {
  process.env.RESEND_API_KEY = "re_test_key";
  process.env.CONTACT_TO = "recipient@example.com";
  process.env.CONTACT_FROM = "Birdbrain IT <sender@birdbrain.it>";
  providerRequests.length = 0;
  providerResponse = { status: 200, body: { id: "mock-email-id" } };
});

function postContact(body, raw = false, headers = {}) {
  return worker.fetch(
    new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: raw ? body : JSON.stringify(body),
    }),
    {
      ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
    },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

const validContact = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  message: "Jag vill diskutera en ny webbplats.",
  website: "",
};

test("normal and known package contacts reach Resend with the expected context", commercialRoute, async () => {
  const cases = [
    [undefined, "Ny Birdbrain IT-förfrågan", null],
    ["webbpaket", "Ny Webbpaket-förfrågan", "Gäller: Webbpaket"],
    ["webbpaket-plus", "Ny Webbpaket Plus-förfrågan", "Gäller: Webbpaket Plus"],
  ];

  for (const [packageId, subjectText, messageText] of cases) {
    const response = await postContact({ ...validContact, packageId });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).success, true);

    const sentEmail = providerRequests.at(-1);
    assert.match(sentEmail.subject, new RegExp(subjectText));
    if (messageText) assert.match(sentEmail.text, new RegExp(messageText));
    else assert.doesNotMatch(sentEmail.text, /Gäller:/);
  }
});

test("unknown packages are ignored instead of breaking contact delivery", commercialRoute, async () => {
  const response = await postContact({ ...validContact, packageId: "unknown" });
  assert.equal(response.status, 200);
  assert.match(providerRequests[0].subject, /Ny Birdbrain IT-förfrågan/);
  assert.doesNotMatch(providerRequests[0].text, /Gäller:/);
});

test("malformed JSON is rejected before contacting the provider", commercialRoute, async () => {
  const originalWarn = console.warn;
  console.warn = () => {};

  try {
    const response = await postContact("{", true);
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: "Invalid form data." });
    assert.equal(providerRequests.length, 0);
  } finally {
    console.warn = originalWarn;
  }
});

test("requests the form never makes are refused before contacting the provider", commercialRoute, async () => {
  const originalWarn = console.warn;
  console.warn = () => {};

  try {
    const plainText = await postContact(validContact, false, { "content-type": "text/plain" });
    assert.equal(plainText.status, 415);

    const tooLong = await postContact(validContact, false, { "content-length": "900000" });
    assert.equal(tooLong.status, 413);

    for (const body of ["null", '"text"']) {
      assert.equal((await postContact(body, true)).status, 400, body);
    }
    assert.equal(providerRequests.length, 0);
  } finally {
    console.warn = originalWarn;
  }
});

test("missing required configuration returns a safe 500 without calling Resend", commercialRoute, async () => {
  delete process.env.RESEND_API_KEY;
  delete process.env.CONTACT_TO;
  const logged = [];
  const originalError = console.error;
  console.error = (...values) => logged.push(values);

  try {
    const response = await postContact(validContact);
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), {
      error: "Contact form is not configured.",
    });
    assert.equal(providerRequests.length, 0);
    assert.deepEqual(logged[0][1], {
      variables: ["RESEND_API_KEY:missing", "CONTACT_TO:missing"],
    });
  } finally {
    console.error = originalError;
  }
});

test("provider failures return a safe failed request", commercialRoute, async () => {
  providerResponse = {
    status: 422,
    body: {
      name: "validation_error",
      message: "Sender domain is not verified.",
      statusCode: 422,
    },
  };
  const originalError = console.error;
  console.error = () => {};

  try {
    const response = await postContact(validContact);
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), {
      error: "The email could not be sent.",
    });
  } finally {
    console.error = originalError;
  }
});

test("contact feedback has separate accessible success and error treatments", async () => {
  const component = await readFile(
    new URL("../app/components/site-shell.tsx", import.meta.url),
    "utf8",
  );
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(
    component,
    /className="form-note form-note-success" role="status"/,
  );
  assert.match(
    component,
    /className="form-note form-note-error" role="alert"/,
  );
  assert.match(css, /\.form-note\.form-note-error\s*{\s*color:\s*#ff8fa3;/);
  assert.match(
    css,
    /\.contact-form \.form-note\.form-note-success\s*{\s*color:\s*#167858;/,
  );
  assert.match(
    css,
    /\.contact-form \.form-note\.form-note-error\s*{\s*color:\s*#b42343;/,
  );
});

test("contact message textarea auto-resizes and preserves prefill/reset behavior", async () => {
  const component = await readFile(
    new URL("../app/components/site-shell.tsx", import.meta.url),
    "utf8",
  );
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(
    component,
    /function autoResizeTextarea[\s\S]*?height = "auto";[\s\S]*?scrollHeight/,
  );
  assert.match(
    component,
    /onInput=\{\(event\) => autoResizeTextarea\(event\.currentTarget\)\}/,
  );
  assert.match(
    component,
    /type: "navigate",\s*search,\s*packages: WEBSITE_PACKAGES[\s\S]*?if \(textarea\.value !== contact\.draft\) textarea\.value = contact\.draft;[\s\S]*?autoResizeTextarea\(textarea\)/,
  );
  assert.match(
    component,
    /dispatch\(\{ type: "submit-succeeded", id \}\);/,
  );
  // The fields are cleared by the reducer, never by resetting the form element.
  assert.doesNotMatch(component, /form\.reset\(\)/);
  assert.match(
    css,
    /\.contact-form textarea\s*{[\s\S]*?overflow-y:\s*hidden;[\s\S]*?resize:\s*none;/,
  );
});

// Hardening: configuration, sender, logging ---------------------------------

const secretKey = "re_SECRET_must_not_be_logged";
const visitor = {
  name: "Private Visitor",
  email: "private.visitor@example.org",
  message: "Personal enquiry text that must stay out of logs.",
  website: "",
};

async function captureLogs(run) {
  const logged = [];
  const saved = { error: console.error, warn: console.warn, log: console.log, info: console.info };
  for (const level of Object.keys(saved)) console[level] = (...values) => logged.push([level, ...values]);
  try {
    await run();
  } finally {
    Object.assign(console, saved);
  }
  return { logged, text: JSON.stringify(logged) };
}

function assertNoPrivateData(text) {
  for (const value of [secretKey, visitor.name, visitor.email, visitor.message, "recipient@example.com", "sender@birdbrain.it"]) {
    assert.ok(!text.includes(value), `log must not contain ${value}`);
  }
}

test("the sender, recipient and Reply-To come from configuration and the visitor", commercialRoute, async () => {
  const response = await postContact({ ...visitor, email: "  Private.Visitor@Example.org " });
  assert.equal(response.status, 200);
  const sent = providerRequests[0];
  assert.equal(sent.from, "Birdbrain IT <sender@birdbrain.it>");
  assert.deepEqual(sent.to, ["recipient@example.com"]);
  assert.equal(sent.reply_to, "private.visitor@example.org");
  assert.match(sent.text, /Meddelande:\nPersonal enquiry text/);
  assert.match(sent.html, /<!DOCTYPE html>/);
  assert.ok(sent.html.includes("Personal enquiry text that must stay out of logs."));
});

test("production refuses to run without CONTACT_FROM instead of using the test sender", commercialRoute, async () => {
  delete process.env.CONTACT_FROM;
  const { logged, text } = await captureLogs(async () => {
    const response = await postContact(visitor);
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { error: "Contact form is not configured." });
  });
  assert.equal(providerRequests.length, 0);
  assert.deepEqual(logged[0][2], { variables: ["CONTACT_FROM:missing"] });
  assertNoPrivateData(text);
});

test("production refuses Resend's test sender and malformed addresses", commercialRoute, async () => {
  const cases = [
    [{ CONTACT_FROM: "Birdbrain IT <onboarding@resend.dev>" }, "CONTACT_FROM:test-sender"],
    [{ CONTACT_FROM: "not an address" }, "CONTACT_FROM:invalid"],
    [{ CONTACT_TO: "hello@birdbrain.it, other@example.com" }, "CONTACT_TO:invalid"],
    [{ CONTACT_TO: "   " }, "CONTACT_TO:missing"],
    [{ RESEND_API_KEY: "re_ key" }, "RESEND_API_KEY:invalid"],
  ];
  for (const [overrides, expected] of cases) {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.CONTACT_TO = "recipient@example.com";
    process.env.CONTACT_FROM = "Birdbrain IT <sender@birdbrain.it>";
    Object.assign(process.env, overrides);
    const { logged, text } = await captureLogs(async () => {
      const response = await postContact(visitor);
      assert.equal(response.status, 500, expected);
    });
    assert.deepEqual(logged[0][2], { variables: [expected] });
    assert.ok(!text.includes("re_ key"));
  }
  assert.equal(providerRequests.length, 0);
});

test("provider failures log only Resend's error code and status", commercialRoute, async () => {
  process.env.RESEND_API_KEY = secretKey;
  providerResponse = {
    status: 403,
    body: {
      name: "validation_error",
      message: `You can only send testing emails to your own email address (owner@example.net). Key ${secretKey}`,
      statusCode: 403,
    },
  };
  const { logged, text } = await captureLogs(async () => {
    const response = await postContact(visitor);
    assert.equal(response.status, 502);
  });
  assert.equal(logged.length, 1);
  assert.equal(logged[0][1], "[contact] provider rejected email");
  assert.deepEqual(logged[0][2], { providerError: "validation_error", providerStatus: 403 });
  assert.ok(!text.includes("owner@example.net"));
  assert.ok(!text.includes("testing emails"));
  assertNoPrivateData(text);
});

test("unexpected failures log only the error type", commercialRoute, async () => {
  process.env.RESEND_API_KEY = secretKey;
  const savedFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new TypeError(`network down for ${visitor.email} using ${secretKey}`);
  };
  try {
    const { logged, text } = await captureLogs(async () => {
      const response = await postContact(visitor);
      assert.ok([500, 502].includes(response.status));
      const body = await response.json();
      assert.ok(!JSON.stringify(body).includes(visitor.email));
    });
    assert.ok(logged.length >= 1);
    assertNoPrivateData(text);
    assert.ok(!text.includes("network down"));
  } finally {
    globalThis.fetch = savedFetch;
  }
});

test("malformed and empty JSON bodies are refused without logging their content", commercialRoute, async () => {
  const { text } = await captureLogs(async () => {
    assert.equal((await postContact(`{"message":"${visitor.message}"`, true)).status, 400);
    assert.equal((await postContact("null", true)).status, 400);
  });
  assert.equal(providerRequests.length, 0);
  assertNoPrivateData(text);
});

test("the honeypot still accepts silently without sending", async () => {
  const response = await postContact({ ...visitor, website: "https://spam.example" });
  assert.equal(response.status, 200);
  assert.equal(providerRequests.length, 0);
});

test("the error state offers a mail link and a local copy without putting the enquiry in a URL", async () => {
  const component = await readFile(
    new URL("../app/components/site-shell.tsx", import.meta.url),
    "utf8",
  );
  const form = component.slice(component.indexOf("const CONTACT_EMAIL"), component.indexOf("export function", component.indexOf("export function ContactForm") + 10));

  assert.match(form, /className="form-note form-note-error" role="alert"/);
  assert.match(form, /<a href=\{`mailto:\$\{CONTACT_EMAIL\}`\}>/);
  assert.match(form, /className="contact-fallback-copy" type="button" onClick=\{handleCopy\}/);
  assert.match(form, /className="contact-fallback-status" role="status"/);
  assert.match(form, /navigator\.clipboard\.writeText/);
  // Nothing typed is put in a link, stored or logged.
  assert.doesNotMatch(form, /mailto:[^"`]*\?(body|subject)=/);
  assert.doesNotMatch(form, /encodeURIComponent/);
  assert.doesNotMatch(form, /localStorage|sessionStorage|indexedDB/);
  assert.doesNotMatch(form, /console\.(log|error|warn)\([^)]*(data|message|form|text)\b/);
  // The draft only ends after a successful send.
  assert.match(form, /if \(!response\.ok\)[\s\S]*?throw[\s\S]*?dispatch\(\{ type: "submit-succeeded", id \}\);[\s\S]*?catch[\s\S]*?dispatch\(\{ type: "submit-failed", id \}\)/);
});

test("an endless streamed body is cut off at the limit instead of being read to the end", commercialRoute, async () => {
  const before = providerRequests.length;
  let pulled = 0;
  let cancelled = false;
  const chunk = new TextEncoder().encode("x".repeat(4096));
  const endless = new ReadableStream({
    pull(controller) { pulled += chunk.byteLength; controller.enqueue(chunk); },
    cancel() { cancelled = true; },
  });
  const response = await worker.fetch(
    new Request("http://localhost/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: endless, duplex: "half" }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
  assert.equal(response.status, 413);
  assert.ok(cancelled, "the stream is cancelled");
  // The runtime reads a few chunks ahead of the handler; what matters is that
  // reading stops near the 32 KB limit instead of continuing for ever.
  assert.ok(pulled < 64_000, `read ${pulled} bytes`);
  assert.equal(providerRequests.length, before);
});

test("a body over the limit is refused even without a Content-Length header", commercialRoute, async () => {
  const before = providerRequests.length;
  const body = JSON.stringify({ ...validContact, message: "x".repeat(40_000) });
  const stream = new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode(body)); controller.close(); } });
  const response = await worker.fetch(
    new Request("http://localhost/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: stream, duplex: "half" }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
  assert.equal(response.status, 413);
  assert.equal(providerRequests.length, before);
});

test("addresses that could hold more than one recipient or a display name are refused", commercialRoute, async () => {
  const before = providerRequests.length;
  for (const email of ["a,b@example.com", "Name <a@example.com>", "a@example.com;b@example.com", 'a"b@example.com', "a@exa(mple).com", "a b@example.com", "a@b@example.com"]) {
    const response = await postContact({ ...validContact, email });
    assert.equal(response.status, 400, email);
  }
  assert.equal(providerRequests.length, before);
});

test("control characters and line separators never reach the subject line", commercialRoute, async () => {
  const response = await postContact({ ...validContact, name: "Anna\u2028Bcc: x@y.z\u0007 Svensson" });
  assert.equal(response.status, 200);
  const sent = providerRequests.at(-1);
  assert.doesNotMatch(sent.subject, /[\u0000-\u001f\u2028\u2029]/);
  assert.doesNotMatch(sent.text.split("\n")[0], /[\u2028\u2029\u0007]/);
});

test("GET reports availability without details and without calling Resend", async () => {
  const before = providerRequests.length;
  const get = () => worker.fetch(
    new Request("http://localhost/api/contact", { method: "GET" }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
  const ready = await get();
  assert.equal(ready.status, 200);
  assert.deepEqual(await ready.json(), { ok: true });
  assert.match(ready.headers.get("cache-control"), /no-store/);
  assert.equal(ready.headers.get("cdn-cache-control"), "no-store");
  assert.equal(ready.headers.get("vercel-cdn-cache-control"), "no-store");

  const saved = process.env.CONTACT_TO;
  delete process.env.CONTACT_TO;
  try {
    const broken = await get();
    assert.equal(broken.status, 503);
    const text = await broken.text();
    assert.equal(text, JSON.stringify({ ok: false }));
    assert.doesNotMatch(text, /CONTACT_TO|RESEND|missing/i);
  } finally {
    process.env.CONTACT_TO = saved;
  }
  assert.equal(providerRequests.length, before);
});
