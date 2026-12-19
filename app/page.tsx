/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";

import { Arrow, CtaStrip, ProjectCard, Raven, useLanguage } from "./components/site-shell";
import { ValueJourney } from "./components/value";
import { WEBSITE_PACKAGES } from "./lib/packages";
import { CAPABILITIES, EVALUATION_TEXT } from "./lib/release-profile";
import { projects } from "./lib/projects";

// What a customer gets from the work, in the order a visitor experiences it.
const outcomes = [
  {
    sv: ["Bli hittad", "Tydliga sidor för det du erbjuder och var du finns, så att rätt personer hittar dig när de söker."],
    en: ["Be found", "Clear pages for what you offer and where you work, so the right people find you when they search."],
  },
  {
    sv: ["Ett trovärdigt första intryck", "En webbplats som ser professionell ut och fungerar i mobilen bygger förtroende innan någon hör av sig."],
    en: ["A credible first impression", "A site that looks professional and works on a phone builds confidence before anyone gets in touch."],
  },
  {
    sv: ["Fler förfrågningar", "En kort och tydlig väg från första besök till kontakt, så att färre ger upp på vägen."],
    en: ["More enquiries", "A short, clear path from the first visit to getting in touch, so fewer people give up on the way."],
  },
  {
    sv: ["Värde som håller", "Webbplatsen byggs en gång och arbetar varje dag, i konton som du själv äger."],
    en: ["Value that lasts", "The website is built once and works every day, in accounts you own."],
  },
];

const packageSummary = [
  { sv: "1–2 sidor, en komplett och professionell närvaro", en: "1–2 pages, a complete professional presence" },
  { sv: "Upp till 10 sidor som du kan uppdatera själv", en: "Up to 10 pages you can update yourself" },
];

export default function Home() {
  const { lang } = useLanguage();
  const sv = lang === "sv";

  return (
    <main>
      <section className="hero hero-raven-return page-shell">
        <div className="hero-copy">
          <h1>{sv ? "En webbplats som gör det lättare för kunder att välja dig" : "A website that makes it easier for customers to choose you"}</h1>
          {/* One paragraph on desktop. On phones the introduction moves below the buttons. */}
          <p className="hero-lead">
            <span className="hero-offer">
              {sv
                ? "Jag bygger webbplatser för småföretag som vill bli hittade och få fler förfrågningar. Även webbappar och e-handel."
                : "I build websites for small businesses that want to be found and receive more enquiries. Web apps and online stores too."}
            </span>{" "}
            <span className="hero-intro">
              {sv
                ? "Jag heter Adam Ström och driver Birdbrain IT i Alingsås. Du pratar direkt med mig, från första samtalet till färdig lansering."
                : "I’m Adam Ström, and I run Birdbrain IT in Alingsås, Sweden. You talk directly to me, from the first conversation to launch."}
            </span>
          </p>
          <div className="button-row">
            <Link className="button button-primary" href="/arbete">
              {sv ? "Se mina projekt" : "View my work"} <Arrow />
            </Link>
            <Link className="text-link" href="/paket">
              {sv ? "Webbpaket med fast pris" : "Fixed-price website packages"} <Arrow />
            </Link>
          </div>
        </div>
        <Raven hero priority />
      </section>

      <section className="page-shell home-section" aria-labelledby="home-work-title">
        <div className="section-heading-row">
          <h2 id="home-work-title">{sv ? "Några saker jag har byggt" : "A few things I’ve built"}</h2>
          <Link className="text-link" href="/arbete">
            {sv ? "Se alla projekt" : "View all projects"} <Arrow />
          </Link>
        </div>

        <div className="home-projects">
          {projects.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              description={project.teaser.home}
              layout={index === 0 ? "feature" : "stacked"}
            />
          ))}
        </div>
      </section>

      <section className="page-shell home-section home-value" aria-labelledby="home-value-title">
        <h2 id="home-value-title">{sv ? "Från besökare till kund" : "From visitor to customer"}</h2>
        <ValueJourney />
      </section>

      <section className="page-shell home-section home-offer">
        <div>
          <h2>{sv ? "Det här ska webbplatsen göra för dig" : "What your website should do for you"}</h2>
          <dl className="home-services">
            {outcomes.map((outcome) => {
              const [title, description] = sv ? outcome.sv : outcome.en;
              return (
                <div key={title}>
                  <dt>{title}</dt>
                  <dd>{description}</dd>
                </div>
              );
            })}
          </dl>
          <Link className="text-link" href="/tjanster">
            {sv ? "Så hjälper jag till" : "How I help"} <Arrow />
          </Link>
        </div>

        <div className="home-packages">
          <h2>{sv ? "Webbplats till fast pris" : "A website at a fixed price"}</h2>
          <p>
            {sv
              ? "Två paket med bestämd omfattning och ett fast engångspris. Större projekt offereras individuellt."
              : "Two packages with a defined scope and a fixed one-time price. Larger projects are quoted individually."}
          </p>
          {!CAPABILITIES.offersAvailable && <p className="evaluation-context">{EVALUATION_TEXT.packages[sv ? "sv" : "en"]}</p>}
          <ul>
            {WEBSITE_PACKAGES.map((item, index) => (
              <li key={item.id}>
                <div>
                  <h3>{sv ? item.name.sv : item.name.en}</h3>
                  <p>{sv ? packageSummary[index].sv : packageSummary[index].en}</p>
                </div>
                <p className="home-package-price">
                  {item.priceExVat} <span>{sv ? "exkl. moms" : "excl. VAT"}</span>
                </p>
              </li>
            ))}
          </ul>
          <Link className="text-link" href="/paket">
            {sv ? "Se vad som ingår" : "See what’s included"} <Arrow />
          </Link>
        </div>
      </section>

      <section className="page-shell home-section home-about">
        <img
          src="/images/adam-strom.webp"
          alt="Adam Ström"
          width="338"
          height="554"
          loading="lazy"
          decoding="async"
          fetchPriority="low"
        />
        <div>
          <h2>{sv ? "Ett företag, en person" : "One business, one person"}</h2>
          <p>
            {sv
              ? "Det är jag som svarar på mejlen, ritar, kodar och lanserar. Du slipper mellanhänder och vet alltid vem du ska fråga."
              : "I answer the emails, design the site, write the code and launch it. There are no middlemen, and you always know who to ask."}
          </p>
          <p>
            {sv
              ? "Jag tar hjälp av AI när jag utvecklar. Ansvaret för resultatet är mitt."
              : "I use AI tools when I develop. Responsibility for the result is mine."}
          </p>
          <div className="link-row">
            <Link className="text-link" href="/om-mig">
              {sv ? "Mer om mig" : "More about me"} <Arrow />
            </Link>
            <Link className="text-link" href="/process">
              {sv ? "Hur jag jobbar" : "How I work"} <Arrow />
            </Link>
          </div>
        </div>
      </section>

      <div className="page-shell">
        <CtaStrip />
      </div>
    </main>
  );
}
