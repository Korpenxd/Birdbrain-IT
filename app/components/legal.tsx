import { LEGAL_ENTITY, publishableLegalValue, SHOW_LEGAL_PLACEHOLDERS as SHOW_PLACEHOLDERS_BY_ENVIRONMENT, type LegalField, type LegalFieldId } from "../lib/company";
import { CAPABILITIES } from "../lib/release-profile";

// Evaluation branch: marked development placeholders never appear in the evaluation profile.
const SHOW_LEGAL_PLACEHOLDERS = SHOW_PLACEHOLDERS_BY_ENVIRONMENT && CAPABILITIES.legalPlaceholders;

type Lang = "sv" | "en";

/**
 * A confirmed legal detail, a marked placeholder in development, or nothing in
 * production. A value without a valid confirmation date counts as unconfirmed.
 */
export function LegalValue({ field, lang }: { field: LegalField; lang: Lang }) {
  const value = publishableLegalValue(field);
  if (value) return <>{value}</>;
  if (!SHOW_LEGAL_PLACEHOLDERS) return null;
  return (
    <span className="legal-placeholder" data-dev-placeholder="">
      {lang === "sv" ? "Utveckling: " : "Development: "}
      {field.placeholder[lang]}
    </span>
  );
}

export function hasLegalValue(field: LegalField) {
  return Boolean(publishableLegalValue(field)) || SHOW_LEGAL_PLACEHOLDERS;
}

/** Registered company details, in the order a reader looks for them. Empty items are left out. */
export function CompanyDetails({ fields, lang, className }: { fields: readonly LegalFieldId[]; lang: Lang; className?: string }) {
  const shown = fields.filter((id) => hasLegalValue(LEGAL_ENTITY[id]));
  if (!shown.length) return null;
  return (
    <dl className={className}>
      {shown.map((id) => (
        <div key={id}>
          <dt>{LEGAL_ENTITY[id].label[lang]}</dt>
          <dd><LegalValue field={LEGAL_ENTITY[id]} lang={lang} /></dd>
        </div>
      ))}
    </dl>
  );
}
