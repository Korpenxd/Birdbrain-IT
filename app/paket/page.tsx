"use client";

import Link from "next/link";

import { useLanguage } from "../components/site-shell";
import { WEBSITE_PACKAGES } from "../lib/packages";

const packageFeatures = [
  {
    sv: [
      "Upp till 5 sidor",
      "Egen design, gjord för ditt företag",
      "Fungerar på mobil, surfplatta och dator",
      "Kontaktformulär",
      "Teknisk SEO, prestanda och tillgänglighet",
      "Diskreta standardövergångar och mikrointeraktioner",
      "Grundläggande analys och konverteringsmätning där det passar",
      "Två revisionsrundor",
      "30 dagars garanti efter lansering",
      "Normal leveranstid 2–4 veckor",
      "Ett språk",
    ],
    en: [
      "Up to 5 pages",
      "A design of your own, made for your business",
      "Works on mobile, tablet and desktop",
      "Contact form",
      "Technical SEO, performance and accessibility",
      "Subtle standard transitions and microinteractions",
      "Basic analytics and conversion tracking where appropriate",
      "Two revision rounds",
      "30-day post-launch guarantee",
      "Standard delivery in 2–4 weeks",
      "One language",
    ],
  },
  {
    sv: [
      "Upp till 10 sidor",
      "Allt som ingår i Webbpaket",
      "Redigering av utvalda delar av webbplatsen",
      "CMS-konfiguration och genomgång",
      "Två revisionsrundor",
      "30 dagars garanti efter lansering",
      "Normal leveranstid 2–4 veckor",
      "Ett språk",
    ],
    en: [
      "Up to 10 pages",
      "Everything included in Website Package",
      "Editing access for selected parts of the website",
      "CMS setup and handover",
      "Two revision rounds",
      "30-day post-launch guarantee",
      "Standard delivery in 2–4 weeks",
      "One language",
    ],
  },
];

// The two differences that usually decide the choice, shown before the full packages on phones.
const keyDifferences = [
  { sv: ["Antal sidor", "Upp till 5", "Upp till 10"], en: ["Pages", "Up to 5", "Up to 10"] },
  { sv: ["Redigera själv", "Ingår inte", "Utvalda delar"], en: ["Edit it yourself", "Not included", "Selected parts"] },
];

const comparison = [
  ["Antal sidor", "Upp till 5", "Upp till 10", "Number of pages", "Up to 5", "Up to 10"],
  ["Unik design", "Ja", "Ja", "Unique design", "Yes", "Yes"],
  ["Responsiv design", "Ja", "Ja", "Responsive design", "Yes", "Yes"],
  ["Teknisk SEO", "Ja", "Ja", "Technical SEO", "Yes", "Yes"],
  ["Prestanda och tillgänglighet", "Ja", "Ja", "Performance and accessibility", "Yes", "Yes"],
  ["Kontaktformulär", "Ja", "Ja", "Contact form", "Yes", "Yes"],
  ["Redigerbart innehåll", "Nej", "Utvalda delar", "Editable content", "No", "Selected areas"],
  ["CMS-genomgång", "Nej", "Ja", "CMS handover", "No", "Yes"],
  ["Revisionsrundor", "2", "2", "Revision rounds", "2", "2"],
  ["Publicering och överlämning", "Ja", "Ja", "Launch and handover", "Yes", "Yes"],
  ["30 dagars garanti", "Ja", "Ja", "30-day guarantee", "Yes", "Yes"],
] as const;

const exclusions = [
  ["Full textproduktion", "Lätt hjälp med struktur och formulering ingår, men färdig copywriting prissätts separat.", "Full copywriting", "Light help with structure and wording is included; finished copywriting is priced separately."],
  ["Större innehållsmigrering", "Några bilder och textstycken går bra, men omfattande flytt från en gammal webbplats prissätts separat.", "Large content migrations", "A few images and paragraphs are fine; substantial migration from an old website is priced separately."],
  ["Flera språk", "Ett språk ingår. Ytterligare språk hanteras som ett tillägg eller skräddarsytt projekt.", "Multiple languages", "One language is included. Additional languages are handled as an add-on or custom project."],
  ["Juridiska texter", "Jag kan publicera material du lämnar, men ger inte juridisk rådgivning eller ansvarar för att formulera villkoren.", "Legal text", "I can publish supplied material, but do not provide legal advice or take responsibility for drafting your terms."],
  ["Avancerad funktionalitet", "Bokning, e-handel, konton och integrationer går via ett skräddarsytt projekt.", "Advanced functionality", "Booking, e-commerce, accounts and integrations are handled as a custom project."],
  ["Löpande underhåll", "Ingår inte obegränsat i webbplatspriset, men kan avtalas separat efter lansering.", "Ongoing maintenance", "Not included indefinitely in the website price, but can be arranged separately after launch."],
] as const;

const terms = [
  ["Leveranstid", "Normalt 2–4 veckor", "Tiden räknas från projektstart och förutsätter att material och återkoppling lämnas enligt plan.", "Delivery", "Normally 2–4 weeks", "Timing starts at project kickoff and assumes materials and feedback are provided as agreed."],
  ["Express", "1–2 veckor, +25 %", "Kan erbjudas i mån av tillgänglighet och om allt material finns klart.", "Express", "1–2 weeks, +25%", "May be offered when my schedule allows and all materials are ready."],
  ["Betalning", "50 % vid start, 50 % före lansering", "Första halvan faktureras vid projektstart. Resten betalas när webbplatsen är färdig och godkänd för lansering.", "Payment", "50% at start, 50% before launch", "The first half is invoiced at project start. The rest is paid when the website is finished and approved for launch."],
  ["Garanti", "30 dagar efter lansering", "Om något jag har byggt inte fungerar enligt den bekräftade leveransen rättar jag det. Det räknas som ett garantiärende och förbrukar inte tiden för mindre justeringar.", "Guarantee", "30 days after launch", "If something I built does not work according to the confirmed delivery, I correct it. This is treated as a guarantee matter and does not use the minor-adjustment allowance."],
  ["Mindre justeringar", "Upp till 60 minuter ingår", "Gäller totalt under de första 30 dagarna, för exempelvis en mindre textändring, bildbyte, avståndsjustering eller visuell detalj. Nya sidor, funktioner, omdesign, större innehållsarbete och integrationer ingår inte.", "Minor adjustments", "Up to 60 minutes included", "Total for the first 30 days, for example a small wording change, image replacement, spacing tweak or visual detail. New pages, functionality, redesigns, major content work and integrations are not included."],
] as const;

const processSteps = [
  ["Välj och berätta", "Välj paket och beskriv verksamheten, målet och det material som redan finns.", "Choose and tell me", "Choose a package and describe your business, goals and available material."],
  ["Bekräfta och starta", "Vi bekräftar omfattningen. När 50 % är betalt bokas projektet in.", "Confirm and start", "We confirm the scope. Your project is scheduled once the first 50% is paid."],
  ["Design och revision", "Jag tar fram webbplatsen och vi går igenom två samlade revisionsrundor.", "Design and revision", "I create the website and we work through two consolidated revision rounds."],
  ["Godkänn och lansera", "Efter godkännande betalas resterande 50 %. Därefter publiceras webbplatsen och lämnas över.", "Approve and launch", "After approval, the remaining 50% is paid. The website is then published and handed over."],
] as const;

const faqs = [
  ["Är webbplatsen byggd från en färdig mall?", "Nej. Det fasta priset sätter omfattningen, men designen tas fram för ditt företag, ditt innehåll och din målgrupp.", "Is the website built from a ready-made template?", "No. The fixed price defines the scope, but the design is created for your business, content and audience."],
  ["Vad händer om jag behöver fler funktioner?", "Då planerar vi ett skräddarsytt projekt. Webbplatsplaneraren hjälper dig att beskriva behovet och skapa en tydlig första brief.", "What if I need more functionality?", "We then plan a custom project. The Website Planner helps you describe your needs and create a clear initial brief."],
  ["Måste jag redan ha domän eller webbhotell?", "Nej. Jag hjälper dig att välja, sätta upp och koppla tjänsterna i konton som du själv äger. Kostnaden för tjänsterna betalas separat.", "Do I need a domain or hosting already?", "No. I help you choose, set up and connect the services in accounts you own. Service fees are paid separately."],
  ["Kan jag ändra webbplatsen själv?", "I Webbpaket Plus får du redigera utvalda delar via CMS. Webbpaket kan byggas ut med detta efter separat överenskommelse.", "Can I edit the website myself?", "Website Package Plus includes CMS access for selected areas. This can be added to Website Package by separate agreement."],
  ["Vad behöver jag skicka innan projektet börjar?", "Befintliga texter, bilder och eventuell grafisk profil hjälper. Du får rimlig vägledning kring struktur och vilket material som behövs.", "What do I need to send before the project starts?", "Existing text, images and visual identity material help. You receive reasonable guidance on structure and the material needed."],
  ["Vad innebär två revisionsrundor?", "Varje runda samlar din återkoppling i ett tydligt underlag. Det är två samlade genomgångar, inte två enskilda småändringar.", "What do two revision rounds mean?", "Each round groups your feedback into one clear set. They are two consolidated reviews, not two individual small edits."],
  ["Vad händer efter lanseringen?", "Du får överlämning och 30 dagars garanti. Fel rättas som garantiärenden och upp till 60 minuter ingår för mindre justeringar. Fortsatt arbete avtalas separat.", "What happens after launch?", "You receive a handover and 30-day guarantee. Defects are handled as guarantee matters, with up to 60 minutes for minor adjustments. Further work is agreed separately."],
] as const;

export default function PackagePage() {
  const { lang } = useLanguage();
  const sv = lang === "sv";

  return (
    <main className="page-shell inner-page package-page">
      <section className="package-hero">
        <h1>{sv ? "Webbplats till fast pris" : "A website at a fixed price"}</h1>
        <p>
          {sv
            ? "Två paket för småföretag som vill ha en professionell webbplats utan otydliga offerter. Du vet från början vad som ingår, vad det kostar och hur projektet går till."
            : "Two packages for small businesses that want a professional website without vague quotes. You know from the start what is included, what it costs and how the project works."}
        </p>
      </section>

      <table className="package-glance">
        <caption>{sv ? "Paketen i korthet" : "The packages at a glance"}</caption>
        <thead>
          <tr>
            <td />
            {WEBSITE_PACKAGES.map((item) => (
              <th scope="col" key={item.id}>
                {sv ? item.name.sv : item.name.en}
                <span>{item.priceExVat} {sv ? "exkl. moms" : "excl. VAT"}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {keyDifferences.map((row) => {
            const [label, base, plus] = sv ? row.sv : row.en;
            return (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{base}</td>
                <td>{plus}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <section className="package-grid" aria-label={sv ? "Webbpaket" : "Website packages"}>
        {WEBSITE_PACKAGES.map((item, index) => (
          <article className={`package-card package-card-${index === 0 ? "base" : "plus"}`} key={item.id}>
            <div className="package-card-heading">
              <h2>{sv ? item.name.sv : item.name.en}</h2>
              <p className="package-card-for">{index === 0 ? (sv ? "För en tydlig företagswebbplats" : "For a clear business website") : (sv ? "För mer innehåll och egen redigering" : "For more content and editing access")}</p>
              <p className="package-price"><strong>{item.priceExVat}</strong> <span>{sv ? "exkl. moms" : "excl. VAT"}</span></p>
              <p className="package-vat-price">{item.priceIncVat} {sv ? "inkl. moms" : "incl. VAT"}</p>
              <p className="package-card-description">{index === 0 ? (sv ? "För mindre företag som vill ha en komplett, professionell webbplats utan onödig komplexitet." : "For small businesses that want a complete, professional website without unnecessary complexity.") : (sv ? "För större webbplatser eller verksamheter som vill kunna uppdatera utvalt innehåll själva." : "For larger websites or businesses that want to update selected content themselves.")}</p>
            </div>
            <ul className="package-feature-list">
              {(sv ? packageFeatures[index].sv : packageFeatures[index].en).map((feature) => <li key={feature}>{feature}</li>)}
            </ul>
            <Link className="button button-primary" href={item.contactHref}>
              {sv ? `Välj ${item.name.sv}` : `Choose ${item.name.en}`}
            </Link>
          </article>
        ))}
      </section>

      <section className="package-principle package-section">
        <h2>{sv ? "Priset är fast, designen är din egen" : "The price is fixed, the design is your own"}</h2>
        <p>{sv ? "Det fasta priset bestämmer omfattning, funktioner och kostnad. Utseendet bestämmer vi utifrån ditt företag, ditt innehåll, din målgrupp och dina mål. Jag återanvänder inte samma layout från kund till kund." : "The fixed price sets the scope, the features and the cost. The design is shaped by your business, content, audience and goals. I don’t reuse the same layout from client to client."}</p>
      </section>

      <section className="package-section" aria-labelledby="comparison-title">
        <h2 id="comparison-title">{sv ? "Vilket paket passar?" : "Which package is right for you?"}</h2>
        <div className="package-table-wrap">
          <table className="package-table">
            <thead><tr><th scope="col">{sv ? "Omfattning" : "Scope"}</th><th scope="col">{sv ? "Webbpaket" : "Website Package"}</th><th scope="col">{sv ? "Webbpaket Plus" : "Website Package Plus"}</th></tr></thead>
            <tbody>
              {comparison.map((row) => (
                <tr key={row[0]}>
                  <th scope="row">{sv ? row[0] : row[3]}</th>
                  <td data-package={sv ? "Webbpaket" : "Website Package"}>{sv ? row[1] : row[4]}</td>
                  <td data-package={sv ? "Webbpaket Plus" : "Website Package Plus"}>{sv ? row[2] : row[5]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="package-section" aria-labelledby="process-title">
        <h2 id="process-title">{sv ? "Från val till lansering" : "From choice to launch"}</h2>
        <ol className="step-list">
          {processSteps.map(([svTitle, svCopy, enTitle, enCopy], index) => <li key={svTitle}><span aria-hidden="true">{index + 1}</span><h3>{sv ? svTitle : enTitle}</h3><p>{sv ? svCopy : enCopy}</p></li>)}
        </ol>
      </section>

      <section className="package-section package-split" aria-labelledby="terms-title">
        <h2 id="terms-title">{sv ? "Leverans, betalning och garanti" : "Delivery, payment and guarantee"}</h2>
        <dl className="package-terms">
          {terms.map(([svTerm, svValue, svCopy, enTerm, enValue, enCopy]) => (
            <div key={svTerm}>
              <dt>{sv ? svTerm : enTerm}</dt>
              <dd><strong>{sv ? svValue : enValue}</strong> {sv ? svCopy : enCopy}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="package-section package-split" aria-labelledby="outside-title">
        <div>
          <h2 id="outside-title">{sv ? "Det här ingår inte" : "What is not included"}</h2>
          <p>{sv ? "Följande kräver en separat bedömning och offert." : "The following require a separate assessment and quotation."}</p>
        </div>
        <dl className="package-exclusions">
          {exclusions.map(([svTerm, svCopy, enTerm, enCopy]) => (
            <div key={svTerm}>
              <dt>{sv ? svTerm : enTerm}</dt>
              <dd>{sv ? svCopy : enCopy}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="package-section package-split package-faq" aria-labelledby="faq-title">
        <h2 id="faq-title">{sv ? "Vanliga frågor" : "Frequently asked questions"}</h2>
        <div className="package-faq-list">
          {faqs.map(([svQuestion, svAnswer, enQuestion, enAnswer]) => <details key={svQuestion}><summary>{sv ? svQuestion : enQuestion}</summary><p>{sv ? svAnswer : enAnswer}</p></details>)}
        </div>
      </section>

      <section className="closing-cta">
        <div>
          <h2>{sv ? "Behöver du något utöver paketen?" : "Need something beyond the packages?"}</h2>
          <p>{sv ? "E-handel, bokning, konton, integrationer, avancerade animationer, flera språk, större webbplatser och webbappar planeras som skräddarsydda projekt. Börja med planeraren eller hör av dig direkt." : "E-commerce, booking, accounts, integrations, advanced animation, multiple languages, larger websites and web apps are planned as custom projects. Start with the planner or get in touch directly."}</p>
        </div>
        <div className="closing-cta-actions">
          <Link className="button button-outline" href="/verktyg">{sv ? "Planera ett skräddarsytt projekt" : "Plan a custom project"}</Link>
          <Link href="/kontakt">{sv ? "Kontakta mig" : "Contact me"}</Link>
        </div>
      </section>
    </main>
  );
}
