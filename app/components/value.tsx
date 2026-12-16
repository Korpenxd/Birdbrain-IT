"use client";

import Link from "next/link";
import { useId, useState } from "react";

import { WEBSITE_PACKAGES } from "../lib/packages";
import { calculateValue, EXAMPLE_ASSUMPTIONS, paybackOutcome, type ValueAssumptions } from "../lib/value-model";
import { Arrow, useLanguage } from "./site-shell";

function useFormat() {
  const { lang } = useLanguage();
  const sv = lang === "sv";
  const number = (value: number, digits = 0) =>
    new Intl.NumberFormat(sv ? "sv-SE" : "en-GB", { maximumFractionDigits: digits }).format(value);
  const money = (value: number) => (sv ? `${number(Math.round(value))} kr` : `SEK ${number(Math.round(value))}`);
  return { sv, number, money };
}

/**
 * A made-up small business, from visitors to what is left after variable costs.
 * The narrowing band is decoration; the numbers are in the list itself.
 */
export function ValueJourney() {
  const { sv, number, money } = useFormat();
  const example = EXAMPLE_ASSUMPTIONS;
  const result = calculateValue(example);
  const stages = [
    { value: number(example.visitorsPerMonth), label: sv ? "besök på en månad" : "visits in a month" },
    { value: number(result.enquiries), label: sv ? `hör av sig (${example.enquiryRate} %)` : `get in touch (${example.enquiryRate}%)` },
    { value: number(result.customers), label: sv ? "blir betalande kunder" : "become paying customers" },
    { value: money(result.revenue), label: sv ? `i intäkt (${money(example.valuePerCustomer)} per kund)` : `in revenue (${money(example.valuePerCustomer)} each)` },
  ];

  return (
    <figure className="value-journey">
      <figcaption>
        <span className="value-tag">{sv ? "Påhittat exempel" : "Made-up example"}</span>
        {sv
          ? "Ett litet hantverksföretag. Siffrorna är antaganden som visar hur det hänger ihop, inte ett löfte om resultat."
          : "A small trades business. The figures are assumptions that show how it fits together, not a promise of results."}
      </figcaption>
      <div className="value-journey-track">
        <ol>
          {stages.map((stage) => (
            <li key={stage.label}>
              <strong>{stage.value}</strong>
              <span>{stage.label}</span>
            </li>
          ))}
        </ol>
        <svg className="value-journey-band" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="value-band" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" style={{ stopColor: "var(--value-from)" }} />
              <stop offset="1" style={{ stopColor: "var(--value-to)" }} />
            </linearGradient>
          </defs>
          <path d="M0 0 L250 18 L500 36 L750 42 L1000 44 L1000 56 L750 58 L500 64 L250 82 L0 100 Z" fill="url(#value-band)" />
        </svg>
      </div>
      <p className="value-journey-profit">
        <strong>{money(result.contribution)}</strong>{" "}
        {sv
          ? `blir kvar efter material och andra rörliga kostnader (${example.contributionMargin} %). Det är det beloppet, inte intäkten, som ska bära kostnaden för webbplatsen.`
          : `is left after materials and other variable costs (${example.contributionMargin}%). That amount, not the revenue, is what has to carry the cost of the website.`}
      </p>
      <Link className="text-link" href="/paket#varde">
        {sv ? "Räkna med dina egna siffror" : "Try it with your own figures"} <Arrow />
      </Link>
    </figure>
  );
}

type Field = { key: keyof ValueAssumptions; sv: string; en: string; hintSv?: string; hintEn?: string; step: number; max?: number };

const fields: Field[] = [
  { key: "visitorsPerMonth", sv: "Besök per månad", en: "Visits per month", step: 10 },
  { key: "enquiryRate", sv: "Andel som hör av sig (%)", en: "Share who get in touch (%)", step: 0.5, max: 100 },
  { key: "closeRate", sv: "Andel förfrågningar som blir kunder (%)", en: "Enquiries that become customers (%)", step: 1, max: 100 },
  { key: "websiteShare", sv: "Andel som kommer tack vare webbplatsen (%)", en: "Share who come because of the website (%)", hintSv: "Några hade kanske hittat dig ändå.", hintEn: "Some might have found you anyway.", step: 5, max: 100 },
  { key: "valuePerCustomer", sv: "Intäkt per kund (kr, exkl. moms)", en: "Revenue per customer (SEK, excl. VAT)", step: 100 },
  { key: "contributionMargin", sv: "Kvar efter rörliga kostnader (%)", en: "Left after variable costs (%)", hintSv: "Täckningsbidrag: det som blir kvar efter material och liknande.", hintEn: "Contribution margin: what remains after materials and similar costs.", step: 5, max: 100 },
];

/** Optional deeper exploration on the package page. Nothing is stored or sent. */
export function ValueCalculator() {
  const { sv, number, money } = useFormat();
  const id = useId();
  const [values, setValues] = useState<ValueAssumptions>({ ...EXAMPLE_ASSUMPTIONS, websiteShare: 50 });
  const result = calculateValue(values);
  const outcome = paybackOutcome(result);
  const update = (key: keyof ValueAssumptions, raw: string) => {
    const parsed = Number.parseFloat(raw.replace(",", "."));
    setValues((current) => ({ ...current, [key]: Number.isFinite(parsed) ? parsed : 0 }));
  };

  return (
    <details className="value-calculator">
      <summary>{sv ? "Räkna med egna siffror" : "Try your own figures"}</summary>
      <p className="value-note" role="note">
        <strong>{sv ? "Alla siffror är antaganden, inte en prognos." : "Every figure is an assumption, not a forecast."}</strong>{" "}
        {sv
          ? "Startvärdena är påhittade. Byt dem mot det som stämmer för din verksamhet. Inget du skriver sparas eller skickas."
          : "The starting values are made up. Replace them with what fits your business. Nothing you enter is stored or sent."}
      </p>
      <div className="value-calculator-grid">
        <div className="value-inputs">
          {fields.map((field) => (
            <label key={field.key} htmlFor={`${id}-${field.key}`}>
              <span>
                {sv ? field.sv : field.en}
                {field.hintSv ? <small>{sv ? field.hintSv : field.hintEn}</small> : null}
              </span>
              <input
                id={`${id}-${field.key}`}
                type="number"
                inputMode="decimal"
                min={0}
                max={field.max}
                step={field.step}
                value={values[field.key]}
                onChange={(event) => update(field.key, event.target.value)}
              />
            </label>
          ))}
          <label htmlFor={`${id}-investment`}>
            <span>{sv ? "Engångskostnad för webbplatsen (exkl. moms)" : "One-time website cost (excl. VAT)"}</span>
            <select id={`${id}-investment`} value={values.investment} onChange={(event) => update("investment", event.target.value)}>
              {WEBSITE_PACKAGES.map((item) => (
                <option key={item.id} value={item.priceExVatValue}>
                  {sv ? item.name.sv : item.name.en}, {item.priceExVat}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="value-outputs" aria-live="polite">
          <dl>
            <div><dt>{sv ? "Förfrågningar per månad" : "Enquiries per month"}</dt><dd>{number(result.enquiries, 1)}</dd></div>
            <div><dt>{sv ? "Betalande kunder" : "Paying customers"}</dt><dd>{number(result.customers, 1)}</dd></div>
            <div><dt>{sv ? "Varav tack vare webbplatsen" : "Of which because of the website"}</dt><dd>{number(result.websiteCustomers, 1)}</dd></div>
            <div><dt>{sv ? "Intäkt från dem per månad" : "Revenue from them per month"}</dt><dd>{money(result.revenue)}</dd></div>
            <div><dt>{sv ? "Kvar efter rörliga kostnader" : "Left after variable costs"}</dt><dd>{money(result.contribution)}</dd></div>
          </dl>
          {outcome === "no-margin" ? (
            <p className="value-cover">
              {sv
                ? "Med de här antagandena blir inget kvar per kund efter rörliga kostnader, så engångskostnaden täcks inte oavsett antal kunder."
                : "With these assumptions nothing is left per customer after variable costs, so the one-time cost is not covered by any number of customers."}
            </p>
          ) : (
            <>
              <p className="value-cover">
                {sv
                  ? <>Brytpunkt: <strong>{number(result.customersToCover ?? 0)} kunder</strong> tack vare webbplatsen täcker engångskostnaden, eftersom varje kund lämnar {money(result.contributionPerCustomer)}.</>
                  : <>Break-even point: <strong>{number(result.customersToCover ?? 0)} customers</strong> because of the website cover the one-time cost, as each leaves {money(result.contributionPerCustomer)}.</>}
              </p>
              <p className="value-cover">
                {outcome === "projected"
                  ? (sv
                    ? <>Med de här antagandena tar det ungefär <strong>{number(result.monthsToCover ?? 0, 1)} månader</strong> att nå dit.</>
                    : <>With these assumptions it takes about <strong>{number(result.monthsToCover ?? 0, 1)} months</strong> to get there.</>)
                  : (sv
                    ? "Med de här antagandena ger webbplatsen inga kunder, så engångskostnaden täcks inte."
                    : "With these assumptions the website brings no customers, so the one-time cost is not recovered.")}
              </p>
            </>
          )}
          <p className="value-small">
            {sv
              ? "Löpande kostnader för domän, drift och eventuellt underhåll kommer till och ingår inte här."
              : "Recurring costs for the domain, hosting and any maintenance come on top and are not included here."}
          </p>
        </div>
      </div>
    </details>
  );
}

const caseStudies = [
  {
    source: "Jennifer Schultz Photography, Anchor Digital Design",
    href: "https://anchoradesign.com/jennifer-schultz-photography-case-study/",
    sv: ["4–5 förfrågningar om dagen och 90 bokade fotograferingar, mot ett vanligt mål på ungefär 50 per år.", "Byråns egen fallstudie efter ny design, tydligare budskap och lokal SEO. Jämförelsen gäller ett mål, inte en uppmätt period före."],
    en: ["4–5 enquiries a day and 90 sessions booked, against a usual target of about 50 a year.", "The agency’s own case study after a new design, clearer messaging and local SEO. The comparison is with a target, not a measured earlier period."],
  },
  {
    source: "Vodafone, web.dev (2021)",
    href: "https://web.dev/case-studies/vodafone",
    sv: ["8 % mer försäljning när en landningssida visade sitt huvudinnehåll ungefär 31 % snabbare.", "A/B-test med Vodafones egna siffror. Testets längd och statistiska säkerhet anges inte."],
    en: ["8% more sales when a landing page showed its main content about 31% faster.", "A/B test with Vodafone’s own figures. Test length and statistical significance are not stated."],
  },
  {
    source: "Rakuten 24, web.dev",
    href: "https://web.dev/case-studies/rakuten",
    sv: ["33 % högre konvertering och 53 % mer intäkt per besökare på en snabbare och stabilare landningssida under en månad.", "A/B-test med Rakutens egna siffror. Urvalets storlek anges inte, och det är stor e-handel."],
    en: ["33% higher conversion and 53% more revenue per visitor on a faster, more stable landing page over a month.", "A/B test with Rakuten’s own figures. Sample size is not stated, and it is a large online retailer."],
  },
];

export function CaseStudies() {
  const { sv } = useFormat();
  return (
    <div className="case-evidence">
      <h3>{sv ? "Vad andra har mätt" : "What others have measured"}</h3>
      <ul>
        {caseStudies.map((item) => {
          const [result, limits] = sv ? item.sv : item.en;
          return (
            <li key={item.href}>
              <p className="case-evidence-source">
                <a href={item.href} rel="noreferrer">{item.source}</a>
              </p>
              <p>{result}</p>
              <p className="case-evidence-limits">{limits}</p>
            </li>
          );
        })}
      </ul>
      <p className="case-evidence-attribution">
        {sv
          ? "Resultaten är andra företags och byråers egna. Birdbrain IT har inte tagit fram dem, och de är ingen garanti för liknande resultat."
          : "These results belong to other companies and agencies. Birdbrain IT did not produce them, and they are no guarantee of similar results."}
      </p>
    </div>
  );
}
