import { MESSAGE_LIMIT, type PrefillSummary, type SectionId } from "./contact-fields.ts";
import { answerQuestion, nextStep, previousStep, questionSteps, resumeStep, setGuideText, type GuideAnswers, type GuideContext, type GuideStep, type GuideTextField, type QuestionId } from "./contact-guide.ts";
import { readContactImport, contactLinkContext } from "./contact-link.ts";
import type { PackageNames } from "./planner-contact.ts";

/**
 * The contact form's state, as one reducer. It lives in memory, in a provider
 * above the routes, so a draft outlives leaving the contact page and coming
 * back in the same tab. A reload or a closed tab ends it. Each concern has its
 * own field:
 *
 * - `search`: the active URL query, the only input from navigation.
 * - `selection`: the structured package selection. Derived from `search`
 *   alone on every navigation, so it always reflects the current URL.
 * - `integration`: which handoff the current URL is, and `currentKey`, the
 *   identity of what the current URL imports (see importIdentity).
 * - `draft`, `fields` and `owner`: the message, the name and email, and who
 *   owns the message. "empty" means never filled or edited; "import" means it
 *   holds exactly what a link imported, untouched; "customer" means the
 *   customer has typed, edited or deleted anything. Ownership changes only
 *   through actions, never by inspecting the text.
 * - `imported`: the import last put in the draft. Its disclosures travel with it.
 * - `handled`: the identity of every import this draft has handled. While the
 *   draft is untouched it holds only the import the draft shows, since an
 *   untouched import follows the URL. Once the customer owns the draft, every
 *   import that was in it, added on request, edited or deleted is kept until
 *   the draft ends, so returning to a link neither repeats nor re-offers it.
 * - `pending`: an import for the current URL that was not added because the
 *   customer owns the draft. The customer adds it explicitly, or not at all.
 * - `limitation`: the current import cannot be tracked, either because the
 *   history is full or because its canonical identity is too large.
 * - `guide`: the guided questions (contact-guide.ts): the answers, the step
 *   shown, and whether the customer came from the summary to change one answer.
 *   Answers never touch `draft`; the two are combined only in the request.
 * - `revision`: counts every change to the message, name, email or answers.
 * - `request` and `outcome`: the request in flight, its sent revision and its
 *   pending import at the time of sending, and the last request's outcome.
 *   `completedRequestId` lets the provider release its guard after commit.
 *
 * A draft ends when a request succeeds and nothing has changed since it was
 * sent, or when the page is loaded anew. Language is not part of this state:
 * a URL `lang` is applied by the form as a hint, and imported text keeps the
 * language it was written in.
 */

/** At most this many imports are remembered in one draft. Past it, links add and offer nothing. */
export const HANDLED_IMPORT_LIMIT = 50;

export type ImportBlock = PrefillSummary & { key: string };
export type ContactFields = { name: string; email: string };
export type SubmitOutcome = "sent" | "sent-earlier-version" | "failed" | "not-ready";

export type ContactState<Id extends string = string> = {
  search: string | null;
  selection: Id | null;
  integration: { audit: boolean; planner: boolean } | null;
  currentKey: string | null;
  draft: string;
  fields: ContactFields;
  owner: "empty" | "import" | "customer";
  imported: ImportBlock | null;
  handled: string[];
  pending: ImportBlock | null;
  limitation: "history" | "identity" | null;
  guide: { step: GuideStep; answers: GuideAnswers; editing: boolean };
  revision: number;
  request: { id: number; revision: number; pendingKey: string | null } | null;
  completedRequestId: number | null;
  outcome: SubmitOutcome | null;
};

export type ContactAction<Id extends string = string> =
  /**
   * The URL changed (or was first read). On first read only, `restoredDraft`
   * and `restoredFields` are what the fields hold, as after a browser restores
   * a form.
   */
  | { type: "navigate"; search: string; packages: readonly PackageNames<Id>[]; restoredDraft?: string; restoredFields?: Partial<ContactFields> }
  /** The customer changed the message. */
  | { type: "edit"; text: string }
  /** The customer changed their name or email. */
  | { type: "edit-field"; field: keyof ContactFields; value: string }
  /** The customer chose an answer. The step stays until "guide-next". */
  | { type: "guide-answer"; step: QuestionId; option: string }
  /** The customer typed in an optional field beside an answer. */
  | { type: "guide-text"; field: GuideTextField; value: string }
  /** Continue from an answered question. Ignored if another step is shown by then. */
  | { type: "guide-next"; from: QuestionId }
  | { type: "guide-back" }
  /** The browser went back or forward to a step. If that is no longer asked, the enquiry's own starting point is shown. */
  | { type: "guide-show"; step: GuideStep }
  /** Straight to the contact details, keeping every answer. */
  | { type: "guide-skip" }
  /** Change one answer from the summary, then return to it. */
  | { type: "guide-edit"; step: QuestionId }
  /** After a sent enquiry, begin another. */
  | { type: "new-enquiry" }
  /** The customer asked to add the pending import to their draft. */
  | { type: "add-pending" }
  /** A request started, sending the draft as it was at `revision`. Refused while another is in flight. */
  | { type: "submit-start"; id: number; revision: number }
  /** Sending was refused because the form did not yet reflect the address. */
  | { type: "submit-blocked" }
  | { type: "submit-succeeded"; id: number }
  | { type: "submit-failed"; id: number };

const EMPTY_FIELDS: ContactFields = { name: "", email: "" };
const NO_ANSWERS: GuideAnswers = {};

export function guideContext(state: Pick<ContactState, "selection">): GuideContext {
  return { package: state.selection !== null };
}

export function initialContactState<Id extends string>(): ContactState<Id> {
  return {
    search: null, selection: null, integration: null, currentKey: null,
    draft: "", fields: EMPTY_FIELDS, owner: "empty", imported: null, handled: [], pending: null, limitation: null,
    guide: { step: "type", answers: NO_ANSWERS, editing: false },
    revision: 0, request: null, completedRequestId: null, outcome: null,
  };
}

function normalise(search: string) {
  return new URLSearchParams(search).toString();
}

/** The canonical key, or null when the link has no import or exceeds the identity bound. */
export function importIdentity(search: string, packages: readonly PackageNames[]): string | null {
  return readContactImport(search, packages)?.key ?? null;
}

export function contactReducer<Id extends string>(state: ContactState<Id>, action: ContactAction<Id>): ContactState<Id> {
  const next = step(state, action);
  if (next === state) return next;
  const changed = next.draft !== state.draft || next.fields.name !== state.fields.name || next.fields.email !== state.fields.email
    || next.guide.answers !== state.guide.answers;
  return changed ? { ...next, revision: state.revision + 1 } : next;
}

/** Whether a step can be shown now: always the contact details, otherwise only a question that is asked. */
function canShowStep(state: ContactState, step: GuideStep) {
  return step === "details" || questionSteps(state.guide.answers, guideContext(state)).includes(step);
}

/** A chosen package says what the enquiry is about, so its visitors start at the contact details. */
function startStep(state: ContactState): GuideStep {
  return state.selection ? "details" : resumeStep(state.guide.answers, guideContext(state));
}

/** The step the browser gets when it goes back or forward to `step`. */
export function shownStep(state: ContactState, step: GuideStep): GuideStep {
  return canShowStep(state, step) ? step : startStep(state);
}

function linkKind(state: ContactState) {
  return state.integration ? "handoff" : state.selection ? "package" : "none";
}

/**
 * The step to show once an address is applied. A message to review, a chosen
 * package, or a handoff that already says what the visitor needs, goes
 * straight to the contact details. Otherwise the step is kept while the kind of link is the
 * same, and the questions resume where they were left when it is not.
 */
function arrive<Id extends string>(previous: ContactState<Id>, next: ContactState<Id>): ContactState<Id> {
  const { guide } = next;
  const sameKind = previous.search !== null && linkKind(previous) === linkKind(next) && previous.currentKey === next.currentKey;
  if (sameKind && canShowStep(next, guide.step)) return next;
  // Whoever is sending, or has to send again, stays where the outcome is shown.
  const unfinished = next.request !== null || (next.outcome !== null && next.outcome !== "sent");
  const described = unfinished || next.integration !== null || next.pending !== null || next.limitation !== null || next.draft !== "";
  return { ...next, guide: { ...guide, step: described ? "details" : startStep(next), editing: false } };
}

function step<Id extends string>(state: ContactState<Id>, action: ContactAction<Id>): ContactState<Id> {
  const { guide } = state;
  // Answering or skipping after a sent enquiry begins the next one, so its confirmation goes.
  const outcome = state.outcome === "sent" ? null : state.outcome;
  switch (action.type) {
    case "navigate":
      return arrive(state, applyLink(state, action));
    case "guide-answer": {
      const answers = answerQuestion(guide.answers, action.step, action.option, guideContext(state));
      if (answers === guide.answers) return state;
      // Another kind of enquiry has other questions, so changing it continues through them.
      return { ...state, outcome, guide: { ...guide, answers, editing: guide.editing && action.step !== "type" } };
    }
    case "guide-text": {
      const answers = setGuideText(guide.answers, action.field, action.value);
      return answers === guide.answers ? state : { ...state, guide: { ...guide, answers } };
    }
    case "guide-next": {
      if (guide.step !== action.from || guide.answers[action.from] === undefined) return state;
      return { ...state, guide: { ...guide, step: guide.editing ? "details" : nextStep(guide.answers, action.from, guideContext(state)), editing: false } };
    }
    case "guide-back": {
      const back = guide.editing ? "details" : previousStep(guide.answers, guide.step, guideContext(state));
      return back ? { ...state, guide: { ...guide, step: back, editing: false } } : state;
    }
    case "guide-show": {
      const shown = shownStep(state, action.step);
      return shown === guide.step ? state : { ...state, guide: { ...guide, step: shown, editing: false } };
    }
    case "guide-skip": {
      // In the first question, skipping is chosen instead of the other answers, so an earlier choice and what followed it go.
      const answers = guide.step === "type" && Object.keys(guide.answers).length ? NO_ANSWERS : guide.answers;
      return { ...state, outcome, guide: { ...guide, answers, step: "details", editing: false } };
    }
    case "guide-edit":
      if (!questionSteps(guide.answers, guideContext(state)).includes(action.step)) return state;
      return { ...state, guide: { ...guide, step: action.step, editing: true } };
    case "new-enquiry":
      if (state.request || state.outcome !== "sent") return state;
      return { ...state, outcome: null, guide: { ...guide, step: startStep(state), editing: false } };
    default:
      return stepForm(state, action);
  }
}

type GuideActionType = `guide-${string}` | "new-enquiry";
type NavigateAction<Id extends string> = Extract<ContactAction<Id>, { type: "navigate" }>;
type FormAction = Exclude<ContactAction, { type: "navigate" | GuideActionType }>;

/** Applies an address to the selection, the import and the draft. */
function applyLink<Id extends string>(state: ContactState<Id>, action: NavigateAction<Id>): ContactState<Id> {
  const search = normalise(action.search);
  // Idempotent: a repeated effect, a re-render or a remount on the same URL never re-imports.
  if (search === state.search) return state;

  let { draft, owner, fields } = state;
  if (state.search === null) {
    if (action.restoredDraft) {
      draft = action.restoredDraft;
      owner = "customer";
    }
    fields = { name: action.restoredFields?.name || fields.name, email: action.restoredFields?.email || fields.email };
  }

  const context = contactLinkContext(search, action.packages);
  const details = readContactImport(search, action.packages);
  const block: ImportBlock | null = details?.key ? { ...details.summary, key: details.key } : null;
  const limitation = details && !block ? "identity" : null;
  const base = {
    ...state,
    search,
    selection: context.kind === "website-package" ? context.packageId : null,
    integration: context.kind === "integration" ? { audit: context.audit, planner: context.planner } : null,
    currentKey: block?.key ?? null,
    draft,
    fields,
    owner,
  };

  if (owner === "customer") {
    // The customer's draft is never changed by navigation. An import it
    // has not handled waits for an explicit request.
    if (!block || state.handled.includes(block.key)) return { ...base, pending: null, limitation };
    return { ...base, pending: block, limitation: state.handled.length >= HANDLED_IMPORT_LIMIT ? "history" : null };
  }
  // An untouched import belongs to the link it came from: it follows the URL.
  if (block) {
    // The same import in another language: the draft keeps the language it was written in.
    if (owner === "import" && state.imported?.key === block.key) return { ...base, pending: null, limitation: null };
    return { ...base, draft: block.text, owner: "import", imported: block, handled: [block.key], pending: null, limitation: null };
  }
  return { ...base, draft: "", owner: "empty", imported: null, handled: [], pending: null, limitation };
}

function stepForm<Id extends string>(state: ContactState<Id>, action: FormAction): ContactState<Id> {
  switch (action.type) {
    case "edit":
      if (action.text === state.draft) return state;
      return { ...state, draft: action.text, owner: "customer" };
    case "edit-field":
      if (action.value === state.fields[action.field]) return state;
      return { ...state, fields: { ...state.fields, [action.field]: action.value } };
    case "add-pending": {
      const draft = withPending(state);
      // An addition that would break the message limit is refused, never truncated.
      if (draft === null || draft.length > MESSAGE_LIMIT || !state.pending || state.limitation) return state;
      return { ...state, draft, owner: "customer", imported: state.pending, handled: [...state.handled, state.pending.key], pending: null };
    }
    case "submit-start":
      if (state.request) return state;
      return { ...state, request: { id: action.id, revision: action.revision, pendingKey: state.pending?.key ?? null }, outcome: null };
    case "submit-blocked":
      if (state.request) return state;
      return { ...state, outcome: "not-ready" };
    case "submit-succeeded": {
      // A response belongs to its own request: any other is ignored.
      if (state.request?.id !== action.id) return state;
      const completed = { ...state, request: null, completedRequestId: action.id };
      if (state.revision !== state.request.revision) {
        // Changes made after sending stay, unsent, and are not sent automatically.
        return { ...completed, outcome: "sent-earlier-version" };
      }
      // Clear the submitted draft, keeping a different import offered while this request was pending.
      const pending = state.pending?.key !== state.request.pendingKey ? state.pending : null;
      return {
        ...completed,
        draft: "", fields: EMPTY_FIELDS, owner: "empty", imported: null, handled: [], pending,
        guide: { step: "details", answers: NO_ANSWERS, editing: false },
        limitation: state.limitation === "identity" ? "identity" : null,
        outcome: "sent",
      };
    }
    case "submit-failed":
      if (state.request?.id !== action.id) return state;
      // Shown beside the button that sends again, wherever the visitor has gone meanwhile.
      return { ...state, request: null, completedRequestId: action.id, outcome: "failed", guide: { ...state.guide, step: "details", editing: false } };
  }
}

/** The draft with the pending import added after it, or null when nothing is pending. */
function withPending(state: ContactState): string | null {
  if (!state.pending) return null;
  const separator = state.draft.trim() ? "\n\n" : "";
  return `${state.draft.trimEnd()}${separator}${state.pending.text}`;
}

/** What the handoff note beside the form should say, if anything. */
export type HandoffNotice =
  | { kind: "filled"; included: SectionId[]; incomplete: boolean }
  | { kind: "edited"; included: SectionId[]; incomplete: boolean }
  | { kind: "pending"; included: SectionId[]; incomplete: boolean; fits: boolean; hasDraft: boolean }
  | { kind: "full" }
  | { kind: "untrackable" };

export function handoffNotice(state: ContactState): HandoffNotice | null {
  if (state.limitation === "identity") return { kind: "untrackable" };
  if (state.limitation === "history") return { kind: "full" };
  if (state.pending) {
    const fits = (withPending(state)?.length ?? 0) <= MESSAGE_LIMIT;
    return { kind: "pending", included: state.pending.included, incomplete: state.pending.incomplete, fits, hasDraft: state.draft.trim().length > 0 };
  }
  if (!state.integration || !state.imported) return null;
  // Only an import from the current URL is described.
  if (state.imported.key !== state.currentKey) return null;
  const { included, incomplete } = state.imported;
  return state.owner === "import" ? { kind: "filled", included, incomplete } : { kind: "edited", included, incomplete };
}
