const MAX_QUERY_LENGTH = 2_000;
const MAX_SITE_LENGTH = 320;
const MAX_FINDING_LENGTH = 160;
const MAX_FINDINGS = 3;

const CATEGORY_PARAMS = ["performance", "seo", "accessibility", "technical"] as const;
type AuditCategoryParam = (typeof CATEGORY_PARAMS)[number];
type AuditLocale = "sv" | "en";

export type AuditContactContext = {
  site: string;
  score: number | null;
  categories: Partial<Record<AuditCategoryParam, number>>;
  findings: string[];
  locale: AuditLocale;
};

function safeScore(value: string | null): number | null {
  if (!value || !/^\d{1,3}$/.test(value)) return null;
  const score = Number(value);
  return Number.isInteger(score) && score >= 0 && score <= 100 ? score : null;
}

function safeFinding(value: string): string | null {
  if (!value || value.length > MAX_FINDING_LENGTH) return null;
  const normalized = value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
  if (!normalized || normalized.length > MAX_FINDING_LENGTH || /[<>]/.test(normalized)) return null;
  return normalized;
}

function isPrivateHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || host === "::1") return true;
  if (host.includes(":")) return /^f[cd][0-9a-f]{2}:/.test(host) || /^fe[89ab][0-9a-f]:/.test(host);
  const parts = host.split(".");
  if (parts.length === 4 && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)) {
    const [first, second] = parts.map(Number);
    return first === 0 || first === 10 || first === 127 || (first === 169 && second === 254)
      || (first === 172 && second >= 16 && second <= 31) || (first === 192 && second === 168);
  }
  return false;
}

export function validateAuditSite(value: string | null): string | null {
  if (!value || value.length > MAX_SITE_LENGTH) return null;
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || !url.hostname || isPrivateHostname(url.hostname)) return null;
    if (url.port && !["80", "443"].includes(url.port)) return null;
    url.pathname = "/";
    url.search = "";
    url.hash = "";
    const safe = url.toString();
    return safe.length <= MAX_SITE_LENGTH ? safe : null;
  } catch {
    return null;
  }
}

export function parseAuditContactContext(search: string): AuditContactContext | null {
  if (!search || search.length > MAX_QUERY_LENGTH) return null;
  const params = new URLSearchParams(search);
  if (params.get("source") !== "audit") return null;

  const site = validateAuditSite(params.get("site"));
  if (!site) return null;

  const categories: Partial<Record<AuditCategoryParam, number>> = {};
  for (const name of CATEGORY_PARAMS) {
    const score = safeScore(params.get(name));
    if (score !== null) categories[name] = score;
  }

  const findings = params.getAll("finding").map(safeFinding).filter((value): value is string => Boolean(value)).slice(0, MAX_FINDINGS);
  return {
    site,
    score: safeScore(params.get("score")),
    categories,
    findings,
    locale: params.get("lang") === "en" ? "en" : "sv",
  };
}

export function buildAuditContactPrefill(search: string, currentValue = ""): string {
  if (currentValue.trim()) return currentValue;
  const context = parseAuditContactContext(search);
  if (!context) return currentValue;

  const sv = context.locale === "sv";
  const lines = sv
    ? ["Jag körde Birdbrains webbplatsanalys och vill gärna ha hjälp med resultatet.", "", "Webbplats:", context.site]
    : ["I ran the Birdbrain website audit and would like help with the results.", "", "Website:", context.site];

  const categoryLabels: Record<AuditCategoryParam, { sv: string; en: string }> = {
    performance: { sv: "Prestanda", en: "Performance" },
    seo: { sv: "SEO", en: "SEO" },
    accessibility: { sv: "Tillgänglighet", en: "Accessibility" },
    technical: { sv: "Teknik", en: "Technical" },
  };
  if (context.score !== null || Object.keys(context.categories).length) {
    lines.push("", sv ? "Auditresultat:" : "Audit result:");
    if (context.score !== null) lines.push(`${context.score}/100`);
    for (const name of CATEGORY_PARAMS) {
      const value = context.categories[name];
      if (value !== undefined) lines.push(`${categoryLabels[name][context.locale]}: ${value}/100`);
    }
  }
  if (context.findings.length) {
    lines.push("", sv ? "Några viktiga punkter:" : "A few important findings:");
    lines.push(...context.findings.map((finding) => `• ${finding}`));
  }
  lines.push("", sv ? "Övrig information:" : "Additional information:", "");
  return lines.join("\n");
}
