/**
 * Shared rules for contact-link parameters and for the message they prefill.
 * Used by the Audit and Planner handoffs and by plain website package links.
 */

export type Locale = "sv" | "en";
export type Localized = { sv: string; en: string };

/** At most this many non-empty values of one field are read; any more are disclosed as excess. */
export const MAX_VALUES_PER_FIELD = 3;
/**
 * The whole prefill, every handoff together, stays within this many
 * characters, which leaves at least 1,000 of the form's 5,000 for the
 * customer's own text.
 */
export const PREFILL_BUDGET = 4_000;
/** The contact form's message limit, enforced by the field and the server. */
export const MESSAGE_LIMIT = 5_000;

export type FieldReading = {
  /** The parameter appears in the link, even empty or bare. */
  present: boolean;
  /** Accepted values, in order, without repeats. */
  values: string[];
  /** The parameter appears more than once, whatever the values. */
  ambiguous: boolean;
  /** At least one of the values read was refused. */
  rejected: boolean;
  /** More than MAX_VALUES_PER_FIELD non-empty values were sent; the rest were not read. */
  excess: boolean;
};

/** All values of one field, validated. An empty value carries nothing and is not read. */
export function readField(params: URLSearchParams, name: string, parse: (value: string) => string | null): FieldReading {
  const all = params.getAll(name);
  const nonEmpty = all.filter((value) => value.trim() !== "");
  const parsed = nonEmpty.slice(0, MAX_VALUES_PER_FIELD).map(parse);
  return {
    present: all.length > 0,
    values: [...new Set(parsed.filter((value): value is string => value !== null))],
    ambiguous: all.length > 1,
    rejected: parsed.some((value) => value === null),
    excess: nonEmpty.length > MAX_VALUES_PER_FIELD,
  };
}

export const AMBIGUOUS: Localized = { sv: "flera värden i länken", en: "several values in the link" };

/** One labelled entry in the message. Entries with a higher dropRank are left out first when the prefill is too long. */
export type SectionItem = { name: Localized; lines: string[]; dropRank: number };

export type SectionId = "audit" | "planner" | "link";

/** What one source contributes to the message. */
export type HandoffSection = {
  id: SectionId;
  items: SectionItem[];
  /** Fields with a refused value, named in the message, never echoed. */
  rejected: Localized[];
  /** Fields with more values than were read. */
  excess: Localized[];
};

export function emptySection(id: SectionId): HandoffSection {
  return { id, items: [], rejected: [], excess: [] };
}

/** Lines for one field: "Label: value", or a block when it is long or holds several values. */
export function fieldLines(reading: FieldReading, label: string, locale: Locale, block = false): string[] {
  if (!reading.values.length) return [];
  const heading = reading.ambiguous ? `${label} (${AMBIGUOUS[locale]})` : label;
  return block || reading.values.length > 1 ? [`${heading}:`, ...reading.values] : [`${heading}: ${reading.values[0]}`];
}

/** Adds a field to a section: its lines when it has values, and its disclosures. */
export function addField(section: HandoffSection, reading: FieldReading, name: Localized, lines: string[], dropRank: number) {
  if (lines.length) section.items.push({ name, lines, dropRank });
  if (reading.rejected) section.rejected.push(name);
  if (reading.excess) section.excess.push(name);
}

const SOURCE: Record<SectionId, Localized> = {
  audit: { sv: "från webbplatsanalysen", en: "from the website audit" },
  planner: { sv: "från planeraren", en: "from the Planner" },
  link: { sv: "i länken", en: "in the link" },
};
const HEADING: Record<SectionId, Localized> = {
  audit: { sv: "Från webbplatsanalysen", en: "From the website audit" },
  planner: { sv: "Från Webbplatsplaneraren", en: "From the Website Planner" },
  link: { sv: "Övrigt i länken", en: "Also in the link" },
};
const EMPTY: Record<SectionId, Localized> = {
  audit: { sv: "Länken från webbplatsanalysen innehöll inga uppgifter som kunde användas.", en: "The link from the website audit held no details that could be used." },
  planner: { sv: "Länken från planeraren innehöll inga uppgifter som kunde användas.", en: "The link from the Planner held no details that could be used." },
  link: { sv: "Länken innehöll inga uppgifter som kunde användas.", en: "The link held no details that could be used." },
};

function nameList(list: Localized[], locale: Locale) {
  return [...new Set(list.map((item) => item[locale]))].join(", ");
}

/** What the prefill holds, so the page can describe it accurately. */
export type PrefillSummary = {
  text: string;
  /** Sources whose details appear in the message. */
  included: SectionId[];
  /** Something was refused, not read, left out for length, or the link held nothing usable; the message says what. */
  incomplete: boolean;
};

/**
 * The prefill for every source in the link, within PREFILL_BUDGET. When it is
 * too long, entries are left out in order of dropRank, highest first, and
 * named in the message. Disclosures are never left out.
 */
export function composePrefill(locale: Locale, sections: HandoffSection[]): PrefillSummary {
  const sv = locale === "sv";
  const ids = sections.map((section) => section.id);
  const hasAudit = ids.includes("audit");
  const hasPlanner = ids.includes("planner");
  const intro = hasAudit && hasPlanner
    ? [sv ? "Hej!" : "Hello!", "", sv
      ? "Jag har använt Birdbrains webbplatsanalys och Webbplatsplaneraren och vill gärna diskutera resultatet."
      : "I used the Birdbrain website audit and the Website Planner and would like to discuss the results."]
    : hasAudit
      ? [sv ? "Jag körde Birdbrains webbplatsanalys och vill gärna ha hjälp med resultatet." : "I ran the Birdbrain website audit and would like help with the results."]
      : hasPlanner
        ? [sv ? "Hej!" : "Hello!", "", sv
          ? "Jag har fyllt i Webbplatsplaneraren och vill gärna diskutera det här projektet."
          : "I completed the Website Planner and would like to discuss this project."]
        : [sv ? "Hej!" : "Hello!"];
  const headed = sections.length > 1;

  // Every entry, in the order entries are left out: highest dropRank first,
  // then later sections and later entries first. Fully deterministic.
  const order = sections
    .flatMap((section, s) => section.items.map((item, i) => ({ key: `${s}:${i}`, s, i, rank: item.dropRank })))
    .sort((a, b) => b.rank - a.rank || b.s - a.s || b.i - a.i);

  const render = (out: ReadonlySet<string>) => {
    const lines = [...intro];
    for (const [s, section] of sections.entries()) {
      const kept = section.items.filter((_, i) => !out.has(`${s}:${i}`));
      const omitted = section.items.filter((_, i) => out.has(`${s}:${i}`)).map((item) => item.name);
      const notes: string[] = [];
      if (section.rejected.length) notes.push(sv
        ? `Uppgifter ${SOURCE[section.id].sv} som inte kunde läsas och inte togs med: ${nameList(section.rejected, locale)}.`
        : `Details ${SOURCE[section.id].en} that could not be read and were left out: ${nameList(section.rejected, locale)}.`);
      if (section.excess.length) notes.push(sv
        ? `Fler än tre värden skickades, och bara de tre första lästes: ${nameList(section.excess, locale)}.`
        : `More than three values were sent, and only the first three were read: ${nameList(section.excess, locale)}.`);
      if (omitted.length) notes.push(sv
        ? `Utelämnat för att meddelandet inte skulle bli för långt: ${nameList(omitted, locale)}.`
        : `Left out to keep the message short enough: ${nameList(omitted, locale)}.`);
      if (!section.items.length && !notes.length) notes.push(EMPTY[section.id][locale]);

      lines.push("");
      if (headed) lines.push(`${HEADING[section.id][locale]}:`, "");
      // Single-line entries sit together; a block gets a blank line on each side.
      let previousBlock = false;
      for (const [index, item] of kept.entries()) {
        const isBlock = item.lines.length > 1;
        if (index > 0 && (isBlock || previousBlock)) lines.push("");
        lines.push(...item.lines);
        previousBlock = isBlock;
      }
      if (notes.length) {
        if (kept.length) lines.push("");
        lines.push(...notes);
      }
    }
    lines.push("", sv ? "Övrig information:" : "Additional information:", "");
    return lines.join("\n");
  };

  const out = new Set<string>();
  let text = render(out);
  for (const entry of order) {
    if (text.length <= PREFILL_BUDGET) break;
    out.add(entry.key);
    text = render(out);
  }

  return {
    text,
    included: sections.filter((section, s) => section.items.some((_, i) => !out.has(`${s}:${i}`))).map((section) => section.id),
    incomplete: out.size > 0 || sections.some((section) => section.rejected.length > 0 || section.excess.length > 0 || section.items.length === 0),
  };
}
