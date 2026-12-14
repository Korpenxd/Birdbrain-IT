"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";

import { Arrow, CtaStrip, useLanguage } from "../components/site-shell";

type LocalizedText = { sv: string; en: string };

type CaseStudy = {
  slug: string;
  accent: "blue" | "purple" | "pink";
  title: string;
  type: LocalizedText;
  lead: LocalizedText;
  image: string;
  imageAlt: LocalizedText;
  caption: LocalizedText;
  detail?: { image: string; width: number; height: number; alt: LocalizedText; caption: LocalizedText };
  externalUrl?: string;
  facts: Array<{ label: LocalizedText; value: LocalizedText }>;
  chapters: Array<{ title: LocalizedText; text: LocalizedText }>;
  statement: LocalizedText;
  next: { href: string; title: string };
};

const caseStudies = {
  btc: {
    slug: "btc-backtest-hub",
    accent: "blue",
    title: "BTC Backtest Hub",
    type: { sv: "Webbapp och produktdesign", en: "Web app and product design" },
    lead: {
      sv: "En webbapp där kryptohandlare dokumenterar vad de ser, testar sina strategier och får grepp om risken. All data sparas lokalt i webbläsaren.",
      en: "A web app where crypto traders log what they see, test their strategies and understand their risk. All data stays in the browser.",
    },
    image: "/images/btc-backtest-hub.webp",
    imageAlt: { sv: "Gränssnittet för BTC Backtest Hub", en: "The BTC Backtest Hub interface" },
    caption: { sv: "Översikten i BTC Backtest Hub, med appens inbyggda exempeldata", en: "The overview in BTC Backtest Hub, showing the app’s built-in sample data" },
    detail: {
      image: "/images/btc-playbook.webp",
      width: 1098,
      height: 1098,
      alt: {
        sv: "Formulär där handlaren skriver ner sin strategi och vilka marknadslägen den passar för",
        en: "Form where the trader writes down the strategy and the market conditions it suits",
      },
      caption: {
        sv: "Strategin skrivs ner innan den testas. Exempeldata från appen.",
        en: "The strategy is written down before it is tested. Sample data from the app.",
      },
    },
    facts: [
      { label: { sv: "Roll", en: "Role" }, value: { sv: "Design och utveckling", en: "Design and development" } },
      { label: { sv: "Fokus", en: "Focus" }, value: { sv: "Data, UX, prestanda", en: "Data, UX, performance" } },
      { label: { sv: "Teknik", en: "Stack" }, value: { sv: "React, TypeScript, Vite, IndexedDB", en: "React, TypeScript, Vite, IndexedDB" } },
      { label: { sv: "Arbetssätt", en: "Approach" }, value: { sv: "Data sparas lokalt", en: "Data stored locally" } },
    ],
    chapters: [
      { title: { sv: "Utmaningen", en: "The challenge" }, text: { sv: "Handelsdata är komplex och blir lätt svår att överblicka. Användaren skulle kunna gå från en observation till en idé som går att testa, utan att tappa tråden.", en: "Trading data is complex, and it is easy to lose the overview. Users needed a clear way from an observation to an idea they could test." } },
      { title: { sv: "Lösningen", en: "The solution" }, text: { sv: "Ett arbetsflöde som körs lokalt i webbläsaren. Strategier kan köras om på samma sätt varje gång, och resultat och risk syns direkt.", en: "A workflow that runs entirely in the browser. Strategies can be run the same way every time, with results and risk shown straight away." } },
      { title: { sv: "Resultatet", en: "The result" }, text: { sv: "Användaren kan dokumentera, jämföra och utvärdera sina strategier på ett och samma ställe.", en: "Users can document, compare and evaluate their strategies in one place." } },
    ],
    statement: { sv: "Från magkänsla till något som går att testa.", en: "From gut feeling to something you can test." },
    next: { href: "/arbete/pixelmani", title: "Pixelmani" },
  },
  pixelmani: {
    slug: "pixelmani",
    accent: "purple",
    title: "Pixelmani",
    type: { sv: "Webbplats för fotografi", en: "Photography website" },
    lead: {
      sv: "En stillsam webbplats för en fotograf i Alingsås. Porträtt, familjebilder och mode får ta plats, och allt annat håller sig i bakgrunden.",
      en: "A calm website for a photographer in Alingsås, Sweden. Portraits, family photos and fashion work come first, and everything else stays in the background.",
    },
    image: "/images/pixelmani.webp",
    imageAlt: { sv: "Pixelmanis fotografiska portfolio", en: "Pixelmani photography portfolio" },
    caption: { sv: "Startsidan på Pixelmani", en: "The Pixelmani home page" },
    externalUrl: "https://pixelmani.se/",
    facts: [
      { label: { sv: "Roll", en: "Role" }, value: { sv: "Design och utveckling", en: "Design and development" } },
      { label: { sv: "Fokus", en: "Focus" }, value: { sv: "Fotografi & innehåll", en: "Photography & content" } },
      { label: { sv: "Teknik", en: "Stack" }, value: { sv: "Next.js, PHP, MySQL", en: "Next.js, PHP, MySQL" } },
      { label: { sv: "Format", en: "Format" }, value: { sv: "Responsiv portfolio", en: "Responsive portfolio" } },
    ],
    chapters: [
      { title: { sv: "Utmaningen", en: "The challenge" }, text: { sv: "Webbplatsen behövde kännas personlig och genomarbetad utan att designen tog uppmärksamhet från fotografierna.", en: "The website needed to feel personal and well made, without the design competing with the photographs." } },
      { title: { sv: "Lösningen", en: "The solution" }, text: { sv: "En avskalad layout med stora marginaler och lugn typografi. Sidorna är statiska, och bilderna sköts i ett eget adminläge.", en: "A pared-back layout with wide margins and calm typography. The pages are static, and the photos are managed in a separate admin area." } },
      { title: { sv: "Resultatet", en: "The result" }, text: { sv: "En responsiv webbplats där fotografen själv kan lägga upp, sortera och ordna sina bilder.", en: "A responsive website where the photographer can add, sort and arrange the photos without help." } },
    ],
    statement: { sv: "Bilderna först, allt annat sedan.", en: "Images first, everything else after." },
    next: { href: "/arbete/pixelmagi", title: "Pixelmagi" },
  },
  pixelmagi: {
    slug: "pixelmagi",
    accent: "pink",
    title: "Pixelmagi",
    type: { sv: "Webbplats för bröllopsfotografi", en: "Wedding photography website" },
    lead: {
      sv: "En varm webbplats för en bröllopsfotograf i Alingsås, där bilderna får berätta om dagen.",
      en: "A warm website for a wedding photographer in Alingsås, where the images tell the story of the day.",
    },
    image: "/images/pixelmagi.webp",
    imageAlt: { sv: "Pixelmagis portfolio för bröllopsfotografi", en: "Pixelmagi wedding photography portfolio" },
    caption: { sv: "Startsidan på Pixelmagi", en: "The Pixelmagi home page" },
    externalUrl: "https://pixelmagi.vercel.app/",
    facts: [
      { label: { sv: "Plats", en: "Location" }, value: { sv: "Alingsås", en: "Alingsås" } },
      { label: { sv: "Leverans", en: "Delivery" }, value: { sv: "Design & webb", en: "Design & web" } },
      { label: { sv: "Teknik", en: "Stack" }, value: { sv: "Next.js, Supabase", en: "Next.js, Supabase" } },
      { label: { sv: "Fokus", en: "Focus" }, value: { sv: "Berättelse & förtroende", en: "Story & trust" } },
    ],
    chapters: [
      { title: { sv: "Utmaningen", en: "The challenge" }, text: { sv: "Webbplatsen skulle kännas exklusiv och personlig på samma gång, och det skulle vara lätt att höra av sig.", en: "The website needed to feel exclusive and personal at the same time, and make it easy to get in touch." } },
      { title: { sv: "Lösningen", en: "The solution" }, text: { sv: "Stora bilder, varm typografi och en tydlig väg från portfolion till tjänsterna och kontaktsidan.", en: "Large images, warm typography and a clear path from the portfolio to the services and the contact page." } },
      { title: { sv: "Resultatet", en: "The result" }, text: { sv: "En webbplats som visar vem fotografen är och gör det enkelt att ta nästa steg, även på mobilen.", en: "A website that shows who the photographer is and makes the next step easy, on a phone too." } },
    ],
    statement: { sv: "Fotografens personlighet ska märkas direkt.", en: "You should get a sense of the photographer right away." },
    next: { href: "/arbete/btc-backtest-hub", title: "BTC Backtest Hub" },
  },
} satisfies Record<string, CaseStudy>;

export function CaseStudyPage({ projectKey }: { projectKey: keyof typeof caseStudies }) {
  const { lang } = useLanguage();
  const sv = lang === "sv";
  const project: CaseStudy = caseStudies[projectKey];
  const localize = (text: LocalizedText) => (sv ? text.sv : text.en);

  return (
    <main className={`case-study case-accent-${project.accent}`}>
      <div className="page-shell case-study-shell">
        <Link className="case-back-link" href="/arbete">
          <ArrowLeft aria-hidden="true" /> {sv ? "Tillbaka till arbete" : "Back to work"}
        </Link>

        <section className="case-study-hero">
          <div className="case-study-copy">
            <h1>{project.title}</h1>
            <p className="case-study-kind">{localize(project.type)}</p>
            <p>{localize(project.lead)}</p>
            {project.externalUrl ? (
              <a className="button button-outline case-site-link" href={project.externalUrl} target="_blank" rel="noreferrer">
                {sv ? "Besök webbplatsen" : "Visit website"} <ExternalLink aria-hidden="true" />
              </a>
            ) : null}
          </div>

          <figure className="case-study-visual">
            <Image
              src={project.image}
              alt={localize(project.imageAlt)}
              width={1920}
              height={1080}
              preload
              loading="eager"
              fetchPriority="high"
              sizes="(max-width: 640px) min(540px, calc(100vw - 26px)), (max-width: 900px) min(760px, calc(100vw - 32px)), (max-width: 1180px) calc(100vw - 42px), min(900px, calc(96vw - 344px))"
            />
            <figcaption>{localize(project.caption)}</figcaption>
          </figure>
        </section>

        <dl className="case-facts">
          {project.facts.map((fact) => (
            <div key={fact.label.en}>
              <dt>{localize(fact.label)}</dt>
              <dd>{localize(fact.value)}</dd>
            </div>
          ))}
        </dl>

        <section className="case-story">
          <div>
            <p className="case-statement">{localize(project.statement)}</p>
            {project.detail ? (
              <figure className="case-detail">
                <Image
                  src={project.detail.image}
                  alt={localize(project.detail.alt)}
                  width={project.detail.width}
                  height={project.detail.height}
                  loading="lazy"
                  sizes="(max-width: 640px) min(540px, calc(100vw - 26px)), 440px"
                />
                <figcaption>{localize(project.detail.caption)}</figcaption>
              </figure>
            ) : null}
          </div>
          <div className="case-chapters">
            {project.chapters.map((chapter) => (
              <article key={chapter.title.en}>
                <h2>{localize(chapter.title)}</h2>
                <p>{localize(chapter.text)}</p>
              </article>
            ))}
          </div>
        </section>

        <div className="case-service-link">
          <Link className="text-link" href="/tjanster">
            {sv ? "Läs om mina tjänster inom webbutveckling och webbdesign" : "Explore web development and design services"} <Arrow />
          </Link>
        </div>

        <nav className="case-next" aria-label={sv ? "Nästa case" : "Next case"}>
          <span>{sv ? "Nästa case" : "Next case"}</span>
          <Link href={project.next.href}>{project.next.title}</Link>
        </nav>

        <CtaStrip
          title={{ sv: "Vill du ha hjälp med en webbplats eller webbapp?", en: "Need help with a website or web app?" }}
          text={{ sv: "Berätta vad du behöver. Jag svarar vanligtvis inom 24 timmar.", en: "Tell me what you need. I usually reply within 24 hours." }}
        />
      </div>
    </main>
  );
}
