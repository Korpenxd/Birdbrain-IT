/**
 * Who Birdbrain IT is, in two separate parts.
 *
 * BRAND is the public name visitors see. LEGAL_ENTITY is the registered
 * aktiebolag that runs the brand and is responsible for the website and its
 * personal data. Birdbrain IT is a brand, not a registered company name, so
 * "Birdbrain IT AB" must not be used until a name change is registered.
 *
 * Every legal detail starts as unconfirmed (value: null). While unconfirmed:
 * - in local development, pages show a clearly marked placeholder;
 * - in a production build, nothing is shown for it.
 * `npm run check:legal` lists what is still missing before release.
 *
 * To fill in or update a detail (also after the planned name change), set
 * `value` and `confirmedOn` here; every page, the footer and the structured
 * data read from this file. See outputs/design-review/phase-4b-privacy-legal/README.md.
 */

export const BRAND = {
  name: "Birdbrain IT",
  origin: "https://birdbrain.it",
  email: "Hello@birdbrain.it",
} as const;

type Localized = { sv: string; en: string };

export type LegalField = {
  /** The confirmed value, exactly as registered. null until the owner confirms it. */
  value: string | null;
  /** ISO date the owner confirmed the value, for the record. */
  confirmedOn: string | null;
  /** The value is itself a date (YYYY-MM-DD) and needs no separate confirmation date. */
  selfDated?: true;
  label: Localized;
  /** Shown only in local development while the value is unconfirmed. */
  placeholder: Localized;
};

export type LegalFieldId = "legalName" | "organisationNumber" | "vatNumber" | "registeredMunicipality" | "businessAddress";

export const LEGAL_ENTITY: Readonly<Record<LegalFieldId, LegalField>> = {
  legalName: {
    value: null,
    confirmedOn: null,
    label: { sv: "Företagsnamn", en: "Company name" },
    placeholder: { sv: "Registrerat företagsnamn (AB)", en: "Registered company name (AB)" },
  },
  organisationNumber: {
    value: null,
    confirmedOn: null,
    label: { sv: "Organisationsnummer", en: "Organisation number" },
    placeholder: { sv: "Organisationsnummer", en: "Organisation number" },
  },
  vatNumber: {
    value: null,
    confirmedOn: null,
    label: { sv: "Momsregistreringsnummer", en: "VAT number" },
    placeholder: { sv: "Momsregistreringsnummer", en: "VAT number" },
  },
  registeredMunicipality: {
    value: null,
    confirmedOn: null,
    label: { sv: "Säte", en: "Registered office" },
    placeholder: { sv: "Kommun där styrelsen har sitt säte", en: "Municipality of the registered office" },
  },
  businessAddress: {
    value: null,
    confirmedOn: null,
    label: { sv: "Postadress", en: "Postal address" },
    placeholder: { sv: "Företagets postadress (inte bostadsadress)", en: "Company postal address (not a home address)" },
  },
};

/**
 * Evaluation branch: company attribution for the portfolio version.
 * The values are the owner's statement of 2026-12-19 and are not documentarily
 * verified. They are shown only once the registered owner has authorised the
 * attribution: set `authorisedOn` to the date of that authorisation (never a
 * guessed date). Nothing here counts as a confirmation for the commercial gate,
 * and no address or VAT number is included.
 */
export const COMPANY_ATTRIBUTION = {
  legalName: "Marquard Holding AB",
  organisationNumber: "559604-0880",
  registeredMunicipality: "Alingsås",
  authorisedOn: null as string | null,
} as const;

/** The attribution to show, or null while it is not authorised. */
export function authorisedCompanyAttribution(today = new Date()) {
  return isConfirmationDate(COMPANY_ATTRIBUTION.authorisedOn, today) ? COMPANY_ATTRIBUTION : null;
}

/** Date the privacy policy takes effect. Set when it is published. */
export const PRIVACY_POLICY_EFFECTIVE: LegalField = {
  value: null,
  confirmedOn: null,
  selfDated: true,
  label: { sv: "Gäller från", en: "Effective from" },
  placeholder: { sv: "Datum sätts vid publicering", en: "Date set on publication" },
};

/**
 * Operational defaults the privacy policy describes. Proposed by the owner
 * on 2026-12-15; they take effect only when the matching change is deployed
 * (see RELEASE_CONFIRMATIONS).
 */
export const OPERATIONAL_DEFAULTS = {
  /** Unsuccessful incoming enquiries: months after the last meaningful contact. */
  enquiryRetentionMonths: 6,
  /** Outreach prospects who never reply: months after the last contact. */
  outreachRetentionMonths: 6,
  /** Follow-ups after an unanswered outreach email. */
  maxOutreachFollowUps: 1,
  /** Planner short links are deleted automatically after this many days. */
  plannerShareLinkDays: 90,
  /** No open or click tracking in any email. */
  emailTracking: false,
} as const;

/**
 * The confirmations every production release requires. This list is fixed in
 * code, separately from RELEASE_CONFIRMATIONS, so deleting or renaming an
 * entry there blocks the release instead of quietly removing the check.
 */
export const REQUIRED_CONFIRMATION_IDS = [
  "plannerShareLinkExpiry",
  "processorAgreements",
  "microsoftDataLocation",
  "auditPageSpeed",
  "vercelPlan",
  "emailWithoutTracking",
] as const;

export type ConfirmationId = (typeof REQUIRED_CONFIRMATION_IDS)[number];
export type ReleaseConfirmation = { confirmedOn: string | null; description: string };

/**
 * Facts the privacy policy states that live outside this repository. Each
 * must be checked and dated by the owner before a production release.
 */
export const RELEASE_CONFIRMATIONS: Readonly<Record<ConfirmationId, ReleaseConfirmation>> = {
  plannerShareLinkExpiry: {
    confirmedOn: null,
    description: "The 90-day expiry on new Planner share links is deployed in the live Planner, and any change to existing links has been repaired, verified and approved in the Planner campaign (its share-link migration is unsafe until then).",
  },
  processorAgreements: {
    confirmedOn: null,
    description: "Data processing agreements are in place for Vercel (plan covered by its DPA), Resend, Upstash and Microsoft 365 via GoDaddy, and their transfer safeguards are checked.",
  },
  microsoftDataLocation: {
    confirmedOn: null,
    description: "The Microsoft 365 admin centre shows the tenant's data location in the EU.",
  },
  auditPageSpeed: {
    confirmedOn: null,
    description: "Whether the Website Audit sends URLs to Google PageSpeed is checked, and the policy matches.",
  },
  vercelPlan: {
    confirmedOn: null,
    description: "The Vercel plan permits commercial use (Hobby is for personal, non-commercial use) and is covered by Vercel's DPA (Pro and Enterprise). Deferred by the owner until the business has income; unresolved.",
  },
  emailWithoutTracking: {
    confirmedOn: null,
    description: "Outreach emails are sent from a normal mailbox with no open or click tracking.",
  },
};

/**
 * Details that must be published before release. Sources: aktiebolagslagen
 * 28 kap. 5 § (company name, registered office, organisation number on the
 * website) and e-handelslagen 8 § (name, address, email, organisation number,
 * VAT number where there is one).
 */
export const MANDATORY_DISCLOSURES: readonly LegalFieldId[] = ["legalName", "organisationNumber", "registeredMunicipality", "businessAddress", "vatNumber"];

/**
 * Placeholders are visible in local development and in Vercel preview
 * deployments, never in production. Vercel sets NEXT_PUBLIC_VERCEL_ENV.
 */
export const SHOW_LEGAL_PLACEHOLDERS = process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_VERCEL_ENV === "preview";

/**
 * The value to publish, or null. A value is published only together with a
 * valid confirmation date (or, for a date field, when it is a real date), so a
 * draft value typed into the configuration never reaches a page.
 */
export function publishableLegalValue(field: LegalField, today = new Date()): string | null {
  if (!field.value) return null;
  const dated = field.selfDated ? isConfirmationDate(field.value, new Date(8.64e15)) : isConfirmationDate(field.confirmedOn, today);
  return dated ? field.value : null;
}

export function confirmedLegalValue(id: LegalFieldId): string | null {
  return publishableLegalValue(LEGAL_ENTITY[id]);
}

export function missingMandatoryDisclosures(entity: Readonly<Record<LegalFieldId, LegalField>> = LEGAL_ENTITY): LegalFieldId[] {
  const missing: LegalFieldId[] = MANDATORY_DISCLOSURES.filter((id) => !entity[id].value);
  return missing;
}

export type LegalReleaseConfig = {
  entity: Readonly<Record<LegalFieldId, LegalField>>;
  policyEffective: LegalField;
  /** Checked against REQUIRED_CONFIRMATION_IDS: every one must be present, nothing else may be. */
  confirmations: unknown;
  /** For tests; defaults to now. */
  today?: Date;
};

const PLACEHOLDER_HINTS = /utveckling:|development:|placeholder|todo|tbd|xxx|test value|example/i;

/** A real calendar date written YYYY-MM-DD, not in the future. */
export function isConfirmationDate(value: string | null | undefined, today = new Date()): boolean {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return false;
  return date.getTime() <= Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
}

/** Swedish organisation number NNNNNN-NNNN with a valid Luhn check digit. */
export function isSwedishOrganisationNumber(value: string): boolean {
  if (!/^\d{6}-\d{4}$/.test(value)) return false;
  const digits = value.replace("-", "").split("").map(Number);
  const sum = digits.reduce((total, digit, index) => {
    const weighted = index % 2 === 0 ? digit * 2 : digit;
    return total + (weighted > 9 ? weighted - 9 : weighted);
  }, 0);
  return sum % 10 === 0;
}

/** Why a value cannot be published, or null when it looks valid. */
function legalFieldProblem(id: LegalFieldId, field: LegalField, entity: LegalReleaseConfig["entity"], today: Date): string | null {
  const value = field.value?.trim() ?? "";
  if (!value) return "is not confirmed";
  if (value !== field.value) return "has leading or trailing spaces";
  if (PLACEHOLDER_HINTS.test(value)) return "looks like a placeholder";
  if (!isConfirmationDate(field.confirmedOn, today)) return "has no valid confirmation date (YYYY-MM-DD, not in the future)";
  if (id === "legalName") {
    if (value === BRAND.name) return "is the brand, not a registered company name";
    if (!/\b(AB|aktiebolag)\b/i.test(value)) return "must contain \"AB\" or \"aktiebolag\" (aktiebolagslagen)";
  }
  if (id === "organisationNumber" && !isSwedishOrganisationNumber(value)) return "must be NNNNNN-NNNN with a valid check digit";
  if (id === "vatNumber") {
    const organisationNumber = entity.organisationNumber.value?.replace("-", "") ?? "";
    if (!/^SE\d{12}$/.test(value)) return "must be SE followed by 12 digits";
    if (organisationNumber && value !== `SE${organisationNumber}01`) return "does not match the organisation number (SE + number + 01)";
  }
  return null;
}

/** Everything that must be fixed before production, in readable form. Empty when ready. */
export function legalReleaseBlockers(config: LegalReleaseConfig = { entity: LEGAL_ENTITY, policyEffective: PRIVACY_POLICY_EFFECTIVE, confirmations: RELEASE_CONFIRMATIONS }): string[] {
  const today = config.today ?? new Date();
  const blockers: string[] = [];
  for (const id of MANDATORY_DISCLOSURES) {
    const problem = legalFieldProblem(id, config.entity[id], config.entity, today);
    if (problem) blockers.push(`${config.entity[id].label.en} ${problem}`);
  }
  const effective = config.policyEffective.value;
  if (!effective) blockers.push("Privacy policy effective date is not set");
  else if (!isConfirmationDate(effective, new Date(8.64e15))) blockers.push("Privacy policy effective date must be YYYY-MM-DD");
  blockers.push(...confirmationBlockers(config.confirmations, today));
  return blockers;
}

/**
 * Problems with the release confirmations. The required list comes from
 * REQUIRED_CONFIRMATION_IDS, not from what the configuration happens to
 * contain. Keys in an object are unique, so a confirmation cannot be listed
 * twice; a second copy under another name is reported as unrecognised.
 */
export function confirmationBlockers(confirmations: unknown, today = new Date()): string[] {
  if (!confirmations || typeof confirmations !== "object" || Array.isArray(confirmations)) {
    return ["Release confirmations are missing or malformed (expected an object keyed by confirmation id)"];
  }
  const entries = confirmations as Record<string, unknown>;
  const required: readonly string[] = REQUIRED_CONFIRMATION_IDS;
  const blockers: string[] = [];
  for (const id of REQUIRED_CONFIRMATION_IDS) {
    if (!Object.hasOwn(entries, id)) {
      blockers.push(`Release confirmation "${id}" is missing from the configuration`);
      continue;
    }
    const item = entries[id];
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      blockers.push(`Release confirmation "${id}" is malformed`);
      continue;
    }
    const { confirmedOn, description } = item as Record<string, unknown>;
    if (typeof description !== "string" || !description.trim()) {
      blockers.push(`Release confirmation "${id}" has no description`);
      continue;
    }
    if (confirmedOn === null || confirmedOn === undefined || confirmedOn === "") blockers.push(description);
    else if (typeof confirmedOn !== "string" || !isConfirmationDate(confirmedOn, today)) blockers.push(`Invalid confirmation date for: ${description}`);
  }
  for (const id of Object.keys(entries)) {
    if (!required.includes(id)) blockers.push(`Release confirmation "${id}" is not recognised; add it to REQUIRED_CONFIRMATION_IDS or remove it`);
  }
  return blockers;
}

const NON_PRODUCTION_VERCEL_ENVS = new Set(["preview", "development"]);

/**
 * True for builds that may be served as the public site. Fails closed:
 * - any production marker Vercel or we set (VERCEL_ENV, VERCEL_TARGET_ENV,
 *   NEXT_PUBLIC_VERCEL_ENV, LEGAL_RELEASE) counts;
 * - any build on Vercel infrastructure or the Vercel CLI (VERCEL=1) counts
 *   unless it is positively a preview or development build, because
 *   `vercel build` for a prebuilt deployment may lack the system variables.
 * Only local builds outside Vercel, and Vercel previews, are not gated.
 */
export function isProductionRelease(env: Record<string, string | undefined>) {
  const markers = [env.VERCEL_ENV, env.VERCEL_TARGET_ENV, env.NEXT_PUBLIC_VERCEL_ENV, env.LEGAL_RELEASE];
  if (markers.includes("production")) return true;
  if (env.VERCEL === "1" && !NON_PRODUCTION_VERCEL_ENVS.has(env.VERCEL_ENV ?? "")) return true;
  return false;
}

/** Called by the build. Stops a production release while legal details are incomplete. */
export function assertLegalReleaseReady(env: Record<string, string | undefined>) {
  if (!isProductionRelease(env)) return;
  const blockers = legalReleaseBlockers();
  if (blockers.length) {
    throw new Error(`Production release blocked: legal configuration is incomplete. Update app/lib/company.ts:\n- ${blockers.join("\n- ")}`);
  }
}

/**
 * Called by the build. Owner decision: the release check warns instead of
 * refusing, while the owner completes the details in this file. The list is the
 * same as assertLegalReleaseReady's, which remains for an explicit check.
 */
export function reportLegalReleaseGaps(env: Record<string, string | undefined>) {
  if (!isProductionRelease(env)) return;
  const blockers = legalReleaseBlockers();
  if (blockers.length) {
    console.warn(`Legal configuration is incomplete (release check set to warn only). Update app/lib/company.ts:\n- ${blockers.join("\n- ")}`);
  }
}

/** schema.org Organization: the brand, plus registered details only once confirmed. */
export function organizationStructuredData() {
  const legalName = confirmedLegalValue("legalName");
  const organisationNumber = confirmedLegalValue("organisationNumber");
  const vatNumber = confirmedLegalValue("vatNumber");
  const municipality = confirmedLegalValue("registeredMunicipality");
  return {
    "@type": "Organization",
    "@id": `${BRAND.origin}/#organization`,
    name: BRAND.name,
    url: BRAND.origin,
    logo: `${BRAND.origin}/favicon.svg`,
    email: BRAND.email,
    ...(legalName ? { legalName } : {}),
    ...(organisationNumber ? { taxID: organisationNumber } : {}),
    ...(vatNumber ? { vatID: vatNumber } : {}),
    ...(municipality ? { address: { "@type": "PostalAddress", addressLocality: municipality, addressCountry: "SE" } } : {}),
    founder: { "@type": "Person", name: "Adam Ström", url: `${BRAND.origin}/om-mig` },
  };
}
