import { auditHandoffSection, hasAuditParameters, readAuditHandoff } from "./audit-contact.ts";
import { composePrefill, type FieldReading, type HandoffSection, type Locale, type PrefillSummary, type SectionId } from "./contact-fields.ts";
import { hasPlannerParameters, linkPackageSection, plannerHandoffSection, readPackage, readPlannerHandoff, type PackageNames } from "./planner-contact.ts";

/**
 * What a contact link is, and the message it prefills.
 *
 * An integration handoff is recognised by the presence of any of its
 * parameters, whatever their values: empty, bare, repeated or refused. Only a
 * link with no integration parameter, where `paket` appears exactly once and
 * names a known package, is a verified package selection.
 */
export type ContactLinkContext<Id extends string = string> =
  | { kind: "none" }
  | { kind: "website-package"; packageId: Id }
  | { kind: "integration"; audit: boolean; planner: boolean };

export function contactLinkContext<Id extends string>(search: string, packages: readonly PackageNames<Id>[]): ContactLinkContext<Id> {
  const params = new URLSearchParams(search);
  const audit = hasAuditParameters(params);
  const planner = hasPlannerParameters(params);
  if (audit || planner) return { kind: "integration", audit, planner };
  const requested = params.getAll("paket");
  const selected = requested.length === 1 ? packages.find((item) => item.id === requested[0]) : undefined;
  return selected ? { kind: "website-package", packageId: selected.id } : { kind: "none" };
}

/** Maximum serialized identity kept for one import, independent of the display budget. */
export const IMPORT_IDENTITY_LIMIT = 32_768;

type ContactImport = { summary: PrefillSummary; key: string | null };

/**
 * Key the supported values by source and field. A field's order of accepted values is
 * presentation only. The first-three reading rule still determines membership.
 * Rejected and unread values contribute their disclosure flags, never their raw text.
 */
type IdentitySection = readonly [id: SectionId, fields: readonly (readonly [string, FieldReading])[]];
function sectionIdentity(sections: readonly IdentitySection[]): string | null {
  const key = JSON.stringify(sections.map(([id, fields]) => [
    id,
    fields.map(([field, { values, present, ambiguous, rejected, excess }]) => [
      field, [...values].sort(), present, ambiguous, rejected, excess,
    ]),
  ]));
  return key.length <= IMPORT_IDENTITY_LIMIT ? key : null;
}

/**
 * The prefill and canonical identity for a contact link, or null when the link has nothing to say.
 * Audit and Planner details share one budget (PREFILL_BUDGET) and each keeps
 * its own heading when both are present.
 */
export function readContactImport(search: string, packages: readonly PackageNames[]): ContactImport | null {
  const params = new URLSearchParams(search);
  const locale: Locale = params.get("lang") === "en" ? "en" : "sv";
  const context = contactLinkContext(search, packages);

  if (context.kind === "website-package") {
    // Kept from earlier releases: a package link with a language hint names the package.
    if (!params.has("lang")) return null;
    const name = packages.find((item) => item.id === context.packageId)?.name[locale];
    const intro = locale === "sv"
      ? ["Hej!", "", "Jag har fyllt i Webbplatsplaneraren och vill gärna diskutera det här projektet.", ""]
      : ["Hello!", "", "I completed the Website Planner and would like to discuss this project.", ""];
    const text = [...intro, `${locale === "sv" ? "Valt paket" : "Selected package"}: ${name}`, "", locale === "sv" ? "Övrig information:" : "Additional information:", ""].join("\n");
    return { key: JSON.stringify(["website-package", context.packageId]), summary: { text, included: ["link"], incomplete: false } };
  }

  const audit = context.kind === "integration" && context.audit ? readAuditHandoff(params) : null;
  const planner = context.kind === "integration" && context.planner ? readPlannerHandoff(params, packages) : null;
  // `paket` outside a Planner handoff: disclosed whenever it says anything.
  const packageReading = planner ? null : readPackage(params, packages);
  const link = packageReading && (packageReading.values.length > 0 || packageReading.rejected || packageReading.excess) ? packageReading : null;

  const sources: IdentitySection[] = [];
  if (audit) sources.push(["audit", Object.entries(audit.fields)]);
  if (planner) sources.push(["planner", planner]);
  if (link) sources.push(["link", [["paket", link]]]);
  if (!sources.length) return null;
  const key = sectionIdentity(sources);

  const sections: HandoffSection[] = [];
  if (audit) sections.push(auditHandoffSection(audit, locale));
  if (planner) sections.push(plannerHandoffSection(planner, packages, locale));
  if (link) sections.push(linkPackageSection(link, packages, locale));
  return { key, summary: composePrefill(locale, sections) };
}

export function buildContactPrefill(search: string, packages: readonly PackageNames[]): PrefillSummary | null {
  return readContactImport(search, packages)?.summary ?? null;
}
