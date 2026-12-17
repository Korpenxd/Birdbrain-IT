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
  return score >= 0 && score <= 100 ? String(score) : null;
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

/** Validate the Audit envelope and read its known fields without presentation text. */
export function readAuditHandoff(params: URLSearchParams) {
  const envelope = (name: "source" | "site", parse: (value: string) => string | null): FieldReading => {
    const sent = params.getAll(name);
    const accepted = sent.length === 1 ? parse(sent[0]) : null;
    return {
      present: sent.length > 0,
      values: accepted === null ? [] : [accepted],
      ambiguous: sent.length > 1,
      rejected: accepted === null,
      excess: sent.filter((value) => value.trim() !== "").length > MAX_VALUES_PER_FIELD,
    };
  };
  const source = envelope("source", (value) => value === "audit" ? value : null);
  const site = envelope("site", validateAuditSite);
  const valid = !source.rejected && !site.rejected;

  // Without a valid envelope, name every field sent as unread and keep its excess flag.
  const read = (name: AuditField, parse: (value: string) => string | null) => readField(params, name, valid ? parse : () => null);
  return {
    valid,
    fields: {
      source, site,
      score: read("score", safeScore),
      performance: read("performance", safeScore),
      seo: read("seo", safeScore),
      accessibility: read("accessibility", safeScore),
      technical: read("technical", safeScore),
      finding: read("finding", safeFinding),
    },
  };
}

/** What a validated Audit handoff contributes to the message. */
export function auditHandoffSection({ valid, fields }: ReturnType<typeof readAuditHandoff>, locale: Locale): HandoffSection {
  const section = emptySection("audit");
  if (!valid) {
    for (const name of AUDIT_FIELDS) addField(section, fields[name], NAMES[name], [], 0);
    return section;
  }

  const sv = locale === "sv";
  addField(section, fields.site, NAMES.site, [sv ? "Webbplats:" : "Website:", fields.site.values[0]], 5);

  // Scores: one result entry; a repeated score shows every value it was given.
  const result: string[] = [];
  const scoreReadings: [AuditField, FieldReading][] = [];
  const score = fields.score;
  scoreReadings.push(["score", score]);
  const scoreText = (reading: FieldReading) => reading.values.map((value) => `${value}/100`).join(", ");
  if (score.values.length) result.push(score.ambiguous ? `${scoreText(score)} (${sv ? "flera värden i länken" : "several values in the link"})` : scoreText(score));
  for (const name of CATEGORY_PARAMS) {
    const reading = fields[name];
    scoreReadings.push([name, reading]);
    if (!reading.values.length) continue;
    const label = CATEGORY_LABELS[name][locale];
    result.push(reading.ambiguous
      ? `${label} (${sv ? "flera värden i länken" : "several values in the link"}): ${scoreText(reading)}`
      : `${label}: ${scoreText(reading)}`);
  }
  if (result.length) section.items.push({ name: NAMES.result, lines: [sv ? "Auditresultat:" : "Audit result:", ...result], dropRank: 10 });
  for (const [name, reading] of scoreReadings) addField(section, reading, NAMES[name], [], 0);

  // Findings are a list by nature, so several of them are not ambiguous.
  const findings = fields.finding;
  const findingLines = findings.values.length
    ? [sv ? "Några viktiga punkter:" : "A few important findings:", ...findings.values.map((finding) => `• ${finding}`)]
    : [];
  addField(section, findings, NAMES.finding, findingLines, 30);
  return section;
}
