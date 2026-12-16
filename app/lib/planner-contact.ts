const MAX_REFERENCE_LENGTH = 8_192;
const MAX_FIELD_LENGTH = 180;

const ALLOWED_WEBSITE_TYPES = new Set([
  "Portfolio", "Företagswebbplats", "Business website", "Restaurang eller café", "Restaurant or café",
  "Bokningsbaserad verksamhet", "Booking-oriented website", "Webbutik", "Ecommerce",
  "Medlems- eller kundportal", "Membership or accounts",
]);
const ALLOWED_SCOPES = new Set([
  "En sida", "One page", "Två sidor", "Two pages", "3–5 sidor", "3–5 pages",
  // Legacy label from planner links made before December 2026.
  "Upp till 5 sidor", "Up to 5 pages",
  "6–10 sidor", "6–10 pages",
  "11–20 sidor", "11–20 pages", "20+ sidor", "20+ pages",
]);
const ALLOWED_DIRECTIONS = new Set([
  "Rent & minimalistiskt", "Clean & minimal", "Modigt & modernt", "Bold & modern",
  "Varmt & redaktionellt", "Warm & editorial",
]);
/** Highest page count each scope label covers. */
const SCOPE_MAX_PAGES: Record<string, number> = {
  "En sida": 1, "One page": 1, "Två sidor": 2, "Two pages": 2,
  "3–5 sidor": 5, "3–5 pages": 5, "Upp till 5 sidor": 5, "Up to 5 pages": 5,
  "6–10 sidor": 10, "6–10 pages": 10, "11–20 sidor": 20, "11–20 pages": 20,
  "20+ sidor": Number.POSITIVE_INFINITY, "20+ pages": Number.POSITIVE_INFINITY,
};
/** The scope label from before December 2026; the current Planner still sends it for saved plans. */
const LEGACY_SCOPES = new Set(["Upp till 5 sidor", "Up to 5 pages"]);
const VAT_MULTIPLIER = 1.25;

/** What the contact page needs to know about the packages on sale now. */
export type CurrentPackageTerms = { id: string; maxPages: number; priceExVatValue: number };

const ALLOWED_PACKAGES = {
  webbpaket: { sv: "Webbpaket", en: "Website Package" },
  "webbpaket-plus": { sv: "Webbpaket Plus", en: "Website Package Plus" },
} as const;

function safeDisplayValue(value: string | null): string | null {
  if (!value) return null;
  const normalized = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  return normalized && normalized.length <= MAX_FIELD_LENGTH ? normalized : null;
}

function allowedDisplayValue(value: string | null, allowed: ReadonlySet<string>): string | null {
  const safe = safeDisplayValue(value);
  return safe && allowed.has(safe) ? safe : null;
}

export function validatePlannerSummaryUrl(value: string | null): string | null {
  if (!value || value.length > MAX_REFERENCE_LENGTH) return null;
  try {
    const url = new URL(value);
    if (url.origin !== "https://planner.birdbrain.it" || url.username || url.password) return null;
    const isCanonicalSummary = url.pathname === "/"
      && url.searchParams.get("step") === "summary"
      && url.hash.startsWith("#plan=");
    const isShortSummary = /^\/s\/[A-Za-z0-9_-]{6,10}$/.test(url.pathname)
      && !url.search
      && !url.hash;
    if (!isCanonicalSummary && !isShortSummary) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Whole kronor amounts in an estimate, whatever the digit grouping. */
function amountsIn(text: string): number[] {
  return (text.match(/\d{1,3}(?:[ \u00a0\u202f,.]\d{3})+|\d+/g) ?? []).map((part) => Number(part.replace(/\D/g, "")));
}

/**
 * Whether a Planner handoff's package choice can be confirmed against the
 * packages on sale now.
 *
 * Planner links carry no version, and the current Planner still sends the
 * legacy "Up to 5 pages" label for plans saved before December 2026, so the
 * scope label alone says nothing about which offer a plan used. The selected
 * package's price does: a package choice is confirmed only when the estimate
 * names today's price for that package (excluding or including VAT) and no
 * other amount, and the scope does not exceed the package's page limit.
 * A package choice with a missing, unreadable or different estimate is
 * "unverified": it is kept exactly as submitted, labelled, and never sent as
 * a current package selection. Without a package there is no fixed price to
 * compare; the estimate is passed on as the Planner's estimate.
 */
export function plannerHandoffStatus(search: string, packages: readonly CurrentPackageTerms[]): "none" | "current" | "unverified" {
  const params = new URLSearchParams(search);
  // Only Planner data makes a handoff; a package link with just a language is a website link.
  if (!["planner", "estimate", "scope", "type", "direction"].some((name) => params.has(name))) return "none";
  const packageId = params.get("paket");
  if (!packageId) return "current";
  const selected = packages.find((item) => item.id === packageId);
  if (!selected) return "current"; // Unknown package ids are dropped, never shown or sent.
  const scope = allowedDisplayValue(params.get("scope"), ALLOWED_SCOPES);
  // The legacy scope's page count is unknown (1–5); the Planner asks the customer to confirm it.
  if (scope && !LEGACY_SCOPES.has(scope) && SCOPE_MAX_PAGES[scope] > selected.maxPages) return "unverified";
  const estimate = safeDisplayValue(params.get("estimate"));
  const amounts = estimate ? amountsIn(estimate) : [];
  const prices = [selected.priceExVatValue, Math.round(selected.priceExVatValue * VAT_MULTIPLIER)];
  if (!amounts.length || !amounts.every((amount) => prices.includes(amount))) return "unverified";
  return "current";
}

function hasPlannerContext(params: URLSearchParams) {
  return params.has("planner") || ["type", "scope", "direction", "estimate", "lang"].some((name) => params.has(name));
}

export function buildPlannerContactPrefill(search: string, packages: readonly CurrentPackageTerms[], currentValue = ""): string {
  if (currentValue.trim()) return currentValue;

  const params = new URLSearchParams(search);
  const unverified = plannerHandoffStatus(search, packages) === "unverified";
  const plannerUrl = validatePlannerSummaryUrl(params.get("planner"));

  const locale = params.get("lang") === "en" ? "en" : "sv";
  const websiteType = allowedDisplayValue(params.get("type"), ALLOWED_WEBSITE_TYPES);
  const scope = allowedDisplayValue(params.get("scope"), ALLOWED_SCOPES);
  const direction = allowedDisplayValue(params.get("direction"), ALLOWED_DIRECTIONS);
  const estimate = safeDisplayValue(params.get("estimate"));
  const packageId = params.get("paket");
  const selectedPackage = packageId && Object.hasOwn(ALLOWED_PACKAGES, packageId)
    ? ALLOWED_PACKAGES[packageId as keyof typeof ALLOWED_PACKAGES]
    : null;
  if (!hasPlannerContext(params) || (!plannerUrl && !websiteType && !scope && !direction && !estimate && !selectedPackage)) return currentValue;

  const lines = locale === "sv"
    ? ["Hej!", "", "Jag har fyllt i Webbplatsplaneraren och vill gärna diskutera det här projektet.", ""]
    : ["Hello!", "", "I completed the Website Planner and would like to discuss this project.", ""];
  if (unverified) {
    lines.push(locale === "sv"
      ? "Paketvalet i planen stämmer inte med dagens paket, till exempel för att planen gjordes i en tidigare version av planeraren. Uppgifterna nedan är oförändrade från planen, och uppskattningen är inte bindande."
      : "The package choice in this plan does not match today's packages, for example because it was made in an earlier version of the Planner. The details below are unchanged from the plan, and the estimate is not binding.", "");
  }

  if (websiteType) lines.push(`${locale === "sv" ? "Webbplatstyp" : "Website type"}: ${websiteType}`);
  if (scope) lines.push(`${locale === "sv" ? "Omfattning" : "Scope"}: ${scope}`);
  if (direction) lines.push(`${locale === "sv" ? "Visuell riktning" : "Design direction"}: ${direction}`);
  if (selectedPackage) {
    const label = unverified
      ? (locale === "sv" ? "Paket valt i planeraren (stämmer inte med dagens paket)" : "Package chosen in the Planner (does not match today's packages)")
      : (locale === "sv" ? "Valt paket" : "Selected package");
    lines.push(`${label}: ${selectedPackage[locale]}`);
  }
  if (estimate) {
    const label = unverified
      ? (locale === "sv" ? "Uppskattning från planeraren, inte bindande" : "Planner estimate, not binding")
      : (locale === "sv" ? "Uppskattad projektkostnad" : "Estimated project cost");
    lines.push("", `${label}:`, estimate);
  }
  if (plannerUrl) lines.push("", `${locale === "sv" ? "Delbar sammanfattning" : "Planner summary"}:`, plannerUrl);
  lines.push("", `${locale === "sv" ? "Övrig information" : "Additional information"}:`, "");
  return lines.join("\n");
}
