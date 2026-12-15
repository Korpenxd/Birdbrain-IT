// Contact form email helpers: configuration checks, safe logging and message text.
// Nothing here logs or returns submitted values, credentials or provider messages.

export const CONTACT_ENV_NAMES = ["RESEND_API_KEY", "CONTACT_TO", "CONTACT_FROM"] as const;
export type ContactEnvName = (typeof CONTACT_ENV_NAMES)[number];

// Resend's shared test sender only delivers to the Resend account owner.
// It is allowed for local development only.
export const DEVELOPMENT_FALLBACK_FROM = "Birdbrain IT <onboarding@resend.dev>";
const TEST_SENDER_DOMAIN = "resend.dev";

export const contactEmailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
