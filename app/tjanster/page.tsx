"use client";

import Link from "next/link";

import { Arrow, CtaStrip, Raven, useLanguage } from "../components/site-shell";

type Service = {
  sv: [title: string, description: string];
  en: [title: string, description: string];
  link?: { href: string; sv: string; en: string };
};

const services: Service[] = [
  {
    sv: ["Webbplatser", "En ny webbplats för företaget eller förbättringar av den du har. Den ska ladda snabbt och fungera på alla skärmar. Att du kan redigera utvalda delar själv ingår i Webbpaket Plus. I andra projekt kommer vi överens om det innan jag börjar."],
    en: ["Websites", "A new website for your business or improvements to the one you have. It should load quickly and work on every screen. Being able to edit selected parts yourself is included in Website Package Plus. In other projects we agree on it before I start."],
    link: { href: "/paket", sv: "Se webbpaket med fast pris", en: "View fixed-price website packages" },
  },
  {
    sv: ["Webbappar", "Verktyg som körs i webbläsaren och är byggda för hur du faktiskt arbetar. Till exempel för att samla in, räkna på eller följa upp data."],
    en: ["Web apps", "Tools that run in the browser, built around the way you actually work. They might collect data, run calculations or help you follow up."],
    link: { href: "/arbete/btc-backtest-hub", sv: "Se webbappen BTC Backtest Hub", en: "See the BTC Backtest Hub web app" },
  },
  {
    sv: ["E-handel", "Webbutiker som är enkla för dig att sköta och där det är tryggt och smidigt för kunden att handla."],
    en: ["E-commerce", "Online stores that are simple for you to run and safe and easy for your customers to buy from."],
  },
  {
    sv: ["Design och UX", "Struktur, navigering och ett eget visuellt uttryck, så att besökaren förstår vad du erbjuder och vad nästa steg är."],
    en: ["Design and UX", "Structure, navigation and a visual identity of your own, so visitors understand what you offer and what to do next."],
    link: { href: "/arbete/pixelmagi", sv: "Se webbdesignen bakom Pixelmagi", en: "See the web design behind Pixelmagi" },
  },
  {
    sv: ["Integrationer", "Jag kopplar ihop system och tjänster så att du slipper föra över uppgifter för hand."],
    en: ["Integrations", "I connect systems and services so you don’t have to move information by hand."],
  },
  {
    sv: ["Rådgivning", "Ett tekniskt bollplank när du ska välja lösning, plattform eller nästa steg."],
    en: ["Consulting", "A technical sounding board when you are choosing a solution, a platform or the next step."],
  },
];

export default function ServicesPage() {
  const { lang } = useLanguage();
  const sv = lang === "sv";
  return (
    <main className="page-shell inner-page">
      <section className="inner-hero with-art raven-return-section mobile-raven-spacing emote-raven-spacing">
        <div>
          <h1>{sv ? "Webbutveckling och webbdesign för småföretag" : "Web development and design for small businesses"}</h1>
          <p>
            {sv
              ? "Jag arbetar med företag i Alingsås med omnejd. Teknisk SEO, prestanda och tillgänglighet finns med från början, oavsett vad vi bygger."
              : "I work with businesses in and around Alingsås, Sweden. Technical SEO, performance and accessibility are part of the work from the start, whatever we build."}
          </p>
        </div>
        <Raven
          compact
          variant="services"
          asset="/images/raven-services-question.svg"
          priority
        />
      </section>

      <section className="service-list" aria-label={sv ? "Tjänster" : "Services"}>
        {services.map((service) => {
          const [title, description] = sv ? service.sv : service.en;
          return (
            <article key={title}>
              <h2>{title}</h2>
              <div>
                <p>{description}</p>
                {service.link ? (
                  <Link className="text-link" href={service.link.href}>
                    {sv ? service.link.sv : service.link.en} <Arrow />
                  </Link>
                ) : null}
              </div>
            </article>
          );
        })}
      </section>
      <CtaStrip />
    </main>
  );
}
