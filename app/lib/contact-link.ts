import { auditHandoffSection, hasAuditParameters } from "./audit-contact.ts";
import { composePrefill, type HandoffSection, type Locale, type PrefillSummary } from "./contact-fields.ts";
import { hasPlannerParameters, linkPackageSection, plannerHandoffSection, type PackageNames } from "./planner-contact.ts";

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

/**
 * The prefill for a contact link, or null when the link has nothing to say.
 * Audit and Planner details share one budget (PREFILL_BUDGET) and each keeps
 * its own heading when both are present.
 */
export function buildContactPrefill(search: string, packages: readonly PackageNames[]): PrefillSummary | null {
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
    return { text, included: ["link"], incomplete: false };
  }

  const sections: HandoffSection[] = [];
  if (context.kind === "integration" && context.audit) sections.push(auditHandoffSection(params, locale));
  if (context.kind === "integration" && context.planner) sections.push(plannerHandoffSection(params, packages, locale));
  if (!(context.kind === "integration" && context.planner)) {
    // `paket` outside a Planner handoff: disclosed whenever it says anything.
    const link = linkPackageSection(params, packages, locale);
    if (link.items.length || link.rejected.length || link.excess.length) sections.push(link);
  }
  return sections.length ? composePrefill(locale, sections) : null;
}
