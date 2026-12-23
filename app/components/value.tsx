"use client";

import { Highlight } from "./highlight";
import { useLanguage } from "./site-shell";

function useFormat() {
  const { lang } = useLanguage();
  return { sv: lang === "sv" };
}

const caseStudies = [
  {
    source: "Jennifer Schultz Photography, Anchor Digital Design",
    href: "https://anchoradesign.com/jennifer-schultz-photography-case-study/",
    figure: { sv: "90 bokningar", en: "90 bookings" },
    mark: { sv: "90 bokade fotograferingar", en: "90 sessions booked" },
    sv: ["4–5 förfrågningar om dagen och 90 bokade fotograferingar, mot ett vanligt mål på ungefär 50 per år.", "Byråns egen fallstudie efter ny design, tydligare budskap och lokal SEO. Jämförelsen gäller ett mål, inte en uppmätt period före."],
    en: ["4–5 enquiries a day and 90 sessions booked, against a usual target of about 50 a year.", "The agency’s own case study after a new design, clearer messaging and local SEO. The comparison is with a target, not a measured earlier period."],
  },
  {
    source: "Vodafone, web.dev (2021)",
    href: "https://web.dev/case-studies/vodafone",
    figure: { sv: "+8 % försäljning", en: "+8% sales" },
    mark: { sv: "8 % mer försäljning", en: "8% more sales" },
    sv: ["8 % mer försäljning när en landningssida visade sitt huvudinnehåll ungefär 31 % snabbare.", "A/B-test med Vodafones egna siffror. Testets längd och statistiska säkerhet anges inte."],
    en: ["8% more sales when a landing page showed its main content about 31% faster.", "A/B test with Vodafone’s own figures. Test length and statistical significance are not stated."],
  },
  {
    source: "Rakuten 24, web.dev",
    href: "https://web.dev/case-studies/rakuten",
    figure: { sv: "+33 % konvertering", en: "+33% conversion" },
    mark: { sv: "33 % högre konvertering", en: "33% higher conversion" },
    sv: ["33 % högre konvertering och 53 % mer intäkt per besökare på en snabbare och stabilare landningssida under en månad.", "A/B-test med Rakutens egna siffror. Urvalets storlek anges inte, och det är stor e-handel."],
    en: ["33% higher conversion and 53% more revenue per visitor on a faster, more stable landing page over a month.", "A/B test with Rakuten’s own figures. Sample size is not stated, and it is a large online retailer."],
  },
];

/** Published results from other businesses, each led by its headline figure. */
export function CaseStudies() {
  const { sv } = useFormat();
  return (
    <div className="case-evidence">
      <ul>
        {caseStudies.map((item) => {
          const [result, limits] = sv ? item.sv : item.en;
          return (
            <li key={item.href}>
              <p className="case-evidence-figure">{sv ? item.figure.sv : item.figure.en}</p>
              <p><Highlight text={result} mark={sv ? item.mark.sv : item.mark.en} /></p>
              <details className="phone-fold">
                <summary>{sv ? "Så mättes det" : "How it was measured"}</summary>
                <p className="case-evidence-limits">{limits}</p>
              </details>
              <p className="case-evidence-source">
                <a href={item.href} rel="noreferrer">{item.source}</a>
              </p>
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
