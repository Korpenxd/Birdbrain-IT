import { LEGAL_ENTITY, SHOW_LEGAL_PLACEHOLDERS, type LegalField, type LegalFieldId } from "../lib/company";

type Lang = "sv" | "en";

/** A confirmed legal detail, a marked placeholder in development, or nothing in production. */
export function LegalValue({ field, lang }: { field: LegalField; lang: Lang }) {
  if (field.value) return <>{field.value}</>;
  if (!SHOW_LEGAL_PLACEHOLDERS) return null;
  return (
    <span className="legal-placeholder" data-dev-placeholder="">
      {lang === "sv" ? "Utveckling: " : "Development: "}
      {field.placeholder[lang]}
    </span>
  );
}

export function hasLegalValue(field: LegalField) {
  return Boolean(field.value) || SHOW_LEGAL_PLACEHOLDERS;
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
