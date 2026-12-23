"use client";

import { type Dispatch, type KeyboardEvent, type MouseEvent, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AppWindow, ArrowLeft, ArrowRight, Check, Clock, Compass, LayoutDashboard, Sparkles, Users, Workflow } from "lucide-react";
import { BUDGET_DIGITS, SITE_URL_LIMIT, answerRows, extraField, guideQuestion, previousStep, questionSteps, type GuideStep, type GuideTextField, type QuestionId } from "../lib/contact-guide";
import { guideContext, type ContactAction, type ContactState } from "../lib/contact-state";
import type { WebsitePackageId } from "../lib/packages";

type GuideProps = {
  contact: ContactState<WebsitePackageId>;
  dispatch: Dispatch<ContactAction<WebsitePackageId>>;
  sv: boolean;
};

/** Long enough to see which answer was chosen. */
const ADVANCE_DELAY = 170;

/** Icons only where they help tell the answers apart: the kind of help and the goal. */
const ICONS: Partial<Record<QuestionId, Record<string, typeof Check>>> = {
  type: { website: AppWindow, digital: Workflow },
  goal: { customers: Users, brand: Sparkles, simplify: Clock, time: Clock, overview: LayoutDashboard, service: Sparkles, unsure: Compass },
};

/**
 * Moves focus to the heading of a step the visitor went to, so a keyboard or
 * screen reader continues from there. Never on arrival: only after `moved` was set.
 */
export function useStepFocus(step: string) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const movedRef = useRef(false);
  useEffect(() => {
    if (!movedRef.current) return;
    movedRef.current = false;
    const heading = headingRef.current;
    if (!heading) return;
    heading.focus({ preventScroll: true });
    // Beside the introduction the form is already in place. Below it, as on a phone, the
    // introduction has done its job after the first answer, so the questions move up once and stay.
    const form = heading.closest("form");
    const top = form?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > window.innerHeight * 0.3) form?.scrollIntoView({ block: "start" });
  }, [step]);
  return { headingRef, movedRef };
}

/** `trail` names the steps in the entries right before this one, so the way back is known at once. */
type StepEntry = { step: GuideStep; trail: readonly GuideStep[] };
const ENTRY = "birdbrainGuide";

function currentEntry(): StepEntry | null {
  const entry = (window.history.state as Record<string, unknown> | null)?.[ENTRY] as StepEntry | undefined;
  return entry && typeof entry.step === "string" && Array.isArray(entry.trail) ? entry : null;
}

function writeEntry(how: "pushState" | "replaceState", entry: StepEntry) {
  // No address: it stays the same, and the router keeps its own part of the state.
  window.history[how]({ [ENTRY]: entry }, "");
}

/** WebKit drops a move made while the router still handles the previous one, so a move after another waits. */
const SETTLE = 120;

/**
 * Gives every step its own place in the browser's history, so Back on a phone
 * or in the browser goes to the previous question instead of leaving the page.
 * The contact state decides which step is shown; this only follows it, and the
 * right step is on screen before any entry is tidied up. An entry holds the
 * names of steps, never an answer.
 *
 * Entries that no longer apply are passed in one move, never one by one: a
 * visitor pressing Back meanwhile must not have the press lost or leave the page.
 */
export function useStepHistory({ step, search, resolve, onShow }: {
  step: GuideStep;
  /** The address the form reflects, or null before the first one. */
  search: string | null;
  /** The step to show for an entry: itself, or another when that question is no longer asked. */
  resolve: (step: GuideStep) => GuideStep;
  onShow: (step: GuideStep) => void;
}) {
  // What is on screen, and for which address.
  const shownRef = useRef<{ step: GuideStep; search: string } | null>(null);
  const poppedRef = useRef(false);
  // A move of our own: about to be made (the visitor may still act first), or made and on its way.
  const moveRef = useRef<"none" | "waiting" | "sent">("none");
  const timerRef = useRef<number | undefined>(undefined);

  /** Goes back. If the browser drops the move, the current entry is renamed to the step on screen instead. */
  const moveBack = useCallback((entries: number, wait: number) => {
    window.clearTimeout(timerRef.current);
    const move = () => {
      moveRef.current = "sent";
      window.history.go(-entries);
      timerRef.current = window.setTimeout(() => {
        moveRef.current = "none";
        const shown = shownRef.current;
        const entry = currentEntry();
        if (shown && entry?.step !== shown.step) writeEntry("replaceState", { step: shown.step, trail: entry?.trail ?? [] });
      }, 600);
    };
    if (!wait) return move();
    moveRef.current = "waiting";
    timerRef.current = window.setTimeout(move, wait);
  }, []);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  // Together with the change on screen: a press on Back in between would otherwise leave the page.
  useLayoutEffect(() => {
    if (search === null) return;
    const shown = shownRef.current;
    shownRef.current = { step, search };
    const entry = currentEntry();
    if (!shown || shown.search !== search || poppedRef.current) {
      // Arrived here, or the browser moved here: name the entry, add none.
      poppedRef.current = false;
      if (moveRef.current === "none" && entry?.step !== step) writeEntry("replaceState", { step, trail: entry?.trail ?? [] });
      return;
    }
    if (shown.step === step || moveRef.current === "sent") return;
    const trail = entry?.trail ?? [];
    if (moveRef.current === "waiting") {
      // The visitor went on before the move was made: go to that step instead, or stay and continue from here.
      const at = trail.lastIndexOf(step);
      if (at >= 0) return moveBack(trail.length - at, SETTLE);
      window.clearTimeout(timerRef.current);
      moveRef.current = "none";
    }
    if (trail.at(-1) === step) return moveBack(1, 0);
    if (entry?.step !== shown.step) writeEntry("replaceState", { step: shown.step, trail });
    writeEntry("pushState", { step, trail: [...trail, shown.step] });
  }, [step, search, moveBack]);

  // Before paint, so it always answers for the state on screen.
  useLayoutEffect(() => {
    /** How many entries back the step on screen is, or else the nearest one that still applies. */
    function distance({ trail }: StepEntry, target: GuideStep) {
      const at = trail.lastIndexOf(target);
      if (at >= 0) return trail.length - at;
      for (let index = trail.length - 1; index > 0; index -= 1) if (resolve(trail[index]) === trail[index]) return trail.length - index;
      return trail.length;
    }
    function onPopState() {
      const shown = shownRef.current;
      const own = moveRef.current === "sent";
      moveRef.current = "none";
      window.clearTimeout(timerRef.current);
      // Another address is applied by the form itself.
      if (!shown || new URLSearchParams(window.location.search).toString() !== shown.search) return;
      const entry = currentEntry();
      if (!entry) return;
      const target = resolve(entry.step);
      if (own) {
        if (entry.step === shown.step) return;
        // The visitor was quicker than the browser, or the entry is a question no longer asked: go on to the step on screen.
        const passed = target !== entry.step || entry.trail.includes(shown.step);
        if (passed && entry.trail.length) moveBack(distance(entry, shown.step), SETTLE);
        else writeEntry("pushState", { step: shown.step, trail: [...entry.trail, entry.step] });
        return;
      }
      if (target !== shown.step) {
        poppedRef.current = true;
        onShow(target);
      }
      // As after sending: pass the questions that are gone, so they do not cost further presses.
      if (target !== entry.step && entry.trail.length) moveBack(distance(entry, target), SETTLE);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  });
}

const skipText = (sv: boolean) => (sv ? "Hoppa till kontaktuppgifter" : "Skip to contact details");

/** Progress and, after the first question, the way straight to the contact details. The first question has it among its choices. */
export function GuideTop({ contact, sv, onSkip }: { contact: GuideProps["contact"]; sv: boolean; onSkip: (() => void) | null }) {
  const { step, answers } = contact.guide;
  const steps = questionSteps(answers, guideContext(contact));
  const index = step === "details" ? steps.length : steps.indexOf(step);
  // How many questions there are depends on the first answer, so the total is shown once it is known.
  const known = steps.length > 1;
  const share = step === "details" ? 1 : known ? (index + 1) / (steps.length + 1) : 0.12;
  const text = step === "details"
    ? (sv ? "Sista steget" : "Last step")
    : known
      ? (sv ? `Fråga ${index + 1} av ${steps.length}` : `Question ${index + 1} of ${steps.length}`)
      : (sv ? "Fråga 1" : "Question 1");
  return (
    <div className="guide-top">
      <p className="guide-count">{text}</p>
      {onSkip && step !== "type" && (
        <button type="button" className="guide-link guide-skip" onClick={onSkip}>
          {skipText(sv)}
        </button>
      )}
      <span className="guide-progress" aria-hidden="true"><span style={{ scale: `${share} 1` }} /></span>
    </div>
  );
}

export function GuideQuestionStep({ contact, dispatch, sv, ready, headingRef, movedRef }: GuideProps & {
  ready: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
  movedRef: RefObject<boolean>;
}) {
  const { step, answers } = contact.guide;
  const context = guideContext(contact);
  const locale = sv ? "sv" : "en";
  const [advancing, setAdvancing] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const extraRef = useRef<HTMLDivElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  if (step === "details") return null;

  const question = guideQuestion(step, answers, context);
  const selected = answers[step];
  const field = extraField(step, selected);
  const hasBack = contact.guide.editing || previousStep(answers, step, context) !== null;

  function next(from: QuestionId) {
    movedRef.current = true;
    dispatch({ type: "guide-next", from });
  }

  // Runs on activation (click, tap, Enter or Space), never on focus alone.
  function choose(event: MouseEvent<HTMLButtonElement>, from: QuestionId, option: string) {
    // The second click of a double click would otherwise answer the next question.
    if (advancing || event.detail > 1) return;
    dispatch({ type: "guide-answer", step: from, option });
    if (extraField(from, option)) {
      window.requestAnimationFrame(() => extraRef.current?.scrollIntoView({ block: "nearest" }));
      return;
    }
    setAdvancing(true);
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ADVANCE_DELAY;
    timer.current = window.setTimeout(() => {
      setAdvancing(false);
      next(from);
    }, delay);
  }

  function skip() {
    if (advancing) return;
    movedRef.current = true;
    dispatch({ type: "guide-skip" });
  }

  // Enter in an optional field continues. It must never submit the form from a question.
  function continueOnEnter(event: KeyboardEvent<HTMLInputElement>, from: QuestionId) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    if (!event.nativeEvent.isComposing) next(from);
  }

  const setText = (name: GuideTextField, value: string) => dispatch({ type: "guide-text", field: name, value });

  return (
    <div className="guide-step" key={step} data-guide-step={step}>
      <div className="guide-heading">
        <h2 id="guide-question" ref={headingRef} tabIndex={-1}>{question.title[locale]}</h2>
        {question.hint && <p>{question.hint[locale]}</p>}
      </div>
      <div className="guide-options" role="group" aria-labelledby="guide-question">
        {question.options.map((option) => {
          const Icon = ICONS[step]?.[option.id];
          return (
            <button
              key={option.id}
              type="button"
              className="guide-option"
              data-option={option.id}
              aria-pressed={selected === option.id}
              disabled={!ready}
              onClick={(event) => choose(event, step, option.id)}
            >
              {Icon && <Icon className="guide-option-icon" aria-hidden="true" />}
              <span className="guide-option-text">
                <strong>{option.title[locale]}</strong>
                {option.text && <span>{option.text[locale]}</span>}
              </span>
              <Check className="guide-option-check" aria-hidden="true" />
            </button>
          );
        })}
        {step === "type" && (
          <button type="button" className="guide-option guide-skip" disabled={!ready} onClick={skip}>
            <ArrowRight className="guide-option-icon" aria-hidden="true" />
            <span className="guide-option-text"><strong>{skipText(sv)}</strong></span>
          </button>
        )}
      </div>
      {field && (
        <div className="guide-extra" ref={extraRef}>
          {field === "siteUrl" ? (
            <label>
              {sv ? "Adress till hemsidan (valfritt)" : "Website address (optional)"}
              <input
                type="text"
                inputMode="url"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={SITE_URL_LIMIT}
                placeholder={sv ? "dittforetag.se" : "yourbusiness.com"}
                value={answers.siteUrl ?? ""}
                onChange={(event) => setText("siteUrl", event.currentTarget.value)}
                onKeyDown={(event) => continueOnEnter(event, step)}
              />
            </label>
          ) : (
            <label>
              {sv ? "Ungefär hur mycket, i kronor exkl. moms? (valfritt)" : "Roughly how much, in SEK excl. VAT? (optional)"}
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={BUDGET_DIGITS + 4}
                placeholder={sv ? "Till exempel 20 000" : "For example 20,000"}
                value={(answers.budgetAmount ?? "").replace(/\B(?=(\d{3})+$)/g, sv ? " " : ",")}
                onChange={(event) => setText("budgetAmount", event.currentTarget.value)}
                onKeyDown={(event) => continueOnEnter(event, step)}
              />
            </label>
          )}
        </div>
      )}
      <div className="guide-nav">
        {hasBack && <GuideBack sv={sv} onBack={() => { movedRef.current = true; dispatch({ type: "guide-back" }); }} />}
        {selected && !advancing && (
          <button type="button" className="button button-primary guide-continue" onClick={() => next(step)}>
            {sv ? "Fortsätt" : "Continue"}
          </button>
        )}
      </div>
    </div>
  );
}

export function GuideBack({ sv, onBack }: { sv: boolean; onBack: () => void }) {
  return (
    <button type="button" className="guide-link guide-back" onClick={onBack}>
      <ArrowLeft aria-hidden="true" /> {sv ? "Tillbaka" : "Back"}
    </button>
  );
}

/** The answers before sending, each with a way to change it. */
export function GuideSummary({ contact, sv, onEdit }: { contact: GuideProps["contact"]; sv: boolean; onEdit: (step: QuestionId) => void }) {
  const rows = answerRows(contact.guide.answers, guideContext(contact), sv ? "sv" : "en");
  if (!rows.length) return null;
  return (
    <div className="guide-summary">
      <h3>{sv ? "Dina svar" : "Your answers"}</h3>
      <dl>
        {rows.map((row) => (
          <div key={row.step}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
            <dd className="guide-summary-action">
              <button type="button" className="guide-link" onClick={() => onEdit(row.step)} aria-label={`${sv ? "Ändra" : "Change"}: ${row.label}`}>
                {sv ? "Ändra" : "Change"}
              </button>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
