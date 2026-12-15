// Contact form email helpers: configuration checks, safe logging and message text.
// Nothing here logs or returns submitted values, credentials or provider messages.

export const CONTACT_ENV_NAMES = ["RESEND_API_KEY", "CONTACT_TO", "CONTACT_FROM"] as const;
export type ContactEnvName = (typeof CONTACT_ENV_NAMES)[number];

// Resend's shared test sender only delivers to the Resend account owner.
// It is allowed for local development only.
export const DEVELOPMENT_FALLBACK_FROM = "Birdbrain IT <onboarding@resend.dev>";
const TEST_SENDER_DOMAIN = "resend.dev";

// One address: no spaces, no second @, and none of the characters that let a
// header value hold more than one address or a display name (<>(),;:"[]\).
export const contactEmailPattern = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]+$/;

/** A name for the subject line: control characters and line separators become spaces. */
export function singleLineName(value: string) {
  return value.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, " ").replace(/\s+/g, " ").trim();
}

export type ContactConfig = { apiKey: string; to: string; from: string };

export type ContactConfigProblem = {
  name: ContactEnvName;
  reason: "missing" | "invalid" | "test-sender";
};

type Environment = Record<string, string | undefined>;

// Accepts "Name <address>" or a bare address. Returns the address or null.
export function senderAddress(value: string) {
  const match = /^[^<>\r\n]*<([^<>\s]+)>$/.exec(value) ?? /^([^<>\s]+)$/.exec(value);
  const address = match?.[1];
  return address && contactEmailPattern.test(address) ? address : null;
}

export function readContactConfig(
  env: Environment,
  production: boolean,
): { ok: true; config: ContactConfig } | { ok: false; problems: ContactConfigProblem[] } {
  const problems: ContactConfigProblem[] = [];
  const apiKey = env.RESEND_API_KEY?.trim() ?? "";
  const to = env.CONTACT_TO?.trim() ?? "";
  let from = env.CONTACT_FROM?.trim() ?? "";

  if (!apiKey) problems.push({ name: "RESEND_API_KEY", reason: "missing" });
  else if (/\s/.test(apiKey)) problems.push({ name: "RESEND_API_KEY", reason: "invalid" });

  if (!to) problems.push({ name: "CONTACT_TO", reason: "missing" });
  else if (!contactEmailPattern.test(to) || /[\s<>,;]/.test(to)) {
    problems.push({ name: "CONTACT_TO", reason: "invalid" });
  }

  if (!from) {
    if (production) problems.push({ name: "CONTACT_FROM", reason: "missing" });
    else from = DEVELOPMENT_FALLBACK_FROM;
  }
  if (from) {
    const address = senderAddress(from);
    if (!address) problems.push({ name: "CONTACT_FROM", reason: "invalid" });
    else if (production && address.toLowerCase().endsWith(`@${TEST_SENDER_DOMAIN}`)) {
      problems.push({ name: "CONTACT_FROM", reason: "test-sender" });
    }
  }

  return problems.length ? { ok: false, problems } : { ok: true, config: { apiKey, to, from } };
}

// Only short machine-readable codes pass through. Anything else becomes "unknown".
function safeCode(value: unknown, pattern = /^[a-z][a-z0-9_]{0,48}$/) {
  return typeof value === "string" && pattern.test(value) ? value : "unknown";
}

export function errorType(error: unknown) {
  if (error instanceof Error) return safeCode(error.name, /^[A-Za-z][A-Za-z0-9]{0,48}$/);
  return safeCode(typeof error);
}

export function providerErrorSummary(error: { name?: unknown; statusCode?: unknown }) {
  const status = typeof error.statusCode === "number" && Number.isInteger(error.statusCode)
    ? error.statusCode
    : null;
  return { providerError: safeCode(error.name), providerStatus: status };
}

type LogFields = Record<string, string | number | boolean | null | readonly string[]>;

export function logContactEvent(level: "warn" | "error", event: string, fields: LogFields = {}) {
  console[level](`[contact] ${event}`, fields);
}

// Message text --------------------------------------------------------------

export type ContactEmailInput = {
  name: string;
  email: string;
  message: string;
  packageName?: string;
  receivedAt?: Date;
};

const htmlEntities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => htmlEntities[character]);
}

/**
 * Escapes first, then turns line breaks into <br>. Outlook on Windows ignores
 * white-space:pre-wrap, so explicit breaks are the only ones it keeps.
 */
export function escapeHtmlLines(value: string) {
  return escapeHtml(value).replace(/\r\n?|\n/g, "<br>");
}

function stockholmTime(date: Date) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Stockholm",
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function buildContactEmail(input: ContactEmailInput) {
  const receivedAt = stockholmTime(input.receivedAt ?? new Date());
  const subject = input.packageName
    ? `Ny ${input.packageName}-förfrågan från ${input.name}`
    : `Ny Birdbrain IT-förfrågan från ${input.name}`;

  const details: [string, string][] = [
    ["Namn", input.name],
    ["E-post", input.email],
    ...(input.packageName ? [["Gäller", input.packageName] as [string, string]] : []),
    ["Mottaget", receivedAt],
  ];

  const text = [
    "Ny förfrågan via kontaktformuläret på birdbrain.it",
    "",
    ...details.map(([label, value]) => `${label}: ${value}`),
    "",
    "Meddelande:",
    input.message,
    "",
    "--",
    `Svara på det här mejlet för att svara ${input.name} direkt (${input.email}).`,
  ].join("\n");

  const rows = details
    .map(
      ([label, value]) =>
        `<tr><th align="left" style="padding:4px 16px 4px 0;font-weight:600;vertical-align:top">${escapeHtml(label)}</th><td style="padding:4px 0">${escapeHtml(value)}</td></tr>`,
    )
    .join("");

  const html = [
    "<!DOCTYPE html>",
    '<html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>',
    '<body style="margin:0;padding:24px;background:#ffffff;color:#14161f;font-family:Segoe UI,Arial,sans-serif;font-size:15px;line-height:1.5">',
    '<p style="margin:0 0 16px">Ny förfrågan via kontaktformuläret på birdbrain.it</p>',
    `<table role="presentation" style="border-collapse:collapse;margin:0 0 16px">${rows}</table>`,
    '<p style="margin:0 0 4px;font-weight:600">Meddelande</p>',
    `<div style="margin:0 0 20px;padding:12px 14px;border-left:3px solid #2b5fee;background:#f4f6fb;white-space:pre-wrap">${escapeHtmlLines(input.message)}</div>`,
    `<p style="margin:0;color:#4a5068;font-size:13px">Svara på det här mejlet för att svara ${escapeHtml(input.name)} direkt (${escapeHtml(input.email)}).</p>`,
    "</body></html>",
  ].join("");

  return { subject, text, html };
}
