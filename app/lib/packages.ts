export type WebsitePackageId = "webbpaket" | "webbpaket-plus";

/**
 * Version of the commercial package contract. The Website Planner keeps a
 * reviewed copy (src/lib/commercial-packages.ts in bb-planner); change both
 * together and check them with its scripts/check-commercial-sync.mjs.
 */
export const COMMERCIAL_PACKAGES_VERSION = "2026-12-15";

type Localized = { sv: string; en: string };

type WebsitePackage = {
  id: WebsitePackageId;
  name: Localized;
  /** One-time development price excluding VAT, in whole kronor. */
  priceExVatValue: number;
  priceExVat: string;
  priceIncVat: string;
  pages: Localized;
  revisionRounds: number;
  /** Highest number of pages included. */
  maxPages: number;
  /** "by-agreement": quoted separately. "selected-areas": included for selected parts. */
  editableContent: "by-agreement" | "selected-areas";
  /** "form": enquiries arrive through the form. "per-page": measuring which pages lead to contact is included. */
  enquiryTracking: "form" | "per-page";
  /** Highest motion level included. */
  motion: "standard" | "enhanced";
  delivery: Localized;
  contactHref: string;
};

const VAT_RATE = 0.25;

function kronor(value: number) {
  // Swedish grouping with a normal space, so every page shows the same string.
  return `${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} kr`;
}

function websitePackage(item: Omit<WebsitePackage, "priceExVat" | "priceIncVat">): WebsitePackage {
  return {
    ...item,
    priceExVat: kronor(item.priceExVatValue),
    priceIncVat: kronor(item.priceExVatValue * (1 + VAT_RATE)),
  };
}

export const WEBSITE_PACKAGES: readonly WebsitePackage[] = [
  websitePackage({
    id: "webbpaket",
    name: { sv: "Webbpaket", en: "Website Package" },
    priceExVatValue: 11_900,
    pages: { sv: "1–2 sidor", en: "1–2 pages" },
    revisionRounds: 1,
    maxPages: 2,
    editableContent: "by-agreement",
    enquiryTracking: "form",
    motion: "standard",
    delivery: { sv: "1–2 veckor", en: "1–2 weeks" },
    contactHref: "/kontakt?paket=webbpaket",
  }),
  websitePackage({
    id: "webbpaket-plus",
    name: { sv: "Webbpaket Plus", en: "Website Package Plus" },
    priceExVatValue: 21_900,
    pages: { sv: "Upp till 10 sidor", en: "Up to 10 pages" },
    revisionRounds: 2,
    maxPages: 10,
    editableContent: "selected-areas",
    enquiryTracking: "per-page",
    motion: "enhanced",
    delivery: { sv: "3–5 veckor", en: "3–5 weeks" },
    contactHref: "/kontakt?paket=webbpaket-plus",
  }),
];

/** The fields the planner must agree on, in a stable order for comparison. */
export function commercialContract() {
  return WEBSITE_PACKAGES.map((item) => ({
    id: item.id,
    priceExVat: item.priceExVatValue,
    maxPages: item.maxPages,
    revisionRounds: item.revisionRounds,
    editableContent: item.editableContent,
    enquiryTracking: item.enquiryTracking,
    motion: item.motion,
  }));
}

export function getWebsitePackage(value: unknown) {
  if (typeof value !== "string") return undefined;
  return WEBSITE_PACKAGES.find((item) => item.id === value);
}
