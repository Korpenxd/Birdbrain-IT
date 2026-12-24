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
  /** Which part to keep when the picture is cropped to a banner, as CSS object-position. The top by default. */
  focus?: string;
  /** Where the picture comes from, so an old screenshot is not mistaken for a new one. */
  source: { kind: "live-site"; url: string; capturedAt: string } | { kind: "app-sample-data" | "app-artwork"; capturedAt: string };
};

/** Outline colours, from the top left corner to the bottom right. Any CSS colour works. */
export type ProjectAccent = { from: string; to: string };

export type Project = {
  id: string;
  /** Used in /arbete/<slug>. */
  slug: string;
  title: LocalizedText;
  accent: ProjectAccent;
  kind: LocalizedText;
  stack: string[];
  /** A website, one of my own online tools, or the source code. */
  link?: { url: string; kind: "site" | "tool" | "code" };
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
  title: { sv: "Pixelmagi", en: "Pixelmagi" },
  accent: { from: "#9a6bff", to: "#f07ac8" },
  kind: { sv: "Webbplats", en: "Website" },
  stack: ["Next.js", "Supabase"],
  link: { url: "https://pixelmagi.vercel.app/", kind: "site" },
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
  title: { sv: "Pixelmani", en: "Pixelmani" },
  accent: { from: "#6fd6ff", to: "#1fc58a" },
  kind: { sv: "Webbplats", en: "Website" },
  stack: ["Next.js", "PHP", "MySQL"],
  link: { url: "https://pixelmani.se/", kind: "site" },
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
  title: { sv: "BTC Backtest Hub", en: "BTC Backtest Hub" },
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

const planner: Project = {
  id: "planner",
  slug: "webbplatsplaneraren",
  title: { sv: "Webbplatsplaneraren", en: "Website Planner" },
  accent: { from: "#3b8cff", to: "#b45cff" },
  kind: { sv: "Eget verktyg", en: "Own tool" },
  stack: ["Next.js", "TypeScript", "Upstash"],
  link: { url: "https://planner.birdbrain.it", kind: "tool" },
  cover: {
    src: "/images/website-planner.webp",
    width: 1920,
    height: 1080,
    alt: { sv: "Första steget i Webbplatsplaneraren, där man väljer typ av webbplats", en: "The first step of the Website Planner, where you choose the type of website" },
    caption: { sv: "Första steget i Webbplatsplaneraren. Priserna är ungefärliga.", en: "The first step of the Website Planner. Prices are approximate." },
    source: { kind: "live-site", url: "https://planner.birdbrain.it",capturedAt: "2026-12-24" },
  },
  teaser: {
    home: { sv: "Mitt eget verktyg där du planerar din webbplats i sex steg och ser ett ungefärligt pris medan du väljer.", en: "My own tool for planning your website in six steps, with an approximate price that updates as you choose." },
    index: { sv: "Ett eget verktyg för den som vill veta vad en webbplats kan kosta. Du väljer sidor, design och funktioner och ser priset ändras direkt.", en: "My own tool for anyone wondering what a website might cost. You choose pages, design and features and see the price change straight away." },
  },
  seo: {
    title: "Webbplatsplaneraren – eget prisverktyg",
    description: "Ett case om ett eget webbverktyg där företag planerar sin webbplats i sex steg och ser ett ungefärligt pris medan de väljer.",
  },
  caseStudy: {
    type: { sv: "Eget webbverktyg", en: "Own web tool" },
    lead: { sv: "Ett verktyg där du planerar en webbplats i sex steg, ser ett ungefärligt pris och får en sammanfattning att dela.", en: "A tool where you plan a website in six steps, see an approximate price and get a summary to share." },
    statement: { sv: "Priset ska inte vara en gåta.", en: "The price shouldn’t be a mystery." },
    facts: {
      before: [
        { label: { sv: "Roll", en: "Role" }, value: { sv: "Design och utveckling", en: "Design and development" } },
        { label: { sv: "Fokus", en: "Focus" }, value: { sv: "Tydliga val och priser", en: "Clear choices and prices" } },
      ],
      after: [{ label: { sv: "Språk", en: "Languages" }, value: { sv: "Svenska och engelska", en: "Swedish and English" } }],
    },
    chapters: [
      { title: challenge, text: { sv: "Den som behöver en webbplats vet sällan vad som ingår eller vad det kan kosta. Det gör det svårt att ens börja fråga.", en: "People who need a website rarely know what is included or what it might cost. That makes it hard to even start asking." } },
      { title: solution, text: { sv: "Sex korta steg med förklaringar på vanlig svenska. Priset räknas om för varje val, och valen sparas i den egna webbläsaren tills man själv väljer att dela dem.", en: "Six short steps with explanations in plain language. The price is recalculated with every choice, and the choices stay in your own browser until you decide to share them." } },
      { title: result, text: { sv: "En sammanfattning som går att skriva ut, dela med en kort länk eller skicka med när man kontaktar mig.", en: "A summary you can print, share with a short link or include when you contact me." } },
    ],
  },
};

const invoice: Project = {
  id: "invoice",
  slug: "birdbrain-invoice",
  title: { sv: "Birdbrain Invoice", en: "Birdbrain Invoice" },
  accent: { from: "#36d6f5", to: "#a45ee6" },
  kind: { sv: "Egen datorapp", en: "Own desktop app" },
  stack: ["Tauri", "Rust", "React", "TypeScript"],
  link: { url: "https://github.com/Korpenxd/Birdbrain-Invoice", kind: "code" },
  cover: {
    src: "/images/birdbrain-invoice.webp",
    width: 1760,
    height: 990,
    alt: { sv: "Översikten i Birdbrain Invoice med obetalda och förfallna fakturor", en: "The overview in Birdbrain Invoice with outstanding and overdue invoices" },
    caption: { sv: "Översikten i Birdbrain Invoice. Alla företag och belopp är påhittade.", en: "The overview in Birdbrain Invoice. All companies and amounts are made up." },
    source: { kind: "app-sample-data",capturedAt: "2026-09-04" },
  },
  teaser: {
    home: { sv: "Datorapp för fakturor, betalningar och påminnelser. All data krypteras och sparas på den egna datorn.", en: "Desktop app for invoices, payments and reminders. All data is encrypted and stored on your own computer." },
    index: { sv: "En datorapp som jag byggt för fakturering, med moms, PDF-fakturor, påminnelser och kreditfakturor. All data krypteras på den egna datorn.", en: "A desktop app I built for invoicing, with VAT, PDF invoices, reminders and credit invoices. All data is encrypted on your own computer." },
  },
  seo: {
    title: "Birdbrain Invoice – krypterad fakturaapp",
    description: "Ett case om en egen datorapp för fakturor, betalningar och påminnelser, där all data krypteras och sparas på den egna datorn.",
  },
  caseStudy: {
    type: { sv: "Egen datorapp för fakturering", en: "Own desktop app for invoicing" },
    lead: { sv: "En faktureringsapp för datorn med moms, PDF-fakturor, betalningar, påminnelser och kreditfakturor. Det är ett eget projekt och inte en färdig produkt till salu.", en: "An invoicing app for the desktop with VAT, PDF invoices, payments, reminders and credit invoices. It is a project of my own, not a finished product for sale." },
    statement: { sv: "Siffrorna måste stämma. Varje gång.", en: "The numbers have to be right. Every time." },
    facts: {
      before: [
        { label: { sv: "Roll", en: "Role" }, value: { sv: "Design och utveckling", en: "Design and development" } },
        { label: { sv: "Fokus", en: "Focus" }, value: { sv: "Säkerhet och exakta belopp", en: "Security and exact amounts" } },
      ],
      after: [{ label: { sv: "Data", en: "Data" }, value: { sv: "Krypterad på datorn", en: "Encrypted on the computer" } }],
    },
    chapters: [
      { title: challenge, text: { sv: "Fakturor får inte räkna fel, byta nummer eller försvinna om datorn stängs av mitt i. Och uppgifterna om kunderna ska inte ligga öppet.", en: "Invoices must never add up wrong, change numbers or disappear if the computer shuts down halfway. And customer details should not be left in the open." } },
      { title: solution, text: { sv: "Beloppen räknas exakt, och en faktura som har skickats kan inte ändras i efterhand. Allt sparas krypterat och låses med en pinkod. Fakturorna kan mejlas via Microsoft 365.", en: "Amounts are calculated exactly, and an invoice that has been issued cannot be changed afterwards. Everything is stored encrypted and locked with a PIN. Invoices can be emailed through Microsoft 365." } },
      { title: result, text: { sv: "En app som följer fakturan från utkast till betalning och visar vad som är obetalt eller förfallet. Koden är öppen att läsa.", en: "An app that follows an invoice from draft to payment and shows what is unpaid or overdue. The code is open to read." } },
    ],
    detail: {
      src: "/images/birdbrain-invoice-pdf.webp",
      width: 863,
      height: 1220,
      alt: { sv: "En färdig PDF-faktura med rader, moms och totalsumma", en: "A finished PDF invoice with line items, VAT and a total" },
      caption: { sv: "En faktura från appen, med påhittade uppgifter.", en: "An invoice from the app, with made-up details." },
      source: { kind: "app-sample-data", capturedAt: "2026-09-04" },
    },
  },
};

const audit: Project = {
  id: "audit",
  slug: "webbplatsanalysen",
  title: { sv: "Webbplatsanalysen", en: "Website Audit" },
  accent: { from: "#41dca8", to: "#7a6bff" },
  kind: { sv: "Eget verktyg", en: "Own tool" },
  stack: ["Next.js", "TypeScript", "Lighthouse"],
  link: { url: "https://audit.birdbrain.it", kind: "tool" },
  cover: {
    src: "/images/website-audit.webp",
    width: 1920,
    height: 1080,
    alt: { sv: "Resultatet i Webbplatsanalysen, med betyg för prestanda, SEO, tillgänglighet och teknik", en: "A Website Audit result with scores for performance, SEO, accessibility and technology" },
    caption: { sv: "En analys av birdbrain.it den 24 december 2026.", en: "An audit of birdbrain.it on 24 December 2026." },
    source: { kind: "live-site", url: "https://audit.birdbrain.it",capturedAt: "2026-12-24" },
  },
  teaser: {
    home: { sv: "Mitt eget verktyg som granskar en webbplats och visar vad som bör förbättras först.", en: "My own tool that checks a website and shows what to improve first." },
    index: { sv: "Skriv in en webbadress och få betyg för hastighet, sökbarhet, tillgänglighet och teknik, med det viktigaste att förbättra först.", en: "Enter a web address and get scores for speed, search, accessibility and technology, with the most important improvements first." },
  },
  seo: {
    title: "Webbplatsanalysen – granska en webbplats",
    description: "Ett case om ett eget webbverktyg som granskar en webbplats hastighet, SEO, tillgänglighet och teknik och visar vad som bör förbättras först.",
  },
  caseStudy: {
    type: { sv: "Eget webbverktyg", en: "Own web tool" },
    lead: { sv: "Ett kostnadsfritt verktyg som granskar en webbplats och förklarar vad som fungerar och vad som bromsar den.", en: "A free tool that checks a website and explains what works and what holds it back." },
    statement: { sv: "Förbättra rätt sak först.", en: "Improve the right thing first." },
    facts: {
      before: [
        { label: { sv: "Roll", en: "Role" }, value: { sv: "Design och utveckling", en: "Design and development" } },
        { label: { sv: "Fokus", en: "Focus" }, value: { sv: "Begripliga resultat", en: "Results you can understand" } },
      ],
      after: [{ label: { sv: "Inloggning", en: "Login" }, value: { sv: "Behövs inte", en: "Not needed" } }],
    },
    chapters: [
      { title: challenge, text: { sv: "Många testverktyg ger långa listor med tekniska ord. Det säger inte så mycket om vad ett litet företag bör göra.", en: "Many testing tools produce long lists of technical terms. That says little about what a small business should actually do." } },
      { title: solution, text: { sv: "Verktyget slår ihop egna kontroller med mätningar från Google Lighthouse. Resultatet blir fyra betyg och en lista där det viktigaste kommer först.", en: "The tool combines its own checks with measurements from Google Lighthouse. The result is four scores and a list with the most important things first." } },
      { title: result, text: { sv: "Vem som helst kan granska en webbplats utan konto, och resultatet sparas inte.", en: "Anyone can check a website without an account, and the result is not stored." } },
    ],
  },
};

const nutcracker: Project = {
  id: "nutcracker",
  slug: "nutcracker",
  title: { sv: "Nutcracker", en: "Nutcracker" },
  accent: { from: "#e8c48a", to: "#e2708f" },
  kind: { sv: "Under utveckling", en: "In development" },
  stack: ["Tauri", "Rust", "React", "SQLite"],
  cover: {
    src: "/images/nutcracker.webp",
    width: 1920,
    height: 1080,
    alt: { sv: "Startsidan i Nutcracker med ett bergslandskap och förslag på vad man kan göra härnäst", en: "The Nutcracker home screen with a mountain landscape and suggestions for what to do next" },
    caption: { sv: "Startsidan i Nutcracker, med påhittade siffror. Appen är under utveckling.", en: "The Nutcracker home screen, with made-up numbers. The app is in development." },
    source: { kind: "app-sample-data",capturedAt: "2026-12-24" },
  },
  teaser: {
    home: { sv: "En datorapp som hittar dubbletter bland dina bilder och hjälper dig att planera säkra kopior. Under utveckling.", en: "A desktop app that finds duplicate photos and helps you plan safe copies. In development." },
    index: { sv: "En datorapp för den som har bilder på alla möjliga diskar. Den hittar exakta dubbletter och hjälper dig att planera var kopiorna ska ligga. Under utveckling.", en: "A desktop app for anyone with photos scattered across drives. It finds exact duplicates and helps you plan where the copies should go. In development." },
  },
  seo: {
    title: "Nutcracker – app för bildarkiv",
    description: "Ett eget projekt under utveckling: en datorapp som hittar dubbletter bland bilder och hjälper till att planera säkra kopior.",
  },
  caseStudy: {
    type: { sv: "Egen datorapp, under utveckling", en: "Own desktop app, in development" },
    lead: { sv: "En app som hjälper dig att få ordning på ett stort bildarkiv, utan att röra originalen. Den kan hitta och planera, men ännu inte kopiera bilderna.", en: "An app that helps you bring order to a large photo archive without touching the originals. It can find and plan, but it cannot copy the photos yet." },
    statement: { sv: "Originalen ska aldrig vara i fara.", en: "The originals should never be at risk." },
    facts: {
      before: [
        { label: { sv: "Roll", en: "Role" }, value: { sv: "Design och utveckling", en: "Design and development" } },
        { label: { sv: "Fokus", en: "Focus" }, value: { sv: "Trygghet och integritet", en: "Safety and privacy" } },
      ],
      after: [{ label: { sv: "Status", en: "Status" }, value: { sv: "Under utveckling", en: "In development" } }],
    },
    chapters: [
      { title: challenge, text: { sv: "Bilder samlas på gamla datorer, minneskort och externa diskar. Till slut vet man inte vad som är kopior och vad som bara finns på ett ställe.", en: "Photos pile up on old computers, memory cards and external drives. In the end, you can’t tell what is a copy and what exists in only one place." } },
      { title: solution, text: { sv: "Appen läser bilderna utan att ändra dem och jämför själva innehållet, inte filnamnen. Allt sker på den egna datorn, utan konto eller moln.", en: "The app reads the photos without changing them and compares the actual contents, not the file names. Everything happens on your own computer, with no account or cloud." } },
      { title: result, text: { sv: "Idag kan man söka igenom sina diskar, hitta exakta dubbletter och planera sitt arkiv. Nästa stora steg är att kopiera bilderna på ett säkert sätt.", en: "Today you can scan your drives, find exact duplicates and plan your archive. The next big step is copying the photos safely." } },
    ],
  },
};

const purripheral: Project = {
  id: "purripheral",
  slug: "purripheral",
  title: { sv: "Purripheral", en: "Purripheral" },
  accent: { from: "#ffb48f", to: "#9a86ff" },
  kind: { sv: "För skojs skull", en: "Just for fun" },
  stack: ["C#", ".NET", "WPF"],
  cover: {
    src: "/images/purripheral.webp",
    width: 1376,
    height: 774,
    alt: { sv: "Fyra tecknade katter med var sitt litet tangentbord och en datormus", en: "Four illustrated cats, each with a small keyboard and a computer mouse" },
    caption: { sv: "Luna, Elli, Nemo och Leo.", en: "Luna, Elli, Nemo and Leo." },
    focus: "50% 62%",
    source: { kind: "app-artwork",capturedAt: "2026-12-01" },
  },
  teaser: {
    home: { sv: "En liten katt som sitter på skrivbordet och skriver när du skriver.", en: "A small cat that sits on your desktop and types when you type." },
    index: { sv: "En liten katt som sitter på datorskärmen, följer muspekaren med blicken och skriver när du skriver. Helt onödig, och just därför rolig att bygga.", en: "A small cat that sits on your screen, follows the pointer with its eyes and types when you type. Completely unnecessary, which is exactly why it was fun to build." },
  },
  seo: {
    title: "Purripheral – en katt på skrivbordet",
    description: "Ett hobbyprojekt: en liten Windows-app med tecknade katter som följer muspekaren och skriver på sitt eget tangentbord när du skriver.",
  },
  caseStudy: {
    type: { sv: "Hobbyprojekt för Windows", en: "Hobby project for Windows" },
    lead: { sv: "Fyra katter som håller dig sällskap vid datorn. De tittar efter muspekaren, slår på sitt eget lilla tangentbord och somnar när det blir lugnt.", en: "Four cats that keep you company at the computer. They watch the pointer, tap on their own little keyboard and doze off when things get quiet." },
    statement: { sv: "Allt behöver inte vara nyttigt.", en: "Not everything has to be useful." },
    facts: {
      before: [
        { label: { sv: "Roll", en: "Role" }, value: { sv: "Design och utveckling", en: "Design and development" } },
        { label: { sv: "Fokus", en: "Focus" }, value: { sv: "Animation och detaljer", en: "Animation and detail" } },
      ],
      after: [{ label: { sv: "Plattform", en: "Platform" }, value: { sv: "Windows", en: "Windows" } }],
    },
    chapters: [
      { title: challenge, text: { sv: "Katten skulle kännas levande utan att vara i vägen, sakta ner datorn eller samla in något om den som skriver.", en: "The cat had to feel alive without getting in the way, slowing the computer down or collecting anything about the person typing." } },
      { title: solution, text: { sv: "Klick går rakt igenom katten till det som ligger bakom. Tassarna rör sig mot rätt del av tangentbordet, men det du skriver sparas aldrig.", en: "Clicks pass straight through the cat to whatever is behind it. The paws move to the right part of the keyboard, but what you type is never stored." } },
      { title: result, text: { sv: "Fyra katter med egna drag och miner, i en app som inte behöver installeras.", en: "Four cats with their own looks and expressions, in an app that needs no installation." } },
    ],
  },
};

const goldmind: Project = {
  id: "goldmind",
  slug: "goldmind",
  title: { sv: "Goldmind", en: "Goldmind" },
  accent: { from: "#fff0b8", to: "#e0a92e" },
  kind: { sv: "Visningsprojekt", en: "Showcase" },
  stack: ["WebGL", "JavaScript", "CSS"],
  link: { url: "https://goldmind.se", kind: "site" },
  cover: {
    src: "/images/goldmind.webp",
    width: 1920,
    height: 1080,
    alt: { sv: "Ett stort öga av gulddamm mot en svart bakgrund", en: "A large eye made of gold dust on a black background" },
    caption: { sv: "Goldmind öppnar med ett öga av 220 000 guldkorn.", en: "Goldmind opens with an eye made of 220,000 grains of gold." },
    focus: "50% 40%",
    source: { kind: "live-site", url: "https://goldmind.se", capturedAt: "2026-12-24" },
  },
  teaser: {
    home: { sv: "En webbplats helt av gulddamm. Den har inget jobb, den ska bara vara fin att titta på.", en: "A website made entirely of gold dust. It has no job, it is only there to be looked at." },
    index: { sv: "En webbplats helt av gulddamm, som följer med när du scrollar och flyttar sig för muspekaren. Den har inget jobb, den ska bara vara fin att titta på.", en: "A website made entirely of gold dust that follows your scroll and parts around your pointer. It has no job, it is only there to be looked at." },
  },
  seo: {
    title: "Goldmind – en webbplats av gulddamm",
    description: "Ett visningsprojekt i WebGL: hundratusentals guldkorn bildar ett öga, ett hav och en korp vid en damm medan besökaren scrollar.",
  },
  caseStudy: {
    type: { sv: "Visningsprojekt i WebGL", en: "WebGL showcase" },
    lead: { sv: "Ett öga av gulddamm fäller en tår i ett martiniglas, som rinner över i ett hav av guld. Allt slutar med en korp vid en damm om natten.", en: "An eye of gold dust sheds a tear into a martini glass, which spills into a sea of gold. It all ends with a raven by a pond at night." },
    statement: { sv: "En webbplats utan jobb.", en: "A website with no job." },
    facts: {
      before: [
        { label: { sv: "Roll", en: "Role" }, value: { sv: "Design och utveckling", en: "Design and development" } },
        { label: { sv: "Fokus", en: "Focus" }, value: { sv: "Rörelse och känsla", en: "Motion and feeling" } },
      ],
      after: [{ label: { sv: "Bibliotek", en: "Libraries" }, value: { sv: "Inga", en: "None" } }],
    },
    chapters: [
      { title: challenge, text: { sv: "Jag ville visa hur långt en webbplats kan gå när den får vara en upplevelse, utan att den blir seg eller stänger ute någon.", en: "I wanted to show how far a website can go when it is allowed to be an experience, without making it slow or shutting anyone out." } },
      { title: solution, text: { sv: "Grafikkortet flyttar varje guldkorn med ren WebGL, utan färdiga bibliotek. Mindre skärmar får färre korn, och antalet sjunker av sig självt om datorn inte hinner med.", en: "The graphics card moves every grain with plain WebGL, without ready-made libraries. Smaller screens get fewer grains, and the number drops by itself if the computer can’t keep up." } },
      { title: result, text: { sv: "En berättelse som besökaren själv scrollar fram. Den som har stängt av animationer får samma text och stillastående guld.", en: "A story the visitor scrolls through at their own pace. Anyone who has turned animations off gets the same text and gold that holds still." } },
    ],
    detail: {
      src: "/images/goldmind-pond.webp",
      width: 1040,
      height: 600,
      alt: { sv: "En korp av guldkorn i ett träd vid en damm, med ögat på natthimlen", en: "A raven made of gold grains in a tree by a pond, with the eye in the night sky" },
      caption: { sv: "Korpen vid dammen, där berättelsen slutar.", en: "The raven by the pond, where the story ends." },
      source: { kind: "live-site", url: "https://goldmind.se", capturedAt: "2026-12-24" },
    },
  },
};

/** The work page, in the order it is shown. The layout follows from the order (project-layout.ts). */
export const projects: Project[] = [pixelmani, planner, invoice, goldmind, pixelmagi, audit, nutcracker, purripheral];

/** The home page: a website, a tool and an app. */
export const homeProjects: Project[] = projects.slice(0, 3);

/** No longer listed, but their pages stay so that links to them keep working. */
const unlisted: Project[] = [btc];

/** Every project with a page of its own. */
export const listedAndUnlistedProjects: Project[] = [...projects, ...unlisted];

export function getProject(id: string): Project {
  const project = listedAndUnlistedProjects.find((item) => item.id === id);
  if (!project) throw new Error(`Unknown project: ${id}`);
  return project;
}

export function projectPath(project: Project) {
  return `/arbete/${project.slug}`;
}

/** The case pages lead down the list, and from the last (or an unlisted one) to the first. */
export function nextProject(project: Project) {
  const index = projects.findIndex((item) => item.id === project.id);
  return projects[(index + 1) % projects.length];
}
