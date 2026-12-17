import assert from "node:assert/strict";
import test from "node:test";

import { MESSAGE_LIMIT } from "../app/lib/contact-fields.ts";
import { contactReducer, handoffNotice, initialContactState } from "../app/lib/contact-state.ts";
import { WEBSITE_PACKAGES } from "../app/lib/packages.ts";

// State transitions of the contact form, as sequences of actions. Each step
// records the state, so every intermediate state can be checked.

const enc = encodeURIComponent;
const summary = "https://planner.birdbrain.it/s/K7f2Qa";
const PLANNER = `?planner=${enc(summary)}&scope=${enc("Två sidor")}&paket=webbpaket`;
const PLANNER_EN = `?planner=${enc(summary)}&lang=en&scope=${enc("Two pages")}`;
const AUDIT = `?source=audit&site=${enc("https://example.com/")}&score=82`;
const COMBINED = `${AUDIT}&planner=${enc(summary)}&scope=${enc("En sida")}`;

const nav = (search, restoredDraft) => ({ type: "navigate", search, packages: WEBSITE_PACKAGES, restoredDraft });
const edit = (text) => ({ type: "edit", text });

function run(...actions) {
  const states = [];
  let state = initialContactState();
  for (const action of actions) {
    state = contactReducer(state, action);
    states.push(state);
  }
  return states;
}

test("package A → no package → package B follows the URL every time", () => {
  const [a, none, b] = run(nav("?paket=webbpaket"), nav(""), nav("?paket=webbpaket-plus"));
  assert.equal(a.selection, "webbpaket");
  assert.equal(none.selection, null);
  assert.equal(b.selection, "webbpaket-plus");
  for (const state of [a, none, b]) {
    assert.equal(state.draft, "");
    assert.equal(handoffNotice(state), null);
  }
});

test("a package link followed by a Planner link drops the structured selection", () => {
  const [, planner] = run(nav("?paket=webbpaket"), nav(PLANNER));
  assert.equal(planner.selection, null);
  assert.deepEqual(planner.integration, { audit: false, planner: true });
  assert.equal(planner.owner, "import");
  assert.match(planner.draft, /Paket som önskas i planeraren: Webbpaket/);
  assert.deepEqual(handoffNotice(planner), { kind: "filled", included: ["planner"], incomplete: false });
});

test("an untouched import follows the URL: Planner → Audit → combined → ordinary page", () => {
  const [planner, audit, combined, ordinary] = run(nav(PLANNER), nav(AUDIT), nav(COMBINED), nav(""));
  assert.match(planner.draft, /Omfattning: Två sidor/);
  assert.match(audit.draft, /Jag körde Birdbrains webbplatsanalys/);
  assert.doesNotMatch(audit.draft, /Omfattning/);
  assert.match(combined.draft, /Från webbplatsanalysen:[\s\S]*Från Webbplatsplaneraren:/);
  assert.deepEqual(handoffNotice(combined)?.included, ["audit", "planner"]);
  assert.equal(ordinary.draft, "");
  assert.equal(ordinary.owner, "empty");
  assert.equal(ordinary.selection, null);
  assert.equal(handoffNotice(ordinary), null);
});

test("customer-edited imported content is never removed or replaced by navigation", () => {
  const [, edited, ordinary, other] = run(nav(PLANNER), edit("Mitt eget tillägg."), nav(""), nav(AUDIT));
  assert.equal(edited.owner, "customer");
  assert.deepEqual(handoffNotice(edited), { kind: "edited", included: ["planner"], incomplete: false });
  assert.equal(ordinary.draft, "Mitt eget tillägg.");
  assert.equal(other.draft, "Mitt eget tillägg.");
  assert.equal(handoffNotice(other)?.kind, "pending");
});

test("deleting imported content is a customer choice, and returning to the link does not re-add it", () => {
  const [, deleted, away, back] = run(nav(PLANNER), edit(""), nav(""), nav(PLANNER));
  assert.equal(deleted.owner, "customer");
  assert.equal(away.draft, "");
  assert.equal(back.draft, "");
  assert.equal(back.pending, null);
  assert.equal(handoffNotice(back)?.kind, "edited");
});

test("an existing draft is kept; the import waits, is added once on request, and never twice", () => {
  const states = run(edit("Hej, jag undrar över priser."), nav(PLANNER), { type: "add-pending" }, { type: "add-pending" }, nav(""), nav(PLANNER));
  const [, waiting, added, again, , back] = states;
  assert.equal(waiting.draft, "Hej, jag undrar över priser.");
  assert.equal(handoffNotice(waiting).kind, "pending");
  assert.equal(handoffNotice(waiting).fits, true);
  assert.match(added.draft, /^Hej, jag undrar över priser\.\n\nHej!\n\nJag har fyllt i Webbplatsplaneraren/);
  assert.equal(handoffNotice(added).kind, "edited");
  assert.equal(again, added);
  assert.equal(back.pending, null);
  assert.equal(back.draft, added.draft);
  assert.equal((back.draft.match(/Omfattning: Två sidor/g) ?? []).length, 1);
});

test("repeated navigation to the same link, and repeated effects, change nothing", () => {
  const [first, second, third] = run(nav(PLANNER), nav(PLANNER), nav(`?${new URLSearchParams(PLANNER)}`));
  assert.equal(second, first);
  assert.equal(third, first);
});

test("a text restored by the browser before the first read belongs to the customer", () => {
  const [state] = run(nav(PLANNER, "Återställd text."));
  assert.equal(state.draft, "Återställd text.");
  assert.equal(state.owner, "customer");
  assert.equal(handoffNotice(state).kind, "pending");
  // Only the first read takes the field's content.
  const [, , later] = run(nav(""), edit("x"), nav(AUDIT, "ignored"));
  assert.equal(later.draft, "x");
});

test("language is not part of the state: an English import stays as it was written", () => {
  const [en] = run(nav(PLANNER_EN));
  assert.match(en.draft, /^Hello!/);
  // The URL without lang is a new navigation; the untouched English import gives way to the new link's.
  const [, sv] = run(nav(PLANNER_EN), nav(PLANNER));
  assert.match(sv.draft, /^Hej!/);
});

test("sending clears the draft and keeps the URL's selection", () => {
  const [, , sent] = run(nav("?paket=webbpaket"), edit("Ett meddelande om paketet."), { type: "sent" });
  assert.equal(sent.draft, "");
  assert.equal(sent.owner, "empty");
  assert.equal(sent.selection, "webbpaket");
  const [, , afterPlanner] = run(nav(PLANNER), { type: "sent" }, nav(PLANNER));
  assert.equal(afterPlanner.draft, "");
});

test("a rejected Audit group with excess values discloses both, without the values", () => {
  const search = `?source=audit${"&finding=ZZ".repeat(5)}${"&score=1".repeat(4)}`;
  const [state] = run(nav(search));
  assert.match(state.draft, /inte kunde läsas och inte togs med: webbplats, totalpoäng, viktiga punkter\./);
  assert.match(state.draft, /Fler än tre värden skickades, och bara de tre första lästes: totalpoäng, viktiga punkter\./);
  assert.doesNotMatch(state.draft, /ZZ/);
  assert.equal(handoffNotice(state).incomplete, true);
});

test("near the message limit an import that does not fit is refused, not truncated", () => {
  const fits = "a".repeat(MESSAGE_LIMIT - 400);
  const [, waiting, added] = run(edit(fits), nav(AUDIT), { type: "add-pending" });
  assert.equal(handoffNotice(waiting).fits, true);
  assert.ok(added.draft.length <= MESSAGE_LIMIT);
  assert.ok(added.draft.startsWith(fits));

  const full = "a".repeat(MESSAGE_LIMIT - 50);
  const [, tooLong, refused] = run(edit(full), nav(COMBINED), { type: "add-pending" });
  assert.equal(handoffNotice(tooLong).fits, false);
  assert.equal(refused, tooLong);
  assert.equal(refused.draft, full);
});

test("a deletion is remembered within the current draft only, not in a later enquiry", () => {
  const states = run(
    nav(PLANNER), edit(""), edit("Jag skriver hellre själv om projektet."), nav(""), nav(PLANNER),
    { type: "sent" }, nav(""), nav(PLANNER),
  );
  const [, , , , sameDraft, , , nextEnquiry] = states;
  // Same draft: the deleted details stay out and are not offered again.
  assert.equal(sameDraft.draft, "Jag skriver hellre själv om projektet.");
  assert.equal(sameDraft.pending, null);
  // After sending, the next enquiry starts fresh: the link imports again.
  assert.equal(nextEnquiry.owner, "import");
  assert.match(nextEnquiry.draft, /Omfattning: Två sidor/);
  assert.equal(handoffNotice(nextEnquiry).kind, "filled");
  // A new page load is a new draft too.
  const [fresh] = run(nav(PLANNER));
  assert.equal(fresh.owner, "import");
});
