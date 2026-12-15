export type WebsitePackageId = "webbpaket" | "webbpaket-plus";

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
    delivery: { sv: "1–2 veckor", en: "1–2 weeks" },
    contactHref: "/kontakt?paket=webbpaket",
  }),
  websitePackage({
    id: "webbpaket-plus",
    name: { sv: "Webbpaket Plus", en: "Website Package Plus" },
    priceExVatValue: 21_900,
    pages: { sv: "Upp till 10 sidor", en: "Up to 10 pages" },
    revisionRounds: 2,
    delivery: { sv: "3–5 veckor", en: "3–5 weeks" },
    contactHref: "/kontakt?paket=webbpaket-plus",
  }),
];

export function getWebsitePackage(value: unknown) {
  if (typeof value !== "string") return undefined;
  return WEBSITE_PACKAGES.find((item) => item.id === value);
}
