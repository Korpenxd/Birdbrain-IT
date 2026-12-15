/**
 * Portfolio projects. Every page that shows a project reads from here: the home
 * page, the work index, the case pages, their metadata and the article images.
 *
 * Plain serialisable data only (no JSX, no functions), in the order it is shown.
 */

export type LocalizedText = { sv: string; en: string };

export type ProjectImage = {
  src: string;
  /** The real pixel size of the file. Also used for the share image. */
  width: number;
  height: number;
  alt: LocalizedText;
  caption: LocalizedText;
  /** Where the picture comes from, so an old screenshot is not mistaken for a new one. */
  source: { kind: "live-site"; url: string; capturedAt: string } | { kind: "app-sample-data"; capturedAt: string };
};

/** Outline colours, from the top left corner to the bottom right. Any CSS colour works. */
export type ProjectAccent = { from: string; to: string };

export type Project = {
  id: string;
  /** Used in /arbete/<slug>. */
  slug: string;
  title: string;
  accent: ProjectAccent;
  kind: LocalizedText;
  stack: string[];
  liveUrl?: string;
  cover: ProjectImage;
  /** Short texts beside the picture. */
  teaser: { home: LocalizedText; index: LocalizedText };
  seo: { title: string; description: string };
  caseStudy: {
    type: LocalizedText;
    lead: LocalizedText;
    statement: LocalizedText;
    /** Shown beside the stack in the fact list. */
    facts: { before: ProjectFact[]; after: ProjectFact[] };
    chapters: Array<{ title: LocalizedText; text: LocalizedText }>;
    detail?: ProjectImage;
  };
};

type ProjectFact = { label: LocalizedText; value: LocalizedText };

const challenge = { sv: "Utmaningen", en: "The challenge" };
const solution = { sv: "Lösningen", en: "The solution" };
const result = { sv: "Resultatet", en: "The result" };

const pixelmagi: Project = {
  id: "pixelmagi",
  slug: "pixelmagi",
  title: "Pixelmagi",
  accent: { from: "#9a6bff", to: "#f07ac8" },
  kind: { sv: "Webbplats", en: "Website" },
  stack: ["Next.js", "Supabase"],
  liveUrl: "https://pixelmagi.vercel.app/",
  cover: {
    src: "/images/pixelmagi.webp",
    width: 1920,
    height: 1080,
    alt: { sv: "Pixelmagis portfolio för bröllopsfotografi", en: "Pixelmagi wedding photography portfolio" },
    caption: { sv: "Startsidan på Pixelmagi", en: "The Pixelmagi home page" },
    source: { kind: "live-site", url: "https://pixelmagi.vercel.app/", capturedAt: "2026-12-14" },
  },
  teaser: {
    home: {
      sv: "Webbplats för en bröllopsfotograf i Alingsås. Bilderna får ta plats och vägen till kontakt är kort.",
      en: "Website for a wedding photographer in Alingsås. The photographs come first, and getting in touch is never far away.",
    },
    index: {
      sv: "En varm webbplats för bröllopsfoto, med stora bilder och en kort väg till kontakt.",
      en: "A warm wedding photography website with large images and a short route to getting in touch.",
    },
  },
  seo: {
    title: "Pixelmagi – webbplats för bröllopsfotografi",
    description: "Ett case om en varm, bilddriven webbplats för bröllopsfotografi med fokus på berättelse, förtroende och en enkel väg till kontakt.",
  },
  caseStudy: {
    type: { sv: "Webbplats för bröllopsfotografi", en: "Wedding photography website" },
    lead: {
      sv: "En varm webbplats för en bröllopsfotograf i Alingsås, där bilderna får berätta om dagen.",
      en: "A warm website for a wedding photographer in Alingsås, where the images tell the story of the day.",
    },
    statement: { sv: "Fotografens personlighet ska märkas direkt.", en: "You should get a sense of the photographer right away." },
    facts: {
      before: [
        { label: { sv: "Plats", en: "Location" }, value: { sv: "Alingsås", en: "Alingsås" } },
        { label: { sv: "Leverans", en: "Delivery" }, value: { sv: "Design & webb", en: "Design & web" } },
      ],
      after: [{ label: { sv: "Fokus", en: "Focus" }, value: { sv: "Berättelse & förtroende", en: "Story & trust" } }],
    },
    chapters: [
      { title: challenge, text: { sv: "Webbplatsen skulle kännas exklusiv och personlig på samma gång, och det skulle vara lätt att höra av sig.", en: "The website needed to feel exclusive and personal at the same time, and make it easy to get in touch." } },
      { title: solution, text: { sv: "Stora bilder, varm typografi och en tydlig väg från portfolion till tjänsterna och kontaktsidan.", en: "Large images, warm typography and a clear path from the portfolio to the services and the contact page." } },
      { title: result, text: { sv: "En webbplats som visar vem fotografen är och gör det enkelt att ta nästa steg, även på mobilen.", en: "A website that shows who the photographer is and makes the next step easy, on a phone too." } },
    ],
  },
};

const pixelmani: Project = {
  id: "pixelmani",
  slug: "pixelmani",
  title: "Pixelmani",
  accent: { from: "#6fd6ff", to: "#1fc58a" },
  kind: { sv: "Webbplats", en: "Website" },
  stack: ["Next.js", "PHP", "MySQL"],
  liveUrl: "https://pixelmani.se/",
  cover: {
    src: "/images/pixelmani.webp",
    width: 1920,
    height: 1080,
    alt: { sv: "Pixelmanis fotografiska portfolio", en: "Pixelmani photography portfolio" },
    caption: { sv: "Startsidan på Pixelmani", en: "The Pixelmani home page" },
    source: { kind: "live-site", url: "https://pixelmani.se/", capturedAt: "2026-12-14" },
  },
  teaser: {
    home: {
      sv: "Webbplats för en fotograf, med bildgalleri, priser och ett eget adminläge för bilderna.",
      en: "Website for a photographer, with a gallery, prices and an admin area for managing the photos.",
    },
    index: {
      sv: "En avskalad webbplats för en fotograf i Alingsås, med bildgalleri, priser och ett eget adminläge för bilderna.",
      en: "A pared-back website for a photographer in Alingsås, with a gallery, prices and an admin area for managing the photos.",
    },
  },
  seo: {
    title: "Pixelmani – fotografisk webbportfolio",
    description: "Ett case om en snabb, avskalad och responsiv fotografisk portfolio där bilderna och den visuella berättelsen får ta plats.",
  },
  caseStudy: {
    type: { sv: "Webbplats för fotografi", en: "Photography website" },
    lead: {
      sv: "En stillsam webbplats för en fotograf i Alingsås. Porträtt, familjebilder och mode får ta plats, och allt annat håller sig i bakgrunden.",
      en: "A calm website for a photographer in Alingsås, Sweden. Portraits, family photos and fashion work come first, and everything else stays in the background.",
    },
    statement: { sv: "Bilderna först, allt annat sedan.", en: "Images first, everything else after." },
    facts: {
      before: [
        { label: { sv: "Roll", en: "Role" }, value: { sv: "Design och utveckling", en: "Design and development" } },
        { label: { sv: "Fokus", en: "Focus" }, value: { sv: "Fotografi & innehåll", en: "Photography & content" } },
      ],
      after: [{ label: { sv: "Format", en: "Format" }, value: { sv: "Responsiv portfolio", en: "Responsive portfolio" } }],
    },
    chapters: [
      { title: challenge, text: { sv: "Webbplatsen behövde kännas personlig och genomarbetad utan att designen tog uppmärksamhet från fotografierna.", en: "The website needed to feel personal and well made, without the design competing with the photographs." } },
      { title: solution, text: { sv: "En avskalad layout med stora marginaler och lugn typografi. Sidorna är statiska, och bilderna sköts i ett eget adminläge.", en: "A pared-back layout with wide margins and calm typography. The pages are static, and the photos are managed in a separate admin area." } },
      { title: result, text: { sv: "En responsiv webbplats där fotografen själv kan lägga upp, sortera och ordna sina bilder.", en: "A responsive website where the photographer can add, sort and arrange the photos without help." } },
    ],
  },
};

const btc: Project = {
  id: "btc",
  slug: "btc-backtest-hub",
  title: "BTC Backtest Hub",
  accent: { from: "#8fdcff", to: "#2f6bff" },
  kind: { sv: "Webbapp", en: "Web app" },
  stack: ["React", "TypeScript", "Vite", "IndexedDB"],
  cover: {
    src: "/images/btc-backtest-hub.webp",
    width: 1920,
    height: 1080,
    alt: { sv: "Gränssnittet för BTC Backtest Hub", en: "The BTC Backtest Hub interface" },
    caption: { sv: "Översikten i BTC Backtest Hub, med appens inbyggda exempeldata", en: "The overview in BTC Backtest Hub, showing the app’s built-in sample data" },
    source: { kind: "app-sample-data", capturedAt: "2026-12-14" },
  },
  teaser: {
    home: {
      sv: "Webbapp där kryptohandlare testar sina strategier mot egen data, som stannar i webbläsaren.",
      en: "Web app where crypto traders test strategies against their own data, which stays in the browser.",
    },
    index: {
      sv: "Ett analysverktyg där kryptohandlare dokumenterar observationer och testar om mönstren håller. Datan stannar i webbläsaren.",
      en: "An analysis tool where crypto traders log what they see and test whether the patterns hold up. The data stays in the browser.",
    },
  },
  seo: {
    title: "BTC Backtest Hub – webbapp & produktdesign",
    description: "Ett case om en local-first analysplattform för att testa handelsstrategier, förstå risk och arbeta mer systematiskt med data.",
  },
  caseStudy: {
    type: { sv: "Webbapp och produktdesign", en: "Web app and product design" },
    lead: {
      sv: "En webbapp där kryptohandlare dokumenterar vad de ser, testar sina strategier och får grepp om risken. All data sparas lokalt i webbläsaren.",
      en: "A web app where crypto traders log what they see, test their strategies and understand their risk. All data stays in the browser.",
    },
    statement: { sv: "Från magkänsla till något som går att testa.", en: "From gut feeling to something you can test." },
    facts: {
      before: [
        { label: { sv: "Roll", en: "Role" }, value: { sv: "Design och utveckling", en: "Design and development" } },
        { label: { sv: "Fokus", en: "Focus" }, value: { sv: "Data, UX, prestanda", en: "Data, UX, performance" } },
      ],
      after: [{ label: { sv: "Arbetssätt", en: "Approach" }, value: { sv: "Data sparas lokalt", en: "Data stored locally" } }],
    },
    chapters: [
      { title: challenge, text: { sv: "Handelsdata är komplex och blir lätt svår att överblicka. Användaren skulle kunna gå från en observation till en idé som går att testa, utan att tappa tråden.", en: "Trading data is complex, and it is easy to lose the overview. Users needed a clear way from an observation to an idea they could test." } },
      { title: solution, text: { sv: "Ett arbetsflöde som körs lokalt i webbläsaren. Strategier kan köras om på samma sätt varje gång, och resultat och risk syns direkt.", en: "A workflow that runs entirely in the browser. Strategies can be run the same way every time, with results and risk shown straight away." } },
      { title: result, text: { sv: "Användaren kan dokumentera, jämföra och utvärdera sina strategier på ett och samma ställe.", en: "Users can document, compare and evaluate their strategies in one place." } },
    ],
    detail: {
      src: "/images/btc-playbook.webp",
      width: 1098,
      height: 1098,
      alt: {
        sv: "Formulär där handlaren skriver ner sin strategi och vilka marknadslägen den passar för",
        en: "Form where the trader writes down the strategy and the market conditions it suits",
      },
      caption: {
        sv: "Strategin skrivs ner innan den testas. Exempeldata från appen.",
        en: "The strategy is written down before it is tested. Sample data from the app.",
      },
      source: { kind: "app-sample-data", capturedAt: "2026-12-14" },
    },
  },
};

/** In the order they are shown. */
export const projects: Project[] = [pixelmagi, pixelmani, btc];

export function getProject(id: string): Project {
  const project = projects.find((item) => item.id === id);
  if (!project) throw new Error(`Unknown project: ${id}`);
  return project;
}

export function projectPath(project: Project) {
  return `/arbete/${project.slug}`;
}

/** The case pages lead backwards through the list, and from the first to the last. */
export function nextProject(project: Project) {
  const index = projects.findIndex((item) => item.id === project.id);
  return projects[(index - 1 + projects.length) % projects.length];
}
