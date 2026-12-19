"use client";

import Link from "next/link";

import { Arrow, useLanguage } from "../components/site-shell";
import { CaseStudies, ValueCalculator } from "../components/value";
import { WEBSITE_PACKAGES } from "../lib/packages";
import { CAPABILITIES, EVALUATION_TEXT } from "../lib/release-profile";

// Each line leads with what the customer gets, then why it matters.
const packageFeatures: Array<{ sv: Array<[string, string]>; en: Array<[string, string]> }> = [
  {
    sv: [
      ["1–2 sidor", "Allt en ny kund behöver veta, samlat och lätt att hitta."],
      ["Egen design", "Gjord för ditt företag, inte en färdig mall."],
      ["Fungerar i mobilen", "Där de flesta först möter dig."],
      ["Lätt att kontakta dig", "Kontaktformulär och klickbara uppgifter."],
      ["Grund för att synas i sökmotorer", "Sidtitlar, beskrivningar och en struktur som sökmotorer förstår."],
      ["Snabb, säker och tillgänglig", "Samma kvalitetsgrund som i Plus."],
      ["En revisionsrunda och 30 dagars garanti", "Fel rättas utan att räknas som revision."],
    ],
    en: [
      ["1–2 pages", "Everything a new customer needs to know, in one easy place."],
      ["A design of your own", "Made for your business, not a ready-made template."],
      ["Works on a phone", "Where most people first meet you."],
      ["Easy to contact you", "A contact form and clickable details."],
      ["A foundation for search visibility", "Page titles, descriptions and a structure search engines understand."],
      ["Fast, secure and accessible", "The same quality foundation as Plus."],
      ["One revision round and a 30-day guarantee", "Defects are fixed without counting as a revision."],
    ],
  },
  {
    sv: [
      ["Upp till 10 sidor", "En sida per tjänst, ort eller målgrupp, så fler sökningar leder till dig."],
      ["Redigera själv", "Uppdatera texter och bilder i utvalda delar utan att beställa en ändring."],
      ["Planering av kundresan", "Vilka frågor kunderna har och i vilken ordning, så fler besök blir förfrågningar."],
      ["Mätning av förfrågningar", "Se vilka sidor som leder till kontakt."],
      ["Fler visuella detaljer", "Rörelse och övergångar som ger en mer personlig karaktär."],
      ["Samma grund som Webbpaket", "Mobil, sökbarhet, snabbhet, säkerhet och tillgänglighet."],
      ["Två revisionsrundor och 30 dagars garanti", "Fel rättas utan att räknas som revision."],
    ],
    en: [
      ["Up to 10 pages", "A page for each service, area or audience, so more searches lead to you."],
      ["Edit it yourself", "Update text and images in selected areas without ordering a change."],
      ["Customer journey planning", "What your customers ask and in what order, so more visits become enquiries."],
      ["Enquiry tracking", "See which pages lead to contact."],
      ["More visual detail", "Motion and transitions that give a more personal character."],
      ["The same foundation as Website Package", "Mobile, search visibility, speed, security and accessibility."],
      ["Two revision rounds and a 30-day guarantee", "Defects are fixed without counting as a revision."],
    ],
  },
];

// The differences that usually decide the choice, shown before the full packages on phones.
const keyDifferences = [
  { sv: ["Sidor", "1–2", "Upp till 10"], en: ["Pages", "1–2", "Up to 10"] },
  { sv: ["Redigera själv", "Efter överenskommelse", "Utvalda delar"], en: ["Edit it yourself", "By agreement", "Selected parts"] },
  { sv: ["Revisionsrundor", "1", "2"], en: ["Revision rounds", "1", "2"] },
];

const comparison = [
  ["Sidor", "1–2", "Upp till 10", "Pages", "1–2", "Up to 10"],
  ["Egen design", "Ja", "Ja", "A design of your own", "Yes", "Yes"],
  ["Mobil, sökbarhet, snabbhet, säkerhet och tillgänglighet", "Ja", "Ja", "Mobile, search visibility, speed, security and accessibility", "Yes", "Yes"],
  ["Kontaktformulär", "Ja", "Ja", "Contact form", "Yes", "Yes"],
  ["Väg från besök till förfrågan", "En tydlig väg till kontakt", "Planerad för flera tjänster och målgrupper", "Path from visit to enquiry", "One clear route to contact", "Planned for several services and audiences"],
  ["Uppföljning av förfrågningar", "Via formuläret", "Mätning per sida", "Following up enquiries", "Through the form", "Tracking per page"],
  ["Redigera innehåll själv", "Efter överenskommelse", "Utvalda delar", "Edit content yourself", "By agreement", "Selected areas"],
  ["Revisionsrundor", "1", "2", "Revision rounds", "1", "2"],
  ["Normal leveranstid", "1–2 veckor", "3–5 veckor", "Usual delivery", "1–2 weeks", "3–5 weeks"],
  ["Publicering, överlämning och 30 dagars garanti", "Ja", "Ja", "Launch, handover and 30-day guarantee", "Yes", "Yes"],
] as const;

const exclusions = [
  ["Full textproduktion", "Lätt hjälp med struktur och formulering ingår, men färdig copywriting prissätts separat.", "Full copywriting", "Light help with structure and wording is included; finished copywriting is priced separately."],
  ["Större innehållsmigrering", "Några bilder och textstycken går bra, men omfattande flytt från en gammal webbplats prissätts separat.", "Large content migrations", "A few images and paragraphs are fine; substantial migration from an old website is priced separately."],
  ["Flera språk", "Ett språk ingår. Ytterligare språk hanteras som ett tillägg eller skräddarsytt projekt.", "Multiple languages", "One language is included. Additional languages are handled as an add-on or custom project."],
  ["Juridiska texter", "Jag kan publicera material du lämnar, men ger inte juridisk rådgivning eller ansvarar för att formulera villkoren.", "Legal text", "I can publish supplied material, but do not provide legal advice or take responsibility for drafting your terms."],
  ["Avancerad funktionalitet", "Bokning, e-handel, konton och integrationer går via ett skräddarsytt projekt.", "Advanced functionality", "Booking, e-commerce, accounts and integrations are handled as a custom project."],
  ["Löpande underhåll", "Frivilligt. Kan avtalas separat efter lansering.", "Ongoing maintenance", "Optional. Can be arranged separately after launch."],
  ["Byte till Plus i efterhand", "Offereras individuellt utifrån vad som kan återanvändas från den befintliga webbplatsen.", "Moving to Plus later", "Quoted individually, based on what can be reused from the existing website."],
] as const;

const terms = [
  ["Engångskostnad", "Paketpriset betalas en gång", "Det täcker design, utveckling och lansering. Domän, drift och eventuellt underhåll är löpande kostnader som betalas separat, i konton du själv äger.", "One-time cost", "The package price is paid once", "It covers design, development and launch. The domain, hosting and any maintenance are recurring costs paid separately, in accounts you own."],
  ["Leveranstid", "Normalt 1–2 veckor för Webbpaket och 3–5 veckor för Plus", "Tiden räknas från projektstart och förutsätter att omfattningen är bekräftad och att material och återkoppling lämnas enligt plan.", "Delivery", "Normally 1–2 weeks for Website Package and 3–5 weeks for Plus", "Timing starts at project kickoff and assumes an agreed scope, with materials and feedback provided as planned."],
  ["Express", "+25 %", "Kortare leveranstid kan erbjudas i mån av tillgänglighet och om allt material finns klart.", "Express", "+25%", "A shorter delivery may be offered when my schedule allows and all materials are ready."],
  ["Revisionsrundor", "1 i Webbpaket, 2 i Plus", "En runda samlar all din återkoppling i ett underlag. Fel som jag rättar räknas inte som revision.", "Revision rounds", "1 in Website Package, 2 in Plus", "A round gathers all your feedback into one set. Defects I correct do not count as a revision."],
  ["Betalning", "50 % vid start, 50 % före lansering", "Första halvan faktureras vid projektstart. Resten betalas när webbplatsen är färdig och godkänd för lansering.", "Payment", "50% at start, 50% before launch", "The first half is invoiced at project start. The rest is paid when the website is finished and approved for launch."],
  ["Garanti", "30 dagar efter lansering", "Om något jag har byggt inte fungerar enligt den bekräftade leveransen rättar jag det. Det räknas som ett garantiärende och förbrukar inte tiden för mindre justeringar.", "Guarantee", "30 days after launch", "If something I built does not work according to the confirmed delivery, I correct it. This is treated as a guarantee matter and does not use the minor-adjustment allowance."],
  ["Mindre justeringar", "Upp till 60 minuter ingår", "Gäller totalt under de första 30 dagarna, för exempelvis en mindre textändring, bildbyte, avståndsjustering eller visuell detalj. Nya sidor, funktioner, omdesign, större innehållsarbete och integrationer ingår inte.", "Minor adjustments", "Up to 60 minutes included", "Total for the first 30 days, for example a small wording change, image replacement, spacing tweak or visual detail. New pages, functionality, redesigns, major content work and integrations are not included."],
] as const;

const processSteps = [
  ["Välj och berätta", "Välj paket och beskriv verksamheten, målet och det material som redan finns.", "Choose and tell me", "Choose a package and describe your business, goals and available material."],
  ["Bekräfta och starta", "Vi bekräftar omfattningen. När 50 % är betalt bokas projektet in.", "Confirm and start", "We confirm the scope. Your project is scheduled once the first 50% is paid."],
  ["Design och revision", "Jag tar fram webbplatsen och vi går igenom en samlad revisionsrunda i Webbpaket eller två i Plus.", "Design and revision", "I create the website and we work through one consolidated revision round in Website Package or two in Plus."],
  ["Godkänn och lansera", "Efter godkännande betalas resterande 50 %. Därefter publiceras webbplatsen och lämnas över.", "Approve and launch", "After approval, the remaining 50% is paid. The website is then published and handed over."],
] as const;

const faqs = [
  ["Arbetar du med privatpersoner?", "Nej, just nu arbetar jag bara med företag. Har du enskild firma och köper webbplatsen för din verksamhet är du varmt välkommen.", "Do you work with private individuals?", "No, for now I work only with businesses. If you are a sole trader buying the website for your business, you are very welcome."],
  ["Är webbplatsen byggd från en färdig mall?", "Nej. Det fasta priset sätter omfattningen, men designen tas fram för ditt företag, ditt innehåll och din målgrupp.", "Is the website built from a ready-made template?", "No. The fixed price defines the scope, but the design is created for your business, content and audience."],
  ["Vad händer om jag behöver fler funktioner?", "Då planerar vi ett skräddarsytt projekt. Webbplatsplaneraren hjälper dig att beskriva behovet och skapa en tydlig första brief.", "What if I need more functionality?", "We then plan a custom project. The Website Planner helps you describe your needs and create a clear initial brief."],
  ["Måste jag redan ha domän eller webbhotell?", "Nej. Jag hjälper dig att välja, sätta upp och koppla tjänsterna i konton som du själv äger. Kostnaden för tjänsterna betalas separat.", "Do I need a domain or hosting already?", "No. I help you choose, set up and connect the services in accounts you own. Service fees are paid separately."],
  ["Kan jag ändra webbplatsen själv?", "I Webbpaket Plus får du redigera utvalda delar via CMS. Webbpaket kan byggas ut med detta efter separat överenskommelse.", "Can I edit the website myself?", "Website Package Plus includes CMS access for selected areas. This can be added to Website Package by separate agreement."],
  ["Vad behöver jag skicka innan projektet börjar?", "Befintliga texter, bilder och eventuell grafisk profil hjälper. Du får rimlig vägledning kring struktur och vilket material som behövs.", "What do I need to send before the project starts?", "Existing text, images and visual identity material help. You receive reasonable guidance on structure and the material needed."],
  ["Hur fungerar revisionsrundorna?", "En runda samlar all din återkoppling i ett tydligt underlag, inte enskilda småändringar. Webbpaket har en runda och Plus två. Fel som jag rättar räknas inte som revision.", "How do the revision rounds work?", "A round gathers all your feedback into one clear set, not individual small edits. Website Package has one round and Plus has two. Defects I correct do not count as a revision."],
  ["Vad kostar webbplatsen efter lanseringen?", "Paketpriset är en engångskostnad. Domän och drift betalar du direkt till leverantörerna, i konton du själv äger. Underhåll är frivilligt och avtalas separat om du vill ha det.", "What does the website cost after launch?", "The package price is a one-time cost. You pay for the domain and hosting directly to the providers, in accounts you own. Maintenance is optional and agreed separately if you want it."],
  ["Kan jag gå över till Plus senare?", "Ja. Bytet offereras individuellt utifrån vad som kan återanvändas från den webbplats du redan har.", "Can I move to Plus later?", "Yes. The move is quoted individually, based on what can be reused from the website you already have."],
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
            ? "Två paket för småföretag som vill bli hittade, se professionella ut och få fler förfrågningar. Du vet från början vad som ingår, vad det kostar och hur projektet går till. Priserna gäller företag och anges exkl. moms."
            : "Two packages for small businesses that want to be found, look professional and receive more enquiries. You know from the start what is included, what it costs and how the project works. Prices are for businesses and exclude VAT."}
        </p>
        {!CAPABILITIES.offersAvailable && <p className="evaluation-context">{EVALUATION_TEXT.packages[sv ? "sv" : "en"]}</p>}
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
              <p className="package-card-for">{index === 0 ? (sv ? "En komplett webbplats för mindre företag" : "A complete website for smaller businesses") : (sv ? "För fler tjänster och egen redigering" : "For more services and editing access")}</p>
              <p className="package-price"><strong>{item.priceExVat}</strong> <span>{sv ? "exkl. moms" : "excl. VAT"}</span></p>
              <p className="package-vat-price">{item.priceIncVat} {sv ? "inkl. moms" : "incl. VAT"}</p>
              <p className="package-card-description">{index === 0 ? (sv ? "Allt som behövs för att bli hittad, se professionell ut och få förfrågningar, samlat på en eller två sidor." : "Everything you need to be found, look professional and receive enquiries, on one or two pages.") : (sv ? "För företag som vill synas för fler sökningar, uppdatera innehåll själva och se vad som ger förfrågningar." : "For businesses that want to show up for more searches, update content themselves and see what brings in enquiries.")}</p>
            </div>
            <ul className="package-feature-list">
              {(sv ? packageFeatures[index].sv : packageFeatures[index].en).map(([feature, why]) => (
                <li key={feature}><strong>{feature}</strong> <span>{why}</span></li>
              ))}
            </ul>
            <Link className="button button-primary" href={item.contactHref}>
              {sv ? `Välj ${item.name.sv}` : `Choose ${item.name.en}`} <Arrow />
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

      <section className="package-section package-value" id="varde" aria-labelledby="value-title">
        <h2 id="value-title">{sv ? "Vad kan en webbplats vara värd?" : "What can a website be worth?"}</h2>
        <p>
          {sv
            ? "Webbplatsen kostar en gång men arbetar varje dag. Om den bidrar till några fler kunder kan den betala sig. Hur många som behövs beror på din verksamhet, inte på ett löfte från mig."
            : "The website costs once but works every day. If it brings in a few more customers, it can pay for itself. How many it takes depends on your business, not on a promise from me."}
        </p>
        <ValueCalculator />
        <CaseStudies />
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
          <p>{sv ? "E-handel, bokning, konton, integrationer, avancerade animationer, flera språk, större webbplatser och webbappar planeras som skräddarsydda projekt med en egen offert. Börja med planeraren eller hör av dig direkt." : "E-commerce, booking, accounts, integrations, advanced animation, multiple languages, larger websites and web apps are planned as custom projects with their own quote. Start with the planner or get in touch directly."}</p>
        </div>
        <div className="closing-cta-actions">
          <Link className="button button-outline" href="/verktyg">{sv ? "Planera ett skräddarsytt projekt" : "Plan a custom project"} <Arrow /></Link>
          <Link href="/kontakt">{sv ? "Kontakta mig" : "Contact me"}</Link>
        </div>
      </section>
    </main>
  );
}
