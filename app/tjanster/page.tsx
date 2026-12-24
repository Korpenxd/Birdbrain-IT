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
    sv: ["Webbplatser", "En webbplats som hjälper rätt kunder att hitta dig, förstå vad du erbjuder och höra av sig. Den laddar snabbt och fungerar i mobilen, och i Webbpaket Plus kan du uppdatera utvalda delar själv."],
    en: ["Websites", "A website that helps the right customers find you, understand what you offer and get in touch. It loads quickly and works on a phone, and with Website Package Plus you can update selected parts yourself."],
    link: { href: "/paket", sv: "Se webbpaket med fast pris", en: "View fixed-price website packages" },
  },
  {
    sv: ["Webbappar", "Verktyg i webbläsaren som sparar tid i det dagliga arbetet, byggda för hur du faktiskt arbetar. Till exempel för att samla in, räkna på eller följa upp data."],
    en: ["Web apps", "Browser-based tools that save time in your daily work, built around the way you actually work. They might collect data, run calculations or help you follow up."],
    link: { href: "/arbete/webbplatsplaneraren", sv: "Se webbappen Webbplatsplaneraren", en: "See the Website Planner web app" },
  },
  {
    sv: ["E-handel", "En webbutik där det är tryggt och smidigt för kunden att handla, och enkelt för dig att sköta."],
    en: ["E-commerce", "An online store where buying is safe and easy for your customers, and running it is simple for you."],
  },
  {
    sv: ["Design och kundresa", "Ett eget uttryck som bygger förtroende, och en struktur där besökaren snabbt förstår vad du erbjuder och vad nästa steg är."],
    en: ["Design and customer journey", "A look of your own that builds confidence, and a structure where visitors quickly understand what you offer and what to do next."],
    link: { href: "/arbete/pixelmagi", sv: "Se webbdesignen bakom Pixelmagi", en: "See the web design behind Pixelmagi" },
  },
  {
    sv: ["Integrationer", "Färre manuella steg: jag kopplar ihop system och tjänster så att du slipper föra över uppgifter för hand."],
    en: ["Integrations", "Fewer manual steps: I connect systems and services so you don’t have to move information by hand."],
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
              ? "Jag arbetar med företag i Alingsås med omnejd. Målet är att fler hittar dig, litar på dig och hör av sig. Sökbarhet, snabbhet och tillgänglighet finns med från början, oavsett vad vi bygger."
              : "I work with businesses in and around Alingsås, Sweden. The aim is that more people find you, trust you and get in touch. Search visibility, speed and accessibility are part of the work from the start, whatever we build."}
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
