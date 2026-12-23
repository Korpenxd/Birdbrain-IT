import { MESSAGE_LIMIT, type Locale, type Localized } from "./contact-fields.ts";

/**
 * The guided questions on the contact page: which are asked, in what order,
 * and how the answers are written into the enquiry. Pure functions only. The
 * answers are held by the contact reducer (contact-state.ts), apart from the
 * customer's message and from anything a link imported, and are combined with
 * the message only when the customer sends it.
 */

export type QuestionId = "type" | "solution" | "site" | "goal" | "brand" | "start" | "budget";
export type GuideStep = QuestionId | "details";

export type GuideAnswers = Readonly<Partial<Record<QuestionId, string>> & {
  /** Optional, shown when the customer has a website. As typed. */
  siteUrl?: string;
  /** Optional, shown when the customer has a budget. Digits only, SEK excluding VAT. */
  budgetAmount?: string;
}>;
export type GuideTextField = "siteUrl" | "budgetAmount";

/** What the current link already tells: a chosen package means a website at a known price. */
export type GuideContext = { package: boolean };

export type GuideOption = { id: string; title: Localized; text?: Localized };
export type GuideQuestion = {
  title: Localized;
  hint?: Localized;
  /** Name of the answer in the summary and in the enquiry. */
  label: Localized;
  options: readonly GuideOption[];
};

export const SITE_URL_LIMIT = 200;
export const BUDGET_DIGITS = 9;

const UNSURE: GuideOption = {
  id: "unsure",
  title: { sv: "Jag är osäker", en: "I’m not sure" },
  text: { sv: "Jag vill gärna ha vägledning.", en: "I would like some guidance." },
};

const WEBSITE_GOALS: readonly GuideOption[] = [
  { id: "customers", title: { sv: "Nå fler kunder", en: "Reach more customers" }, text: { sv: "Fler besökare, bokningar eller förfrågningar.", en: "More visitors, bookings or enquiries." } },
  { id: "brand", title: { sv: "Stärka mitt varumärke", en: "Strengthen my brand" }, text: { sv: "Ett professionellt och trovärdigt intryck.", en: "A professional, trustworthy impression." } },
  { id: "simplify", title: { sv: "Förenkla min verksamhet", en: "Simplify my business" }, text: { sv: "Spara tid eller förbättra arbetsflöden.", en: "Save time or improve how work gets done." } },
  UNSURE,
];

const DIGITAL_GOALS: readonly GuideOption[] = [
  { id: "time", title: { sv: "Mindre manuellt arbete och dubbelarbete", en: "Less manual and repeated work" } },
  { id: "overview", title: { sv: "Kunder, bokningar och ordrar på ett ställe", en: "Customers, bookings and orders in one place" } },
  { id: "service", title: { sv: "En tjänst eller funktion för mina kunder", en: "A service or feature for my customers" } },
  UNSURE,
];

const QUESTIONS: Record<QuestionId, GuideQuestion> = {
  type: {
    title: { sv: "Vad kan jag hjälpa dig med?", en: "What can I help you with?" },
    label: { sv: "Gäller", en: "Regarding" },
    options: [
      { id: "website", title: { sv: "En hemsida", en: "A website" }, text: { sv: "Skapa nytt eller förbättra befintligt.", en: "Build a new one or improve the one you have." } },
      { id: "digital", title: { sv: "System, verktyg eller automatiseringar", en: "Systems, tools or automations" } },
    ],
  },
  solution: {
    title: { sv: "Vad är det du behöver?", en: "What do you need?" },
    label: { sv: "Typ av lösning", en: "Type of solution" },
    options: [
      { id: "system", title: { sv: "Ett system", en: "A system" }, text: { sv: "Till exempel onlinebokning, ett kundregister eller en kundportal.", en: "Such as online booking, a customer register or a client portal." } },
      { id: "tool", title: { sv: "Ett verktyg", en: "A tool" }, text: { sv: "Till exempel en priskalkylator på hemsidan eller ett verktyg som räknar fram offerter.", en: "Such as a price calculator on your website or a tool that works out quotes." } },
      { id: "automation", title: { sv: "En automatisering", en: "An automation" }, text: { sv: "Till exempel fakturor, påminnelser eller orderbekräftelser som skickas automatiskt.", en: "Such as invoices, reminders or order confirmations sent automatically." } },
      { ...UNSURE, text: { sv: "Beskriv problemet i meddelandet, så föreslår jag en lösning.", en: "Describe the problem in your message and I’ll suggest a solution." } },
    ],
  },
  site: {
    title: { sv: "Har du en hemsida idag?", en: "Do you have a website today?" },
    label: { sv: "Hemsida idag", en: "Website today" },
    options: [
      { id: "yes", title: { sv: "Ja", en: "Yes" } },
      { id: "no", title: { sv: "Nej", en: "No" } },
      { id: "building", title: { sv: "Den är under utveckling", en: "It’s being built" } },
    ],
  },
  goal: {
    title: { sv: "Vad vill du främst uppnå?", en: "What matters most to you?" },
    label: { sv: "Främsta mål", en: "Main goal" },
    options: WEBSITE_GOALS,
  },
  brand: {
    title: { sv: "Har du en grafisk profil?", en: "Do you have a visual identity?" },
    hint: { sv: "Till exempel en logotyp, färger eller typsnitt.", en: "For example a logo, colours or fonts." },
    label: { sv: "Grafisk profil", en: "Visual identity" },
    options: [
      { id: "yes", title: { sv: "Ja, den är etablerad", en: "Yes, it’s established" } },
      { id: "partly", title: { sv: "Delvis", en: "Partly" }, text: { sv: "Jag har några delar men behöver hjälp.", en: "I have some parts but need help." } },
      { id: "no", title: { sv: "Nej, inte ännu", en: "No, not yet" }, text: { sv: "Jag är öppen för förslag.", en: "I’m open to suggestions." } },
    ],
  },
  start: {
    title: { sv: "När vill du komma igång?", en: "When would you like to start?" },
    hint: { sv: "Svaret är inte bindande.", en: "Your answer isn’t binding." },
    label: { sv: "Start", en: "Start" },
    options: [
      { id: "soon", title: { sv: "Så snart som möjligt", en: "As soon as possible" } },
      { id: "flexible", title: { sv: "Jag är flexibel", en: "I’m flexible" } },
      { id: "exploring", title: { sv: "Jag undersöker mina möjligheter", en: "I’m exploring my options" } },
    ],
  },
  budget: {
    title: { sv: "Har du en budget i åtanke?", en: "Do you have a budget in mind?" },
    hint: { sv: "Det hjälper mig att föreslå något som passar.", en: "It helps me suggest something that fits." },
    label: { sv: "Budget", en: "Budget" },
    options: [
      { id: "yes", title: { sv: "Ja, ungefär", en: "Yes, roughly" } },
      { id: "advice", title: { sv: "Jag vill ha en rekommendation", en: "I’d like a recommendation" } },
      { id: "skip", title: { sv: "Hoppa över", en: "Skip this" } },
    ],
  },
};

const STEPS: Record<string, readonly QuestionId[]> = {
  website: ["type", "site", "goal", "brand", "start", "budget"],
  digital: ["type", "solution", "goal", "start", "budget"],
};

function kindOf(answers: GuideAnswers, context: GuideContext) {
  return context.package ? "website" : answers.type;
}

/** The questions for these answers. Before the first answer only the first question is known. */
export function questionSteps(answers: GuideAnswers, context: GuideContext): readonly QuestionId[] {
  const kind = kindOf(answers, context);
  const steps = kind ? STEPS[kind] : (["type"] as const);
  return context.package ? steps.filter((step) => step !== "type" && step !== "budget") : steps;
}

export function guideQuestion(step: QuestionId, answers: GuideAnswers, context: GuideContext): GuideQuestion {
  if (step === "goal" && kindOf(answers, context) === "digital") return { ...QUESTIONS.goal, options: DIGITAL_GOALS };
  return QUESTIONS[step];
}

/** An answer that offers an optional field, so the customer continues when ready. */
export function extraField(step: QuestionId, option: string | undefined): GuideTextField | null {
  if (option !== "yes") return null;
  return step === "site" ? "siteUrl" : step === "budget" ? "budgetAmount" : null;
}

/** Only the answers that belong to the questions asked: anything an earlier choice made irrelevant is gone. */
export function relevantAnswers(answers: GuideAnswers, context: GuideContext): GuideAnswers {
  const kept: { -readonly [Key in keyof GuideAnswers]: GuideAnswers[Key] } = {};
  for (const step of questionSteps(answers, context)) {
    const value = answers[step];
    if (!guideQuestion(step, answers, context).options.some((option) => option.id === value)) continue;
    kept[step] = value;
    const field = extraField(step, value);
    if (field && answers[field]) kept[field] = answers[field];
  }
  return kept;
}

/** Records an answer. Answers it makes irrelevant are removed. An unknown option changes nothing. */
export function answerQuestion(answers: GuideAnswers, step: QuestionId, option: string, context: GuideContext): GuideAnswers {
  if (!questionSteps(answers, context).includes(step)) return answers;
  if (answers[step] === option || !guideQuestion(step, answers, context).options.some((item) => item.id === option)) return answers;
  const next = { ...answers, [step]: option };
  // Under a package link the first question and the budget are not asked, but earlier answers to them are kept for later.
  const kept = relevantAnswers(next, { package: false });
  return context.package ? { ...kept, ...relevantAnswers(next, context) } : kept;
}

export function setGuideText(answers: GuideAnswers, field: GuideTextField, value: string): GuideAnswers {
  const text = field === "budgetAmount" ? value.replace(/\D/g, "").replace(/^0+/, "").slice(0, BUDGET_DIGITS) : value.slice(0, SITE_URL_LIMIT);
  if ((answers[field] ?? "") === text) return answers;
  return { ...answers, [field]: text || undefined };
}

/** Where a visitor without a message starts or resumes: the first question not answered. */
export function resumeStep(answers: GuideAnswers, context: GuideContext): GuideStep {
  const relevant = relevantAnswers(answers, context);
  return questionSteps(answers, context).find((step) => relevant[step] === undefined) ?? "details";
}

/** After a question: the next one not answered yet, so earlier answers are never asked for again. */
export function nextStep(answers: GuideAnswers, from: QuestionId, context: GuideContext): GuideStep {
  const steps = questionSteps(answers, context);
  const relevant = relevantAnswers(answers, context);
  return steps.slice(steps.indexOf(from) + 1).find((step) => relevant[step] === undefined) ?? "details";
}

/** Null on the first question. From the contact details: the question that was skipped, or the last one. */
export function previousStep(answers: GuideAnswers, from: GuideStep, context: GuideContext): QuestionId | null {
  const steps = questionSteps(answers, context);
  if (from === "details") {
    const skipped = resumeStep(answers, context);
    return skipped === "details" ? steps[steps.length - 1] : skipped;
  }
  return steps[steps.indexOf(from) - 1] ?? null;
}

/** One line of plain text: control characters and line separators become spaces. */
function singleLine(value: string) {
  return value.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, " ").replace(/\s+/g, " ").trim();
}

export function formatBudget(digits: string, locale: Locale) {
  const grouped = digits.replace(/\B(?=(\d{3})+$)/g, locale === "sv" ? " " : ",");
  return locale === "sv" ? `cirka ${grouped} kr exkl. moms` : `about SEK ${grouped} excl. VAT`;
}

export type AnswerRow = { step: QuestionId; label: string; value: string };

/** The answers as short rows, in question order. Used by the summary and by the enquiry, so both always agree. */
export function answerRows(answers: GuideAnswers, context: GuideContext, locale: Locale): AnswerRow[] {
  const relevant = relevantAnswers(answers, context);
  return questionSteps(answers, context).flatMap((step) => {
    const question = guideQuestion(step, answers, context);
    const option = question.options.find((item) => item.id === relevant[step]);
    // A skipped budget is not an answer.
    if (!option || (step === "budget" && option.id === "skip")) return [];
    const field = extraField(step, option.id);
    const extra = field && relevant[field] ? singleLine(relevant[field]) : "";
    const value = !extra ? option.title[locale] : field === "budgetAmount" ? formatBudget(extra, locale) : `${option.title[locale]}, ${extra}`;
    return [{ step, label: question.label[locale], value }];
  });
}

/**
 * The message the enquiry carries: the answers, then the customer's own text
 * unchanged. Without answers it is exactly the customer's text. Never cut:
 * the form refuses to send when the whole is over MESSAGE_LIMIT.
 */
export function enquiryMessage(answers: GuideAnswers, context: GuideContext, draft: string, locale: Locale): string {
  const rows = answerRows(answers, context, locale);
  if (!rows.length) return draft;
  const sv = locale === "sv";
  const block = [sv ? "Svar på frågorna i kontaktformuläret:" : "Answers to the questions in the contact form:", ...rows.map((row) => `${row.label}: ${row.value}`)].join("\n");
  return draft.trim() ? `${block}\n\n${sv ? "Meddelande:" : "Message:"}\n${draft}` : block;
}

/** Characters over the limit, or 0. */
export function messageOverflow(message: string) {
  return Math.max(0, message.length - MESSAGE_LIMIT);
}

/** An example for the optional message, chosen from what the customer has answered. */
export function messagePrompt(answers: GuideAnswers, context: GuideContext): Localized {
  const { goal, site } = relevantAnswers(answers, context);
  const kind = kindOf(answers, context);
  if (kind === "digital") return goal === "time"
    ? { sv: "Vilket arbete tar mest tid idag?", en: "Which work takes the most time today?" }
    : { sv: "Hur gör ni idag, och vad skulle ni vilja ändra?", en: "How do you work today, and what would you like to change?" };
  if (kind === "website") {
    if (site === "yes") return { sv: "Vad fungerar bra på din hemsida idag, och vad saknar du?", en: "What works well on your website today, and what is missing?" };
    if (goal === "customers") return { sv: "Vilka kunder vill du nå, och vad ska de göra på hemsidan?", en: "Which customers do you want to reach, and what should they do on the website?" };
    return { sv: "Berätta gärna kort om ditt företag.", en: "Feel free to tell me briefly about your business." };
  }
  return { sv: "Vad undrar du över, eller vad behöver du hjälp med?", en: "What are you wondering about, or what do you need help with?" };
}
