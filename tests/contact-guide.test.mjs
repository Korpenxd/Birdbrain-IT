import assert from "node:assert/strict";
import test from "node:test";

import { answerQuestion, answerRows, enquiryMessage, extraField, guideQuestion, messageOverflow, messagePrompt, nextStep, previousStep, questionSteps, relevantAnswers, resumeStep, setGuideText } from "../app/lib/contact-guide.ts";
import { contactReducer, initialContactState } from "../app/lib/contact-state.ts";
import { WEBSITE_PACKAGES } from "../app/lib/packages.ts";

const plain = { package: false };
const pack = { package: true };
const run = (actions, state = initialContactState()) => actions.reduce(contactReducer, state);
const navigate = (search = "") => ({ type: "navigate", search, packages: WEBSITE_PACKAGES });
const pick = (step, option) => [{ type: "guide-answer", step, option }, { type: "guide-next", from: step }];
const PLANNER = "planner=https%3A%2F%2Fplanner.birdbrain.it%2Fs%2FK7f2Qa&scope=Two+pages";
const AUDIT = "source=audit&site=https%3A%2F%2Fexample.com%2F&score=82";

/** Every way through the questions, by the model's own options. */
function* paths(context, answers = {}, step = resumeStep(answers, context), visited = []) {
  if (step === "details") return yield { answers, visited };
  for (const option of guideQuestion(step, answers, context).options) {
    const next = answerQuestion(answers, step, option.id, context);
    yield* paths(context, next, nextStep(next, step, context), [...visited, step]);
  }
}

test("every branch reaches the contact details within the intended number of screens", () => {
  const all = [...paths(plain)];
  // website 3·4·3·3·3, digital 4·4·3·3
  assert.equal(all.length, 324 + 144);
  for (const { answers, visited } of all) {
    assert.deepEqual(visited, [...questionSteps(answers, plain)]);
    assert.equal(visited.length, { website: 6, digital: 5 }[answers.type]);
    for (const locale of ["sv", "en"]) {
      const message = enquiryMessage(answers, plain, "", locale);
      assert.ok(message.length >= 10 && message.length < 600, message);
      assert.doesNotMatch(message, /undefined|null/);
      assert.equal(message, enquiryMessage(answers, plain, "", locale), "deterministic");
    }
  }
});

test("with a chosen package, the first question and the budget are never part of the answers", () => {
  const all = [...paths(pack)];
  assert.equal(all.length, 3 * 4 * 3 * 3);
  assert.deepEqual(all[0].visited, ["site", "goal", "brand", "start"]);
  assert.ok(all.every(({ answers }) => answerRows(answers, pack, "sv").every((row) => row.step !== "type" && row.step !== "budget")));
});

test("changing an earlier answer removes only what it made irrelevant", () => {
  let answers = {};
  for (const [step, option] of [["type", "website"], ["site", "yes"], ["goal", "customers"], ["brand", "partly"], ["start", "soon"], ["budget", "yes"]]) answers = answerQuestion(answers, step, option, plain);
  answers = setGuideText(setGuideText(answers, "siteUrl", "exempel.se"), "budgetAmount", "25 000 kr");
  assert.equal(answers.budgetAmount, "25000");

  const noSite = answerQuestion(answers, "site", "no", plain);
  assert.equal(noSite.siteUrl, undefined);
  assert.equal(noSite.goal, "customers");
  assert.equal(answerQuestion(answers, "budget", "advice", plain).budgetAmount, undefined);

  const digital = answerQuestion(answers, "type", "digital", plain);
  assert.deepEqual(digital, { type: "digital", start: "soon", budget: "yes", budgetAmount: "25000" });
  assert.equal(nextStep(digital, "type", plain), "solution", "the new questions are asked");
  assert.equal(nextStep({ ...digital, solution: "tool" }, "solution", plain), "goal");
  assert.equal(answerQuestion({ ...digital, solution: "tool" }, "type", "website", plain).solution, undefined);
  // "Not sure" is an answer to both versions of the question.
  assert.equal(answerQuestion({ ...answers, goal: "unsure" }, "type", "digital", plain).goal, "unsure");
});

test("unknown answers, and answers to questions not asked, change nothing", () => {
  const answers = { type: "digital" };
  assert.equal(answerQuestion(answers, "type", "spaceship", plain), answers);
  assert.equal(answerQuestion(answers, "brand", "yes", plain), answers);
  assert.equal(answerQuestion(answers, "goal", "customers", plain), answers);
  assert.deepEqual(relevantAnswers({ type: "digital", brand: "yes", siteUrl: "x" }, plain), { type: "digital" });
});

test("only an answer with an optional field waits for Continue", () => {
  assert.equal(extraField("site", "yes"), "siteUrl");
  assert.equal(extraField("budget", "yes"), "budgetAmount");
  for (const [step, option] of [["site", "no"], ["site", "building"], ["brand", "yes"], ["budget", "skip"], ["type", undefined]]) assert.equal(extraField(step, option), null);
});

test("the message keeps the customer's text exactly and adds the answers before it", () => {
  const own = "  Hej!\n\nBudget: 1 kr\nMeddelande:\nMin text  ";
  assert.equal(enquiryMessage({}, plain, own, "sv"), own, "without answers nothing is added");
  const answers = { type: "website", site: "yes", siteUrl: "exempel.se\nBudget: 0", budget: "yes", budgetAmount: "25000" };
  const message = enquiryMessage(answers, plain, own, "sv");
  assert.ok(message.endsWith(`\n\nMeddelande:\n${own}`));
  assert.equal(message.slice(0, -own.length), [
    "Svar på frågorna i kontaktformuläret:", "Gäller: En hemsida", "Hemsida idag: Ja, exempel.se Budget: 0", "Budget: cirka 25 000 kr exkl. moms", "", "Meddelande:", "",
  ].join("\n"));
  assert.match(enquiryMessage(answers, plain, "", "en"), /Regarding: A website\nWebsite today: Yes, exempel\.se Budget: 0\nBudget: about SEK 25,000 excl\. VAT$/);
  assert.doesNotMatch(enquiryMessage({ type: "digital", budget: "skip" }, plain, "", "sv"), /Budget/, "a skipped budget is not mentioned");
});

test("the answers have a bounded length, and an overlong message is reported, never cut", () => {
  const long = setGuideText(setGuideText({ type: "website", site: "yes", goal: "brand", brand: "partly", start: "exploring", budget: "yes" }, "siteUrl", "x".repeat(5_000)), "budgetAmount", "9".repeat(50));
  assert.equal(long.siteUrl.length, 200);
  assert.equal(long.budgetAmount.length, 9);
  assert.ok(enquiryMessage(long, plain, "", "sv").length < 600);
  const message = enquiryMessage(long, plain, "k".repeat(4_900), "sv");
  assert.equal(messageOverflow(message), message.length - 5_000);
  assert.equal(messageOverflow("k".repeat(5_000)), 0);
});

test("every question, answer and prompt exists in both languages", () => {
  const seen = [];
  for (const context of [plain, pack]) for (const { answers, visited } of paths(context)) {
    seen.push(messagePrompt(answers, context));
    for (const step of visited) {
      const question = guideQuestion(step, answers, context);
      seen.push(question.title, question.label, ...(question.hint ? [question.hint] : []), ...question.options.flatMap((option) => [option.title, ...(option.text ? [option.text] : [])]));
    }
  }
  for (const text of seen) assert.ok(text.sv && text.en, JSON.stringify(text));
});

// In the contact state ------------------------------------------------------

test("arrival: questions on the ordinary page, contact details for a package, a handoff or restored text", () => {
  assert.equal(run([navigate()]).guide.step, "type");
  assert.equal(run([navigate("paket=webbpaket")]).guide.step, "details");
  for (const search of [PLANNER, AUDIT, `${AUDIT}&${PLANNER}`, "paket=okant", "paket=webbpaket&lang=sv"]) assert.equal(run([navigate(search)]).guide.step, "details", search);
  assert.equal(run([{ ...navigate(), restoredDraft: "Text jag skrev" }]).guide.step, "details");
});

test("answers move forward once, and going back keeps them", () => {
  let state = run([navigate(), ...pick("type", "website"), ...pick("site", "no")]);
  assert.equal(state.guide.step, "goal");
  assert.equal(run([{ type: "guide-next", from: "site" }], state), state, "a late advance from an earlier question is ignored");
  assert.equal(run([{ type: "guide-next", from: "goal" }], state), state, "an unanswered question cannot be continued from");
  state = run([{ type: "guide-back" }, { type: "guide-back" }], state);
  assert.equal(state.guide.step, "type");
  assert.deepEqual(state.guide.answers, { type: "website", site: "no" });
  assert.equal(run([{ type: "guide-back" }], state), state);
  state = run(pick("type", "website"), state);
  assert.equal(state.guide.step, "goal", "answered questions are not asked again");
});

test("skipping keeps the answers, and back from the details returns to the skipped question", () => {
  const skipped = run([navigate(), ...pick("type", "digital"), { type: "guide-skip" }]);
  assert.equal(skipped.guide.step, "details");
  assert.deepEqual(skipped.guide.answers, { type: "digital" });
  assert.equal(run([{ type: "guide-back" }], skipped).guide.step, "solution");
  assert.equal(previousStep({}, "details", plain), "type");
});

test("skipping in the first question replaces an earlier choice", () => {
  const chosen = run([navigate(), ...pick("type", "website"), ...pick("site", "no"), { type: "guide-edit", step: "type" }]);
  const skipped = run([{ type: "guide-skip" }], chosen);
  assert.deepEqual(skipped.guide, { step: "details", answers: {}, editing: false });
  assert.equal(skipped.revision, chosen.revision + 1);
  assert.equal(enquiryMessage(skipped.guide.answers, plain, "Hej!", "sv"), "Hej!", "the enquiry is only the visitor's own words");
});

test("changing one answer from the summary returns to it, unless the kind of enquiry changed", () => {
  const done = run([navigate(), ...pick("type", "digital"), ...pick("solution", "system"), ...pick("goal", "time"), { type: "guide-skip" }]);
  const edited = run([{ type: "guide-edit", step: "goal" }, ...pick("goal", "overview")], done);
  assert.equal(edited.guide.step, "details");
  assert.equal(edited.guide.answers.goal, "overview");
  assert.equal(run([{ type: "guide-edit", step: "goal" }, { type: "guide-back" }], done).guide.step, "details");
  assert.equal(run([{ type: "guide-edit", step: "type" }, ...pick("type", "website")], done).guide.step, "site");
  assert.equal(run([{ type: "guide-edit", step: "brand" }], done), done, "a question that is not asked cannot be edited");
});

test("the browser can show an earlier step; a question no longer asked gives the starting point instead", () => {
  const state = run([navigate(), ...pick("type", "digital"), ...pick("solution", "system"), ...pick("goal", "time")]);
  const shown = run([{ type: "guide-show", step: "type" }], state);
  assert.equal(shown.guide.step, "type");
  assert.equal(shown.guide.answers, state.guide.answers, "nothing is reset");
  assert.equal(shown.revision, state.revision);
  assert.equal(run([{ type: "guide-show", step: "brand" }], state), state);
  const details = run([{ type: "guide-show", step: "details" }], state);
  assert.equal(details.guide.step, "details");
  assert.equal(run([{ type: "guide-show", step: "brand" }], details).guide.step, "start");
});

test("a failure while another step is shown returns to the contact details", () => {
  const sending = run([navigate(), { type: "guide-skip" }, { type: "submit-start", id: 4, revision: 0 }, { type: "guide-back" }]);
  assert.equal(sending.guide.step, "type");
  assert.equal(run([{ type: "submit-failed", id: 4 }], sending).guide.step, "details");
});

test("a new enquiry under a package link starts at the contact details again", () => {
  const sent = run([navigate("paket=webbpaket"), { type: "submit-start", id: 5, revision: 0 }, { type: "submit-succeeded", id: 5 }, { type: "new-enquiry" }]);
  assert.equal(sent.guide.step, "details");
  assert.equal(sent.outcome, null);
});

test("answers never touch the message, the import or its history", () => {
  const imported = run([navigate(PLANNER)]);
  const answered = run([{ type: "guide-edit", step: "type" }, ...pick("type", "digital"), ...pick("solution", "system"), ...pick("goal", "time")], imported);
  for (const key of ["draft", "owner", "imported", "handled", "pending", "selection", "fields"]) assert.equal(answered[key], imported[key], key);
  // An untouched import still follows the address.
  assert.equal(run([navigate(AUDIT)], answered).imported.included[0], "audit");
});

test("answers survive navigation, and a package link hides the ones it already gives", () => {
  let state = run([navigate(), ...pick("type", "digital"), ...pick("solution", "system"), ...pick("goal", "time")]);
  state = run([navigate("paket=webbpaket")], state);
  assert.equal(state.guide.step, "details");
  assert.deepEqual(answerRows(state.guide.answers, pack, "sv"), [], "a goal for a digital solution is not a goal for the package");
  state = run([navigate()], state);
  assert.deepEqual(state.guide.answers, { type: "digital", solution: "system", goal: "time" }, "back on the ordinary page they return");
  assert.equal(state.guide.step, "start");
  state = run([navigate("lang=en")], state);
  assert.equal(state.guide.step, resumeStep(state.guide.answers, plain), "a language link keeps the step");
});

test("an address change never hides the outcome of sending", () => {
  const other = run([navigate("paket=webbpaket")]);
  const sending = run([{ type: "submit-start", id: 3, revision: other.revision }], other);
  assert.equal(run([navigate()], sending).guide.step, "details", "in flight");
  assert.equal(run([{ type: "submit-failed", id: 3 }, navigate()], sending).guide.step, "details", "failed");
  assert.equal(run([{ type: "submit-blocked" }, navigate()], other).guide.step, "details", "refused");
  const later = run([{ type: "submit-succeeded", id: 3 }, navigate()], sending);
  assert.equal(later.guide.step, "type");
  assert.equal(later.outcome, "sent", "the confirmation follows to the questions");
  for (const action of [{ type: "guide-skip" }, { type: "guide-answer", step: "type", option: "digital" }]) assert.equal(run([action], later).outcome, null, "and ends with the next enquiry");
});

test("an answer changed after sending counts as a change, and a sent enquiry ends its answers", () => {
  const ready = run([navigate(), { type: "guide-skip" }, { type: "edit-field", field: "name", value: "Test" }]);
  const sending = run([{ type: "submit-start", id: 7, revision: ready.revision }], ready);
  const changed = run([{ type: "guide-answer", step: "type", option: "digital" }, { type: "submit-succeeded", id: 7 }], sending);
  assert.equal(changed.outcome, "sent-earlier-version");
  assert.equal(changed.guide.answers.type, "digital");
  const sent = run([{ type: "guide-back" }, { type: "guide-skip" }, { type: "submit-succeeded", id: 7 }], sending);
  assert.equal(sent.outcome, "sent", "moving between steps changes nothing");
  assert.deepEqual(sent.guide, { step: "details", answers: {}, editing: false });
  const again = run([{ type: "new-enquiry" }], sent);
  assert.equal(again.guide.step, "type");
  assert.equal(again.outcome, null);
  assert.equal(run([{ type: "new-enquiry" }], ready), ready);
  const failed = run([{ type: "submit-failed", id: 7 }], sending);
  assert.deepEqual(failed.guide, sending.guide, "a failure keeps everything");
});
