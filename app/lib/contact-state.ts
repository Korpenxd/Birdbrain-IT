import { MESSAGE_LIMIT, type PrefillSummary, type SectionId } from "./contact-fields.ts";
import { buildContactPrefill, contactLinkContext } from "./contact-link.ts";
import type { PackageNames } from "./planner-contact.ts";

/**
 * The contact form's state, as one reducer. Each concern has its own field:
 *
 * - `search`: the active URL query, the only input from navigation.
 * - `selection`: the structured package selection. Derived from `search`
 *   alone on every navigation, so it always reflects the current URL.
 * - `integration`: which handoff the current URL is, and `currentKey`, the
 *   identity of what the current URL imports (its generated text).
 * - `draft` and `owner`: the message and who owns it. "empty" means never
 *   filled or edited; "import" means it holds exactly what a link imported,
 *   untouched; "customer" means the customer has typed, edited or deleted
 *   anything. Ownership changes only through actions, never by inspecting
 *   the text.
 * - `imported`: the imported block the draft was filled with, or that was
 *   added to it on request. Its disclosures travel with it.
 * - `pending`: an import for the current URL that was not added because the
 *   customer owns the draft. The customer adds it explicitly, or not at all.
 *
 * Language is not part of this state. A URL `lang` is applied by the form as
 * a one-off preference when the URL changes, and imported text keeps the
 * language it was written in.
 */

export type ImportBlock = PrefillSummary & { key: string };

export type ContactState<Id extends string = string> = {
  search: string | null;
  selection: Id | null;
  integration: { audit: boolean; planner: boolean } | null;
  currentKey: string | null;
  draft: string;
  owner: "empty" | "import" | "customer";
  imported: ImportBlock | null;
  pending: ImportBlock | null;
};

export type ContactAction<Id extends string = string> =
  /** The URL changed (or was first read). `restoredDraft` is the field's content on first read only, as after a browser restores a form. */
  | { type: "navigate"; search: string; packages: readonly PackageNames<Id>[]; restoredDraft?: string }
  /** The customer changed the message. */
  | { type: "edit"; text: string }
  /** The customer asked to add the pending import to their draft. */
  | { type: "add-pending" }
  /** The message was sent; the form starts over for the same URL. */
  | { type: "sent" };

export function initialContactState<Id extends string>(): ContactState<Id> {
  return { search: null, selection: null, integration: null, currentKey: null, draft: "", owner: "empty", imported: null, pending: null };
}

function normalise(search: string) {
  return new URLSearchParams(search).toString();
}

export function contactReducer<Id extends string>(state: ContactState<Id>, action: ContactAction<Id>): ContactState<Id> {
  switch (action.type) {
    case "navigate": {
      const search = normalise(action.search);
      // Idempotent: a repeated effect, a re-render or a language change never re-imports.
      if (search === state.search) return state;

      const { imported } = state;
      let { draft, owner } = state;
      if (state.search === null && action.restoredDraft) {
        draft = action.restoredDraft;
        owner = "customer";
      }

      const context = contactLinkContext(search, action.packages);
      const summary = buildContactPrefill(search, action.packages);
      const block: ImportBlock | null = summary ? { ...summary, key: summary.text } : null;
      const base = {
        search,
        selection: context.kind === "website-package" ? context.packageId : null,
        integration: context.kind === "integration" ? { audit: context.audit, planner: context.planner } : null,
        currentKey: block?.key ?? null,
      };

      if (owner === "customer") {
        // The customer's draft is never changed by navigation. An import not
        // already in it waits for an explicit request.
        const pending = block && block.key !== imported?.key ? block : null;
        return { ...base, draft, owner, imported, pending };
      }
      // An untouched import belongs to the link it came from: it follows the URL.
      if (block) return { ...base, draft: block.text, owner: "import", imported: block, pending: null };
      return { ...base, draft: "", owner: "empty", imported: null, pending: null };
    }
    case "edit":
      if (action.text === state.draft) return state;
      return { ...state, draft: action.text, owner: "customer" };
    case "add-pending": {
      const draft = withPending(state);
      // An addition that would break the message limit is refused, never truncated.
      if (draft === null || draft.length > MESSAGE_LIMIT) return state;
      return { ...state, draft, imported: state.pending, pending: null };
    }
    case "sent":
      return { ...state, draft: "", owner: "empty", imported: null, pending: null };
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
  | { kind: "pending"; included: SectionId[]; incomplete: boolean; fits: boolean };

export function handoffNotice(state: ContactState): HandoffNotice | null {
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
