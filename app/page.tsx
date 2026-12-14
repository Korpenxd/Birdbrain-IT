/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";

import { Arrow, CtaStrip, ProjectCard, Raven, useLanguage } from "./components/site-shell";
import { WEBSITE_PACKAGES } from "./lib/packages";

const services = [
  {
    sv: ["Webbplatser", "En ny webbplats för företaget, eller ett lyft för den du redan har."],
    en: ["Websites", "A new website for your business, or a better version of the one you have."],
  },
  {
    sv: ["Webbappar", "Egna verktyg i webbläsaren som tar över manuellt arbete."],
    en: ["Web apps", "Custom tools in the browser that take over manual work."],
  },
  {
    sv: ["E-handel", "Webbutiker som är enkla att sköta och går att bygga ut."],
    en: ["E-commerce", "Online stores that are easy to run and can be extended."],
  },
  {
    sv: ["Design och UX", "Form och struktur som gör det lätt att hitta rätt."],
    en: ["Design and UX", "Design and structure that help visitors find their way."],
  },
];

const packageScope = [
  { sv: "Upp till 5 sidor", en: "Up to 5 pages" },
  { sv: "Upp till 10 sidor och egen redigering av utvalda delar", en: "Up to 10 pages, with selected parts you can edit yourself" },
];

export default function Home() {
  const { lang } = useLanguage();
  const sv = lang === "sv";

  return (
    <main>
      <section className="hero hero-raven-return page-shell">
        <div className="hero-copy">
          <h1>{sv ? "Jag bygger webbplatser för småföretag" : "I build websites for small businesses"}</h1>
          <p className="hero-lead">
            {sv
              ? "Även webbappar och e-handel, för företag och privatpersoner. Jag heter Adam Ström och driver Birdbrain IT i Alingsås. Du pratar direkt med mig, från första samtalet till färdig lansering."
              : "Web apps and online stores too, for businesses and individuals. I’m Adam Ström, and I run Birdbrain IT in Alingsås, Sweden. You talk directly to me, from the first conversation to launch."}
          </p>
          <div className="button-row">
            <Link className="button button-primary" href="/arbete">
              {sv ? "Se mina projekt" : "View my work"}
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
          <ProjectCard
            layout="feature"
            href="/arbete/pixelmagi"
            image="/images/pixelmagi.webp"
            type={sv ? "Webbplats" : "Website"}
            title="Pixelmagi"
            description={
              sv
                ? "Webbplats för en bröllopsfotograf i Alingsås. Bilderna får ta plats och vägen till en bokningsförfrågan är kort."
                : "Website for a wedding photographer in Alingsås. The photographs take the space, and it’s a short step to an enquiry."
            }
          />
          <ProjectCard
            href="/arbete/pixelmani"
            image="/images/pixelmani.webp"
            type={sv ? "Webbplats" : "Website"}
            title="Pixelmani"
            description={
              sv
                ? "Fotografisk portfolio med eget adminläge för att lägga upp nya bilder."
                : "Photography portfolio with its own admin area for adding new images."
            }
          />
          <ProjectCard
            href="/arbete/btc-backtest-hub"
            image="/images/btc-backtest-hub.webp"
            type={sv ? "Webbapp" : "Web app"}
            title="BTC Backtest Hub"
            description={
              sv
                ? "Webbapp där kryptohandlare testar sina strategier mot egen data, som stannar i webbläsaren."
                : "Web app where crypto traders test strategies against their own data, which stays in the browser."
            }
          />
        </div>
      </section>

      <section className="page-shell home-section home-offer">
        <div>
          <h2>{sv ? "Det här hjälper jag till med" : "What I can help with"}</h2>
          <dl className="home-services">
            {services.map((service) => {
              const [title, description] = sv ? service.sv : service.en;
              return (
                <div key={title}>
                  <dt>{title}</dt>
                  <dd>{description}</dd>
                </div>
              );
            })}
          </dl>
          <Link className="text-link" href="/tjanster">
            {sv ? "Läs mer om tjänsterna" : "More about the services"} <Arrow />
          </Link>
        </div>

        <div className="home-packages">
          <h2>{sv ? "Webbplats till fast pris" : "A website at a fixed price"}</h2>
          <p>
            {sv
              ? "Två paket med bestämd omfattning och fast pris. Leverans tar normalt 2–4 veckor."
              : "Two packages with a defined scope and a fixed price. Delivery normally takes 2–4 weeks."}
          </p>
          <ul>
            {WEBSITE_PACKAGES.map((item, index) => (
              <li key={item.id}>
                <div>
                  <h3>{sv ? item.name.sv : item.name.en}</h3>
                  <p>{sv ? packageScope[index].sv : packageScope[index].en}</p>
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
              : "I answer the emails, design, write the code and launch the site. There is nobody in between, and you always know who to ask."}
          </p>
          <p>
            {sv
              ? "Jag tar hjälp av AI när jag utvecklar. Besluten om design, kod och kvalitet är mina."
              : "I use AI tools when I develop. The decisions about design, code and quality are mine."}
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
