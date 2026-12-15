"use client";

import { CtaStrip, ProjectCard, Raven, useLanguage } from "../components/site-shell";
import { projects } from "../lib/projects";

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
        {projects.map((project, index) => (
          <div id={project.id} key={project.id}>
            <ProjectCard
              project={project}
              description={project.teaser.index}
              layout="feature"
              priority={index === 0}
              showStack
            />
          </div>
        ))}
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
