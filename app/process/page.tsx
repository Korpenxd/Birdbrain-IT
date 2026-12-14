"use client";

import Link from "next/link";

import { Arrow, CtaStrip, Raven, useLanguage } from "../components/site-shell";

const steps: Array<{ sv: [string, string]; en: [string, string] }> = [
  { sv: ["Vi pratar", "Du berättar om företaget, vad du vill uppnå och vad som inte fungerar i dag."], en: ["We talk", "You tell me about your business, what you want to achieve and what isn’t working today."] },
  { sv: ["Plan och offert", "Du får en plan och en offert där det står vad som ska byggas och vad det kostar."], en: ["Plan and quote", "You get a plan and a quote that set out what will be built and what it will cost."] },
  { sv: ["Design och utveckling", "Jag designar, bygger och testar. Du ser hur det växer fram och säger till när något behöver ändras."], en: ["Design and development", "I design, build and test. You follow the work as it takes shape and tell me if something needs to change."] },
  { sv: ["Lansering och uppföljning", "Vi går igenom allt tillsammans och lanserar. Jag finns kvar om du behöver hjälp efteråt."], en: ["Launch and follow-up", "We go through everything together, and then I launch the site. I’m here if you need help afterwards."] },
];

export default function ProcessPage() {
  const { lang } = useLanguage();
  const sv = lang === "sv";
  return (
    <main className="page-shell inner-page process-page">
      <section className="inner-hero with-art raven-return-section">
        <div>
          <h1>{sv ? "Så går ett projekt till" : "How a project works"}</h1>
          <p>{sv ? "Fyra steg från första samtalet till lansering. Du har kontakt med mig i alla fyra." : "Four steps from the first conversation to launch. You’re in contact with me throughout."}</p>
        </div>
        <Raven
          compact
          variant="process"
          asset="/images/raven-process-progress.svg"
          processGears
          priority
        />
      </section>
      <section className="process-steps">
        <ol className="step-list">
          {steps.map((step, index) => {
            const [title, description] = sv ? step.sv : step.en;
            return (
              <li key={title}>
                <span aria-hidden="true">{index + 1}</span>
                <h2>{title}</h2>
                <p>{description}</p>
              </li>
            );
          })}
        </ol>
        <Link className="text-link" href="/verktyg">
          {sv ? "Prova Webbplatsplaneraren inför första samtalet" : "Try the Website Planner before our first conversation"} <Arrow />
        </Link>
      </section>
      <CtaStrip title={{ sv: "Vill du komma igång?", en: "Ready to get started?" }} text={{ sv: "Boka ett kostnadsfritt samtal så ser vi om vi är en bra match.", en: "Book a free conversation and let’s see if we’re a good fit." }} />
    </main>
  );
}
