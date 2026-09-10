/* eslint-disable @next/next/no-img-element */
"use client";

import { CtaStrip, Eyebrow, useLanguage } from "../components/site-shell";
import { brandIcons, type BrandIcon } from "../components/brand-icons";
import { getPageRavenNetwork } from "../components/raven-networks";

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
        <image id="about-raven-source" href="/images/about-raven.svg" width="1254" height="1254" />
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
        </div>
      </section>

      <section className="about-story">
        <div className="about-story-copy">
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
        </div>
        <div className="about-wireframe-raven" aria-hidden="true">
          <AboutRavenArtwork />
        </div>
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
