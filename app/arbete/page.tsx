"use client";

import { CtaStrip, ProjectCard, Raven, useLanguage } from "../components/site-shell";
import { arrangeProjects } from "../lib/project-layout";
import { projects } from "../lib/projects";

const places = arrangeProjects(projects.length);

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
              ? "Webbplatser, verktyg och appar som jag har designat och utvecklat, från första skiss till färdig kod."
              : "Websites, tools and apps that I have designed and developed, from the first sketch to the finished code."}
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
        <h2 className="visually-hidden" id="work-list-title">{sv ? "Utvalda projekt" : "Selected projects"}</h2>
        {projects.map((project, index) => {
          const { layout, place } = places[index];
          return (
            <div id={project.id} key={project.id} className={`project-place-${place}`}>
              <ProjectCard
                project={project}
                description={project.teaser.index}
                layout={layout}
                priority={index === 0}
                showStack
              />
            </div>
          );
        })}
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
