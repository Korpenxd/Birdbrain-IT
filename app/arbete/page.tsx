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
          priority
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
                ? "En varm bröllopsportfolio där fotografens bilder och personlighet bär hela webbplatsen."
                : "A warm wedding portfolio carried by the photographer’s images and personality."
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
                ? "Ett avskalat fotogalleri. I adminläget är det enkelt att lägga till, sortera och hantera bilder."
                : "A pared-back photo gallery, with a simple admin area for uploading and organising new work."
            }
            stack="Next.js, Supabase"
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
                ? "Ett analysverktyg där kryptohandlare dokumenterar observationer och testar om mönstren håller. All data sparas lokalt."
                : "An analysis tool where crypto traders log observations and test whether the patterns hold up. All data is stored locally."
            }
            stack="Next.js, TypeScript"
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
