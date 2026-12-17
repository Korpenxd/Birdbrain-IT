import assert from "node:assert/strict";
import test from "node:test";

import { MESSAGE_LIMIT } from "../app/lib/contact-fields.ts";
import { buildContactPrefill } from "../app/lib/contact-link.ts";
import { contactReducer, HANDLED_IMPORT_LIMIT, handoffNotice, importIdentity, initialContactState } from "../app/lib/contact-state.ts";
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

// A step is an action, or a function of the current state returning one or
// more actions; the state after the step is recorded.
function run(...steps) {
  const states = [];
  let state = initialContactState();
  for (const step of steps) {
    const actions = typeof step === "function" ? [step(state)].flat() : [step];
    for (const action of actions) state = contactReducer(state, action);
    states.push(state);
  }
  return states;
}

let nextId = 0;
/** Starts a request for the draft as it is now. */
const start = (id) => (state) => ({ type: "submit-start", id, revision: state.revision });
const succeed = (id) => ({ type: "submit-succeeded", id });
const fail = (id) => ({ type: "submit-failed", id });
/** A request that starts and succeeds with nothing in between. */
const SEND = (state) => {
  const id = ++nextId;
  return [start(id)(state), succeed(id)];
};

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
  const [, , sent] = run(nav("?paket=webbpaket"), edit("Ett meddelande om paketet."), SEND);
  assert.equal(sent.draft, "");
  assert.equal(sent.owner, "empty");
  assert.equal(sent.selection, "webbpaket");
  const [, , afterPlanner] = run(nav(PLANNER), SEND, nav(PLANNER));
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
    SEND, nav(""), nav(PLANNER),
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

// Round 6: import history, identities, the draft's lifetime and requests ------

const PLANNER_B = `?planner=${enc(summary)}&scope=${enc("En sida")}`;

test("import identity ignores presentation: language hint, parameter order and unsupported parameters", () => {
  const id = (search) => importIdentity(search, WEBSITE_PACKAGES);
  assert.equal(id(PLANNER), id(`${PLANNER}&lang=en`));
  assert.equal(id(PLANNER), id(`?paket=webbpaket&scope=${enc("Två sidor")}&planner=${enc(summary)}&utm_source=x`));
  assert.notEqual(id(PLANNER), id(PLANNER_B));
  assert.equal(id("?paket=webbpaket&lang=en"), id("?paket=webbpaket&lang=sv"));
  assert.equal(id(""), null);
  // An untouched import keeps its language when only the hint changes.
  const [sv, en] = run(nav(PLANNER), nav(`${PLANNER}&lang=en`));
  assert.equal(en.draft, sv.draft);
  assert.equal(handoffNotice(en).kind, "filled");
});

test("import A → edit → import B → A: A is neither repeated nor offered", () => {
  const states = run(nav(PLANNER), (s) => edit(`${s.draft}\nMin rad.`), nav(AUDIT), { type: "add-pending" }, nav(PLANNER), nav(AUDIT));
  const [, edited, offeredB, addedB, backToA, backToB] = states;
  assert.equal(offeredB.pending?.key, importIdentity(AUDIT, WEBSITE_PACKAGES));
  assert.equal(backToA.pending, null);
  assert.equal(backToA.draft, addedB.draft);
  assert.equal((backToA.draft.match(/Omfattning: Två sidor/g) ?? []).length, 1);
  assert.equal(backToB.pending, null);
  assert.equal(backToB.draft, addedB.draft);
  assert.ok(edited.handled.length === 1 && addedB.handled.length === 2);
});

test("import A → delete → import B → A: the deleted A is not offered again", () => {
  const [, , , addedB, backToA] = run(nav(PLANNER), edit(""), nav(AUDIT), { type: "add-pending" }, nav(PLANNER));
  assert.equal(backToA.pending, null);
  assert.doesNotMatch(backToA.draft, /Omfattning/);
  assert.equal(backToA.draft, addedB.draft);
});

test("several handled imports are all remembered, and an unhandled one is still offered", () => {
  const states = run(
    edit("Min egen text."),
    nav(PLANNER), { type: "add-pending" },
    nav(AUDIT), { type: "add-pending" },
    nav(COMBINED), { type: "add-pending" },
    nav(PLANNER), nav(AUDIT), nav(COMBINED),
    nav(PLANNER_B),
  );
  const [, , , , , , added, a, b, c, fresh] = states;
  for (const state of [a, b, c]) {
    assert.equal(state.pending, null);
    assert.equal(state.draft, added.draft);
  }
  assert.equal(added.handled.length, 3);
  assert.equal(handoffNotice(fresh).kind, "pending");
});

test("an import declined by not adding it stays on offer when the customer comes back", () => {
  const [, , , back] = run(edit("Min egen text."), nav(PLANNER), nav(""), nav(PLANNER));
  assert.equal(handoffNotice(back).kind, "pending");
});

test("an untouched import replaced by the next link is not a customer decision", () => {
  // A and B untouched: the draft follows the URL, and A comes back with A.
  const [a, , backToA] = run(nav(PLANNER), nav(AUDIT), nav(PLANNER));
  assert.equal(backToA.draft, a.draft);
  assert.deepEqual(backToA.handled, [a.currentKey]);
});

test("history is bounded: past the limit a link adds and offers nothing, and nothing is forgotten", () => {
  const links = Array.from({ length: HANDLED_IMPORT_LIMIT + 1 }, (_, i) => `?source=audit&score=${i % 101}&site=${enc(`https://example${i}.com/`)}`);
  const steps = [edit("Min egen text.")];
  for (const link of links.slice(0, HANDLED_IMPORT_LIMIT)) steps.push(nav(link), { type: "add-pending" }, edit("Min egen text."));
  steps.push(nav(links[HANDLED_IMPORT_LIMIT]), { type: "add-pending" }, nav(links[0]));
  const states = run(...steps);
  const [full, refused, first] = states.slice(-3);
  assert.equal(full.handled.length, HANDLED_IMPORT_LIMIT);
  assert.deepEqual(handoffNotice(full), { kind: "full" });
  assert.equal(refused, full);
  assert.equal(full.draft, "Min egen text.");
  // The first import is still remembered: not offered again.
  assert.equal(first.pending, null);
  assert.equal(handoffNotice(first), null);
});

test("a successful request ends the draft and its history only if nothing changed since sending", () => {
  const [, , , , started, done] = run(
    nav(PLANNER), (s) => edit(`${s.draft} Mer.`), { type: "edit-field", field: "name", value: "Testperson" },
    { type: "edit-field", field: "email", value: "test@example.com" }, start(101), succeed(101),
  );
  assert.deepEqual(started.request, { id: 101, revision: started.revision, pendingKey: null });
  assert.equal(done.outcome, "sent");
  assert.equal(done.draft, "");
  assert.deepEqual(done.fields, { name: "", email: "" });
  assert.deepEqual(done.handled, []);
  assert.equal(done.request, null);
});

test("edits made while a request is in flight are kept, unsent, after it succeeds", () => {
  const [, started, typed, done] = run(edit("Första versionen."), start(201), edit("Första versionen. Tillägg."), succeed(201));
  assert.equal(started.outcome, null);
  assert.equal(typed.request.id, 201);
  assert.equal(done.outcome, "sent-earlier-version");
  assert.equal(done.draft, "Första versionen. Tillägg.");
  assert.equal(done.owner, "customer");
  assert.equal(done.request, null);
  // A change of name or email counts too.
  const [, , , nameDone] = run(edit("Första versionen."), start(202), { type: "edit-field", field: "name", value: "Ny" }, succeed(202));
  assert.equal(nameDone.outcome, "sent-earlier-version");
  assert.equal(nameDone.fields.name, "Ny");
});

test("a failed request keeps everything, also edits made while it was in flight", () => {
  const [, , typed, failed] = run(edit("Första versionen."), start(301), edit("Andra versionen."), fail(301));
  assert.equal(failed.outcome, "failed");
  assert.equal(failed.draft, typed.draft);
  assert.equal(failed.request, null);
});

test("only one request at a time, and a stale response changes nothing", () => {
  const [, first, second, stale, done, late] = run(edit("Ett meddelande."), start(401), start(402), succeed(402), succeed(401), succeed(401));
  assert.equal(second, first);
  assert.equal(stale, first);
  assert.equal(done.outcome, "sent");
  // A response arriving again, after a new draft has begun, does nothing.
  assert.equal(late, done);
  const [, , newDraft, lateFailure] = run(edit("Ett meddelande."), SEND, edit("Nästa förfrågan."), fail(1));
  assert.equal(lateFailure, newDraft);
});

test("navigation while a request is in flight changes the draft, not the request", () => {
  const [, started, moved, done] = run(nav("?paket=webbpaket"), (s) => [edit("Om paketet."), start(501)({ ...s, revision: s.revision + 1 })], nav(PLANNER), succeed(501));
  assert.equal(started.request.revision, started.revision);
  assert.equal(moved.selection, null);
  assert.equal(handoffNotice(moved).kind, "pending");
  assert.equal(done.outcome, "sent");
  assert.equal(done.draft, "");
  assert.equal(done.selection, null);
  assert.equal(done.completedRequestId, 501);
  assert.equal(done.pending, moved.pending);
  assert.equal(handoffNotice(done).kind, "pending");
});

test("a blocked attempt keeps the draft and starts nothing", () => {
  const [, blocked] = run(edit("Ett meddelande."), { type: "submit-blocked" });
  assert.equal(blocked.outcome, "not-ready");
  assert.equal(blocked.draft, "Ett meddelande.");
  assert.equal(blocked.request, null);
  const [, inFlight, stillInFlight] = run(edit("Ett meddelande."), start(601), { type: "submit-blocked" });
  assert.equal(stillInFlight, inFlight);
});

test("the draft survives a remount: navigating to the URL it already reflects changes nothing", () => {
  const [, typed, again] = run(nav("?paket=webbpaket"), edit("Text jag vill behålla."), nav("?paket=webbpaket", ""));
  assert.equal(again, typed);
  // Coming back on another link reconciles the selection and keeps the text.
  const [, , other] = run(nav("?paket=webbpaket"), edit("Text jag vill behålla."), nav("?paket=webbpaket-plus", ""));
  assert.equal(other.selection, "webbpaket-plus");
  assert.equal(other.draft, "Text jag vill behålla.");
});

test("fields restored by the browser are read on the first navigation only", () => {
  const [first] = run({ type: "navigate", search: "", packages: WEBSITE_PACKAGES, restoredFields: { name: "Återställd", email: "a@example.com" } });
  assert.deepEqual(first.fields, { name: "Återställd", email: "a@example.com" });
  const [, later] = run(nav(""), { type: "navigate", search: "?paket=webbpaket", packages: WEBSITE_PACKAGES, restoredFields: { name: "x" } });
  assert.deepEqual(later.fields, { name: "", email: "" });
});

// Round 7: stable source identities and completion independent of the current draft.

test("identity retains distinct references that one locale omits", () => {
  const ref = (letter) => `https://planner.birdbrain.it/?step=summary#plan=${letter.repeat(3_799)}`;
  const link = (letter, lang) => new URLSearchParams({ planner: ref(letter), scope: "Two pages", lang }).toString();
  const a = link("x", "en");
  const b = link("y", "en");
  assert.ok(buildContactPrefill(a, WEBSITE_PACKAGES).text.includes(ref("x")));
  assert.ok(buildContactPrefill(b, WEBSITE_PACKAGES).text.includes(ref("y")));
  assert.equal(buildContactPrefill(link("x", "sv"), WEBSITE_PACKAGES).text, buildContactPrefill(link("y", "sv"), WEBSITE_PACKAGES).text);
  assert.equal(importIdentity(a, WEBSITE_PACKAGES), importIdentity(link("x", "sv"), WEBSITE_PACKAGES));
  assert.notEqual(importIdentity(a, WEBSITE_PACKAGES), importIdentity(b, WEBSITE_PACKAGES));
  const [, , offered, added] = run(nav(a), edit("Customer's own draft."), nav(b), { type: "add-pending" });
  assert.equal(handoffNotice(offered).kind, "pending");
  assert.ok(added.draft.includes(ref("y")));
  assert.ok(!added.draft.includes(ref("x")));
});

test("equivalent readings have equal keys, with separate flags for rejected and excessive values", () => {
  const id = (search) => importIdentity(search, WEBSITE_PACKAGES);
  const a = "scope=One+page&scope=Two+pages&estimate=25000";
  const b = "lang=en&estimate=25000&scope=Two+pages&scope=One+page&unrelated=1";
  assert.equal(id(a), id(b));
  const [, , revisited] = run(nav(a), edit("Customer edited this message."), nav(b));
  assert.equal(revisited.pending, null);
  assert.equal(id(a + "&scope=invalid"), id(b + "&scope=other-invalid"));
  assert.notEqual(id(a), id(a + "&scope=invalid"));
  assert.notEqual(id(a + "&scope=invalid"), id(a + "&scope=invalid&scope=3%E2%80%935+pages"));
  assert.notEqual(id(a + "&scope=invalid&scope=3%E2%80%935+pages"), id(a + "&scope=3%E2%80%935+pages&scope=invalid"));
  const audit = `${AUDIT}&score=75&finding=One&finding=Two`;
  assert.equal(id(audit), id(`?finding=Two&score=75&lang=en&site=${enc("https://example.com/")}&source=audit&score=82&finding=One`));
  assert.notEqual(id(audit), id(audit + "&score=invalid"));
});

test("a canonical key over its memory bound is visibly declined without forgetting the draft", () => {
  const reference = `https://planner.birdbrain.it/?step=summary#plan=${"漢".repeat(7_800)}`;
  const link = "planner=" + enc(reference) + "&scope=Two+pages";
  assert.ok(buildContactPrefill(link, WEBSITE_PACKAGES));
  assert.equal(importIdentity(link, WEBSITE_PACKAGES), null);
  const [untracked] = run(nav(link));
  assert.equal(untracked.draft, "");
  assert.equal(handoffNotice(untracked).kind, "untrackable");
  const [, , , later, declined, returned] = run(nav(PLANNER), edit("My own retained draft."), nav(link), { type: "add-pending" }, nav(link + "&lang=en"), nav(PLANNER));
  assert.equal(later.draft, "My own retained draft.");
  assert.equal(handoffNotice(declined).kind, "untrackable");
  assert.equal(returned.pending, null);
  assert.equal(returned.handled.length, 1);
});

test("success preserves a handoff offered during the request, while a later request can send it", () => {
  for (const link of [AUDIT, PLANNER]) {
    const [, , offered, completed, added, next, stale] = run(
      edit("Earlier request."), start(701), nav(link), succeed(701),
      { type: "add-pending" }, start(702), succeed(701),
    );
    assert.equal(completed.draft, "");
    assert.equal(completed.pending, offered.pending);
    assert.equal(added.draft, offered.pending.text);
    assert.equal(added.owner, "customer");
    assert.deepEqual(added.handled, [offered.pending.key]);
    assert.equal(next.request.id, 702);
    assert.equal(stale, next);
  }
  const [, , , oldPending] = run(edit("Earlier request."), nav(AUDIT), start(703), succeed(703));
  assert.equal(oldPending.pending, null);
});
