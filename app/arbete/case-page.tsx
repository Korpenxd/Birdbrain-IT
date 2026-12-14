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
      en: "A web app where crypto traders log what they see, test their strategies and get a grip on risk. All data is stored locally in the browser.",
    },
    image: "/images/btc-backtest-hub.webp",
    imageAlt: { sv: "Gränssnittet för BTC Backtest Hub", en: "The BTC Backtest Hub interface" },
    caption: { sv: "Översikten i BTC Backtest Hub", en: "The overview in BTC Backtest Hub" },
    facts: [
      { label: { sv: "Roll", en: "Role" }, value: { sv: "Design och utveckling", en: "Design and development" } },
      { label: { sv: "Fokus", en: "Focus" }, value: { sv: "Data, UX, prestanda", en: "Data, UX, performance" } },
      { label: { sv: "Teknik", en: "Stack" }, value: { sv: "Next.js, TypeScript", en: "Next.js, TypeScript" } },
      { label: { sv: "Arbetssätt", en: "Approach" }, value: { sv: "Data sparas lokalt", en: "Data stored locally" } },
    ],
    chapters: [
      { title: { sv: "Utmaningen", en: "The challenge" }, text: { sv: "Handelsdata är komplex och blir lätt svår att överblicka. Användaren skulle kunna gå från en observation till en idé som går att testa, utan att tappa tråden.", en: "Trading data is complex and quickly becomes hard to survey. Users needed to get from an observation to an idea they could test without losing the thread." } },
      { title: { sv: "Lösningen", en: "The solution" }, text: { sv: "Ett arbetsflöde som körs lokalt i webbläsaren. Strategier kan köras om på samma sätt varje gång, och resultat och risk syns direkt.", en: "A workflow that runs locally in the browser. Strategies can be repeated the same way every time, and results and risk are visible straight away." } },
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
      sv: "En stillsam portfolio för natur- och landskapsbilder, där fotografierna får ta plats och allt annat håller sig i bakgrunden.",
      en: "A calm portfolio for nature and landscape photography, where the images take the space and everything else stays in the background.",
    },
    image: "/images/pixelmani.webp",
    imageAlt: { sv: "Pixelmanis fotografiska portfolio", en: "Pixelmani photography portfolio" },
    caption: { sv: "Startsidan på Pixelmani", en: "The Pixelmani home page" },
    externalUrl: "https://pixelmani.vercel.app/",
    facts: [
      { label: { sv: "Roll", en: "Role" }, value: { sv: "Design och utveckling", en: "Design and development" } },
      { label: { sv: "Fokus", en: "Focus" }, value: { sv: "Fotografi & innehåll", en: "Photography & content" } },
      { label: { sv: "Teknik", en: "Stack" }, value: { sv: "Next.js, Supabase", en: "Next.js, Supabase" } },
      { label: { sv: "Format", en: "Format" }, value: { sv: "Responsiv portfolio", en: "Responsive portfolio" } },
    ],
    chapters: [
      { title: { sv: "Utmaningen", en: "The challenge" }, text: { sv: "Portfolion behövde kännas personlig och genomarbetad utan att designen tog uppmärksamhet från fotografierna.", en: "The portfolio needed to feel personal and considered without the design competing with the photography." } },
      { title: { sv: "Lösningen", en: "The solution" }, text: { sv: "En avskalad layout med stora marginaler och lugn typografi, och ett enkelt adminläge för nytt material.", en: "A pared-back layout with wide margins and calm typography, plus a simple admin area for new work." } },
      { title: { sv: "Resultatet", en: "The result" }, text: { sv: "En snabb, responsiv portfolio där det är enkelt att publicera nya bilder.", en: "A fast, responsive portfolio where publishing new images is easy." } },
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
      { title: { sv: "Utmaningen", en: "The challenge" }, text: { sv: "Webbplatsen skulle kännas exklusiv och personlig på samma gång, och det skulle vara lätt att höra av sig.", en: "The website needed to feel both exclusive and personal, and getting in touch had to be easy." } },
      { title: { sv: "Lösningen", en: "The solution" }, text: { sv: "Stora bilder, varm typografi och tydliga vägar mellan bröllopsberättelser, portfolio och bokningsförfrågan.", en: "Large images, warm typography and clear paths between wedding stories, portfolio and enquiry." } },
      { title: { sv: "Resultatet", en: "The result" }, text: { sv: "En webbplats som visar vem fotografen är och gör det enkelt att ta nästa steg, även på mobilen.", en: "A website that shows who the photographer is and keeps the next step simple, on phones too." } },
    ],
    statement: { sv: "Fotografens personlighet ska märkas direkt.", en: "The photographer’s personality should come across at once." },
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
              width={1500}
              height={920}
              preload
              loading="eager"
              fetchPriority="high"
              sizes="(max-width: 640px) calc(100vw - 26px), (max-width: 900px) calc(100vw - 42px), min(62vw, 900px)"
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
          <p className="case-statement">{localize(project.statement)}</p>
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
