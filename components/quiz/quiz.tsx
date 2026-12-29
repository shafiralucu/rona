"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { activeQuestions, isComplete } from "@/data/questions";
import type { Answer } from "@/lib/color/types";
import { quizStore, resultStore, useHydrated, type QuizState } from "@/lib/storage";
import { DrapeOptions, ListOptions } from "./drape-options";

const PREP = [
  { title: "Sit near a window", note: "Daytime, out of direct sun. Turn off yellow lamps." },
  { title: "Bare face", note: "No makeup, or as little as possible." },
  { title: "No filter", note: "Use a mirror. Front cameras often smooth your skin." },
  { title: "Plain background and clothes", note: "White, grey or cream, including your hijab." },
  { title: "Take off tinted glasses", note: "Colored contact lenses too, if you can." },
];

const EMPTY: QuizState = { answers: {}, step: "intro" };

export function Quiz() {
  const hydrated = useHydrated();
  const state = quizStore.useValue() ?? EMPTY;
  const router = useRouter();
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef<string | null>(null);

  const questions = activeQuestions(state.answers);
  const complete = isComplete(state.answers);
  const index = questions.findIndex((q) => q.id === state.step);
  const question = questions[index];
  // A saved step can point at a question that is now skipped; fall back to the start.
  const step = question ? "question" : state.step === "review" && complete ? "review" : "intro";

  useEffect(() => {
    if (!hydrated) return;
    if (previousStep.current !== null && previousStep.current !== state.step) {
      window.scrollTo({ top: 0, behavior: "instant" });
      heading.current?.focus({ preventScroll: true });
    }
    previousStep.current = state.step;
  }, [state.step, hydrated]);

  if (!hydrated) return <div className="shell min-h-[80svh] py-16" aria-busy="true"><p className="text-muted">Loading the test...</p></div>;

  const go = (to: string) => quizStore.set({ ...state, step: to });
  const answerWith = (id: string) => (answer: Answer) => quizStore.set({ ...state, answers: { ...state.answers, [id]: answer } });
  const restart = () => quizStore.set(EMPTY);
  const finish = () => {
    resultStore.set({ answers: state.answers, photo: null, scan: null, savedAt: new Date().toISOString() });
    router.push("/result");
  };

  if (step === "intro") {
    const started = Object.keys(state.answers).length > 0;
    const next = questions.find((q) => !state.answers[q.id])?.id ?? "review";
    return (
      <div className="shell grid gap-10 py-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16 lg:py-16">
        <div>
          <h1 ref={heading} tabIndex={-1} className="text-[2.6rem] outline-none sm:text-6xl">Test without a photo</h1>
          <p className="mt-5 max-w-lg text-lg text-muted">
            Yellow light can make cool skin look warm. Go through these five things first.
          </p>
          <p className="mt-4 max-w-lg text-muted">
            The test takes about 3 minutes. If you have plain fabric in similar colors, compare with that too. It is more reliable than a screen.
          </p>
          <p className="mt-4 text-muted">Prefer a photo? <Link href="/analysis" className="prose-link">Use the photo test</Link></p>
        </div>
        <div>
          <ul className="card divide-y divide-line px-5 sm:px-6">
            {PREP.map((item) => (
              <li key={item.title}>
                <label className="flex items-center gap-4 py-4">
                  <input type="checkbox" className="size-6 shrink-0 accent-berry" />
                  <span><span className="block font-semibold">{item.title}</span><span className="block text-sm text-muted">{item.note}</span></span>
                </label>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="button" className="btn-primary" onClick={() => go(next)}>{started ? "Continue the test" : "Start"}</button>
            {started && <button type="button" className="btn-secondary" onClick={restart}>Start over</button>}
          </div>
        </div>
      </div>
    );
  }

  if (step === "review") {
    return (
      <div className="mx-auto w-full max-w-3xl px-5 py-10 sm:px-8 lg:py-16">
        <h1 ref={heading} tabIndex={-1} className="text-[2.4rem] outline-none sm:text-5xl">Check your answers</h1>
        <p className="mt-4 text-lg text-muted">Tap Change to edit an answer.</p>
        <ul className="card mt-8 divide-y divide-line px-5 sm:px-6">
          {questions.map((q) => {
            const answer = state.answers[q.id];
            const option = q.options.find((o) => o.id === answer?.option);
            const chip = q.fabrics?.find((_, i) => answer?.option === ["a", "b"][i]);
            return (
              <li key={q.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug text-muted">{q.title}</p>
                  <p className="mt-0.5 flex items-center gap-2 font-semibold">
                    {chip && <span className="size-5 shrink-0 rounded-md border border-black/10" style={{ backgroundColor: chip.hex }} aria-hidden="true" />}
                    {option?.label}{answer?.strength === "slight" ? " (slight)" : ""}
                  </p>
                </div>
                <button type="button" className="btn-quiet" aria-label={`Change answer: ${q.title}`} onClick={() => go(q.id)}>Change</button>
              </li>
            );
          })}
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" className="btn-primary" onClick={finish}>See my result</button>
          <button type="button" className="btn-secondary" onClick={restart}>Start over</button>
        </div>
      </div>
    );
  }

  if (!question) return null;
  const answer = state.answers[question.id];
  const last = index === questions.length - 1;
  const Options = question.kind === "drape" ? DrapeOptions : ListOptions;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col px-5 pt-5 pb-6 sm:px-8 lg:pt-10">
      <div className="flex items-center justify-between gap-4 text-sm text-muted"><span>{question.section}</span>{complete && !last && <button type="button" className="btn-quiet ml-auto" onClick={() => go("review")}>Back to summary</button>}<span>{index + 1} of {questions.length}</span></div>
      <div role="progressbar" aria-label="Test progress" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={index + 1} className="mt-2 h-2 overflow-hidden rounded-full bg-blush-100">
        <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
      </div>
      <div key={question.id} className="animate-rise">
        <h1 ref={heading} tabIndex={-1} className="mt-6 text-[1.9rem] outline-none sm:text-[2.6rem]">{question.title}</h1>
        <p className="mt-3 mb-5 text-muted">{question.help}</p>
        {question.weak && <p className="mb-5"><span className="chip">Counts very little</span></p>}
        <Options question={question} answer={answer} onAnswer={answerWith(question.id)} />
      </div>
      <div className="sticky bottom-0 -mx-5 mt-6 flex items-center gap-3 border-t border-line bg-bg px-5 py-3 sm:mx-0 sm:px-0">
        <button type="button" className="btn-secondary" onClick={() => go(questions[index - 1]?.id ?? "intro")}>Back</button>
        <button type="button" className="btn-primary ml-auto" disabled={!answer} onClick={() => go(complete && last ? "review" : questions[index + 1]?.id ?? "review")}>
          {last ? "Finish" : "Next"}
        </button>
      </div>
      {question.kind === "drape" && (
        <p className="text-sm text-muted">You can also try colors on your own photo in the <Link href="/analysis/photo" className="prose-link">photo studio</Link>. Your answers stay saved.</p>
      )}
    </div>
  );
}
