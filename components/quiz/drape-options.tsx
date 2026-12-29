"use client";

import { useRef, useState } from "react";
import type { Question } from "@/data/questions";
import { readableOn } from "@/lib/color/convert";
import type { Answer } from "@/lib/color/types";

export function CheckBadge() {
  return (
    <span className="absolute top-3 right-3 hidden size-9 place-items-center rounded-full border-2 border-white bg-berry text-white group-has-checked:grid" aria-hidden="true">
      <svg viewBox="0 0 20 20" className="size-5"><path d="m4 10.5 4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </span>
  );
}

const RADIO_CARD = "group relative cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-berry";

export function DrapeOptions({ question, answer, onAnswer }: { question: Question; answer?: Answer; onAnswer: (a: Answer) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [full, setFull] = useState(0);
  const fabrics = question.fabrics;
  if (!fabrics) return null;
  const shown = fabrics[full] ?? fabrics[0];
  const decided = answer?.option === "a" || answer?.option === "b";

  return (
    <>
      <div className="rounded-card bg-stage p-3 sm:p-5">
        <div role="radiogroup" aria-label={question.title} className="grid grid-cols-2 gap-3 sm:gap-5">
          {fabrics.map((fabric, i) => {
            const id = i === 0 ? "a" : "b";
            return (
              <label key={id} className={`${RADIO_CARD} rounded-[20px] bg-white p-1.5 ring-berry transition-shadow has-checked:ring-3`}>
                <input type="radio" className="sr-only" name={question.id} value={id} checked={answer?.option === id}
                  onChange={() => onAnswer({ option: id, strength: answer?.strength ?? "clear" })} />
                <span className="block h-[25svh] max-h-96 min-h-36 sm:h-[28svh] rounded-[15px] border border-black/10" style={{ backgroundColor: fabric.hex }} />
                <span className="block px-2 pt-2.5 pb-1.5 text-center font-semibold">{fabric.name}<span className="block font-mono text-xs font-normal tracking-wider text-muted">{fabric.hex}</span></span>
                <CheckBadge />
              </label>
            );
          })}
        </div>
      </div>

      <label className={`${RADIO_CARD} mt-3 flex min-h-13 items-center justify-center rounded-full border border-line bg-surface px-5 font-semibold text-berry ring-berry hover:bg-blush-100 has-checked:bg-surface-pink has-checked:ring-3`}>
        <input type="radio" className="sr-only" name={question.id} value="unsure" checked={answer?.option === "unsure"} onChange={() => onAnswer({ option: "unsure" })} />
        They look the same / not sure
      </label>

      <fieldset disabled={!decided} className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 disabled:opacity-60">
        <legend className="float-left contents"><span className="text-muted">How big is the difference?</span></legend>
        <div className="flex gap-2">
          {([["clear", "Clear"], ["slight", "Slight"]] as const).map(([value, label]) => (
            <button key={value} type="button" className="filter-chip" aria-pressed={decided && answer?.strength === value}
              onClick={() => answer && onAnswer({ ...answer, strength: value })}>{label}</button>
          ))}
        </div>
      </fieldset>

      <div className="mt-3 text-center">
        <button type="button" className="btn-quiet" onClick={() => { setFull(0); dialog.current?.showModal(); }}>Fill the screen with this color</button>
      </div>

      <dialog ref={dialog} aria-label="Full-screen color" className="m-0 h-dvh max-h-none w-screen max-w-none" style={{ backgroundColor: shown.hex, color: readableOn(shown.hex) }}>
        <div className="flex h-full flex-col items-center justify-between px-5 pt-10 pb-8 text-center">
          <p className="max-w-xs text-lg font-semibold">Hold the screen right under your chin and look at your face in a mirror.</p>
          <div className="w-full max-w-sm rounded-card bg-white p-4 text-ink">
            <p className="font-semibold">{shown.name} <span className="font-mono text-xs text-muted">{shown.hex}</span></p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" className="btn-secondary" onClick={() => setFull((f) => 1 - f)}>Switch color</button>
              <button type="button" className="btn-secondary" onClick={() => dialog.current?.close()}>Done</button>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}

export function ListOptions({ question, answer, onAnswer }: { question: Question; answer?: Answer; onAnswer: (a: Answer) => void }) {
  return (
    <div role="radiogroup" aria-label={question.title} className="grid gap-3 sm:grid-cols-2">
      {question.options.map((option) => (
        <label key={option.id} className={`${RADIO_CARD} flex min-h-16 items-center gap-4 rounded-[20px] border border-line bg-white py-3 pr-14 pl-4 ring-berry transition-shadow hover:border-blush-300 has-checked:ring-3`}>
          <input type="radio" className="sr-only" name={question.id} value={option.id} checked={answer?.option === option.id} onChange={() => onAnswer({ option: option.id })} />
          {option.chips && (
            <span className={`grid shrink-0 overflow-hidden rounded-xl border border-black/10 ${option.chips.length > 1 ? "grid-cols-2" : ""}`} aria-hidden="true">
              {option.chips.map((c) => <span key={c.name} className={option.chips?.length === 1 ? "size-14" : option.chips?.length === 2 ? "h-14 w-7" : "size-7"} style={{ backgroundColor: c.hex }} />)}
            </span>
          )}
          <span><span className="block leading-snug font-semibold">{option.label}</span>{option.description && <span className="mt-0.5 block text-sm leading-snug text-muted">{option.description}</span>}</span>
          <span className="absolute inset-y-0 right-0 w-14"><CheckBadge /></span>
        </label>
      ))}
    </div>
  );
}
