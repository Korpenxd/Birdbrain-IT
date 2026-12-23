/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useState } from "react";
import { AppWindow, Axe, Box, Boxes, Cloud, Database, DatabaseZap, Drama, Hash, Pause, Play, type LucideIcon } from "lucide-react";

import { Arrow, CtaStrip, useLanguage } from "../components/site-shell";
import { EVALUATION, EVALUATION_TEXT } from "../lib/release-profile";
import { brandIcons, type BrandIcon } from "../components/brand-icons";
import { getPageRavenNetwork } from "../components/raven-networks";

type Tool = { name: string; color: string; icon: BrandIcon | LucideIcon };

/** Logos that are black or white in their own brand, so they follow the theme. */
const mono = "var(--text)";

/* Only technology used in working code, not planned dependencies or coursework. */
const toolGroups: Array<{ label: { sv: string; en: string }; tools: Tool[] }> = [
  {
    label: { sv: "Webb", en: "Web" },
    tools: [
      { name: "TypeScript", icon: brandIcons.typescript, color: "#4a90e0" },
      { name: "JavaScript", icon: brandIcons.javascript, color: "#f7df1e" },
      { name: "React", icon: brandIcons.react, color: "#61dafb" },
      { name: "Next.js", icon: brandIcons.nextjs, color: mono },
      { name: "Tailwind CSS", icon: brandIcons.tailwindcss, color: "#06b6d4" },
      { name: "shadcn/ui", icon: brandIcons.shadcnui, color: mono },
      { name: "WebGL", icon: Box, color: "#f0717a" },
    ],
  },
  {
    label: { sv: "Server", en: "Server" },
    tools: [
      { name: "Node.js", icon: brandIcons.nodedotjs, color: "#5fa04e" },
      { name: "PHP", icon: brandIcons.php, color: "#8a90d0" },
      { name: "Python", icon: brandIcons.python, color: "#5a9bd5" },
      { name: "Flask", icon: brandIcons.flask, color: "#3babc3" },
      { name: "Ollama", icon: brandIcons.ollama, color: mono },
    ],
  },
  {
    label: { sv: "Data", en: "Data" },
    tools: [
      { name: "PostgreSQL", icon: brandIcons.postgresql, color: "#5b86f0" },
      { name: "MySQL", icon: brandIcons.mysql, color: "#4f9cc0" },
      { name: "SQLite", icon: brandIcons.sqlite, color: "#4aa3d8" },
      { name: "SQLCipher", icon: DatabaseZap, color: "#7ab5ff" },
      { name: "IndexedDB", icon: Database, color: "#f0954a" },
      { name: "Supabase", icon: brandIcons.supabase, color: "#3fcf8e" },
      { name: "Drizzle ORM", icon: brandIcons.drizzle, color: "#a8d43a" },
    ],
  },
  {
    label: { sv: "Skrivbordsprogram", en: "Desktop apps" },
    tools: [
      { name: "C#", icon: Hash, color: "#a77bea" },
      { name: ".NET", icon: Boxes, color: "#8a6cf0" },
      { name: "WPF", icon: AppWindow, color: "#5aa9ff" },
      { name: "Rust", icon: brandIcons.rust, color: "#dea584" },
      { name: "Tauri", icon: brandIcons.tauri, color: "#24c8db" },
    ],
  },
  {
    label: { sv: "Design, test och drift", en: "Design, testing and hosting" },
    tools: [
      { name: "Figma", icon: brandIcons.figma, color: "#f24e1e" },
      { name: "Playwright", icon: Drama, color: "#3fb950" },
      { name: "axe-core", icon: Axe, color: "#7c9cf5" },
      { name: "Vite", icon: brandIcons.vite, color: "#9135ff" },
      { name: "Git / GitHub", icon: brandIcons.github, color: mono },
      { name: "Vercel", icon: brandIcons.vercel, color: mono },
      { name: "Cloudflare", icon: Cloud, color: "#f38020" },
    ],
  },
];

const allTools = toolGroups.flatMap((group) => group.tools);
/** Two rows that drift in opposite directions; reduced motion shows one still, wrapped list. */
const toolRows = [allTools.slice(0, Math.ceil(allTools.length / 2)), allTools.slice(Math.ceil(allTools.length / 2))];

function ToolItems({ tools }: { tools: Tool[] }) {
  return tools.map((tool) => (
    <li key={tool.name}>
      <span className="tool-logo" style={{ color: tool.color }} aria-hidden="true">
        <ToolIcon icon={tool.icon} />
      </span>
      {tool.name}
    </li>
  ));
}

function ToolIcon({ icon: Icon }: { icon: Tool["icon"] }) {
  if ("path" in Icon) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" focusable="false">
        <path d={Icon.path} />
      </svg>
    );
  }
  return <Icon focusable="false" strokeWidth={1.8} />;
}

const aboutRavenNetwork = getPageRavenNetwork("about");
const aboutRavenSymbolStart = 31;
const aboutRavenExclamationPosition = { x: 140, y: -210 } as const;
const aboutRavenExclamationTopologyRegistration = { x: -120, y: 255 } as const;

function getConnectedDepths(pointCount: number, edges: readonly (readonly [number, number])[], seed: number) {
  const neighbours = Array.from({ length: pointCount }, () => [] as number[]);
  edges.forEach(([from, to]) => {
    if (from < pointCount && to < pointCount) {
      neighbours[from].push(to);
      neighbours[to].push(from);
    }
  });

  const depths = Array(pointCount).fill(Number.POSITIVE_INFINITY) as number[];
  const queue = [seed];
  depths[seed] = 0;

  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const current = queue[cursor];
    neighbours[current].forEach((next) => {
      if (!Number.isFinite(depths[next])) {
        depths[next] = depths[current] + 1;
        queue.push(next);
      }
    });
  }

  return depths.map((depth, index) => (Number.isFinite(depth) ? depth : 5 + (index % 3)));
}

function AboutRavenArtwork() {
  if (!aboutRavenNetwork) return null;

  const birdEdges = aboutRavenNetwork.edges.filter(
    ([from, to]) => from < aboutRavenSymbolStart && to < aboutRavenSymbolStart,
  );
  const symbolEdges = aboutRavenNetwork.edges.filter(
    ([from, to]) => from >= aboutRavenSymbolStart && to >= aboutRavenSymbolStart,
  );
  const birdDepths = getConnectedDepths(aboutRavenSymbolStart, birdEdges, aboutRavenNetwork.eyeIndex);
  const pointAt = (index: number) => {
    const [x, y] = aboutRavenNetwork.points[index];
    return [x, y] as const;
  };
  const exclamationTransform = `translate(${aboutRavenExclamationPosition.x} ${aboutRavenExclamationPosition.y})`;
  const exclamationTopologyTransform = `translate(${
    aboutRavenExclamationPosition.x + aboutRavenExclamationTopologyRegistration.x
  } ${aboutRavenExclamationPosition.y + aboutRavenExclamationTopologyRegistration.y})`;

  return (
    <svg
      className="about-raven-artwork"
      viewBox="0 0 1254 1254"
      preserveAspectRatio="xMidYMid meet"
      focusable="false"
    >
      <defs>
        <image id="about-raven-source" href="/images/about-raven-800.webp" width="1254" height="1254" />
        <linearGradient id="about-raven-construction-gradient" x1="8%" y1="10%" x2="86%" y2="82%">
          <stop offset="0%" stopColor="#62c6ff" />
          <stop offset="48%" stopColor="#536cff" />
          <stop offset="100%" stopColor="#ef55f5" />
        </linearGradient>
        <mask id="about-raven-body-mask" maskUnits="userSpaceOnUse">
          <rect width="1254" height="1254" fill="white" />
          <rect x="55" y="430" width="90" height="210" fill="black" />
        </mask>
        <clipPath id="about-raven-exclamation-clip">
          <rect x="55" y="430" width="90" height="210" />
        </clipPath>
      </defs>

      <g className="about-raven-final-artwork">
        <use href="#about-raven-source" mask="url(#about-raven-body-mask)" />
        <g transform={exclamationTransform} clipPath="url(#about-raven-exclamation-clip)">
          <use href="#about-raven-source" />
        </g>
      </g>

      <g className="about-raven-construction">
        <g fill="none" stroke="url(#about-raven-construction-gradient)">
          {birdEdges.map(([from, to], index) => {
            const [x1, y1] = pointAt(from);
            const [x2, y2] = pointAt(to);
            const depth = Math.max(birdDepths[from], birdDepths[to]);
            return (
              <line
                className="raven-network-edge about-raven-edge"
                key={`bird-edge-${from}-${to}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                pathLength="1"
                style={{ animationDelay: `${0.13 + depth * 0.115 + (index % 4) * 0.013}s` }}
              />
            );
          })}
        </g>

        <g fill="url(#about-raven-construction-gradient)">
          {aboutRavenNetwork.points.slice(0, aboutRavenSymbolStart).map((_, index) => {
            const [cx, cy] = pointAt(index);
            return (
              <circle
                className="raven-network-node about-raven-node"
                key={`bird-node-${index}`}
                cx={cx}
                cy={cy}
                r={index === aboutRavenNetwork.eyeIndex ? 7 : 4}
                style={{ animationDelay: `${0.06 + birdDepths[index] * 0.115 + (index % 3) * 0.018}s` }}
              />
            );
          })}
        </g>

        <g
          className="about-raven-exclamation"
          stroke="url(#about-raven-construction-gradient)"
          transform={exclamationTopologyTransform}
        >
          {symbolEdges.map(([from, to], index) => {
            const [x1, y1] = pointAt(from);
            const [x2, y2] = pointAt(to);
            return (
              <line
                className="raven-network-edge about-raven-edge"
                key={`symbol-edge-${from}-${to}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                pathLength="1"
                style={{ animationDelay: `${1.16 + index * 0.045}s` }}
              />
            );
          })}
          {aboutRavenNetwork.points.slice(aboutRavenSymbolStart).map((_, symbolIndex) => {
            const index = aboutRavenSymbolStart + symbolIndex;
            const [cx, cy] = pointAt(index);
            return (
              <circle
                className="raven-network-node about-raven-node"
                key={`symbol-node-${index}`}
                cx={cx}
                cy={cy}
                r="4"
                style={{ animationDelay: `${1.12 + symbolIndex * 0.04}s` }}
              />
            );
          })}
        </g>
      </g>
    </svg>
  );
}

export default function AboutPage() {
  const { lang } = useLanguage();
  const sv = lang === "sv";
  const [toolsPaused, setToolsPaused] = useState(false);
  return (
    <main className="page-shell inner-page">
      <section className="about-hero about-raven-hero">
        <div>
          <h1>{sv ? "Hej, jag heter Adam Ström" : "Hi, I’m Adam Ström"}</h1>
          <p>
            {sv
              ? "Jag driver Birdbrain IT från Alingsås och bygger webbplatser och webbappar åt företag och entreprenörer."
              : "I run Birdbrain IT from Alingsås, building websites and web apps for businesses and entrepreneurs."}
          </p>
          <ul className="about-facts">
            <li>{sv ? "Alingsås, Sverige" : "Alingsås, Sweden"}</li>
            {/* Evaluation branch: the availability marker is shown only when commissions are taken. */}
            {EVALUATION ? <li>{EVALUATION_TEXT.availability[lang]}</li> : <li className="about-available">{sv ? "Tillgänglig för nya projekt" : "Available for new projects"}</li>}
          </ul>
        </div>
        <div className="about-visuals">
          <figure className="portrait-frame">
            <img src="/images/adam-strom.webp" alt="Adam Ström" width="338" height="554" />
          </figure>
        </div>
      </section>

      <section className="about-story">
        <div className="about-story-copy">
          <p className="about-story-lead">
            {sv ? (
              <>
                Jag har alltid gillat att <em>bygga saker och lösa problem</em>.{" "}
                <span className="about-story-quiet">
                  I dag gör jag det med kod och design, åt andra som har en idé men behöver någon som kan bygga den.
                </span>
              </>
            ) : (
              <>
                I’ve always enjoyed <em>building things and solving problems</em>.{" "}
                <span className="about-story-quiet">
                  Today I do it with code and design, for people who have an idea and need someone who can build it.
                </span>
              </>
            )}
          </p>
          <p>
            {sv ? (
              <>
                Ett projekt börjar med att jag förstår vad du vill uppnå och vilka som ska använda det.{" "}
                <strong>Du har direktkontakt med mig hela vägen</strong>, från första samtalet till leverans.
              </>
            ) : (
              <>
                Every project starts with understanding what you want to achieve and who will use it.{" "}
                <strong>You work directly with me all the way</strong>, from our first conversation to delivery.
              </>
            )}
          </p>
          <p className="about-story-note">
            {sv ? (
              <>
                AI är en självklar del av min verktygslåda. Den ger mig mer tid till det som avgör resultatet:{" "}
                <strong>genomtänkt design, tydligt innehåll och noggranna tester.</strong>
              </>
            ) : (
              <>
                AI is a natural part of my toolkit. It gives me more time for what decides the result:{" "}
                <strong>considered design, clear content and thorough testing.</strong>
              </>
            )}
          </p>
          <div className="link-row">
            <Link className="text-link" href="/tjanster">
              {sv ? "Vad jag kan hjälpa till med" : "What I can help with"} <Arrow />
            </Link>
            <Link className="text-link" href="/insikter">
              {sv ? "Läs mina texter" : "Read my articles"} <Arrow />
            </Link>
          </div>
        </div>
        <div className="about-wireframe-raven" aria-hidden="true">
          <AboutRavenArtwork />
        </div>
      </section>

      <section className="toolbox" aria-labelledby="toolbox-title">
        <div className="toolbox-heading">
          <h2 id="toolbox-title">{sv ? "Teknik jag jobbar med" : "Tools I work with"}</h2>
          {/* Hovering pauses the rows too, but touch screens and keyboards need a control. */}
          <button
            type="button"
            className="tool-marquee-toggle"
            aria-label={toolsPaused ? (sv ? "Starta rörelsen" : "Start the motion") : (sv ? "Pausa rörelsen" : "Pause the motion")}
            onClick={() => setToolsPaused((paused) => !paused)}
          >
            {toolsPaused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          </button>
        </div>
        <div className={`tool-marquee${toolsPaused ? " is-paused" : ""}`}>
          {toolRows.map((row, index) => (
            <div className={`tool-marquee-row${index ? " tool-marquee-reverse" : ""}`} key={index}>
              <div className="tool-marquee-track">
                <ul className="tool-list"><ToolItems tools={row} /></ul>
                <ul className="tool-list" aria-hidden="true"><ToolItems tools={row} /></ul>
              </div>
            </div>
          ))}
        </div>
      </section>
      <CtaStrip
        title={{ sv: "Låter det intressant?", en: "Sound interesting?" }}
        text={{
          sv: "Berätta om ditt projekt så ser vi om jag är rätt person för det.",
          en: "Tell me about your project and we’ll see if I’m the right person for it.",
        }}
      />
    </main>
  );
}
