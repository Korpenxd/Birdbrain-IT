"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";

import { Arrow, CtaStrip, projectAccentStyle, useLanguage } from "../components/site-shell";
import { getProject, nextProject, projectPath, type LocalizedText } from "../lib/projects";
import { CAPABILITIES } from "../lib/release-profile";

const linkText = {
  site: { sv: "Besök webbplatsen", en: "Visit website" },
  tool: { sv: "Prova verktyget", en: "Try the tool" },
  code: { sv: "Se koden på GitHub", en: "View the code on GitHub" },
};

export function CaseStudyPage({ projectId }: { projectId: string }) {
  const { lang } = useLanguage();
  const sv = lang === "sv";
  const project = getProject(projectId);
  const { caseStudy, cover } = project;
  // Evaluation branch: the live tools are never opened.
  const link = project.link?.kind === "tool" && !CAPABILITIES.liveTools ? undefined : project.link;
  const next = nextProject(project);
  const facts = [
    ...caseStudy.facts.before,
    { label: { sv: "Teknik", en: "Stack" }, value: { sv: project.stack.join(", "), en: project.stack.join(", ") } },
    ...caseStudy.facts.after,
  ];
  const localize = (text: LocalizedText) => (sv ? text.sv : text.en);

  return (
    <main className="case-study" style={projectAccentStyle(project.accent)}>
      <div className="page-shell case-study-shell">
        <Link className="case-back-link" href="/arbete">
          <ArrowLeft aria-hidden="true" /> {sv ? "Tillbaka till arbete" : "Back to work"}
        </Link>

        <section className="case-study-hero">
          <div className="case-study-copy">
            <h1>{localize(project.title)}</h1>
            <p className="case-study-kind">{localize(caseStudy.type)}</p>
            <p>{localize(caseStudy.lead)}</p>
            {link ? (
              <a className="button button-outline case-site-link" href={link.url} target="_blank" rel="noreferrer">
                {localize(linkText[link.kind])} <ExternalLink aria-hidden="true" />
              </a>
            ) : null}
          </div>

          <figure className="case-study-visual">
            <span className="case-study-image">
              <Image
                src={cover.src}
                alt={localize(cover.alt)}
                width={cover.width}
                height={cover.height}
                preload
                loading="eager"
                fetchPriority="high"
                sizes="(max-width: 640px) min(540px, calc(100vw - 26px)), (max-width: 900px) min(760px, calc(100vw - 32px)), (max-width: 1180px) calc(100vw - 42px), min(900px, calc(96vw - 344px))"
              />
            </span>
            <figcaption>{localize(cover.caption)}</figcaption>
          </figure>
        </section>

        <dl className="case-facts">
          {facts.map((fact) => (
            <div key={fact.label.en}>
              <dt>{localize(fact.label)}</dt>
              <dd>{localize(fact.value)}</dd>
            </div>
          ))}
        </dl>

        <section className="case-story">
          <div>
            <p className="case-statement">{localize(caseStudy.statement)}</p>
            {caseStudy.detail ? (
              <figure className="case-detail">
                <Image
                  src={caseStudy.detail.src}
                  alt={localize(caseStudy.detail.alt)}
                  width={caseStudy.detail.width}
                  height={caseStudy.detail.height}
                  loading="lazy"
                  sizes="(max-width: 640px) min(540px, calc(100vw - 26px)), 440px"
                />
                <figcaption>{localize(caseStudy.detail.caption)}</figcaption>
              </figure>
            ) : null}
          </div>
          <div className="case-chapters">
            {caseStudy.chapters.map((chapter) => (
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
          <Link href={projectPath(next)}>{localize(next.title)}</Link>
        </nav>

        <CtaStrip
          title={{ sv: "Vill du ha hjälp med en webbplats eller webbapp?", en: "Need help with a website or web app?" }}
          text={{ sv: "Berätta vad du behöver. Jag svarar vanligtvis inom 24 timmar.", en: "Tell me what you need. I usually reply within 24 hours." }}
        />
      </div>
    </main>
  );
}
