/**
 * Contact links from the Website Planner and from the website's own package
 * pages.
 *
 * The contract is deliberately conservative:
 * - A website package link (`?paket=<id>` and nothing from the Planner) is a
 *   verified selection of a package on sale now, when it names exactly one
 *   known package.
 * - A Planner handoff is never a verified package selection. Planner links
 *   carry no version, so the website cannot tell which offer a plan used.
 *   The package becomes the customer's stated preference, and the estimate
 *   is copied exactly as sent and labelled indicative and not binding. No
 *   amount in it is read, converted or compared.
 * - Every field is read with all its values. A repeated field is ambiguous
 *   and all its recognised values are shown under that label. A value that
 *   fails validation is not shown; the field is named in the message instead.
 * - Today's prices and page counts are shown only from the website's own
 *   package configuration, beside the form, never mixed into the message.
 *
 * A structured, versioned handoff belongs to the Planner's own campaign.
 */

const MAX_REFERENCE_LENGTH = 8_192;
const MAX_FIELD_LENGTH = 180;
/** At most this many values of one field are read; more makes it unreadable. */
const MAX_VALUES_PER_FIELD = 3;
/** The prefill stays well under the form's 5,000-character message limit. */
const PREFILL_BUDGET = 4_000;

const ALLOWED_WEBSITE_TYPES = new Set([
  "Portfolio", "Företagswebbplats", "Business website", "Restaurang eller café", "Restaurant or café",
  "Bokningsbaserad verksamhet", "Booking-oriented website", "Webbutik", "Ecommerce",
  "Medlems- eller kundportal", "Membership or accounts",
]);
const ALLOWED_SCOPES = new Set([
  "En sida", "One page", "Två sidor", "Two pages", "3–5 sidor", "3–5 pages",
  // Legacy label from planner links made before December 2026.
  "Upp till 5 sidor", "Up to 5 pages",
  "6–10 sidor", "6–10 pages",
  "11–20 sidor", "11–20 pages", "20+ sidor", "20+ pages",
]);
const ALLOWED_DIRECTIONS = new Set([
  "Rent & minimalistiskt", "Clean & minimal", "Modigt & modernt", "Bold & modern",
  "Varmt & redaktionellt", "Warm & editorial",
]);
/**
 * A value shown exactly as sent, or null. Values with line breaks, control
 * characters or bidirectional overrides are refused rather than cleaned up,
 * so a value can never add lines or disguise itself in the message.
 */
function safeDisplayValue(value: string | null): string | null {
  if (!value) return null;
  if (/[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/.test(value)) return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= MAX_FIELD_LENGTH ? trimmed : null;
}

function allowedDisplayValue(value: string | null, allowed: ReadonlySet<string>): string | null {
  const safe = safeDisplayValue(value);
  return safe && allowed.has(safe) ? safe : null;
}

export function validatePlannerSummaryUrl(value: string | null): string | null {
  if (!value || value.length > MAX_REFERENCE_LENGTH) return null;
  try {
    const url = new URL(value);
    if (url.origin !== "https://planner.birdbrain.it" || url.username || url.password) return null;
    const isCanonicalSummary = url.pathname === "/"
      && url.searchParams.get("step") === "summary"
      && url.hash.startsWith("#plan=");
    const isShortSummary = /^\/s\/[A-Za-z0-9_-]{6,10}$/.test(url.pathname)
      && !url.search
      && !url.hash;
    if (!isCanonicalSummary && !isShortSummary) return null;
    return url.toString();
  } catch {
    return null;
  }
}

type Locale = "sv" | "en";
type Localized = { sv: string; en: string };
/** What the contact page needs from the website's package configuration. */
export type PackageNames<Id extends string = string> = { id: Id; name: Localized };

const PLANNER_FIELDS = ["planner", "type", "scope", "direction", "estimate"] as const;
type FieldName = (typeof PLANNER_FIELDS)[number] | "paket";

const LABELS: Record<FieldName, Localized> = {
  type: { sv: "Webbplatstyp", en: "Website type" },
  scope: { sv: "Omfattning", en: "Scope" },
  direction: { sv: "Visuell riktning", en: "Design direction" },
  paket: { sv: "Paket som önskas i planeraren", en: "Package preferred in the Planner" },
  estimate: { sv: "Uppskattning från planeraren (vägledande, inte bindande)", en: "Planner estimate (indicative, not binding)" },
  planner: { sv: "Delbar sammanfattning", en: "Planner summary" },
};
const FIELD_NAMES: Record<FieldName, Localized> = {
  type: { sv: "webbplatstyp", en: "website type" },
  scope: { sv: "omfattning", en: "scope" },
  direction: { sv: "visuell riktning", en: "design direction" },
  paket: { sv: "paket", en: "package" },
  estimate: { sv: "uppskattning", en: "estimate" },
  planner: { sv: "länk till sammanfattningen", en: "summary link" },
};

type FieldReading = { values: string[]; ambiguous: boolean; unreadable: boolean };

/** All values of one field, validated. Never more than MAX_VALUES_PER_FIELD. */
function readField(params: URLSearchParams, name: FieldName, parse: (value: string) => string | null): FieldReading {
  // An empty value is a missing value, not an unreadable one.
  const raw = params.getAll(name).filter((value) => value.trim() !== "");
  const parsed = raw.slice(0, MAX_VALUES_PER_FIELD).map(parse);
  const values = [...new Set(parsed.filter((value): value is string => value !== null))];
  return {
    values,
    ambiguous: raw.length > 1,
    unreadable: raw.length > MAX_VALUES_PER_FIELD || parsed.some((value) => value === null),
  };
}

function hasPlannerData(params: URLSearchParams) {
  return PLANNER_FIELDS.some((name) => params.getAll(name).some((value) => value.trim() !== ""));
}

export type ContactLinkContext<Id extends string = string> =
  | { kind: "none" }
  | { kind: "website-package"; packageId: Id }
  | { kind: "planner" };

/**
 * What a contact link is. Only a website package link naming exactly one
 * known package yields a verified package selection.
 */
export function contactLinkContext<Id extends string>(search: string, packages: readonly PackageNames<Id>[]): ContactLinkContext<Id> {
  const params = new URLSearchParams(search);
  if (hasPlannerData(params)) return { kind: "planner" };
  const requested = params.getAll("paket");
  const selected = requested.length === 1 ? packages.find((item) => item.id === requested[0]) : undefined;
  return selected ? { kind: "website-package", packageId: selected.id } : { kind: "none" };
}

export function buildPlannerContactPrefill(search: string, packages: readonly PackageNames[], currentValue = ""): string {
  if (currentValue.trim()) return currentValue;

  const params = new URLSearchParams(search);
  const locale: Locale = params.get("lang") === "en" ? "en" : "sv";
  const planner = hasPlannerData(params);
  const packageName = (id: string) => packages.find((item) => item.id === id)?.name[locale] ?? null;
  const readings: Record<FieldName, FieldReading> = {
    type: readField(params, "type", (value) => allowedDisplayValue(value, ALLOWED_WEBSITE_TYPES)),
    scope: readField(params, "scope", (value) => allowedDisplayValue(value, ALLOWED_SCOPES)),
    direction: readField(params, "direction", (value) => allowedDisplayValue(value, ALLOWED_DIRECTIONS)),
    paket: readField(params, "paket", packageName),
    estimate: readField(params, "estimate", safeDisplayValue),
    planner: readField(params, "planner", validatePlannerSummaryUrl),
  };

  const website = contactLinkContext(search, packages);
  if (!planner) {
    // A website link: only a language hint (kept from earlier releases) or a
    // repeated package needs words in the message.
    if (website.kind === "website-package" && params.has("lang")) {
      return compose(locale, [`${locale === "sv" ? "Valt paket" : "Selected package"}: ${packageName(website.packageId)}`]);
    }
    if (readings.paket.ambiguous && readings.paket.values.length) {
      const label = locale === "sv" ? "Paket i länken (flera värden, oklart vilket som gäller)" : "Package in the link (several values, unclear which applies)";
      return compose(locale, [`${label}: ${readings.paket.values.join("; ")}`], false);
    }
    return currentValue;
  }

  const render = (omitSummary: boolean) => {
    const lines: string[] = [];
    const omitted: FieldName[] = [];
    for (const name of ["type", "scope", "direction", "paket", "estimate", "planner"] as const) {
      const reading = readings[name];
      const dropped = name === "planner" && omitSummary;
      if (reading.unreadable || (dropped && reading.values.length)) omitted.push(name);
      if (dropped || !reading.values.length) continue;
      const label = reading.ambiguous
        ? `${LABELS[name][locale]} (${locale === "sv" ? "flera värden i länken" : "several values in the link"})`
        : LABELS[name][locale];
      const block = name === "estimate" || name === "planner" || reading.values.length > 1;
      if (block) lines.push("", `${label}:`, ...reading.values);
      else lines.push(`${label}: ${reading.values[0]}`);
    }
    if (omitted.length) {
      const names = omitted.map((name) => FIELD_NAMES[name][locale]).join(", ");
      lines.push("", locale === "sv"
        ? `Uppgifter från planeraren som inte kunde läsas och inte togs med: ${names}.`
        : `Planner details that could not be read and were left out: ${names}.`);
    }
    return lines;
  };

  let lines = render(false);
  if (compose(locale, lines).length > PREFILL_BUDGET) lines = render(true);
  if (!lines.length) return currentValue;
  return compose(locale, lines);
}

function compose(locale: Locale, body: string[], fromPlanner = true) {
  const intro = !fromPlanner
    ? [locale === "sv" ? "Hej!" : "Hello!", ""]
    : locale === "sv"
      ? ["Hej!", "", "Jag har fyllt i Webbplatsplaneraren och vill gärna diskutera det här projektet.", ""]
      : ["Hello!", "", "I completed the Website Planner and would like to discuss this project.", ""];
  const lines = [...intro, ...(body[0] === "" ? body.slice(1) : body)];
  lines.push("", locale === "sv" ? "Övrig information:" : "Additional information:", "");
  return lines.join("\n");
}
