import { addField, emptySection, MAX_VALUES_PER_FIELD, readField, type FieldReading, type HandoffSection, type Locale, type Localized } from "./contact-fields.ts";

const MAX_SITE_LENGTH = 320;
const MAX_FINDING_LENGTH = 160;

const CATEGORY_PARAMS = ["performance", "seo", "accessibility", "technical"] as const;
/** Every parameter the Audit sends. Any of them, even empty, marks an Audit handoff. */
export const AUDIT_FIELDS = ["source", "site", "score", ...CATEGORY_PARAMS, "finding"] as const;
type AuditField = (typeof AUDIT_FIELDS)[number];

const NAMES: Record<AuditField | "result", Localized> = {
  source: { sv: "källa", en: "source" },
  site: { sv: "webbplats", en: "website" },
  score: { sv: "totalpoäng", en: "overall score" },
  performance: { sv: "prestanda", en: "performance" },
  seo: { sv: "SEO", en: "SEO" },
  accessibility: { sv: "tillgänglighet", en: "accessibility" },
  technical: { sv: "teknik", en: "technical" },
  finding: { sv: "viktiga punkter", en: "findings" },
  result: { sv: "resultat", en: "result" },
};
const CATEGORY_LABELS: Record<(typeof CATEGORY_PARAMS)[number], Localized> = {
  performance: { sv: "Prestanda", en: "Performance" },
  seo: { sv: "SEO", en: "SEO" },
  accessibility: { sv: "Tillgänglighet", en: "Accessibility" },
  technical: { sv: "Teknik", en: "Technical" },
};

function safeScore(value: string): string | null {
  if (!/^\d{1,3}$/.test(value)) return null;
  const score = Number(value);
  return score >= 0 && score <= 100 ? `${score}/100` : null;
}

function safeFinding(value: string): string | null {
  if (value.length > MAX_FINDING_LENGTH) return null;
  const normalized = value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
  if (!normalized || /[<>]/.test(normalized)) return null;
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

/** The link carries Audit parameters, judged by presence alone, never by value. */
export function hasAuditParameters(params: URLSearchParams) {
  return AUDIT_FIELDS.some((name) => params.has(name));
}

/**
 * What an Audit handoff contributes to the message. The details are used only
 * when the link names the Audit as its one source and one public website;
 * otherwise nothing in it can be tied to an audit, and every field sent is
 * named as unread.
 */
export function auditHandoffSection(params: URLSearchParams, locale: Locale): HandoffSection {
  const section = emptySection("audit");
  const sent = (name: string) => params.getAll(name).some((value) => value.trim() !== "");
  const sources = params.getAll("source");
  const sites = params.getAll("site");
  const site = sites.length === 1 ? validateAuditSite(sites[0]) : null;
  const sourceValid = sources.length === 1 && sources[0] === "audit";
  if (!sourceValid || !site) {
    // Name what was wrong, then every other detail sent, as none of it can be used.
    for (const name of AUDIT_FIELDS) {
      const unusable = name === "source" ? !sourceValid : name === "site" ? !site : sent(name);
      if (unusable) section.rejected.push(NAMES[name]);
      // The excess disclosure survives the rejection; only the field is named.
      if (params.getAll(name).filter((value) => value.trim() !== "").length > MAX_VALUES_PER_FIELD) section.excess.push(NAMES[name]);
    }
    return section;
  }

  const sv = locale === "sv";
  section.items.push({ name: NAMES.site, lines: [sv ? "Webbplats:" : "Website:", site], dropRank: 5 });

  // Scores: one result entry; a repeated score shows every value it was given.
  const result: string[] = [];
  const scoreReadings: [AuditField, FieldReading][] = [];
  const score = readField(params, "score", safeScore);
  scoreReadings.push(["score", score]);
  if (score.values.length) result.push(score.ambiguous ? `${score.values.join(", ")} (${sv ? "flera värden i länken" : "several values in the link"})` : score.values[0]);
  for (const name of CATEGORY_PARAMS) {
    const reading = readField(params, name, safeScore);
    scoreReadings.push([name, reading]);
    if (!reading.values.length) continue;
    const label = CATEGORY_LABELS[name][locale];
    result.push(reading.ambiguous
      ? `${label} (${sv ? "flera värden i länken" : "several values in the link"}): ${reading.values.join(", ")}`
      : `${label}: ${reading.values[0]}`);
  }
  if (result.length) section.items.push({ name: NAMES.result, lines: [sv ? "Auditresultat:" : "Audit result:", ...result], dropRank: 10 });
  for (const [name, reading] of scoreReadings) addField(section, reading, NAMES[name], [], 0);

  // Findings are a list by nature, so several of them are not ambiguous.
  const findings = readField(params, "finding", safeFinding);
  const findingLines = findings.values.length
    ? [sv ? "Några viktiga punkter:" : "A few important findings:", ...findings.values.map((finding) => `• ${finding}`)]
    : [];
  addField(section, findings, NAMES.finding, findingLines, 30);
  return section;
}
