import { MESSAGE_LIMIT, type PrefillSummary, type SectionId } from "./contact-fields.ts";
import { buildContactPrefill, contactLinkContext } from "./contact-link.ts";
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
 * - `overflow`: the current URL's import was neither added nor offered,
 *   because `handled` is full (HANDLED_IMPORT_LIMIT). Nothing is forgotten.
 * - `revision`: counts every change to the message, name or email.
 * - `request` and `outcome`: the one request in flight, with the revision it
 *   sent, and what the last attempt to send came to.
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
  overflow: boolean;
  revision: number;
  request: { id: number; revision: number } | null;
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
  /** The customer asked to add the pending import to their draft. */
  | { type: "add-pending" }
  /** A request started, sending the draft as it was at `revision`. Refused while another is in flight. */
  | { type: "submit-start"; id: number; revision: number }
  /** Sending was refused because the form did not yet reflect the address. */
  | { type: "submit-blocked" }
  | { type: "submit-succeeded"; id: number }
  | { type: "submit-failed"; id: number };

const EMPTY_FIELDS: ContactFields = { name: "", email: "" };

export function initialContactState<Id extends string>(): ContactState<Id> {
  return {
    search: null, selection: null, integration: null, currentKey: null,
    draft: "", fields: EMPTY_FIELDS, owner: "empty", imported: null, handled: [], pending: null, overflow: false,
    revision: 0, request: null, outcome: null,
  };
}

function normalise(search: string) {
  return new URLSearchParams(search).toString();
}

/**
 * What an import is, independent of how it is presented: the message it
 * produces in Swedish. Two links with the same supported details have the
 * same identity whatever their language hint, parameter order or unsupported
 * parameters; any difference in what is imported or disclosed is a different
 * identity. Bounded by PREFILL_BUDGET.
 */
export function importIdentity(search: string, packages: readonly PackageNames[]): string | null {
  const params = new URLSearchParams(search);
  // Only the presence of `lang` carries meaning (see buildContactPrefill); its value is presentation.
  if (params.has("lang")) params.set("lang", "sv");
  return buildContactPrefill(params.toString(), packages)?.text ?? null;
}

export function contactReducer<Id extends string>(state: ContactState<Id>, action: ContactAction<Id>): ContactState<Id> {
  const next = step(state, action);
  if (next === state) return next;
  const changed = next.draft !== state.draft || next.fields.name !== state.fields.name || next.fields.email !== state.fields.email;
  return changed ? { ...next, revision: state.revision + 1 } : next;
}

function step<Id extends string>(state: ContactState<Id>, action: ContactAction<Id>): ContactState<Id> {
  switch (action.type) {
    case "navigate": {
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
      const summary = buildContactPrefill(search, action.packages);
      const key = summary ? importIdentity(search, action.packages) : null;
      const block: ImportBlock | null = summary && key ? { ...summary, key } : null;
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
        if (!block || state.handled.includes(block.key)) return { ...base, pending: null, overflow: false };
        if (state.handled.length >= HANDLED_IMPORT_LIMIT) return { ...base, pending: null, overflow: true };
        return { ...base, pending: block, overflow: false };
      }
      // An untouched import belongs to the link it came from: it follows the URL.
      if (block) {
        // The same import in another language: the draft keeps the language it was written in.
        if (owner === "import" && state.imported?.key === block.key) return { ...base, pending: null, overflow: false };
        return { ...base, draft: block.text, owner: "import", imported: block, handled: [block.key], pending: null, overflow: false };
      }
      return { ...base, draft: "", owner: "empty", imported: null, handled: [], pending: null, overflow: false };
    }
    case "edit":
      if (action.text === state.draft) return state;
      return { ...state, draft: action.text, owner: "customer" };
    case "edit-field":
      if (action.value === state.fields[action.field]) return state;
      return { ...state, fields: { ...state.fields, [action.field]: action.value } };
    case "add-pending": {
      const draft = withPending(state);
      // An addition that would break the message limit is refused, never truncated.
      if (draft === null || draft.length > MESSAGE_LIMIT || !state.pending) return state;
      return { ...state, draft, imported: state.pending, handled: [...state.handled, state.pending.key], pending: null };
    }
    case "submit-start":
      if (state.request) return state;
      return { ...state, request: { id: action.id, revision: action.revision }, outcome: null };
    case "submit-blocked":
      if (state.request) return state;
      return { ...state, outcome: "not-ready" };
    case "submit-succeeded": {
      // A response belongs to its own request: any other is ignored.
      if (state.request?.id !== action.id) return state;
      if (state.revision !== state.request.revision) {
        // Changes made after sending stay, unsent, and are not sent automatically.
        return { ...state, request: null, outcome: "sent-earlier-version" };
      }
      // A new draft begins, for the same URL.
      return {
        ...state,
        draft: "", fields: EMPTY_FIELDS, owner: "empty", imported: null, handled: [], pending: null, overflow: false,
        request: null, outcome: "sent",
      };
    }
    case "submit-failed":
      if (state.request?.id !== action.id) return state;
      return { ...state, request: null, outcome: "failed" };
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
  | { kind: "pending"; included: SectionId[]; incomplete: boolean; fits: boolean }
  | { kind: "full" };

export function handoffNotice(state: ContactState): HandoffNotice | null {
  if (state.overflow) return { kind: "full" };
  if (state.pending) {
    const fits = (withPending(state)?.length ?? 0) <= MESSAGE_LIMIT;
    return { kind: "pending", included: state.pending.included, incomplete: state.pending.incomplete, fits };
  }
  if (!state.integration || !state.imported) return null;
  // Only an import from the current URL is described.
  if (state.imported.key !== state.currentKey) return null;
  const { included, incomplete } = state.imported;
  return state.owner === "import" ? { kind: "filled", included, incomplete } : { kind: "edited", included, incomplete };
}
