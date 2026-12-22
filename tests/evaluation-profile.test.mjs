// Evaluation branch: the restrictions of the non-commercial portfolio profile, tested on their own.
// The commercial expectations stay in their original files and run whenever the profile is commercial.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, beforeEach, test } from "node:test";

import { assertLegalReleaseReady, authorisedCompanyAttribution, COMPANY_ATTRIBUTION, LEGAL_ENTITY, legalReleaseBlockers, RELEASE_CONFIRMATIONS } from "../app/lib/company.ts";
import { CAPABILITIES, capabilitiesFor, COMMERCIAL_CAPABILITY_KEYS, EVALUATION, RELEASE_PROFILE, requiresCommercialGate } from "../app/lib/release-profile.ts";

// These tests describe the evaluation profile; on the commercial profile they are skipped.
const evaluationOnly = EVALUATION ? {} : { skip: "commercial profile: evaluation-only expectations" };

const originalFetch = globalThis.fetch;
const providerRequests = [];
globalThis.fetch = async (input, init) => {
  if (String(input).startsWith("https://api.resend.com")) {
    providerRequests.push(String(input));
    return Response.json({ id: "must-not-happen" });
  }
  return originalFetch(input, init);
};
process.env.RESEND_API_KEY = "re_test_key";
process.env.CONTACT_TO = "recipient@example.com";
process.env.CONTACT_FROM = "Birdbrain IT <sender@birdbrain.it>";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("evaluation-test", `${process.pid}-${Date.now()}`);
const { default: worker } = await import(workerUrl.href);
const environment = { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } };
const context = { waitUntil() {}, passThroughOnException() {} };

const logged = [];
const originalConsole = { log: console.log, info: console.info, warn: console.warn, error: console.error };
beforeEach(() => {
  providerRequests.length = 0;
  logged.length = 0;
  for (const level of Object.keys(originalConsole)) console[level] = (...args) => logged.push(args.map(String).join(" "));
});
after(() => {
  globalThis.fetch = originalFetch;
  Object.assign(console, originalConsole);
});

const restoreConsole = () => Object.assign(console, originalConsole);

function post(body, headers = {}) {
  return worker.fetch(new Request("http://localhost/api/contact", { method: "POST", headers: { "content-type": "application/json", ...headers }, body, duplex: "half" }), environment, context);
}

async function render(pathname) {
  const response = await worker.fetch(new Request(`http://localhost${pathname}`, { headers: { accept: "text/html" } }), environment, context);
  assert.equal(response.status, 200, pathname);
  return response.text();
}

test("this branch is the evaluation profile and every commercial capability is off", evaluationOnly, () => {
  assert.equal(RELEASE_PROFILE, "evaluation");
  assert.equal(EVALUATION, true);
  assert.deepEqual({ ...CAPABILITIES }, { contactSubmissions: false, liveTools: false, offersAvailable: false, indexing: false, legalPlaceholders: false });
  assert.ok(Object.isFrozen(CAPABILITIES), "capabilities cannot be changed at runtime");
  assert.equal(requiresCommercialGate(), false);
});

test("any commercial capability requires the commercial legal gate", evaluationOnly, () => {
  assert.equal(requiresCommercialGate(capabilitiesFor("commercial")), true);
  for (const key of COMMERCIAL_CAPABILITY_KEYS) {
    assert.equal(requiresCommercialGate({ ...capabilitiesFor("evaluation"), [key]: true }), true, key);
  }
});

test("no environment variable can switch the profile or its capabilities", evaluationOnly, async () => {
  const source = await readFile(new URL("../app/lib/release-profile.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /process\.env|import\.meta\.env/);
});

test("both build configurations run the commercial gate whenever a commercial capability is on", evaluationOnly, async () => {
  for (const file of ["next.config.ts", "vite.config.ts"]) {
    const source = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
    assert.match(source, /if \(requiresCommercialGate\(\)\) assertLegalReleaseReady\(process\.env\);/, file);
  }
});

test("the commercial gate itself is unchanged and still refuses with every open item", evaluationOnly, () => {
  assert.equal(legalReleaseBlockers().length, 12);
  assert.throws(() => assertLegalReleaseReady({ VERCEL_ENV: "production" }), /Production release blocked: legal configuration is incomplete/);
  for (const field of Object.values(LEGAL_ENTITY)) assert.equal(field.value, null);
  for (const item of Object.values(RELEASE_CONFIRMATIONS)) assert.equal(item.confirmedOn, null);
});

test("company attribution stays hidden until the registered owner's authorisation is dated", evaluationOnly, () => {
  assert.equal(COMPANY_ATTRIBUTION.authorisedOn, null);
  assert.equal(authorisedCompanyAttribution(), null);
  assert.equal(Object.hasOwn(COMPANY_ATTRIBUTION, "businessAddress"), false, "no address is prepared");
  assert.equal(Object.hasOwn(COMPANY_ATTRIBUTION, "vatNumber"), false, "no VAT number is prepared");
});

const contactRequests = [
  ["a normal enquiry", JSON.stringify({ name: "Ada Lovelace", email: "ada@example.com", message: "Hej", website: "", packageId: "webbpaket" })],
  ["an unknown package", JSON.stringify({ name: "Ada", email: "ada@example.com", message: "Hej", website: "", packageId: "okänt" })],
  ["malformed JSON", "{not json"],
  ["an empty body", ""],
  ["a request the form never makes", JSON.stringify({ unexpected: true })],
  ["an address with two recipients", JSON.stringify({ name: "Ada", email: "a,b@example.com", message: "Hej", website: "" })],
  ["control characters in the name", JSON.stringify({ name: "Ada\r\nBcc: x@example.com", email: "ada@example.com", message: "Hej", website: "" })],
  ["the honeypot filled in", JSON.stringify({ name: "Bot", email: "bot@example.com", message: "Spam", website: "https://spam.example" })],
  ["a body over the size limit", JSON.stringify({ name: "Ada", email: "ada@example.com", message: "x".repeat(200_000), website: "" })],
];

for (const [label, body] of contactRequests) {
  test(`the contact route answers ${label} with a demonstration response and contacts no provider`, evaluationOnly, async () => {
    const response = await post(body);
    restoreConsole();
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true, demo: true });
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(providerRequests.length, 0, "no request reaches the email provider");
    assert.ok(!logged.some((line) => /Ada|ada@example|Hej|Spam|bot@/.test(line)), "nothing the visitor typed is logged");
  });
}

test("the contact route never reads the request body, even an endless one", evaluationOnly, async () => {
  let pulls = 0;
  const endless = new ReadableStream({ pull(controller) { pulls += 1; controller.enqueue(new Uint8Array(1024)); } });
  const response = await post(endless);
  restoreConsole();
  assert.equal(response.status, 200);
  // The runtime may buffer a few chunks ahead; the route itself must not drain the stream.
  const afterResponse = pulls;
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.ok(afterResponse < 16, `only a small read-ahead happened (pulls: ${afterResponse})`);
  assert.equal(pulls, afterResponse, "nothing keeps reading the body after the response");
  assert.equal(providerRequests.length, 0);
});

test("missing email configuration makes no difference: the evaluation route never needs credentials", evaluationOnly, async () => {
  const saved = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;
  try {
    const response = await post(JSON.stringify({ name: "Ada", email: "ada@example.com", message: "Hej", website: "" }));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true, demo: true });
  } finally {
    process.env.RESEND_API_KEY = saved;
    restoreConsole();
  }
});

test("the pages carry no development placeholders, no company name while unauthorised and a noindex marker", evaluationOnly, async () => {
  for (const pathname of ["/", "/paket", "/kontakt", "/integritet", "/verktyg"]) {
    const html = await render(pathname);
    restoreConsole();
    assert.doesNotMatch(html, /data-dev-placeholder|Utveckling: |Development: /, pathname);
    assert.doesNotMatch(html, /Marquard|559604-0880|Kullingsvägen|SE5596/, pathname);
    assert.match(html, /<meta name="robots" content="noindex, follow"/, pathname);
  }
});

test("the footer, packages, contact form and privacy policy explain the portfolio version in place", evaluationOnly, async () => {
  const home = await render("/");
  assert.match(home, /Webbplatsen visas just nu som portfolio\. Jag tar inte emot uppdrag ännu\./);
  assert.match(home, /De går inte att beställa ännu\./);
  assert.doesNotMatch(home, /Jag svarar vanligtvis inom 24 timmar/);
  assert.match(await render("/paket"), /De går inte att beställa ännu\./);
  const contact = await render("/kontakt");
  assert.match(contact, /Formuläret är en demonstration och skickar ingenting\./);
  assert.match(contact, /Tar inte emot uppdrag ännu/);
  assert.doesNotMatch(contact, /Vanligtvis inom 24 timmar|Öppen för nya projekt/);
  const about = await render("/om-mig");
  assert.match(about, /Tar inte emot uppdrag ännu/);
  assert.doesNotMatch(about, /Tillgänglig för nya projekt/);
  assert.match(await render("/integritet"), /Den här versionen av webbplatsen visas som portfolio\./);
  restoreConsole();
});

test("the tools page links to neither the live Planner nor the live Audit", evaluationOnly, async () => {
  const html = await render("/verktyg");
  restoreConsole();
  assert.doesNotMatch(html, /href="https:\/\/(planner|audit)\.birdbrain\.it/);
  assert.match(html, /Verktyget öppnas när webbplatsen lanseras\./);
});
