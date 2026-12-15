"use client";

import Link from "next/link";

import { Arrow, CtaStrip, Raven, useLanguage } from "../components/site-shell";

const steps: Array<{ sv: [string, string]; en: [string, string] }> = [
  { sv: ["Vi pratar om dina kunder", "Vilka du vill nå, vad de behöver veta innan de hör av sig och vad som inte fungerar i dag."], en: ["We talk about your customers", "Who you want to reach, what they need to know before getting in touch and what isn’t working today."] },
  { sv: ["Plan och pris", "Du får en plan för hur besökare blir förfrågningar och ett fast paketpris eller en offert där det står vad som ingår."], en: ["Plan and price", "You get a plan for how visitors become enquiries, and a fixed package price or a quote that sets out what is included."] },
  { sv: ["Design och utveckling", "Jag designar, bygger och testar. Du ser hur det växer fram och samlar dina synpunkter i revisionsrundor."], en: ["Design and development", "I design, build and test. You follow the work as it takes shape and gather your feedback into revision rounds."] },
  { sv: ["Lansering och uppföljning", "Vi går igenom allt och lanserar. Domän och drift ligger i konton du äger, och jag finns kvar om du vill ha hjälp efteråt."], en: ["Launch and follow-up", "We go through everything and launch. The domain and hosting sit in accounts you own, and I’m here if you want help afterwards."] },
];

export default function ProcessPage() {
  const { lang } = useLanguage();
  const sv = lang === "sv";
  return (
    <main className="page-shell inner-page process-page">
      <section className="inner-hero with-art raven-return-section">
        <div>
          <h1>{sv ? "Så går ett projekt till" : "How a project works"}</h1>
          <p>{sv ? "Fyra steg från första samtalet till en webbplats som arbetar för dig. Hur lång tid det tar beror på omfattningen, materialet och din återkoppling. Du har kontakt med mig hela vägen." : "Four steps from the first conversation to a website that works for you. How long it takes depends on the scope, the material and your feedback. You’re in contact with me throughout."}</p>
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
