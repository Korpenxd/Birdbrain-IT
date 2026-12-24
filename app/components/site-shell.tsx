/* eslint-disable @next/next/no-img-element */
"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { MoonStar, SunMedium } from "lucide-react";
import {
  createContext,
  type CSSProperties,
  type Dispatch,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { getPageRavenNetwork } from "./raven-networks";
import { GuideBack, GuideQuestionStep, GuideSummary, GuideTop, useStepFocus, useStepHistory } from "./contact-guide";
import { answerRows, enquiryMessage, messageOverflow, messagePrompt, previousStep } from "../lib/contact-guide";
import { contactReducer, guideContext, handoffNotice, initialContactState, shownStep, type ContactAction, type ContactState, type HandoffNotice } from "../lib/contact-state";
import { authorisedCompanyAttribution, BRAND, LEGAL_ENTITY } from "../lib/company";
import { CAPABILITIES, EVALUATION, EVALUATION_TEXT } from "../lib/release-profile";
import { CompanyDetails, hasLegalValue, LegalValue } from "./legal";
import { getWebsitePackage, WEBSITE_PACKAGES, type WebsitePackageId } from "../lib/packages";
import type { ProjectLayout } from "../lib/project-layout";
import { projectPath, type LocalizedText, type Project, type ProjectAccent } from "../lib/projects";

type Language = "sv" | "en";
type Theme = "light" | "dark";
type LanguageContextValue = {
  lang: Language;
  /** An explicit choice by the visitor (the language toggle). */
  setLang: (language: Language) => void;
  /** A language suggested by a link (`?lang=`). Ignored once the visitor has chosen a language in this tab. */
  applyLanguageHint: (language: Language) => void;
};

/** Marks, for this browser tab only, that the visitor chose the language. */
const LANGUAGE_CHOSEN_KEY = "birdbrain-language-chosen";

function languageChosenInThisTab() {
  try {
    return window.sessionStorage.getItem(LANGUAGE_CHOSEN_KEY) === "1";
  } catch {
    return false;
  }
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const navigation = [
  { href: "/", sv: "Hem", en: "Home" },
  { href: "/paket", sv: "Paket", en: "Packages" },
  { href: "/arbete", sv: "Arbete", en: "Work" },
  { href: "/om-mig", sv: "Om mig", en: "About me" },
  { href: "/kontakt", sv: "Kontakt", en: "Contact" },
];

const footerNavigation = [
  { href: "/tjanster", sv: "Tjänster", en: "Services" },
  { href: "/insikter", sv: "Insikter", en: "Insights" },
  { href: "/verktyg", sv: "Verktyg", en: "Tools" },
];

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) {
    throw new Error("useLanguage must be used inside SiteShell");
  }
  return value;
}

export function SiteShell({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>("sv");
  const [theme, setTheme] = useState<Theme>("dark");
  const siteCanvasRef = useAnimationPauseClass<HTMLDivElement>({ observeViewport: false });

  useEffect(() => {
    const saved = window.localStorage.getItem("birdbrain-language");
    if (saved === "sv" || saved === "en") {
      queueMicrotask(() => setLang(saved));
    }
  }, []);

  useEffect(() => {
    const initialTheme = document.documentElement.dataset.theme;
    if (initialTheme === "light" || initialTheme === "dark") {
      queueMicrotask(() => setTheme(initialTheme));
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  function updateTheme(nextTheme: Theme) {
    setTheme(nextTheme);
    window.localStorage.setItem("birdbrain-theme", nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  }

  const value = useMemo(
    () => ({
      lang,
      setLang: (language: Language) => {
        setLang(language);
        window.localStorage.setItem("birdbrain-language", language);
        document.documentElement.lang = language;
        try {
          window.sessionStorage.setItem(LANGUAGE_CHOSEN_KEY, "1");
        } catch {
          // Without session storage the choice still applies; only later link hints may override it.
        }
      },
      applyLanguageHint: (language: Language) => {
        if (languageChosenInThisTab()) return;
        setLang(language);
        window.localStorage.setItem("birdbrain-language", language);
        document.documentElement.lang = language;
      },
    }),
    [lang],
  );

  return (
    <LanguageContext.Provider value={value}>
      <div
        className="site-canvas"
        ref={siteCanvasRef}
      >
        <RavenPageEnvironment variant="process" />
        <a className="skip-link" href="#main-content">
          {lang === "sv" ? "Hoppa till innehåll" : "Skip to content"}
        </a>
        <SiteHeader theme={theme} setTheme={updateTheme} />
        <div className="site-main-content" id="main-content" tabIndex={-1}>
          <ContactDraftProvider>{children}</ContactDraftProvider>
        </div>
        <SiteFooter />
      </div>
    </LanguageContext.Provider>
  );
}

function SiteHeader({ theme, setTheme }: { theme: Theme; setTheme: (theme: Theme) => void }) {
  const pathname = usePathname();
  const { lang, setLang } = useLanguage();
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  // The path the menu was opened on. Cleared when the menu is dismissed without navigating.
  const openedOnPath = useRef<string | null>(null);

  function openMenu() {
    openedOnPath.current = pathname;
    setOpen(true);
  }

  function dismissMenu() {
    openedOnPath.current = null;
    setOpen(false);
    triggerRef.current?.focus();
  }

  function followLink(event: MouseEvent<HTMLAnchorElement>, href: string) {
    // A modified click opens another tab, so the menu stays as it is here.
    if (!open || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (href === pathname) dismissMenu();
    else setOpen(false);
  }

  useEffect(() => {
    const header = headerRef.current;
    if (!open || !header) return;

    const background = Array.from(header.parentElement?.children ?? [])
      .filter((element) => element !== header);
    const getControls = () =>
      Array.from(header.querySelectorAll<HTMLElement>("a[href], button"))
        .filter((element) => element.getClientRects().length > 0);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        openedOnPath.current = null;
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;

      // Every step is handled here, because Safari skips links by default and would leave the menu.
      event.preventDefault();
      const controls = getControls();
      const index = controls.findIndex((element) => element === document.activeElement);
      const next = event.shiftKey
        ? (index <= 0 ? controls.length : index) - 1
        : (index + 1) % controls.length;
      controls[next]?.focus();
    }

    // The trigger does not exist on wide screens, so focus moves to the logo if it would be lost.
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (!event.matches) return;
      openedOnPath.current = null;
      setOpen(false);
      window.requestAnimationFrame(() => {
        const current = document.activeElement;
        if (current === document.body || !current?.getClientRects().length) {
          header?.querySelector<HTMLElement>(".wordmark")?.focus();
        }
      });
    }

    const desktopQuery = window.matchMedia("(min-width: 901px)");
    document.body.classList.add("mobile-menu-open");
    background.forEach((element) => element.setAttribute("inert", ""));
    header.querySelector<HTMLElement>(
      ".main-nav > a[aria-current], .main-nav:not(:has(> a[aria-current])) > a",
    )?.focus({ preventScroll: true });
    window.addEventListener("keydown", handleKeyDown);
    desktopQuery.addEventListener("change", closeOnDesktop);

    return () => {
      document.body.classList.remove("mobile-menu-open");
      background.forEach((element) => element.removeAttribute("inert"));
      window.removeEventListener("keydown", handleKeyDown);
      desktopQuery.removeEventListener("change", closeOnDesktop);
    };
  }, [open]);

  // After navigating from the menu, continue from the top of the new page.
  useEffect(() => {
    if (openedOnPath.current === null || openedOnPath.current === pathname) return;
    if (open) {
      queueMicrotask(() => setOpen(false));
      return;
    }
    openedOnPath.current = null;
    document.getElementById("main-content")?.focus({ preventScroll: true });
  }, [open, pathname]);

  return (
    <header className={`site-header${open ? " menu-open" : ""}`} ref={headerRef}>
      <div className="header-inner page-shell">
        <Link
          className="wordmark"
          href="/"
          aria-label={lang === "sv" ? "Birdbrain IT, till startsidan" : "Birdbrain IT, home"}
          onClick={(event) => followLink(event, "/")}
        >
          Birdbrain IT
        </Link>
        <nav
          className={`main-nav ${open ? "is-open" : ""}`}
          id="site-navigation"
          aria-label={lang === "sv" ? "Huvudmeny" : "Main menu"}
        >
          <div className="mobile-nav-backdrop" aria-hidden="true" />
          <div className="mobile-nav-path" aria-hidden="true">
            {/* One corner per menu item: keep the points and the row count in globals.css in step with the menu. */}
            <svg viewBox="0 0 48 300" preserveAspectRatio="none" focusable="false">
              <defs>
                <linearGradient id="mobile-nav-gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#20d8ff" />
                  <stop offset="0.5" stopColor="#5d7dff" />
                  <stop offset="1" stopColor="#ef48e7" />
                </linearGradient>
              </defs>
              <polyline
                pathLength={1}
                points="31,30 13,90 32,150 14,210 31,270"
              />
            </svg>
          </div>
          {navigation.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                className={active ? "active" : ""}
                href={item.href}
                key={item.href}
                aria-current={active ? "page" : undefined}
                onClick={(event) => followLink(event, item.href)}
              >
                {lang === "sv" ? item.sv : item.en}
              </Link>
            );
          })}
          <div className="mobile-nav-footer">
            <div className="mobile-preferences">
              <ThemeToggle theme={theme} setTheme={setTheme} lang={lang} />
              <div className="mobile-language">
                <LanguageToggle lang={lang} setLang={setLang} />
              </div>
            </div>
            <a className="mobile-nav-email" href="mailto:Hello@birdbrain.it">
              Hello@birdbrain.it
            </a>
          </div>
        </nav>
        <div className="header-preferences">
          <ThemeToggle theme={theme} setTheme={setTheme} lang={lang} />
          <div className="desktop-language">
            <LanguageToggle lang={lang} setLang={setLang} />
          </div>
        </div>
        <button
          className={`menu-button ${open ? "is-open" : ""}`}
          type="button"
          ref={triggerRef}
          onClick={open ? dismissMenu : openMenu}
          aria-expanded={open}
          aria-controls="site-navigation"
          aria-label={open
            ? (lang === "sv" ? "Stäng meny" : "Close menu")
            : (lang === "sv" ? "Öppna meny" : "Open menu")}
        >
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}

function ThemeToggle({
  theme,
  setTheme,
  lang,
}: {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  lang: Language;
}) {
  const nextTheme: Theme = theme === "light" ? "dark" : "light";

  return (
    <button
      type="button"
      className={`theme-toggle is-${theme}`}
      onClick={() => setTheme(nextTheme)}
      aria-label={lang === "sv" ? "M\u00f6rkt l\u00e4ge" : "Dark mode"}
      aria-pressed={theme === "dark"}
      title={
        lang === "sv"
          ? nextTheme === "dark" ? "Byt till m\u00f6rkt l\u00e4ge" : "Byt till ljust l\u00e4ge"
          : nextTheme === "dark" ? "Switch to dark mode" : "Switch to light mode"
      }
    >
      <span className="theme-toggle-thumb" aria-hidden="true" />
      <span className="theme-icon theme-icon-sun" aria-hidden="true"><SunMedium /></span>
      <span className="theme-icon theme-icon-moon" aria-hidden="true"><MoonStar /></span>
    </button>
  );
}

function LanguageToggle({
  lang,
  setLang,
}: {
  lang: Language;
  setLang: (language: Language) => void;
}) {
  const nextLanguage: Language = lang === "sv" ? "en" : "sv";

  return (
    <button
      type="button"
      className={`language-toggle is-${lang}`}
      onClick={() => setLang(nextLanguage)}
      aria-label={lang === "sv" ? "SV EN, engelska" : "SV EN, English"}
      aria-pressed={lang === "en"}
      title={lang === "sv" ? "Byt till engelska" : "Switch to Swedish"}
    >
      <span className="language-toggle-thumb" aria-hidden="true" />
      <span className={`language-option${lang === "sv" ? " is-selected" : ""}`}>SV</span>{" "}
      <span className={`language-option${lang === "en" ? " is-selected" : ""}`}>EN</span>
    </button>
  );
}

/** Evaluation branch: the company line appears only once its attribution is authorised. */
function EvaluationFooterNote({ lang }: { lang: "sv" | "en" }) {
  const attribution = authorisedCompanyAttribution();
  return (
    <>
      {attribution && (
        <p>
          {lang === "sv"
            ? `${BRAND.name} drivs av ${attribution.legalName}, org.nr ${attribution.organisationNumber}, säte ${attribution.registeredMunicipality}.`
            : `${BRAND.name} is run by ${attribution.legalName}, reg. no. ${attribution.organisationNumber}, registered office ${attribution.registeredMunicipality}.`}
        </p>
      )}
      <p>{EVALUATION_TEXT.footer[lang]}</p>
    </>
  );
}

function SiteFooter() {
  const pathname = usePathname();
  const { lang } = useLanguage();
  return (
    <footer className="site-footer page-shell">
      <Link className="wordmark" href="/">
        Birdbrain IT
      </Link>
      <nav className="footer-nav" aria-label={lang === "sv" ? "Fler sidor" : "More pages"}>
        {footerNavigation.map((item) => (
          <Link
            href={item.href}
            key={item.href}
            aria-current={pathname === item.href ? "page" : undefined}
          >
            {lang === "sv" ? item.sv : item.en}
          </Link>
        ))}
      </nav>
      <a className="footer-email" href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
      <p>
        © {new Date().getFullYear()} {BRAND.name}.{" "}
        <span className="site-footer-location-copy">
          {lang === "sv" ? "Byggt med omtanke i Alingsås." : "Thoughtfully built in Alingsås."}
        </span>
      </p>
      <div className="footer-legal" aria-label={lang === "sv" ? "Om webbplatsen" : "About this website"} role="group">
        {EVALUATION ? (
          <EvaluationFooterNote lang={lang} />
        ) : (
          <>
            {hasLegalValue(LEGAL_ENTITY.legalName) && (
              <p>
                {lang === "sv" ? `${BRAND.name} drivs av ` : `${BRAND.name} is run by `}
                <LegalValue field={LEGAL_ENTITY.legalName} lang={lang} />.
              </p>
            )}
            <CompanyDetails className="footer-legal-details" lang={lang} fields={["organisationNumber", "registeredMunicipality", "vatNumber"]} />
          </>
        )}
        <Link href="/integritet" aria-current={pathname === "/integritet" ? "page" : undefined}>
          {lang === "sv" ? "Integritetspolicy" : "Privacy policy"}
        </Link>
      </div>
    </footer>
  );
}

export function Arrow() {
  return (
    <svg
      aria-hidden="true"
      className="arrow-icon"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <path d="M4 10h11M10.5 5.5 15 10l-4.5 4.5" />
    </svg>
  );
}

type RavenVariant =
  | "home"
  | "services"
  | "work"
  | "about"
  | "process"
  | "insights"
  | "contact"
  | "lost";

const ravenPoints = [
  [148, 379], [225, 342], [245, 309], [298, 281], [364, 272],
  [468, 297], [264, 365], [309, 341], [395, 370], [307, 431],
  [307, 541], [361, 489], [486, 441], [531, 523], [636, 502],
  [678, 585], [769, 578], [838, 655], [1007, 770], [919, 763],
  [1122, 892], [1139, 951], [1012, 914], [911, 864], [692, 802],
  [623, 814], [557, 765], [487, 781], [376, 683], [438, 628],
  [553, 671], [636, 645], [736, 682], [812, 752], [836, 751],
  [996, 824], [769, 704], [918, 820], [557, 817], [519, 914],
  [489, 976], [431, 990], [360, 997], [392, 977], [486, 988],
  [604, 876], [577, 963], [617, 1000], [565, 1018], [480, 1033],
  [521, 1014], [677, 1009], [623, 1019], [299, 299], [360, 306],
  [452, 357], [263, 383], [365, 431], [430, 505], [488, 572],
  [438, 704], [558, 734], [640, 730], [705, 752],
] as const;

const ravenEdges = [
  [0, 1], [0, 6], [1, 2], [1, 6], [1, 7], [2, 3], [2, 7],
  [3, 4], [3, 53], [4, 5], [4, 53], [4, 54], [5, 12], [5, 54],
  [6, 7], [6, 9], [6, 56], [7, 8], [7, 53], [7, 56], [8, 12],
  [8, 54], [8, 55], [8, 57], [9, 10], [9, 11], [9, 56], [10, 11],
  [10, 28], [11, 27], [11, 28], [11, 29], [11, 57], [12, 13],
  [12, 14], [12, 55], [12, 57], [13, 14], [13, 29], [13, 30],
  [13, 58], [14, 15], [14, 31], [14, 58], [15, 16], [15, 30],
  [15, 31], [16, 17], [16, 31], [16, 32], [17, 18], [17, 19],
  [17, 32], [18, 20], [18, 35], [19, 23], [19, 34], [19, 35],
  [20, 21], [20, 22], [20, 35], [21, 22], [21, 23], [22, 23],
  [22, 35], [23, 24], [23, 33], [23, 34], [24, 25], [24, 32],
  [24, 33], [24, 62], [25, 26], [25, 38], [25, 45], [25, 61],
  [26, 27], [26, 29], [26, 30], [26, 38], [26, 60], [27, 28],
  [27, 29], [27, 60], [28, 29], [29, 30], [29, 57], [29, 58],
  [29, 59], [30, 31], [30, 58], [30, 59], [30, 61], [31, 32],
  [31, 36], [31, 58], [31, 61], [31, 62], [32, 33], [32, 36],
  [32, 37], [32, 62], [33, 34], [33, 36], [33, 37], [33, 63],
  [34, 35], [34, 37], [35, 37], [36, 37], [36, 62], [37, 63],
  [38, 39], [38, 45], [39, 40], [39, 45], [40, 41], [40, 43],
  [40, 44], [41, 42], [41, 43], [41, 44], [42, 43], [43, 44],
  [45, 46], [45, 49], [46, 47], [46, 48], [47, 48], [47, 50],
  [47, 51], [47, 52], [48, 50], [48, 52], [49, 50], [50, 51],
  [50, 52], [51, 52], [53, 54], [53, 7], [54, 8], [54, 55],
  [55, 12], [55, 57], [56, 57], [57, 58], [58, 59], [59, 60],
  [59, 61], [60, 61], [61, 62], [62, 63],
] as const;

function sequenceIndex(index: number, variant: RavenVariant, total: number) {
  if (variant === "services") return total - index - 1;
  if (variant === "work") {
    return Math.floor(index / 2) + (index % 2) * Math.ceil(total / 2);
  }
  if (variant === "about") {
    return Math.min(total - 1, Math.abs(index - Math.floor(total / 2)) * 2);
  }
  if (variant === "process") return (index * 7) % total;
  if (variant === "insights") return (index * 11) % total;
  if (variant === "contact") return (index * 13) % total;
  if (variant === "lost") return (index * 17) % total;
  return index;
}

export function RavenNetwork({
  variant = "home",
  custom = false,
}: {
  variant?: RavenVariant;
  custom?: boolean;
}) {
  const gradientId = `raven-network-gradient-${variant}`;
  const customNetwork = custom ? getPageRavenNetwork(variant) : undefined;
  const points = customNetwork?.points ?? ravenPoints;
  const edges = customNetwork?.edges ?? ravenEdges;
  const eyeIndex = customNetwork?.eyeIndex ?? 7;

  return (
    <svg
      className={`raven-network${custom ? " raven-network-custom" : ""}`}
      viewBox={customNetwork ? "0 0 1254 1254" : "0 0 1204 1306"}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="8%" y1="10%" x2="78%" y2="88%">
          <stop offset="0%" stopColor="#62c6ff" />
          <stop offset="48%" stopColor="#536cff" />
          <stop offset="100%" stopColor="#ef55f5" />
        </linearGradient>
      </defs>
      <g className="raven-network-edges" stroke={`url(#${gradientId})`}>
        {edges.map(([from, to], index) => {
          const [x1, y1] = points[from];
          const [x2, y2] = points[to];
          const order = sequenceIndex(index, variant, edges.length);
          return (
            <line
              className="raven-network-edge"
              key={`${from}-${to}-${index}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              pathLength="1"
              style={{ animationDelay: `${0.12 + order * 0.012}s` }}
            />
          );
        })}
      </g>
      <g className="raven-network-nodes" fill={`url(#${gradientId})`}>
        {points.map(([cx, cy], index) => (
          <circle
            className="raven-network-node"
            key={`${cx}-${cy}-${index}`}
            cx={cx}
            cy={cy}
            r={index === eyeIndex ? 6 : 3.4}
            style={{ animationDelay: `${0.04 + sequenceIndex(index, variant, points.length) * 0.022}s` }}
          />
        ))}
      </g>
    </svg>
  );
}

export function RavenPageEnvironment({ variant }: { variant: RavenVariant }) {
  return (
    <div className={`raven-page-environment raven-page-environment-${variant}`} aria-hidden="true">
      <span className="raven-page-stars" />
      <span className="raven-page-architecture" />
      <span className="raven-page-floor" />
      <span className="raven-page-signal raven-page-signal-one" />
      <span className="raven-page-signal raven-page-signal-two" />
    </div>
  );
}

type AnimationPauseOptions = {
  observeViewport?: boolean;
  rootMargin?: string;
};

function useAnimationPauseClass<T extends HTMLElement>({
  observeViewport = true,
  rootMargin = "120px",
}: AnimationPauseOptions = {}) {
  const elementRef = useRef<T>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    let isIntersecting = true;
    const updatePauseState = () => {
      element.classList.toggle(
        "is-animation-paused",
        document.visibilityState === "hidden" || !isIntersecting,
      );
    };

    const handleVisibilityChange = () => updatePauseState();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    let observer: IntersectionObserver | undefined;
    if (observeViewport && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => {
          isIntersecting = entry.isIntersecting;
          updatePauseState();
        },
        { rootMargin, threshold: 0.01 },
      );
      observer.observe(element);
    }

    updatePauseState();

    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      element.classList.remove("is-animation-paused");
    };
  }, [observeViewport, rootMargin]);

  return elementRef;
}

function ProcessGears({ priority }: { priority: boolean }) {
  const gearsRef = useAnimationPauseClass<HTMLSpanElement>();

  const loading = priority ? "eager" : "lazy";
  const fetchPriority = priority ? "high" : "auto";

  return (
    <span className="raven-emote-art process-gears-art" ref={gearsRef} aria-hidden="true">
      {(["large", "medium", "small"] as const).map((gear) => (
        <span className={`process-gear-layer process-gear-layer-${gear}`} key={gear}>
          <img
            src={`/images/process-gear-${gear}.webp`}
            alt=""
            width="768"
            height="768"
            loading={loading}
            decoding="async"
            fetchPriority={fetchPriority}
            draggable={false}
          />
        </span>
      ))}
    </span>
  );
}

export function Raven({
  compact = false,
  variant = "home",
  hero = false,
  priority = false,
  afterContent = false,
  asset = "/images/ruven.svg",
  emoteAsset,
  processGears = false,
  label,
}: {
  compact?: boolean;
  variant?: RavenVariant;
  hero?: boolean;
  priority?: boolean;
  /**
   * Load at once, but let the page’s main image go first. Uses the browser’s
   * default priority, not "low": on phones the raven is the largest element in
   * view, and a low priority held it back by about 380 ms (Phase 4E measurements).
   */
  afterContent?: boolean;
  asset?: string;
  emoteAsset?: string;
  processGears?: boolean;
  label?: string;
}) {
  const sceneClass = hero ? "hero-raven" : compact ? "raven-art raven-art-compact" : "raven-art";
  const usesOriginalRaven = asset === "/images/ruven.svg";
  const sceneRef = useAnimationPauseClass<HTMLDivElement>();
  // The SVG originals are megabytes of traced paths; scripts/render-ravens.mjs makes these images from them.
  const rendered = asset.replace(/\.svg$/, "");

  return (
    <div
      className={`${sceneClass} raven-scene raven-variant-${variant}${usesOriginalRaven ? "" : " raven-custom-asset"}`}
      ref={sceneRef}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <picture>
        <source type="image/avif" media="(max-width: 640px)" srcSet={`${rendered}-800.avif`} />
        <source type="image/avif" srcSet={`${rendered}-1240.avif`} />
        <img
          className="raven-vector-art"
          src={`${rendered}-800.webp`}
          alt=""
          width={usesOriginalRaven ? "1204" : "1254"}
          height={usesOriginalRaven ? "1306" : "1254"}
          loading={priority || afterContent ? "eager" : "lazy"}
          decoding="async"
          fetchPriority={priority ? "high" : "auto"}
          draggable={false}
        />
      </picture>
      {processGears ? (
        <ProcessGears priority={priority} />
      ) : emoteAsset ? (
        <img
          className="raven-emote-art"
          src={emoteAsset}
          alt=""
          width="1254"
          height="1254"
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          fetchPriority={priority ? "high" : "auto"}
          draggable={false}
        />
      ) : null}
      <RavenNetwork variant={variant} custom={!usesOriginalRaven} />
      <span className="raven-forge-spark raven-forge-spark-one" aria-hidden="true" />
      <span className="raven-forge-spark raven-forge-spark-two" aria-hidden="true" />
      <span className="raven-forge-spark raven-forge-spark-three" aria-hidden="true" />
    </div>
  );
}

export function CtaStrip({
  title = { sv: "Har du ett projekt på gång?", en: "Have a project in mind?" },
  text = {
    sv: "Skriv några rader om vad du behöver. Jag svarar vanligtvis inom 24 timmar.",
    en: "Write a few lines about what you need. I usually reply within 24 hours.",
  },
}: {
  title?: { sv: string; en: string };
  text?: { sv: string; en: string };
}) {
  const { lang } = useLanguage();
  const sv = lang === "sv";
  // Evaluation branch: invites feedback instead of projects, with no reply-time promise.
  const heading = EVALUATION ? EVALUATION_TEXT.ctaTitle : title;
  const lead = EVALUATION ? EVALUATION_TEXT.ctaText : text;
  return (
    <section className="closing-cta">
      <div>
        <h2>{sv ? heading.sv : heading.en}</h2>
        <p>{sv ? lead.sv : lead.en}</p>
      </div>
      <div className="closing-cta-actions">
        <Link className="button button-primary" href="/kontakt">
          {sv ? "Kontakta mig" : "Contact me"} <Arrow />
        </Link>
        <a href="mailto:Hello@birdbrain.it">Hello@birdbrain.it</a>
      </div>
    </section>
  );
}

/** Hands a project’s two outline colours to the stylesheet. */
export function projectAccentStyle(accent: ProjectAccent) {
  return { "--project-from": accent.from, "--project-to": accent.to } as CSSProperties;
}

export function ProjectCard({
  project,
  description,
  layout = "stacked",
  priority = false,
  showStack = false,
}: {
  project: Project;
  description: LocalizedText;
  layout?: ProjectLayout;
  priority?: boolean;
  showStack?: boolean;
}) {
  const { lang } = useLanguage();
  const sv = lang === "sv";
  const imageSizes = layout === "wide"
    ? "(max-width: 640px) min(540px, calc(100vw - 26px)), min(1420px, 96vw)"
    : layout === "feature" || layout === "mirrored"
    ? "(max-width: 640px) min(540px, calc(100vw - 26px)), (max-width: 1180px) calc(60.5vw - 24px), min(900px, calc(96vw - 314px))"
    : "(max-width: 640px) min(540px, calc(100vw - 26px)), min(810px, calc(56vw - 28px))";
  return (
    <article className={`project project-${layout === "mirrored" ? "feature project-mirrored" : layout}`} style={projectAccentStyle(project.accent)}>
      {/* A second way in for pointers only: hidden from screen readers and the Tab
          order, where the title link already names the project. */}
      <Link className="project-media" href={projectPath(project)} tabIndex={-1} aria-hidden="true">
        <Image
          src={project.cover.src}
          alt=""
          width={project.cover.width}
          height={project.cover.height}
          sizes={imageSizes}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          style={layout === "wide" && project.cover.focus ? { objectPosition: project.cover.focus } : undefined}
        />
      </Link>
      <div className="project-body">
        <h3>
          <Link href={projectPath(project)}>{sv ? project.title.sv : project.title.en}</Link>
        </h3>
        <p className="project-kind">{sv ? project.kind.sv : project.kind.en}</p>
        <p>{sv ? description.sv : description.en}</p>
        {showStack ? (
          <p className="project-stack">{sv ? "Byggt med" : "Built with"} {project.stack.join(", ")}</p>
        ) : null}
        <span className="text-link" aria-hidden="true">
          {sv ? "Läs om projektet" : "Read about the project"} <Arrow />
        </span>
      </div>
    </article>
  );
}

const CONTACT_EMAIL = BRAND.email;

/** Exactly what one request sends, taken from one committed state of the form. */
type ContactSnapshot = {
  name: string;
  email: string;
  message: string;
  website: string;
  packageId: WebsitePackageId | null;
  revision: number;
};

type ContactDraftValue = {
  contact: ContactState<WebsitePackageId>;
  dispatch: Dispatch<ContactAction<WebsitePackageId>>;
  /** Sends a snapshot, unless a request is already in flight. Returns whether it started. */
  send: (snapshot: ContactSnapshot) => boolean;
};

const ContactDraftContext = createContext<ContactDraftValue | null>(null);
let contactRequestSequence = 0;

/**
 * Keeps the contact draft and its request in memory above the routes, so both
 * outlive the contact page while the visitor moves around the site in this
 * tab. Nothing is written to storage: a reload or a closed tab ends the draft.
 */
function ContactDraftProvider({ children }: { children: ReactNode }) {
  const [contact, dispatch] = useReducer(contactReducer<WebsitePackageId>, undefined, initialContactState<WebsitePackageId>);
  // Lock synchronously and hold it through the commit that applies this request's outcome.
  // Descendant layout effects have reflected the committed fields before this effect runs.
  const activeRequestId = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (contact.completedRequestId !== null && contact.completedRequestId === activeRequestId.current) {
      activeRequestId.current = null;
    }
  }, [contact.completedRequestId]);

  const send = useCallback((snapshot: ContactSnapshot) => {
    if (activeRequestId.current !== null) return false;
    const id = (contactRequestSequence += 1);
    activeRequestId.current = id;
    dispatch({ type: "submit-start", id, revision: snapshot.revision });
    void (async () => {
      try {
        if (!CAPABILITIES.contactSubmissions) {
          // Evaluation branch: demonstration only. Nothing leaves the browser.
          await new Promise((resolve) => setTimeout(resolve, 600));
          dispatch({ type: "submit-succeeded", id });
          return;
        }
        const response = await fetch("/api/contact", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: snapshot.name,
            email: snapshot.email,
            message: snapshot.message,
            website: snapshot.website,
            packageId: snapshot.packageId,
          }),
        });

        if (!response.ok) {
          throw new Error(`Contact request failed with status ${response.status}.`);
        }
        dispatch({ type: "submit-succeeded", id });
      } catch (error) {
        // The form keeps everything the visitor typed. Only the error type is logged.
        console.error("Contact submission failed.", {
          errorType: error instanceof Error ? error.name : typeof error,
        });
        dispatch({ type: "submit-failed", id });
      }
    })();
    return true;
  }, []);

  const value = useMemo(() => ({ contact, dispatch, send }), [contact, send]);
  return <ContactDraftContext.Provider value={value}>{children}</ContactDraftContext.Provider>;
}

function useContactDraft() {
  const value = useContext(ContactDraftContext);
  if (!value) throw new Error("ContactForm must be used inside SiteShell");
  return value;
}

// Builds the text a visitor can paste into their own email when sending fails.
// It stays in the page and the clipboard: it is never put in a URL or logged.
function composeEnquiryCopy(form: HTMLFormElement, sv: boolean, message: string, packageName?: string) {
  const data = new FormData(form);
  const value = (key: string) => String(data.get(key) ?? "").trim();
  return [
    `${sv ? "Namn" : "Name"}: ${value("name")}`,
    `${sv ? "E-post" : "Email"}: ${value("email")}`,
    ...(packageName ? [`${sv ? "Gäller" : "Regarding"}: ${packageName}`] : []),
    "",
    message.trim(),
  ].join("\n");
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers, or a page without clipboard permission.
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.append(helper);
    helper.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    helper.remove();
    return copied;
  }
}

/** Describes what the message holds from the current link, in the interface language. */
function handoffNoticeText(notice: HandoffNotice, sv: boolean) {
  if (notice.kind === "untrackable") {
    return sv
      ? "Uppgifterna från länken har inte lagts till eftersom länken innehåller för mycket information för att skilja den från andra länkar i formuläret. Lägg själv till det du behöver."
      : "The link details were not added because the link contains too much information for the form to distinguish it from other links. Add the details you need yourself.";
  }
  if (notice.kind === "full") {
    return sv
      ? "Uppgifterna från länken har inte lagts till, eftersom meddelandet redan har tagit emot uppgifter från många länkar. Skicka det, eller lägg in det du behöver själv."
      : "The details from the link have not been added, as the message has already received details from many links. Send it, or add what you need yourself.";
  }
  const planner = notice.included.includes("planner");
  const audit = notice.included.includes("audit");
  const sources = sv
    ? [planner && "planeraren", audit && "webbplatsanalysen"].filter(Boolean).join(" och ")
    : [planner && "the Planner", audit && "the website audit"].filter(Boolean).join(" and ");
  if (notice.kind === "pending") {
    if (!notice.hasDraft) {
      return sv
        ? "Du kan lägga till uppgifterna från länken i ett nytt meddelande."
        : "You can add the details from the link to a new message.";
    }
    return sv
      ? "Meddelandet innehåller redan din text, så uppgifterna från länken har inte lagts till."
      : "The message already has your text, so the details from the link have not been added.";
  }
  const lead = !sources
    ? (sv ? "Länken innehöll inga uppgifter som kunde fyllas i." : "The link held no details that could be filled in.")
    : notice.kind === "filled"
      ? (sv ? `Meddelandet nedan har fyllts i med uppgifter från ${sources}.` : `The message below has been filled in with details from ${sources}.`)
      : (sv ? `Meddelandet fylldes i med uppgifter från ${sources}, och du har ändrat det sedan dess.` : `The message was filled in with details from ${sources}, and you have changed it since.`);
  const omitted = notice.incomplete ? (sv ? " Det som inte kunde tas med anges i meddelandet." : " What could not be included is named in the message.") : "";
  return `${lead}${omitted}`;
}

/** Reports the URL query on every navigation, including back and forward. Renders nothing. */
function ContactLinkWatcher({ onSearch }: { onSearch: (search: string) => void }) {
  const search = useSearchParams().toString();
  useEffect(() => onSearch(search), [search, onSearch]);
  return null;
}

function autoResizeTextarea(textarea: HTMLTextAreaElement) {
  textarea.style.height = "auto";
  textarea.style.height = `${textarea.scrollHeight}px`;
}

type ContactField = "name" | "email" | "message";

export function ContactForm() {
  const { lang, applyLanguageHint } = useLanguage();
  const sv = lang === "sv";
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const websiteRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  // Selection, imported context, the draft, who owns it and the request: one
  // reducer in a provider above the routes, see app/lib/contact-state.ts.
  const { contact, dispatch, send } = useContactDraft();
  const selectedPackageId = contact.selection;
  const notice = handoffNotice(contact);
  const showHandoffNote = notice !== null || Boolean(contact.integration?.planner);
  const sending = contact.request !== null;
  const ready = contact.search !== null;
  // The committed state the fields were last written from, and the page it was written on.
  const guide = contact.guide;
  const context = guideContext(contact);
  const onDetails = guide.step === "details";
  const answered = answerRows(guide.answers, context, "sv").length > 0;
  const overflow = messageOverflow(enquiryMessage(guide.answers, context, contact.draft, lang));
  // After a sent enquiry the emptied form gives way to the confirmation, unless a new link waits to be added.
  const finished = onDetails && contact.outcome === "sent" && contact.owner === "empty" && !contact.pending && !contact.limitation;
  const { headingRef, movedRef } = useStepFocus(finished ? "sent" : guide.step);
  useStepHistory({
    step: guide.step,
    search: contact.search,
    resolve: (step) => shownStep(contact, step),
    onShow: (step) => {
      movedRef.current = true;
      dispatch({ type: "guide-show", step });
    },
  });
  const reflectedRef = useRef<{ state: ContactState<WebsitePackageId>; pathname: string } | null>(null);

  const [invalidFields, setInvalidFields] = useState<ContactField[]>([]);

  function markInvalid(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!onDetails) return;
    const form = event.currentTarget;
    const field = event.target as HTMLInputElement | HTMLTextAreaElement;
    const name = field.name as ContactField;
    setInvalidFields((current) => (current.includes(name) ? current : [...current, name]));
    // The browser reports every invalid field in order; focus goes to the first one.
    if (form.querySelector(":invalid") === field) field.focus();
  }

  function clearInvalid(event: FormEvent<HTMLFormElement>) {
    const field = event.target as HTMLInputElement | HTMLTextAreaElement;
    if (field.validity.valid) {
      setInvalidFields((current) => current.filter((name) => name !== field.name));
    }
  }

  const fieldErrors: Record<ContactField, string> = {
    name: sv ? "Skriv ditt namn." : "Enter your name.",
    email: sv ? "Skriv en e-postadress, till exempel du@exempel.se." : "Enter an email address, for example you@example.com.",
    message: sv ? "Skriv några ord om projektet, minst 10 tecken." : "Write a few words about the project, at least 10 characters.",
  };
  const fieldState = (name: ContactField) => ({
    "aria-invalid": invalidFields.includes(name) || undefined,
    "aria-describedby": invalidFields.includes(name) ? `contact-${name}-error` : undefined,
  });
  const fieldError = (name: ContactField) => invalidFields.includes(name)
    ? <span className="field-error" id={`contact-${name}-error`}>{fieldErrors[name]}</span>
    : null;

  // A URL `lang` is a hint, applied when the URL changes and never again on
  // later renders. Once the visitor has chosen a language in this tab, hints
  // are ignored, also on back and forward.
  const applyHintRef = useRef(applyLanguageHint);
  useEffect(() => {
    applyHintRef.current = applyLanguageHint;
  }, [applyLanguageHint]);
  const handleSearch = useCallback((search: string) => {
    const requestedLanguage = new URLSearchParams(search).get("lang");
    if (requestedLanguage === "sv" || requestedLanguage === "en") applyHintRef.current(requestedLanguage);
    dispatch({
      type: "navigate",
      search,
      packages: WEBSITE_PACKAGES,
      restoredDraft: messageRef.current?.value ?? "",
      restoredFields: { name: nameRef.current?.value ?? "", email: emailRef.current?.value ?? "" },
    });
  }, [dispatch]);

  // The fields mirror the reducer's draft. Only actions change the draft, and
  // the customer's input reaches the reducer as "edit" actions.
  // Until the first URL is applied the fields are left alone: text the browser
  // restored into them is read by that first "navigate". After the fields are
  // written, and before paint, the form records the state it now reflects:
  // reflectedRef for the submission check, data-contact-search as the
  // observable readiness signal.
  useLayoutEffect(() => {
    const textarea = messageRef.current;
    const name = nameRef.current;
    const email = emailRef.current;
    const form = formRef.current;
    if (!textarea || !name || !email || !form || contact.search === null) return;
    if (textarea.value !== contact.draft) textarea.value = contact.draft;
    if (name.value !== contact.fields.name) name.value = contact.fields.name;
    if (email.value !== contact.fields.email) email.value = contact.fields.email;
    autoResizeTextarea(textarea);
    reflectedRef.current = { state: contact, pathname: window.location.pathname };
    form.dataset.contactSearch = contact.search;
    form.dataset.contactReady = "true";
  }, [contact]);

  // Every way of sending (button, Enter, requestSubmit) arrives here. The
  // request is sent only when the address in the browser is the one the form
  // reflects and the fields hold what the form last wrote or was told, and it
  // is built from that one committed state.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const textarea = messageRef.current;
    const name = nameRef.current;
    const email = emailRef.current;
    const reflected = reflectedRef.current;
    if (!textarea || !name || !email) return;

    const address = new URLSearchParams(window.location.search).toString();
    const current = reflected !== null
      && reflected.pathname === window.location.pathname
      && reflected.state.search === address
      && reflected.state.draft === textarea.value
      && reflected.state.fields.name === name.value
      && reflected.state.fields.email === email.value;
    if (!current) {
      // Nothing is sent. Input the form has not yet been told about is kept,
      // and the address is applied by the URL watcher; the visitor sends again.
      if (reflected && reflected.state.draft !== textarea.value) dispatch({ type: "edit", text: textarea.value });
      if (reflected && reflected.state.fields.name !== name.value) dispatch({ type: "edit-field", field: "name", value: name.value });
      if (reflected && reflected.state.fields.email !== email.value) dispatch({ type: "edit-field", field: "email", value: email.value });
      dispatch({ type: "submit-blocked" });
      return;
    }

    const { state } = reflected;
    // Sending belongs to the contact details; the questions never send anything.
    if (state.guide.step !== "details") return;
    // The answers join the customer's message here and nowhere else.
    const message = enquiryMessage(state.guide.answers, guideContext(state), state.draft, lang);
    if (messageOverflow(message)) {
      textarea.focus();
      return;
    }
    const started = send({
      name: state.fields.name,
      email: state.fields.email,
      message,
      website: websiteRef.current?.value ?? "",
      packageId: state.selection,
      revision: state.revision,
    });
    if (started) {
      setCopyState("idle");
      movedRef.current = true;
    }
  }

  async function handleCopy() {
    const form = formRef.current;
    if (!form) return;
    const selectedPackage = getWebsitePackage(selectedPackageId);
    const copied = await copyText(
      composeEnquiryCopy(form, sv, enquiryMessage(guide.answers, context, contact.draft, lang), sv ? selectedPackage?.name.sv : selectedPackage?.name.en),
    );
    setCopyState(copied ? "copied" : "failed");
  }

  return (
    // With no ancestor dialog, the native submission algorithm sends nothing.
    // The form uses the guarded fetch after hydration.
    <form
      ref={formRef}
      className="contact-form"
      method="dialog"
      onSubmit={handleSubmit}
      onInvalidCapture={markInvalid}
      onInput={clearInvalid}
      aria-busy={sending}
    >
      <Suspense fallback={null}>
        <ContactLinkWatcher onSearch={handleSearch} />
      </Suspense>
      {!ready && (
        <p className="form-note" role="status">
          {sv ? "Formuläret laddas. Om det inte blir tillgängligt kan du mejla " : "The form is loading. If it stays unavailable, email "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      )}
      {/* Visitors who start at the contact details, from a package or a handoff, have no questions to count. */}
      {!finished && (!onDetails || answered || !(selectedPackageId || contact.integration)) && (
        <GuideTop
          contact={contact}
          sv={sv}
          onSkip={onDetails || !ready ? null : () => { movedRef.current = true; dispatch({ type: "guide-skip" }); }}
        />
      )}
      {showHandoffNote && !finished && (
        <div className={`contact-package-context contact-handoff${contact.integration?.planner ? " contact-planner-handoff" : ""}`} role="status">
          {notice && <p>{handoffNoticeText(notice, sv)}</p>}
          {notice?.kind === "pending" && (notice.fits ? (
            <p>
              <button type="button" className="contact-handoff-add" onClick={() => dispatch({ type: "add-pending" })}>
                {sv ? "Lägg till uppgifterna från länken" : "Add the details from the link"}
              </button>
            </p>
          ) : (
            <p>
              {sv
                ? "De får inte plats, eftersom meddelandet då skulle bli längre än 5 000 tecken."
                : "They do not fit, as the message would then be longer than 5,000 characters."}
            </p>
          ))}
          {contact.integration?.planner && (
            <>
              <p>
                {sv
                  ? "Planerarens paketval är ett önskemål, och dess uppskattning är vägledande och inte bindande."
                  : "The package chosen in the Planner is a preference, and its estimate is indicative and not binding."}
              </p>
              <p>{sv ? "Paketen i dag, exklusive moms:" : "Packages today, excluding VAT:"}</p>
              <ul>
                {WEBSITE_PACKAGES.map((item) => (
                  <li key={item.id}>
                    <strong>{item.name[sv ? "sv" : "en"]}</strong> {item.priceExVat}, {item.pages[sv ? "sv" : "en"].toLowerCase()}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
      {selectedPackageId && !finished && (
        <div className="contact-package-context contact-package-selection" role="status">
          <span>{sv ? "Valt paket" : "Selected package"}</span>
          <strong>
            {sv
              ? getWebsitePackage(selectedPackageId)?.name.sv
              : getWebsitePackage(selectedPackageId)?.name.en}
          </strong>
        </div>
      )}
      {!onDetails && <GuideQuestionStep contact={contact} dispatch={dispatch} sv={sv} ready={ready} headingRef={headingRef} movedRef={movedRef} />}
      {finished && (
        <div className="guide-step guide-done">
          <h2 ref={headingRef} tabIndex={-1}>
            {CAPABILITIES.contactSubmissions ? (sv ? "Då hörs vi snart!" : "Talk to you soon!") : (sv ? "Klart!" : "Done!")}
          </h2>
        </div>
      )}
      {/* Always in the document, so the fields keep mirroring the draft while the questions are shown. */}
      <div className="guide-step guide-details" hidden={!onDetails || finished}>
      <div className="guide-heading">
        <h2 ref={onDetails && !finished ? headingRef : undefined} tabIndex={-1}>
          {answered ? (sv ? "Då var vi nästan klara!" : "Almost done!") : (sv ? "Hur når jag dig?" : "How do I reach you?")}
        </h2>
        <p>
          {answered
            ? (sv ? "Jag använder dina svar för att ge dig ett mer relevant och personligt svar." : "I use your answers to give you a more relevant, personal reply.")
            : (sv ? "Skriv ditt namn och din e-post, så svarar jag dig personligen." : "Enter your name and email and I’ll reply to you personally.")}
        </p>
      </div>
      <GuideSummary contact={contact} sv={sv} onEdit={(step) => { movedRef.current = true; dispatch({ type: "guide-edit", step }); }} />
      <div className="guide-person">
      <div className="field">
      <label>
        {sv ? "Namn" : "Name"}
        <input
          ref={nameRef}
          disabled={!ready}
          name={ready ? "name" : undefined}
          type="text"
          onChange={(event) => dispatch({ type: "edit-field", field: "name", value: event.currentTarget.value })}
          placeholder={sv ? "Ditt namn" : "Your name"}
          autoComplete="name"
          minLength={2}
          maxLength={100}
          required
          {...fieldState("name")}
        />
      </label>
      {fieldError("name")}
      </div>

      <div className="field">
      <label>
        {sv ? "E-post" : "Email"}
        <input
          ref={emailRef}
          disabled={!ready}
          name={ready ? "email" : undefined}
          type="email"
          onChange={(event) => dispatch({ type: "edit-field", field: "email", value: event.currentTarget.value })}
          placeholder={sv ? "du@exempel.se" : "you@example.com"}
          autoComplete="email"
          maxLength={254}
          required
          {...fieldState("email")}
        />
      </label>
      {fieldError("email")}
      </div>
      </div>

      <div className="field">
      <label>
        {answered
          ? (sv ? "Vill du berätta något mer? (valfritt)" : "Anything else you’d like to tell me? (optional)")
          : (sv ? "Berätta kort vad du behöver" : "Tell me briefly what you need")}
        <textarea
          ref={messageRef}
          disabled={!ready}
          name={ready ? "message" : undefined}
          onInput={(event) => autoResizeTextarea(event.currentTarget)}
          onChange={(event) => dispatch({ type: "edit", text: event.currentTarget.value })}
          rows={answered ? 3 : 5}
          placeholder={messagePrompt(guide.answers, context)[lang]}
          // Optional once a question is answered: the answers already say what the enquiry is about.
          minLength={answered ? undefined : 10}
          maxLength={5000}
          required={!answered}
          {...fieldState("message")}
        />
      </label>
      {fieldError("message")}
      {overflow > 0 && (
        <span className="field-error" role="alert">
          {sv
            ? `Meddelandet och dina svar är tillsammans ${overflow} tecken för långa. Korta meddelandet för att kunna skicka.`
            : `Your message and answers together are ${overflow} characters too long. Shorten the message to send it.`}
        </span>
      )}
      </div>

      {/* Honeypot for simple spam protection */}
      <label className="contact-honeypot" aria-hidden="true">
        Website
        <input
          ref={websiteRef}
          disabled={!ready}
          name={ready ? "website" : undefined}
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </label>

      {CAPABILITIES.contactSubmissions ? (
        <p className="form-privacy-note">
          {sv
            ? "Dina uppgifter används för att besvara din förfrågan och hantera ett eventuellt samarbete. Du hamnar inte på någon marknadsföringslista, och jag säljer aldrig dina personuppgifter. Leder förfrågan inte till ett uppdrag raderas den normalt sex månader efter vår senaste kontakt. "
            : "Your details are used to answer your enquiry and handle any work we do together. You are not added to a marketing list, and I never sell your personal data. If the enquiry does not lead to a project, it is normally deleted six months after our last contact. "}
          <Link href="/integritet">{sv ? "Läs integritetspolicyn" : "Read the privacy policy"}</Link>
        </p>
      ) : (
        <p className="form-privacy-note">
          {EVALUATION_TEXT.contactForm[sv ? "sv" : "en"]}{" "}
          <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
        </p>
      )}

      <div className="guide-nav">
      {/* A package or a handoff already describes the enquiry, so its visitors are not sent into the questions. */}
      {(answered || !(selectedPackageId || contact.integration)) && previousStep(guide.answers, "details", context) && (
        <GuideBack sv={sv} onBack={() => { movedRef.current = true; dispatch({ type: "guide-back" }); }} />
      )}
      <button
        className="button button-primary"
        type="submit"
        disabled={sending || !ready}
      >
        {sending ? (
          <>
            <span className="button-spinner" aria-hidden="true" />
            {sv ? "Skickar…" : "Sending…"}
          </>
        ) : (
          <>
            {sv ? "Skicka meddelande" : "Send message"} <Arrow />
          </>
        )}
      </button>
      </div>
      </div>

      {onDetails && contact.outcome === "not-ready" && (
        <p className="form-note form-note-error" role="alert">
          {sv
            ? "Meddelandet skickades inte, eftersom formuläret just uppdaterades efter att adressen ändrades. Kontrollera det och skicka igen."
            : "The message was not sent, as the form was just updated after the address changed. Check it and send it again."}
        </p>
      )}

      {contact.outcome === "sent" && (
        <p className="form-note form-note-success" role="status">
          {!CAPABILITIES.contactSubmissions
            ? EVALUATION_TEXT.contactDone[sv ? "sv" : "en"]
            : sv
              ? "Tack! Ditt meddelande har skickats."
              : "Thank you! Your message has been sent."}
        </p>
      )}
      {finished && (
        <p>
          <button type="button" className="contact-handoff-add" onClick={() => { movedRef.current = true; dispatch({ type: "new-enquiry" }); }}>
            {sv ? "Skriv ett nytt meddelande" : "Write a new message"}
          </button>
        </p>
      )}

      {onDetails && contact.outcome === "sent-earlier-version" && (
        <p className="form-note form-note-success" role="status">
          {sv
            ? "Tack! Meddelandet har skickats som det såg ut när du skickade det. Ändringarna du gjort sedan dess har inte skickats och finns kvar i formuläret."
            : "Thank you! The message has been sent as it was when you sent it. The changes you have made since have not been sent and are still in the form."}
        </p>
      )}

      {onDetails && contact.outcome === "failed" && (
        <div className="contact-fallback">
          <p className="form-note form-note-error" role="alert">
            {sv
              ? "Meddelandet kunde inte skickas. Försök igen, eller mejla mig på "
              : "The message could not be sent. Try again, or email me at "}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            {sv
              ? ". Det du skrivit finns kvar i formuläret."
              : ". What you wrote is still in the form."}
          </p>
          <button className="contact-fallback-copy" type="button" onClick={handleCopy}>
            {sv ? "Kopiera meddelandet" : "Copy message"}
          </button>
          <p className="contact-fallback-status" role="status">
            {copyState === "copied" &&
              (sv
                ? "Kopierat. Klistra in det i ditt mejl."
                : "Copied. Paste it into your email.")}
            {copyState === "failed" &&
              (sv
                ? "Det gick inte att kopiera. Markera texten i formuläret och kopiera den själv."
                : "Copying did not work. Select the text in the form and copy it yourself.")}
          </p>
        </div>
      )}
    </form>
  );
}
