"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { CompanyDetails, hasLegalValue, LegalValue } from "../components/legal";
import { useLanguage } from "../components/site-shell";
import { authorisedCompanyAttribution, BRAND, LEGAL_ENTITY, OPERATIONAL_DEFAULTS, PRIVACY_POLICY_EFFECTIVE } from "../lib/company";
import { EVALUATION, EVALUATION_TEXT } from "../lib/release-profile";

type Lang = "sv" | "en";
type Section = { id: string; title: Record<Lang, string>; body: (lang: Lang) => ReactNode };

const mail = <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>;

const months = (n: number, lang: Lang) => {
  const words = { sv: ["", "en", "två", "tre", "fyra", "fem", "sex"], en: ["", "one", "two", "three", "four", "five", "six"] };
  const word = words[lang][n] ?? String(n);
  return lang === "sv" ? `${word} ${n === 1 ? "månad" : "månader"}` : `${word} ${n === 1 ? "month" : "months"}`;
};

/** Evaluation branch: names the company only once its attribution is authorised. */
function EvaluationController({ lang }: { lang: Lang }) {
  const attribution = authorisedCompanyAttribution();
  if (!attribution) return <p>{lang === "sv" ? <>{BRAND.name} är ett varumärke.</> : <>{BRAND.name} is a brand.</>}</p>;
  return (
    <p>
      {lang === "sv"
        ? <>{BRAND.name} är ett varumärke. Personuppgiftsansvarig är {attribution.legalName} (org.nr {attribution.organisationNumber}, säte {attribution.registeredMunicipality}).</>
        : <>{BRAND.name} is a brand. The data controller is {attribution.legalName} (reg. no. {attribution.organisationNumber}, registered office {attribution.registeredMunicipality}).</>}
    </p>
  );
}

const sections: Section[] = [
  {
    id: "ansvarig",
    title: { sv: "Vem som ansvarar", en: "Who is responsible" },
    body: (lang) => (
      <>
        {EVALUATION ? <EvaluationController lang={lang} /> : <><p>
          {lang === "sv"
            ? <>{BRAND.name} är ett varumärke. Personuppgiftsansvarig är aktiebolaget som driver det{hasLegalValue(LEGAL_ENTITY.legalName) && <>: <LegalValue field={LEGAL_ENTITY.legalName} lang={lang} /></>}.</>
            : <>{BRAND.name} is a brand. The data controller is the limited company that runs it{hasLegalValue(LEGAL_ENTITY.legalName) && <>: <LegalValue field={LEGAL_ENTITY.legalName} lang={lang} /></>}.</>}
        </p>
        <CompanyDetails className="legal-details" lang={lang} fields={["organisationNumber", "registeredMunicipality", "businessAddress"]} /></>}
        <p>{lang === "sv" ? <>Frågor om dina personuppgifter skickar du till {mail}.</> : <>Send questions about your personal data to {mail}.</>}</p>
      </>
    ),
  },
  {
    id: "kontakt",
    title: { sv: "När du kontaktar mig", en: "When you contact me" },
    body: (lang) => lang === "sv" ? (
      <>
        <p>När du använder kontaktformuläret eller mejlar mig behandlar jag ditt namn, din e-postadress, ditt meddelande och det du väljer att skicka med, till exempel ett valt paket eller en länk från Webbplatsplaneraren. Om du svarar på frågorna i kontaktformuläret får jag också dina svar, till exempel vad du behöver hjälp med, ditt mål, när du vill komma igång, adressen till din hemsida och din budget. Du kan hoppa över frågorna. Svaren skickas till mig först när du skickar formuläret.</p>
        <ul>
          <li><strong>Varför:</strong> för att svara dig, förstå vad du behöver och ta fram en offert.</li>
          <li><strong>Rättslig grund:</strong> jag arbetar med företag. Om du kontaktar mig för ett företags räkning är grunden mitt berättigade intresse av att besvara förfrågningar (artikel 6.1 f i dataskyddsförordningen). Om du har enskild firma och frågar om ett uppdrag är det åtgärder innan ett avtal på din begäran (artikel 6.1 b).</li>
          <li><strong>Hur länge:</strong> en förfrågan som inte leder till ett uppdrag sparas normalt i {months(OPERATIONAL_DEFAULTS.enquiryRetentionMonths, "sv")} efter den senaste kontakten i ärendet och raderas sedan. Leder den till ett uppdrag gäller det som står under ”Offerter och uppdrag”.</li>
        </ul>
        <p>Förfrågningar används inte för att skicka reklam eller nyhetsbrev. Skriver du som privatperson svarar jag och raderar sedan förfrågan, eftersom jag just nu bara tar uppdrag från företag.</p>
      </>
    ) : (
      <>
        <p>When you use the contact form or email me, I process your name, your email address, your message and anything you choose to include, such as a selected package or a link from the Website Planner. If you answer the questions in the contact form, I also receive your answers, such as what you need help with, your goal, when you would like to start, your website address and your budget. You can skip the questions. Your answers are sent to me only when you submit the form.</p>
        <ul>
          <li><strong>Why:</strong> to reply, understand what you need and prepare a quote.</li>
          <li><strong>Legal basis:</strong> I work with businesses. If you contact me on behalf of a business, the basis is my legitimate interest in answering enquiries (Article 6(1)(f) GDPR). If you are a sole trader asking about a project, it is steps taken at your request before entering into a contract (Article 6(1)(b)).</li>
          <li><strong>How long:</strong> an enquiry that does not lead to a project is normally kept for {months(OPERATIONAL_DEFAULTS.enquiryRetentionMonths, "en")} after the last contact about it and then deleted. If it leads to a project, the section “Quotes and projects” applies.</li>
        </ul>
        <p>Enquiries are not used to send advertising or newsletters. If you write as a private individual, I reply and then delete the enquiry, since for now I only take on work for businesses.</p>
      </>
    ),
  },
  {
    id: "uppdrag",
    title: { sv: "Offerter och uppdrag", en: "Quotes and projects" },
    body: (lang) => lang === "sv" ? (
      <>
        <p>Uppdrag tecknas med företag, även enskilda firmor som köper för sin verksamhet. För offerter och uppdrag behandlar jag kontaktuppgifter till dig eller dina kontaktpersoner, vår korrespondens, material du lämnar för projektet och uppgifter som behövs för fakturering.</p>
        <ul>
          <li><strong>Varför:</strong> för att lämna offert, genomföra uppdraget, hantera garanti och fakturera.</li>
          <li><strong>Rättslig grund:</strong> avtalet med dig om du har enskild firma (artikel 6.1 b), eller mitt berättigade intresse när avtalet är med det företag du företräder (artikel 6.1 f). Bokföringen är en rättslig förpliktelse (artikel 6.1 c).</li>
          <li><strong>Hur länge:</strong> räkenskapsinformation, som fakturor och avtal, sparas i sju år efter utgången av det kalenderår då räkenskapsåret avslutades, enligt bokföringslagen. Övrig korrespondens sparas under uppdraget och därefter så länge den behövs för garanti, reklamationer eller rättsliga anspråk.</li>
        </ul>
      </>
    ) : (
      <>
        <p>Contracts are made with businesses, including sole traders buying for their business. For quotes and projects, I process contact details for you or your contact people, our correspondence, material you provide for the project and the details needed for invoicing.</p>
        <ul>
          <li><strong>Why:</strong> to provide a quote, carry out the project, handle the guarantee and invoice.</li>
          <li><strong>Legal basis:</strong> the contract with you if you are a sole trader (Article 6(1)(b)), or my legitimate interest where the contract is with the business you represent (Article 6(1)(f)). Bookkeeping is a legal obligation (Article 6(1)(c)).</li>
          <li><strong>How long:</strong> accounting records, such as invoices and contracts, are kept for seven years after the end of the calendar year in which the financial year ended, as the Swedish Bookkeeping Act requires. Other correspondence is kept during the project and afterwards for as long as it is needed for the guarantee, complaints or legal claims.</li>
        </ul>
      </>
    ),
  },
  {
    id: "foretagskontakt",
    title: { sv: "När jag kontaktar företag", en: "When I contact businesses" },
    body: (lang) => lang === "sv" ? (
      <>
        <p>Jag kontaktar ibland enskilda företag som jag tror kan ha nytta av mina tjänster. Då använder jag uppgifter i yrkesrollen som företaget självt har publicerat, till exempel namn, roll, e-postadress eller telefonnummer på företagets webbplats eller i offentliga företagsregister. Jag noterar också varifrån uppgiften kommer och när jag hörde av mig.</p>
        <ul>
          <li><strong>Varför:</strong> för att erbjuda mina tjänster till företag där de kan vara relevanta.</li>
          <li><strong>Rättslig grund:</strong> mitt berättigade intresse av att marknadsföra mina tjänster till företag (artikel 6.1 f), efter en dokumenterad intresseavvägning.</li>
          <li><strong>Hur länge:</strong> om du inte svarar raderas uppgifterna {months(OPERATIONAL_DEFAULTS.outreachRetentionMonths, "sv")} efter den senaste kontakten. Svarar du och vill ha kontakt gäller det som står ovan om förfrågningar och uppdrag.</li>
        </ul>
        <p>Jag skickar högst {OPERATIONAL_DEFAULTS.maxOutreachFollowUps === 1 ? "en påminnelse" : `${OPERATIONAL_DEFAULTS.maxOutreachFollowUps} påminnelser`} om du inte svarar. Mejlen skickas från en vanlig e-postlåda, utan spårningspixlar eller spårade länkar, och varje mejl innehåller en adress där du kan be mig sluta höra av mig. Jag skickar inte reklam via e-post till privatpersoner, och inte heller till enskilda firmor, utan deras samtycke.</p>
      </>
    ) : (
      <>
        <p>I sometimes contact individual businesses that I believe could benefit from my services. For this I use work-related details that the business itself has published, such as a name, role, email address or phone number on its website or in public business registers. I also note where the details came from and when I got in touch.</p>
        <ul>
          <li><strong>Why:</strong> to offer my services to businesses where they may be relevant.</li>
          <li><strong>Legal basis:</strong> my legitimate interest in marketing my services to businesses (Article 6(1)(f)), after a documented balancing test.</li>
          <li><strong>How long:</strong> if you do not reply, the details are deleted {months(OPERATIONAL_DEFAULTS.outreachRetentionMonths, "en")} after the last contact. If you reply and want to be in touch, the sections above on enquiries and projects apply.</li>
        </ul>
        <p>I send at most {OPERATIONAL_DEFAULTS.maxOutreachFollowUps === 1 ? "one follow-up" : `${OPERATIONAL_DEFAULTS.maxOutreachFollowUps} follow-ups`} if you do not reply. The emails are sent from an ordinary mailbox, with no tracking pixels or tracked links, and every email includes an address where you can ask me to stop contacting you. I do not send advertising by email to private individuals, or to sole traders, without their consent.</p>
      </>
    ),
  },
  {
    id: "invandningar",
    title: { sv: "Rätt att invända mot marknadsföring", en: "Right to object to marketing" },
    body: (lang) => lang === "sv" ? (
      <p>Du kan när som helst invända mot att jag använder dina uppgifter för direktmarknadsföring, utan kostnad. Svara på mejlet eller skriv till {mail}. Jag slutar då direkt och raderar övriga uppgifter om dig från min kontaktlista. För att kunna respektera ditt besked sparar jag bara din e-postadress och datumet, så länge jag kontaktar företag på det här sättet.</p>
    ) : (
      <p>You can object at any time, free of charge, to my using your details for direct marketing. Reply to the email or write to {mail}. I will stop straight away and delete your other details from my contact list. So that I can respect your request, I keep only your email address and the date, for as long as I contact businesses in this way.</p>
    ),
  },
  {
    id: "mottagare",
    title: { sv: "Vilka som hjälper mig", en: "Who helps me" },
    body: (lang) => lang === "sv" ? (
      <>
        <p>Jag säljer inte personuppgifter. Följande leverantörer behandlar uppgifter för min räkning, var och en bara för sin del:</p>
        <ul>
          <li><strong>Vercel</strong> driftar webbplatsen, Webbplatsplaneraren och Webbplatsanalysen. Vercel behandlar tekniska uppgifter som IP-adress när sidorna levereras och skyddas.</li>
          <li><strong>Resend</strong> skickar meddelanden från kontaktformuläret vidare till min e-post och sparar en logg över skickade meddelanden under en begränsad tid.</li>
          <li><strong>Microsoft</strong> (Microsoft 365, köpt via GoDaddy) står för min e-post, där förfrågningar och korrespondens finns.</li>
          <li><strong>GoDaddy</strong> hanterar domännamnet och dess DNS och tillhandahåller e-postabonnemanget hos Microsoft.</li>
          <li><strong>Upstash</strong> sparar korta delningslänkar som du själv skapar i Webbplatsplaneraren. Länken innehåller dina val i planeraren men inte ditt namn eller din e-post, och raderas automatiskt efter {OPERATIONAL_DEFAULTS.plannerShareLinkDays} dagar.</li>
          <li><strong>Google</strong> kan ta emot den webbadress du anger i Webbplatsanalysen, för att mäta sidans prestanda.</li>
        </ul>
        <p>Uppgifter kan också lämnas till myndigheter när lagen kräver det.</p>
      </>
    ) : (
      <>
        <p>I do not sell personal data. These providers process data on my behalf, each only for its own part:</p>
        <ul>
          <li><strong>Vercel</strong> hosts the website, the Website Planner and the Website Audit. Vercel processes technical data such as IP addresses when pages are delivered and protected.</li>
          <li><strong>Resend</strong> forwards messages from the contact form to my email and keeps a log of sent messages for a limited time.</li>
          <li><strong>Microsoft</strong> (Microsoft 365, bought through GoDaddy) provides my email, where enquiries and correspondence are kept.</li>
          <li><strong>GoDaddy</strong> manages the domain name and its DNS and provides the Microsoft email subscription.</li>
          <li><strong>Upstash</strong> stores short share links that you create yourself in the Website Planner. A link holds your planner choices but not your name or email, and is deleted automatically after {OPERATIONAL_DEFAULTS.plannerShareLinkDays} days.</li>
          <li><strong>Google</strong> may receive the web address you enter in the Website Audit, to measure the page’s performance.</li>
        </ul>
        <p>Data may also be disclosed to authorities where the law requires it.</p>
      </>
    ),
  },
  {
    id: "overforing",
    title: { sv: "Överföring utanför EU", en: "Transfers outside the EU" },
    body: (lang) => lang === "sv" ? (
      <p>Vercel, Resend, Upstash, GoDaddy och Google är amerikanska företag, och uppgifter kan behandlas i USA även när en tjänst körs i EU. Överföringarna skyddas genom EU:s och USA:s ramverk för dataskydd (Data Privacy Framework) eller EU-kommissionens standardavtalsklausuler, enligt respektive leverantörs villkor. Microsoft har åtagit sig att lagra och behandla e-post för kunder i EU inom EU (EU Data Boundary), med vissa undantag som Microsoft redovisar. Kontakta mig om du vill veta mer om skyddsåtgärderna.</p>
    ) : (
      <p>Vercel, Resend, Upstash, GoDaddy and Google are US companies, and data may be processed in the United States even when a service runs in the EU. These transfers are protected by the EU–US Data Privacy Framework or the European Commission’s standard contractual clauses, under each provider’s terms. Microsoft has committed to storing and processing email for EU customers within the EU (EU Data Boundary), with some exceptions that Microsoft describes. Contact me if you would like to know more about these safeguards.</p>
    ),
  },
  {
    id: "rattigheter",
    title: { sv: "Dina rättigheter", en: "Your rights" },
    body: (lang) => lang === "sv" ? (
      <>
        <p>Du har rätt att få veta vilka uppgifter jag har om dig och att få en kopia, att få felaktiga uppgifter rättade, att få uppgifter raderade, att begränsa behandlingen och att få ut uppgifter du lämnat i ett maskinläsbart format. Du har också rätt att invända mot behandling som bygger på berättigat intresse. Skriv till {mail}. Jag svarar inom en månad.</p>
        <p>Om du tycker att jag behandlar dina uppgifter fel kan du klaga hos Integritetsskyddsmyndigheten (IMY), <a href="https://www.imy.se" rel="noreferrer">imy.se</a>. Hör gärna av dig till mig först.</p>
      </>
    ) : (
      <>
        <p>You have the right to know what data I hold about you and to receive a copy, to have incorrect data corrected, to have data erased, to restrict processing and to receive data you provided in a machine-readable format. You also have the right to object to processing based on legitimate interest. Write to {mail}. I will reply within one month.</p>
        <p>If you think I am handling your data wrongly, you can complain to the Swedish Authority for Privacy Protection (IMY), <a href="https://www.imy.se" rel="noreferrer">imy.se</a>. Please feel free to contact me first.</p>
      </>
    ),
  },
  {
    id: "kakor",
    title: { sv: "Kakor och lagring i webbläsaren", en: "Cookies and browser storage" },
    body: (lang) => lang === "sv" ? (
      <>
        <p>Webbplatsen använder inga kakor, ingen besöksstatistik och inga spårningsverktyg. Det som sparas i din webbläsare är de val du själv gör:</p>
        <ul>
          <li>På birdbrain.it: språk och ljust eller mörkt tema.</li>
          <li>I Webbplatsplaneraren: dina val i planeraren, språk, tema och om priser visas med moms, så att du kan fortsätta där du slutade.</li>
          <li>I Webbplatsanalysen: språk och tema.</li>
        </ul>
        <p>Uppgifterna stannar i din webbläsare och skickas inte till mig. Du kan ta bort dem genom att rensa webbplatsdata i webbläsaren.</p>
      </>
    ) : (
      <>
        <p>The website uses no cookies, no visitor statistics and no tracking tools. What is stored in your browser are the choices you make yourself:</p>
        <ul>
          <li>On birdbrain.it: language and light or dark theme.</li>
          <li>In the Website Planner: your planner choices, language, theme and whether prices include VAT, so you can continue where you left off.</li>
          <li>In the Website Audit: language and theme.</li>
        </ul>
        <p>This stays in your browser and is not sent to me. You can remove it by clearing the site data in your browser.</p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  const { lang } = useLanguage();
  const sv = lang === "sv";
  return (
    <main className="page-shell inner-page legal-page">
      <section className="inner-hero">
        <div>
          <h1>{sv ? "Integritetspolicy" : "Privacy policy"}</h1>
          <p>
            {sv
              ? "Så hanterar jag personuppgifter när du kontaktar mig, när vi arbetar tillsammans och när jag kontaktar företag."
              : "How I handle personal data when you contact me, when we work together and when I contact businesses."}
          </p>
          {EVALUATION && <p className="evaluation-context">{EVALUATION_TEXT.privacy[lang]}</p>}
          {hasLegalValue(PRIVACY_POLICY_EFFECTIVE) && (
            <p className="legal-effective">{PRIVACY_POLICY_EFFECTIVE.label[lang]}: <LegalValue field={PRIVACY_POLICY_EFFECTIVE} lang={lang} /></p>
          )}
        </div>
      </section>
      <div className="legal-layout">
        <nav className="legal-toc" aria-label={sv ? "Innehåll" : "Contents"}>
          <p>{sv ? "Innehåll" : "Contents"}</p>
          <ol>
            {sections.map((section) => (
              <li key={section.id}><a href={`#${section.id}`}>{section.title[lang]}</a></li>
            ))}
          </ol>
        </nav>
        <article className="legal-body">
          {sections.map((section) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}>
              <h2 id={`${section.id}-title`}>{section.title[lang]}</h2>
              {section.body(lang)}
            </section>
          ))}
          <p className="legal-contact">
            {sv ? "Har du frågor? " : "Questions? "}
            <Link className="text-link" href="/kontakt">{sv ? "Kontakta mig" : "Contact me"}</Link>
          </p>
        </article>
      </div>
    </main>
  );
}
