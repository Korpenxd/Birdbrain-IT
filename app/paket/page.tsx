"use client";

import Link from "next/link";

import { Arrow, CtaStrip, useLanguage } from "../components/site-shell";
import { Highlight } from "../components/highlight";
import { CaseStudies } from "../components/value";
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

// The third option: no fixed price, scoped and quoted per project.
const customPackage = {
  sv: {
    name: "Skräddarsytt",
    for: "För e-handel, bokning, webbappar och större projekt",
    price: "Offert",
    priceNote: "Du får en offert där det står vad som ingår.",
    description: "När ett paket inte räcker planerar vi projektet utifrån vad du behöver, och priset sätts efter omfattningen.",
    features: [
      ["E-handel och bokning", "Sälj eller ta emot bokningar direkt på webbplatsen."],
      ["Konton och integrationer", "Inloggning och kopplingar till system du redan använder."],
      ["Webbappar och interna verktyg", "Verktyg som sparar tid i det dagliga arbetet."],
      ["Större webbplatser", "Fler än tio sidor och mer innehåll."],
      ["Flera språk", "Samma webbplats för kunder på olika språk."],
      ["Avancerade animationer", "Rörelse och interaktion utöver Plus."],
      ["Samma grund som paketen", "Mobil, sökbarhet, snabbhet, säkerhet och tillgänglighet."],
    ],
    cta: "Begär offert",
    planner: "Eller börja med Webbplatsplaneraren",
  },
  en: {
    name: "Custom",
    for: "For e-commerce, booking, web apps and larger projects",
    price: "Quote",
    priceNote: "You get a quote that sets out what is included.",
    description: "When a package is not enough, we plan the project around what you need, and the price follows the scope.",
    features: [
      ["E-commerce and booking", "Sell or take bookings directly on the website."],
      ["Accounts and integrations", "Sign-in and connections to systems you already use."],
      ["Web apps and internal tools", "Tools that save time in day-to-day work."],
      ["Larger websites", "More than ten pages and more content."],
      ["Multiple languages", "One website for customers in different languages."],
      ["Advanced animation", "Motion and interaction beyond Plus."],
      ["The same foundation as the packages", "Mobile, search visibility, speed, security and accessibility."],
    ],
    cta: "Request a quote",
    planner: "Or start with the Website Planner",
  },
} as const;

type Fact = [string, string];

/** "Betalning, leveranstid och express" */
function listTerms(terms: string[], and: string) {
  const [first, ...rest] = terms;
  const lower = [first, ...rest.map((term) => term.toLowerCase())];
  return `${lower.slice(0, -1).join(", ")} ${and} ${lower.at(-1)}`;
}

/** The phrase in each step's text that is picked out in colour. */
const processMarks = [
  {
    sv: "vad de behöver veta innan de hör av sig",
    en: "what they need to know before getting in touch"
  },
  {
    sv: "ett fast paketpris eller en offert",
    en: "a fixed package price or a quote"
  },
  {
    sv: "Du ser hur det växer fram",
    en: "You follow the work as it takes shape"
  },
  {
    sv: "konton du äger",
    en: "accounts you own"
  }
] as const;

const processSteps: Array<{ sv: [string, string, Fact[]]; en: [string, string, Fact[]] }> = [
  {
    sv: ["Vi pratar om dina kunder", "Vilka du vill nå, vad de behöver veta innan de hör av sig och vad som inte fungerar i dag.", [["Första samtalet", "Kostnadsfritt"]]],
    en: ["We talk about your customers", "Who you want to reach, what they need to know before getting in touch and what isn’t working today.", [["First conversation", "Free of charge"]]],
  },
  {
    sv: ["Plan och pris", "Du får en plan för hur besökare blir förfrågningar och ett fast paketpris eller en offert där det står vad som ingår.", [["Betalning", "50 % vid start"], ["Leveranstid", "1–2 veckor för Webbpaket, 3–5 veckor för Plus"], ["Express", "+25 %, i mån av tid"]]],
    en: ["Plan and price", "You get a plan for how visitors become enquiries, and a fixed package price or a quote that sets out what is included.", [["Payment", "50% at the start"], ["Delivery", "1–2 weeks for Website Package, 3–5 weeks for Plus"], ["Express", "+25%, when my schedule allows"]]],
  },
  {
    sv: ["Design och utveckling", "Jag designar, bygger och testar. Du ser hur det växer fram och samlar dina synpunkter i revisionsrundor.", [["Revisionsrundor", "1 i Webbpaket, 2 i Plus. Fel som jag rättar räknas inte som revision."]]],
    en: ["Design and development", "I design, build and test. You follow the work as it takes shape and gather your feedback into revision rounds.", [["Revision rounds", "1 in Website Package, 2 in Plus. Defects I correct do not count as a revision."]]],
  },
  {
    sv: ["Lansering och uppföljning", "Vi går igenom allt och lanserar. Domän och drift ligger i konton du äger, och jag finns kvar om du vill ha hjälp efteråt.", [["Betalning", "50 % före lansering"], ["Garanti", "30 dagar efter lansering"], ["Mindre justeringar", "Upp till 60 minuter de första 30 dagarna"], ["Löpande kostnader", "Paketpriset betalas en gång. Domän och drift betalar du själv."]]],
    en: ["Launch and follow-up", "We go through everything and launch. The domain and hosting sit in accounts you own, and I’m here if you want help afterwards.", [["Payment", "50% before launch"], ["Guarantee", "30 days after launch"], ["Minor adjustments", "Up to 60 minutes in the first 30 days"], ["Running costs", "The package price is paid once. You pay for the domain and hosting yourself."]]],
  },
];

const faqs = [
  ["Arbetar du med privatpersoner?", "Nej, just nu arbetar jag bara med företag. Har du enskild firma och köper webbplatsen för din verksamhet är du varmt välkommen.", "Do you work with private individuals?", "No, for now I work only with businesses. If you are a sole trader buying the website for your business, you are very welcome."],
  ["Är webbplatsen byggd från en färdig mall?", "Nej. Det fasta priset sätter omfattningen, men designen tas fram för ditt företag, ditt innehåll och din målgrupp.", "Is the website built from a ready-made template?", "No. The fixed price defines the scope, but the design is created for your business, content and audience."],
  ["Måste jag redan ha domän eller webbhotell?", "Nej. Jag hjälper dig att välja, sätta upp och koppla tjänsterna i konton som du själv äger. Kostnaden för tjänsterna betalas separat.", "Do I need a domain or hosting already?", "No. I help you choose, set up and connect the services in accounts you own. Service fees are paid separately."],
  ["Kan jag ändra webbplatsen själv?", "I Webbpaket Plus får du redigera utvalda delar via CMS. Webbpaket kan byggas ut med detta efter separat överenskommelse.", "Can I edit the website myself?", "Website Package Plus includes CMS access for selected areas. This can be added to Website Package by separate agreement."],
  ["Vad behöver jag skicka innan projektet börjar?", "Befintliga texter, bilder och eventuell grafisk profil hjälper. Du får rimlig vägledning kring struktur och vilket material som behövs.", "What do I need to send before the project starts?", "Existing text, images and visual identity material help. You receive reasonable guidance on structure and the material needed."],
  ["Kan jag gå över till Plus senare?", "Ja. Bytet offereras individuellt utifrån vad som kan återanvändas från den webbplats du redan har.", "Can I move to Plus later?", "Yes. The move is quoted individually, based on what can be reused from the website you already have."],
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
            ? "Två paket med fast pris och ett skräddarsytt alternativ. Priserna gäller företag och anges exkl. moms."
            : "Two fixed-price packages and a custom option. Prices are for businesses and exclude VAT."}
        </p>
        {!CAPABILITIES.offersAvailable && <p className="evaluation-context">{EVALUATION_TEXT.packages[sv ? "sv" : "en"]}</p>}
      </section>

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
            <details className="phone-fold package-fold">
              <summary>{sv ? "Allt som ingår" : "Everything included"}</summary>
              <ul className="package-feature-list">
                {(sv ? packageFeatures[index].sv : packageFeatures[index].en).map(([feature, why]) => (
                  <li key={feature}><strong>{feature}</strong> <span>{why}</span></li>
                ))}
              </ul>
            </details>
            <Link className="button button-primary" href={item.contactHref}>
              {sv ? `Välj ${item.name.sv}` : `Choose ${item.name.en}`} <Arrow />
            </Link>
          </article>
        ))}
        <article className="package-card package-card-custom">
          <div className="package-card-heading">
            <h2>{customPackage[lang].name}</h2>
            <p className="package-card-for">{customPackage[lang].for}</p>
            <p className="package-price"><strong>{customPackage[lang].price}</strong></p>
            <p className="package-vat-price">{customPackage[lang].priceNote}</p>
            <p className="package-card-description">{customPackage[lang].description}</p>
            <p className="package-card-planner"><Link className="text-link" href="/verktyg">{customPackage[lang].planner} <Arrow /></Link></p>
          </div>
          <details className="phone-fold package-fold">
            <summary>{sv ? "Det här kan ingå" : "What it can include"}</summary>
            <ul className="package-feature-list">
              {customPackage[lang].features.map(([feature, why]) => (
                <li key={feature}><strong>{feature}</strong> <span>{why}</span></li>
              ))}
            </ul>
          </details>
          <Link className="button button-primary" href="/kontakt">{customPackage[lang].cta} <Arrow /></Link>
        </article>
      </section>

      {/* Phones go straight from the title to the cards; the introduction's one condition follows them. */}
      <p className="package-grid-note">{sv ? "Priserna gäller företag, även enskilda firmor." : "Prices are for businesses, including sole traders."}</p>

      <section className="package-section package-process" id="process" aria-labelledby="process-title">
        <h2 id="process-title">{sv ? "Så går ett projekt till" : "How a project works"}</h2>
        <p className="package-process-intro">{sv ? "Fyra steg från första samtalet till lansering, med leverans, betalning och garanti där de hör hemma. Hur lång tid det tar beror på omfattningen, materialet och din återkoppling." : "Four steps from the first conversation to launch, with delivery, payment and guarantee where they belong. How long it takes depends on the scope, the material and your feedback."}</p>
        <ol className="step-list">
          {processSteps.map((step, index) => {
            const [title, description, facts] = sv ? step.sv : step.en;
            const factList = (
              <dl className="step-facts">
                {facts.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}
              </dl>
            );
            return (
              <li key={title}>
                <span aria-hidden="true">{index + 1}</span>
                <h3>{title}</h3>
                <p><Highlight text={description} mark={processMarks[index][lang]} /></p>
                {/* A single fact is shorter than a control that hides it. */}
                {facts.length === 1 ? factList : (
                  <details className="phone-fold">
                    <summary>{listTerms(facts.map(([term]) => term), sv ? "och" : "and")}</summary>
                    {factList}
                  </details>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="package-section package-cases" id="varde" aria-labelledby="cases-title">
        <h2 id="cases-title">{sv ? "Vad en bättre webbplats har gett andra" : "What a better website has done for others"}</h2>
        <CaseStudies />
      </section>

      <section className="package-section package-split package-faq" aria-labelledby="faq-title">
        <h2 id="faq-title">{sv ? "Vanliga frågor" : "Frequently asked questions"}</h2>
        <div className="package-faq-list">
          {faqs.map(([svQuestion, svAnswer, enQuestion, enAnswer]) => <details key={svQuestion}><summary>{sv ? svQuestion : enQuestion}</summary><p>{sv ? svAnswer : enAnswer}</p></details>)}
        </div>
      </section>

      <CtaStrip
        title={{ sv: "Osäker på vilket paket som passar?", en: "Not sure which package fits?" }}
        text={{ sv: "Berätta kort vad du behöver så föreslår jag ett upplägg.", en: "Tell me briefly what you need and I’ll suggest an approach." }}
      />
    </main>
  );
}
