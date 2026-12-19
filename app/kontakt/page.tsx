"use client";

import { ContactForm, Raven, useLanguage } from "../components/site-shell";
import { EVALUATION, EVALUATION_TEXT } from "../lib/release-profile";

export default function ContactPage() {
  const { lang } = useLanguage();
  const sv = lang === "sv";
  return (
    <main className="page-shell inner-page contact-page">
      <section className="contact-hero contact-raven-hero mobile-raven-spacing">
        <div className="contact-hero-grid">
          <div>
            <h1>{sv ? "Berätta vad du behöver hjälp med" : "Tell me what you need help with"}</h1>
            <p>{sv ? "Det räcker med några rader, du behöver inte ha en färdig plan. Jag läser alla meddelanden själv. Jag arbetar med företag, även enskilda firmor." : "A few lines are enough, and you don’t need a finished plan. I read every message myself. I work with businesses, including sole traders."}</p>
          </div>
          <Raven
            compact
            variant="contact"
            asset="/images/raven-contact-message.svg"
            priority
            label={sv ? "Neonraven med en meddelandebubbla" : "Neon raven with a message bubble"}
          />
        </div>
      </section>
      <section className="contact-layout">
        <dl className="contact-details">
          <div>
            <dt>{sv ? "E-post" : "Email"}</dt>
            <dd><a href="mailto:Hello@birdbrain.it">Hello@birdbrain.it</a></dd>
          </div>
          {/* Evaluation branch: no reply-time promise while commissions are not taken. */}
          {!EVALUATION && (
            <div>
              <dt>{sv ? "Svarstid" : "Reply time"}</dt>
              <dd>{sv ? "Vanligtvis inom 24 timmar" : "Usually within 24 hours"}</dd>
            </div>
          )}
          <div>
            <dt>{sv ? "Plats" : "Location"}</dt>
            <dd>{sv ? "Alingsås, Sverige" : "Alingsås, Sweden"}</dd>
          </div>
          <div>
            <dt>{sv ? "Tillgänglighet" : "Availability"}</dt>
            <dd>{EVALUATION ? EVALUATION_TEXT.availability[lang] : sv ? "Öppen för nya projekt" : "Open for new projects"}</dd>
          </div>
        </dl>
        <ContactForm />
      </section>
    </main>
  );
}
