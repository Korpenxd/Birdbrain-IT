import { addField, emptySection, fieldLines, readField, type HandoffSection, type Locale, type Localized } from "./contact-fields.ts";

/**
 * Contact links from the Website Planner and from the website's own package
 * pages. `contact-link.ts` combines them with the Audit handoff.
 *
 * The contract is deliberately conservative:
 * - A website package link (`?paket=<id>` and no integration parameter) is a
 *   verified selection of a package on sale now, when `paket` appears once
 *   and names a known package. Repeated, unknown or excess values are named
 *   in the message and select nothing.
 * - A link is a Planner handoff when any Planner parameter is present, even
 *   empty or with a refused value.
 * - A Planner handoff is never a verified package selection. Planner links
 *   carry no version, so the website cannot tell which offer a plan used.
 *   The package becomes the customer's stated preference, and the estimate
 *   is copied exactly as sent and labelled indicative and not binding. No
 *   amount in it is read, converted or compared.
 * - Every field is read with up to three values. A repeated field is
 *   ambiguous and all its recognised values are shown under that label. A
 *   value that fails validation is not shown; the field is named instead, and
 *   values beyond the third are disclosed as not read.
 * - Today's prices and page counts are shown only from the website's own
 *   package configuration, beside the form, never mixed into the message.
 *
 * A structured, versioned handoff belongs to the Planner's own campaign.
 */

const MAX_REFERENCE_LENGTH = 8_192;
const MAX_FIELD_LENGTH = 180;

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

/** What the contact page needs from the website's package configuration. */
export type PackageNames<Id extends string = string> = { id: Id; name: Localized };

/** Every parameter that marks a Planner handoff, judged by presence alone. `paket` and `lang` do not. */
export const PLANNER_FIELDS = ["planner", "type", "scope", "direction", "estimate"] as const;
type PlannerField = (typeof PLANNER_FIELDS)[number];

export function hasPlannerParameters(params: URLSearchParams) {
  return PLANNER_FIELDS.some((name) => params.has(name));
}

const LABELS: Record<PlannerField | "paket", Localized> = {
  type: { sv: "Webbplatstyp", en: "Website type" },
  scope: { sv: "Omfattning", en: "Scope" },
  direction: { sv: "Visuell riktning", en: "Design direction" },
  paket: { sv: "Paket som önskas i planeraren", en: "Package preferred in the Planner" },
  estimate: { sv: "Uppskattning från planeraren (vägledande, inte bindande)", en: "Planner estimate (indicative, not binding)" },
  planner: { sv: "Delbar sammanfattning", en: "Planner summary" },
};
const NAMES: Record<PlannerField | "paket", Localized> = {
  type: { sv: "webbplatstyp", en: "website type" },
  scope: { sv: "omfattning", en: "scope" },
  direction: { sv: "visuell riktning", en: "design direction" },
  paket: { sv: "paket", en: "package" },
  estimate: { sv: "uppskattning", en: "estimate" },
  planner: { sv: "länk till sammanfattningen", en: "summary link" },
};
/** Left out first when the prefill is too long: the summary link, then the estimate. */
const DROP_RANK: Record<PlannerField | "paket", number> = { planner: 40, estimate: 20, paket: 4, direction: 3, scope: 2, type: 1 };

export function readPackage(params: URLSearchParams, packages: readonly PackageNames[]) {
  return readField(params, "paket", (id) => packages.find((item) => item.id === id)?.id ?? null);
}

function displayPackage(reading: ReturnType<typeof readPackage>, packages: readonly PackageNames[], locale: Locale) {
  return {
    ...reading,
    values: reading.values.map((id) => packages.find((item) => item.id === id)?.name[locale] ?? id),
  };
}

/** Validate recognised fields before formatting, keeping canonical package IDs. */
export function readPlannerHandoff(params: URLSearchParams, packages: readonly PackageNames[]) {
  const parsers: Record<PlannerField, (value: string) => string | null> = {
    type: (value) => allowedDisplayValue(value, ALLOWED_WEBSITE_TYPES),
    scope: (value) => allowedDisplayValue(value, ALLOWED_SCOPES),
    direction: (value) => allowedDisplayValue(value, ALLOWED_DIRECTIONS),
    estimate: safeDisplayValue,
    planner: validatePlannerSummaryUrl,
  };
  return (["type", "scope", "direction", "paket", "estimate", "planner"] as const).map((name) => [
    name, name === "paket" ? readPackage(params, packages) : readField(params, name, parsers[name]),
  ] as const);
}

/** What a Planner handoff contributes to the message. Its package is a preference, never a selection. */
export function plannerHandoffSection(readings: ReturnType<typeof readPlannerHandoff>, packages: readonly PackageNames[], locale: Locale): HandoffSection {
  const section = emptySection("planner");
  for (const [name, reading] of readings) {
    const display = name === "paket" ? displayPackage(reading, packages, locale) : reading;
    const block = name === "estimate" || name === "planner";
    addField(section, reading, NAMES[name], fieldLines(display, LABELS[name][locale], locale, block), DROP_RANK[name]);
  }
  return section;
}

/** The `paket` parameter outside a Planner handoff: named in the message, never a preference or selection. */
export function linkPackageSection(reading: ReturnType<typeof readPackage>, packages: readonly PackageNames[], locale: Locale): HandoffSection {
  const section = emptySection("link");
  const label = locale === "sv" ? "Paket som nämns i länken" : "Package named in the link";
  addField(section, reading, NAMES.paket, fieldLines(displayPackage(reading, packages, locale), label, locale), DROP_RANK.paket);
  return section;
}
