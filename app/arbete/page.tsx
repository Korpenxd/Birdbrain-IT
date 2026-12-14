"use client";

import { CtaStrip, ProjectCard, Raven, useLanguage } from "../components/site-shell";

export default function WorkPage() {
  const { lang } = useLanguage();
  const sv = lang === "sv";
  return (
    <main className="page-shell inner-page">
      <section className="inner-hero with-art raven-return-section mobile-raven-spacing emote-raven-spacing">
        <div>
          <h1>{sv ? "Projekt jag är stolt över" : "Projects I’m proud of"}</h1>
          <p>
            {sv
              ? "Två webbplatser för fotografer och en webbapp för analys. Jag har gjort både design och utveckling."
              : "Two photography websites and one analytics web app. I did both the design and the development."}
          </p>
        </div>
        <Raven
          compact
          variant="work"
          asset="/images/raven-about-heart.svg"
          afterContent
          label={sv ? "Neonraven med ett hjärta" : "Neon raven with a heart"}
        />
      </section>

      <section className="project-list" aria-labelledby="work-list-title">
        <h2 className="visually-hidden" id="work-list-title">{sv ? "Utvalda webbprojekt" : "Selected web projects"}</h2>
        <div id="pixelmagi">
          <ProjectCard
            layout="feature"
            priority
            href="/arbete/pixelmagi"
            image="/images/pixelmagi.webp"
            type={sv ? "Webbplats" : "Website"}
            title="Pixelmagi"
            description={
              sv
                ? "En varm webbplats för bröllopsfoto, med stora bilder och en kort väg till kontakt."
                : "A warm wedding photography website with large images and a short route to getting in touch."
            }
            stack="Next.js, Supabase"
          />
        </div>
        <div id="pixelmani">
          <ProjectCard
            layout="feature"
            href="/arbete/pixelmani"
            image="/images/pixelmani.webp"
            type={sv ? "Webbplats" : "Website"}
            title="Pixelmani"
            description={
              sv
                ? "En avskalad webbplats för en fotograf i Alingsås, med bildgalleri, priser och ett eget adminläge för bilderna."
                : "A pared-back website for a photographer in Alingsås, with a gallery, prices and an admin area for managing the photos."
            }
            stack="Next.js, PHP, MySQL"
          />
        </div>
        <div id="btc">
          <ProjectCard
            layout="feature"
            href="/arbete/btc-backtest-hub"
            image="/images/btc-backtest-hub.webp"
            type={sv ? "Webbapp" : "Web app"}
            title="BTC Backtest Hub"
            description={
              sv
                ? "Ett analysverktyg där kryptohandlare dokumenterar observationer och testar om mönstren håller. Datan stannar i webbläsaren."
                : "An analysis tool where crypto traders log what they see and test whether the patterns hold up. The data stays in the browser."
            }
            stack={sv ? "React, TypeScript, Vite och IndexedDB" : "React, TypeScript, Vite and IndexedDB"}
          />
        </div>
      </section>
      <CtaStrip
        title={{ sv: "Vill du bli nästa projekt?", en: "Want to be the next project?" }}
        text={{
          sv: "Jag tar mig an nya uppdrag löpande.",
          en: "I take on new projects throughout the year.",
        }}
      />
    </main>
  );
}
