/* eslint-disable @next/next/no-img-element */
"use client";

import { CtaStrip, Eyebrow, RavenNetwork, useLanguage } from "../components/site-shell";
import { brandIcons, type BrandIcon } from "../components/brand-icons";

type Tool = {
  name: string;
  color: string;
  icon: BrandIcon;
  monochrome?: boolean;
};

const tools: Tool[] = [
  { name: "TypeScript", icon: brandIcons.typescript, color: `#${brandIcons.typescript.hex}` },
  { name: "React", icon: brandIcons.react, color: `#${brandIcons.react.hex}` },
  { name: "Next.js", icon: brandIcons.nextjs, color: "#f5f7fb", monochrome: true },
  { name: "Tailwind CSS", icon: brandIcons.tailwindcss, color: `#${brandIcons.tailwindcss.hex}` },
  { name: "Supabase", icon: brandIcons.supabase, color: `#${brandIcons.supabase.hex}` },
  { name: "Node.js", icon: brandIcons.nodedotjs, color: `#${brandIcons.nodedotjs.hex}` },
  { name: "PostgreSQL", icon: brandIcons.postgresql, color: `#${brandIcons.postgresql.hex}` },
  { name: "Rust", icon: brandIcons.rust, color: "#dea584" },
  { name: "Tauri", icon: brandIcons.tauri, color: `#${brandIcons.tauri.hex}` },
  { name: "Vite", icon: brandIcons.vite, color: `#${brandIcons.vite.hex}` },
  { name: "JavaScript", icon: brandIcons.javascript, color: `#${brandIcons.javascript.hex}` },
  { name: "shadcn/ui", icon: brandIcons.shadcnui, color: "#f5f7fb", monochrome: true },
  { name: "Framer Motion", icon: brandIcons.framer, color: "#8b7cff" },
  { name: "Vercel", icon: brandIcons.vercel, color: "#f5f7fb", monochrome: true },
  { name: "Git / GitHub", icon: brandIcons.github, color: "#a8b9ff" },
];

export default function AboutPage() {
  const { lang } = useLanguage();
  const sv = lang === "sv";
  return (
    <main className="page-shell inner-page">
      <section className="about-hero about-raven-hero">
        <div>
          <Eyebrow>{sv ? "Om mig" : "About me"}</Eyebrow>
          <h1>
            {sv ? "Hej, jag heter" : "Hi, I’m"} <br />
            <span>Adam Ström</span>
          </h1>
          <p>
            {sv
              ? "Jag driver Birdbrain IT från Alingsås och hjälper företag och entreprenörer att förverkliga idéer genom webben."
              : "I run Birdbrain IT from Alingsås, helping businesses and entrepreneurs bring ideas to life on the web."}
          </p>
          <ul className="about-facts">
            <li>⌖ Alingsås, Sverige</li>
            <li>▱ {sv ? "Tillgänglig för nya projekt" : "Available for new projects"}</li>
          </ul>
        </div>
        <div className="about-visuals">
          <figure className="portrait-frame">
            <img src="/images/adam-strom.webp" alt="Adam Ström" width="338" height="554" />
          </figure>
          <div className="about-wireframe-raven" aria-hidden="true">
            <RavenNetwork variant="about" />
          </div>
        </div>
      </section>

      <section className="about-story">
        <p>
          {sv
            ? "Jag har alltid gillat att bygga saker och lösa problem. Idag gör jag det genom kod, design och teknik – och hjälper andra att få sina idéer att bli verklighet."
            : "I’ve always enjoyed building things and solving problems. Today I do that through code, design and technology — helping others turn their ideas into reality."}
        </p>
        <p>
          {sv
            ? "För mig handlar det inte bara om att skriva kod. Det handlar om att förstå dina mål och användare och skapa något som faktiskt gör skillnad. Du har direktkontakt med mig genom hela projektet – från första samtalet till leverans."
            : "For me, it’s not just about writing code. It’s about understanding your goals and users, then creating something that genuinely makes a difference. You work directly with me throughout the project — from our first conversation to delivery."}
        </p>
      </section>

      <section className="toolbox">
        <Eyebrow>{sv ? "Teknik jag jobbar med" : "Tools I work with"}</Eyebrow>
        <div className="tool-list">
          {tools.map((tool) => (
            <div key={tool.name}>
              <span
                className={`tool-logo${tool.monochrome ? " tool-logo-monochrome" : ""}`}
                style={{ color: tool.color }}
                aria-hidden="true"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" focusable="false">
                  <path d={tool.icon.path} />
                </svg>
              </span>
              <p>{tool.name}</p>
            </div>
          ))}
        </div>
      </section>
      <CtaStrip
        title={{ sv: "Låter det intressant?", en: "Sound interesting?" }}
        text={{
          sv: "Berätta om ditt projekt så ser vi vad vi kan åstadkomma tillsammans.",
          en: "Tell me about your project and let’s see what we can achieve together.",
        }}
      />
    </main>
  );
}
