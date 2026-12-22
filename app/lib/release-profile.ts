/**
 * Release profile of this branch.
 *
 * The site runs on the "commercial" profile: enquiries are sent, the Planner
 * and Audit are linked and the pages may be indexed. "evaluation" switches all
 * of that off for a non-commercial portfolio version.
 *
 * The profile is a constant in code, not an environment variable, so no
 * deployment setting can switch it. Every commercial capability is derived from
 * it in one place (CAPABILITIES). The build reports open legal items for a
 * commercial build (see reportLegalReleaseGaps in company.ts).
 */

export type ReleaseProfile = "commercial" | "evaluation";

export const RELEASE_PROFILE = "commercial" as ReleaseProfile;

export const EVALUATION = RELEASE_PROFILE === "evaluation";

export type Capabilities = {
  /** The contact form sends enquiries to the mailbox. */
  contactSubmissions: boolean;
  /** Links open the live Website Planner and Website Audit. */
  liveTools: boolean;
  /** Packages and prices are presented as offers available to order. */
  offersAvailable: boolean;
  /** Search engines may index the pages. */
  indexing: boolean;
  /** Marked development placeholders may appear for unconfirmed company details. */
  legalPlaceholders: boolean;
};

// Owner decision: the live site shows confirmed company details only, never marked development placeholders.
const COMMERCIAL: Capabilities = { contactSubmissions: true, liveTools: true, offersAvailable: true, indexing: true, legalPlaceholders: false };
const EVALUATION_ONLY: Capabilities = { contactSubmissions: false, liveTools: false, offersAvailable: false, indexing: false, legalPlaceholders: false };

export function capabilitiesFor(profile: ReleaseProfile): Readonly<Capabilities> {
  return Object.freeze({ ...(profile === "evaluation" ? EVALUATION_ONLY : COMMERCIAL) });
}

export const CAPABILITIES = capabilitiesFor(RELEASE_PROFILE);

/** The capabilities that make a build commercial. Any one of them requires the commercial legal gate. */
export const COMMERCIAL_CAPABILITY_KEYS = ["contactSubmissions", "liveTools", "offersAvailable"] as const;

export function requiresCommercialGate(capabilities: Readonly<Capabilities> = CAPABILITIES): boolean {
  return COMMERCIAL_CAPABILITY_KEYS.some((key) => capabilities[key]);
}

/** Understated, contextual wording for the evaluation version. */
export const EVALUATION_TEXT = {
  footer: {
    sv: "Webbplatsen visas just nu som portfolio. Jag tar inte emot uppdrag ännu.",
    en: "This website is currently shown as a portfolio. I am not taking on commissions yet.",
  },
  packages: {
    sv: "Paketen och priserna visar hur erbjudandet är tänkt att se ut. De går inte att beställa ännu.",
    en: "The packages and prices show how the offer is planned to look. They cannot be ordered yet.",
  },
  contactForm: {
    sv: "Formuläret är en demonstration och skickar ingenting. Vill du lämna synpunkter på webbplatsen går det bra att mejla.",
    en: "The form is a demonstration and sends nothing. If you would like to share feedback on the website, feel free to email.",
  },
  contactDone: {
    sv: "Tack! Det här var en demonstration, så inget skickades och inget sparades.",
    en: "Thank you! This was a demonstration, so nothing was sent or stored.",
  },
  ctaTitle: { sv: "Vad tycker du om webbplatsen?", en: "What do you think of the website?" },
  ctaText: {
    sv: "Synpunkter, stora som små, tas gärna emot på mejl.",
    en: "Feedback, big or small, is welcome by email.",
  },
  availability: { sv: "Tar inte emot uppdrag ännu", en: "Not taking on commissions yet" },
  toolUnavailable: {
    sv: "Verktyget öppnas när webbplatsen lanseras.",
    en: "The tool opens when the website launches.",
  },
  privacy: {
    sv: "Den här versionen av webbplatsen visas som portfolio. Kontaktformuläret är en demonstration som inte skickar eller sparar något, och länkarna till Webbplatsplaneraren och Webbplatsanalysen är avstängda. Det som står nedan om förfrågningar gäller när du mejlar mig.",
    en: "This version of the website is shown as a portfolio. The contact form is a demonstration that sends and stores nothing, and the links to the Website Planner and Website Audit are switched off. What follows about enquiries applies when you email me.",
  },
} as const;
