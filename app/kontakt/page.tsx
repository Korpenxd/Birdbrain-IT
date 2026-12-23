"use client";

import { ShieldCheck } from "lucide-react";
import { ContactForm, Raven, useLanguage } from "../components/site-shell";
import { BRAND } from "../lib/company";
import { CAPABILITIES, EVALUATION, EVALUATION_TEXT } from "../lib/release-profile";

export default function ContactPage() {
  const { lang } = useLanguage();
  const sv = lang === "sv";
  return (
    <main className="page-shell inner-page contact-page">
      <section className="contact-layout">
        <div className="contact-hero contact-intro">
          <h1>{sv ? "Berätta vad du behöver hjälp med" : "Tell me what you need help with"}</h1>
          <p>
            {sv
              ? "Svara på några korta frågor. Namn och e-post frågar jag om sist, så att jag kan svara dig personligen."
              : "Answer a few short questions. I ask for your name and email last, so that I can reply to you personally."}
          </p>
          <p className="contact-reassurance">
            <ShieldCheck aria-hidden="true" />
            {sv ? "Inga reklamutskick. Ingen försäljning av personuppgifter." : "No marketing emails. No selling of personal data."}
          </p>
          <Raven
            compact
            variant="contact"
            asset="/images/raven-contact-message.svg"
            priority
            label={sv ? "Neonraven med en meddelandebubbla" : "Neon raven with a message bubble"}
          />
        </div>
        <ContactForm />
      </section>
      <section className="contact-more">
        <dl className="contact-details">
          <div>
            <dt>{sv ? "Mejla direkt" : "Email directly"}</dt>
            <dd><a href={`mailto:${BRAND.email}`}>{BRAND.email}</a></dd>
          </div>
          {/* Evaluation branch: no reply-time promise while commissions are not taken. */}
          {!EVALUATION && (
            <div>
              <dt>{sv ? "Svarstid" : "Reply time"}</dt>
              <dd>{sv ? "Vanligtvis inom 24 timmar" : "Usually within 24 hours"}</dd>
            </div>
          )}
          <div>
            <dt>{sv ? "Tillgänglighet" : "Availability"}</dt>
            <dd>{EVALUATION ? EVALUATION_TEXT.availability[lang] : sv ? "Öppen för nya projekt" : "Open for new projects"}</dd>
          </div>
          <div>
            <dt>{sv ? "Jag arbetar med" : "I work with"}</dt>
            <dd>{sv ? "Företag, även enskilda firmor" : "Businesses, including sole traders"}</dd>
          </div>
          <div>
            <dt>{sv ? "Plats" : "Location"}</dt>
            <dd>{sv ? "Alingsås, Sverige" : "Alingsås, Sweden"}</dd>
          </div>
        </dl>
        {/* Evaluation branch: the live Planner is never opened. */}
        {CAPABILITIES.liveTools && (
          <p className="contact-planner">
            {sv
              ? "Vill du planera din hemsida mer i detalj? I Webbplatsplaneraren väljer du funktioner och stil och ser ett ungefärligt pris. Det är helt valfritt. "
              : "Want to plan your website in more detail? In the Website Planner you choose features and style and see an approximate price. It’s entirely optional. "}
            <a href="https://planner.birdbrain.it" target="_blank" rel="noopener noreferrer">{sv ? "Öppna Webbplatsplaneraren" : "Open the Website Planner"}</a>
          </p>
        )}
      </section>
    </main>
  );
}
