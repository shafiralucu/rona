"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { toast } from "@/components/toaster";
import { bestColors, SEASON_LIST, SEASONS } from "@/data/seasons";
import type { Swatch } from "@/data/season-types";
import { rgbToHex, rgbToLab } from "@/lib/color/convert";
import { applyGains, photoSignal, SAMPLE_POINTS, whiteBalanceGains, type SamplePoint, type Samples } from "@/lib/color/photo-signal";
import type { SeasonId } from "@/lib/color/types";
import { balancedCopy, clampView, decodePhoto, heldPhoto, holdPhoto, placement, samplePhoto, type PhotoPoint, type View } from "@/lib/photo";
import { resolveResult } from "@/lib/result";
import { resultStore, useHydrated } from "@/lib/storage";
import { FRAME, PhotoFrame, type Marker } from "./photo-frame";

type Mode = "position" | "drape" | "points";
type Group = "best" | "careful" | "primary" | "runnerUp";
type Placed = Partial<Record<SamplePoint, PhotoPoint>>;

const MODES: Array<[Mode, string]> = [["position", "Position"], ["drape", "Try colors"], ["points", "Samples"]];
const POINT_LABEL: Record<SamplePoint, string> = { forehead: "Forehead", cheek: "Cheek", jaw: "Jaw", hair: "Natural hair", iris: "Iris", paper: "White paper" };
const START: View = { x: 0, y: 0, zoom: 1 };
const ERRORS: Record<string, string> = {
  "not-image": "This file is not an image. Choose a JPG, PNG or WebP photo.",
  "too-large": "This photo is over 30 MB. Choose a smaller version.",
};

export function PhotoStudio() {
  const hydrated = useHydrated();
  const saved = resultStore.useValue();
  const result = useMemo(() => resolveResult(saved), [saved]);

  // Memory only. Starts with the test photo from this visit, if there is one.
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(heldPhoto);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("position");
  const [view, setView] = useState<View>(START);
  const [neckline, setNeckline] = useState(0.7);
  const [chosen, setChosen] = useState<{ primary?: SeasonId; runnerUp?: SeasonId }>({});
  const [group, setGroup] = useState<Group>("best");
  const [compare, setCompare] = useState(false);
  const [slot, setSlot] = useState<0 | 1>(0);
  const [picked, setPicked] = useState<[Swatch | null, Swatch | null]>([null, null]);
  const [points, setPoints] = useState<Placed>({});
  const [activePoint, setActivePoint] = useState<SamplePoint>("cheek");
  const [corrected, setCorrected] = useState(false);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  const primary = SEASONS[chosen.primary ?? result?.primary ?? "soft-autumn"];
  const runnerUp = SEASONS[chosen.runnerUp ?? (chosen.primary ? primary.neighbors[0] : result?.runnerUp) ?? primary.neighbors[0]];
  const groups: Record<Group, { label: string; swatches: Swatch[] }> = {
    best: { label: "Best colors", swatches: primary.palette.main },
    careful: { label: "Careful colors", swatches: primary.careful },
    primary: { label: `${primary.name} palette`, swatches: bestColors(primary) },
    runnerUp: { label: `${runnerUp.name} palette`, swatches: bestColors(runnerUp) },
  };
  const drapeA = picked[0] ?? primary.palette.main[0] ?? null;
  const drapeB = picked[1] ?? runnerUp.palette.main[0] ?? null;

  const samples = useMemo<Samples>(() => {
    if (!photo) return {};
    return Object.fromEntries(Object.entries(points).flatMap(([id, point]) => {
      const rgb = samplePhoto(photo, point);
      return rgb ? [[id, rgb]] : [];
    }));
  }, [photo, points]);
  const gains = useMemo(() => (samples.paper ? whiteBalanceGains(samples.paper) : null), [samples.paper]);
  const shownPhoto = useMemo(() => (photo && corrected && gains ? balancedCopy(photo, gains) : photo), [photo, corrected, gains]);
  const signal = photoSignal(samples, gains);
  const hasSignal = signal.temperature !== null || signal.contrast !== null;

  const removePhoto = () => {
    holdPhoto(null); setPhoto(null); setPoints({}); setCorrected(false); setView(START); setMode("position");
  };
  const open = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const next = await decodePhoto(file);
      removePhoto();
      holdPhoto(next);
      setPhoto(next);
    } catch (e) {
      setError(ERRORS[e instanceof Error ? e.message : ""] ?? "Your browser cannot open this photo. Save it as a JPG and try again.");
    }
  };

  const setPoint = (id: SamplePoint, point: PhotoPoint) =>
    setPoints((all) => ({ ...all, [id]: { u: Math.min(1, Math.max(0, point.u)), v: Math.min(1, Math.max(0, point.v)) } }));
  const toPhotoPoint = (fx: number, fy: number): PhotoPoint => {
    const p = placement(photo ?? FRAME, FRAME, view);
    return { u: (fx * FRAME.width - p.left) / p.w, v: (fy * FRAME.height - p.top) / p.h };
  };
  const pan = (dx: number, dy: number) => photo && setView((v) => clampView(photo, FRAME, { ...v, x: v.x + dx, y: v.y + dy }));

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    if (mode === "points") setPoint(activePoint, toPhotoPoint((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height));
    if (mode === "position") { drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    pan((e.clientX - drag.current.x) / box.width, (e.clientY - drag.current.y) / box.height);
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!move || mode === "drape") return;
    e.preventDefault();
    const [dx = 0, dy = 0] = move;
    if (mode === "position") return pan(dx * 0.02, dy * 0.02);
    const at = points[activePoint] ?? toPhotoPoint(0.5, 0.45);
    setPoint(activePoint, { u: at.u + dx * 0.01, v: at.v + dy * 0.01 });
  };
  const addSignal = () => {
    if (!saved) return;
    resultStore.set({ ...saved, photo: signal });
    toast("Photo samples added to your result");
  };

  if (!hydrated) return <div className="shell min-h-[80svh] py-10" aria-busy="true"><p className="text-muted">Loading the studio...</p></div>;

  const markers: Marker[] = mode === "points"
    ? SAMPLE_POINTS.flatMap((id) => { const p = points[id]; return p ? [{ id, label: POINT_LABEL[id], active: id === activePoint, ...p }] : []; })
    : [];
  const inputs = (
    <>
      <input ref={fileInput} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label="Photo file" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ""; }} />
      <input ref={cameraInput} type="file" accept="image/*" capture="user" className="sr-only" tabIndex={-1} aria-label="Camera file" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ""; }} />
    </>
  );

  return (
    <div className="shell py-8 lg:py-12">
      <div className="max-w-3xl">
        <h1 className="text-[2.4rem] sm:text-6xl">Photo studio</h1>
        <p className="mt-4 text-lg text-muted">Try colors on your own photo. It is processed in this browser and never uploaded or saved. This step is optional.</p>
      </div>
      {inputs}
      {error && <p role="alert" className="mt-6 max-w-2xl rounded-2xl bg-error-bg px-4 py-3 font-semibold text-error">{error}</p>}

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12">
        {/* While picking colors on a phone the face has to stay visible, so the stage shrinks and sticks. */}
        <div className={`rounded-[28px] bg-stage p-3 sm:p-6 lg:sticky lg:top-22 lg:self-start ${photo && mode === "drape" ? "max-lg:z-10 max-lg:shadow-card max-lg:[@media(min-height:640px)]:sticky max-lg:[@media(min-height:640px)]:top-17" : ""}`}>
          {!photo || !shownPhoto ? (
            <div className="arch mx-auto flex max-w-md flex-col items-center justify-center gap-3 border-2 border-dashed border-black/25 bg-white px-8 text-center">
              <svg viewBox="0 0 80 90" className="mt-8 w-20" fill="none" stroke="#7A5A66" strokeWidth="2" aria-hidden="true"><ellipse cx="40" cy="32" rx="19" ry="24" /><path d="M4 88c3-20 20-24 28-27 3 7 13 7 16 0 8 3 25 7 28 27" /></svg>
              <p className="font-display text-2xl leading-tight">Show your face and shoulders</p>
              <p className="text-sm text-muted">Daylight, no filter, plain background. Hold a sheet of white paper if you have one.</p>
              <button type="button" className="btn-primary mt-2" onClick={() => fileInput.current?.click()}>Choose photo</button>
              <button type="button" className="btn-quiet" onClick={() => cameraInput.current?.click()}>Take photo</button>
            </div>
          ) : (
            <>
              {mode === "drape" && compare ? (
                <div className="mx-auto grid max-w-md grid-cols-2 gap-2 sm:gap-4 lg:max-w-none">
                  {[drapeA, drapeB].map((d, i) => d && (
                    <div key={i}>
                      <PhotoFrame id={`ab-${i}`} source={shownPhoto} view={view} drape={d} neckline={neckline} label={`Your photo with ${d.name}`} />
                      <p className="mt-2 rounded-xl bg-white px-2 py-1.5 text-center text-sm leading-tight font-semibold">{i === 0 ? "A" : "B"}: {d.name} <span className="block font-mono text-xs font-normal text-muted">{d.hex}</span></p>
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  <div role="application" tabIndex={mode === "drape" ? -1 : 0} data-testid="stage"
                    aria-label={mode === "points" ? `Move the ${POINT_LABEL[activePoint]} point with the arrow keys` : "Move the photo with the arrow keys"}
                    className={`mx-auto max-w-md rounded-t-[50%] select-none ${mode === "position" ? "cursor-move touch-none" : mode === "points" ? "cursor-crosshair" : "max-lg:max-w-60"}`}
                    onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onKeyDown={onKeyDown}>
                    <PhotoFrame id="main" source={shownPhoto} view={view} drape={mode === "drape" ? drapeA : null} neckline={neckline} markers={markers}
                      label={mode === "drape" && drapeA ? `Your photo with ${drapeA.name}` : "Your photo in the frame"} />
                  </div>
                  {mode === "drape" && drapeA && <p className="mx-auto mt-3 w-fit rounded-xl bg-white px-4 py-1.5 text-center font-semibold">{drapeA.name} <span className="font-mono text-xs font-normal text-muted">{drapeA.hex}</span></p>}
                </>
              )}
              <div className={`mt-4 flex flex-wrap justify-center gap-2 ${mode === "drape" ? "max-lg:hidden" : ""}`}>
                <button type="button" className="min-h-11 rounded-full border border-black/15 bg-white px-5 font-semibold" onClick={() => fileInput.current?.click()}>Change photo</button>
                <button type="button" className="min-h-11 rounded-full border border-black/15 bg-white px-5 font-semibold text-error" onClick={() => { removePhoto(); toast("Photo deleted"); }}>Delete photo</button>
              </div>
            </>
          )}
        </div>

        <div className="min-w-0">
          {!photo ? (
            <div className="grid gap-5">
              <h2 className="text-3xl">What you can do here</h2>
              <ul className="grid gap-4">
                {[["Try colors under your chin", "Use your main palette, your careful colors or the runner-up palette."], ["Compare A and B", "See two colors side by side on the same photo."], ["Sample your colors", "Mark your skin, hair and iris. Samples count very little because cameras change colors."]].map(([t, b]) => (
                  <li key={t} className="border-l-2 border-blush-300 pl-4"><p className="font-semibold">{t}</p><p className="text-muted">{b}</p></li>
                ))}
              </ul>
              {result
                ? <p>Your palettes are loaded: <strong>{primary.name}</strong> and <strong>{runnerUp.name}</strong>.</p>
                : <p>You can try any season here, or <Link className="prose-link" href="/analysis">take the test first</Link>.</p>}
            </div>
          ) : (
            <>
              <div role="group" aria-label="Studio mode" className="grid grid-cols-3 gap-2">
                {MODES.map(([id, label]) => <button key={id} type="button" className="filter-chip px-2" aria-pressed={mode === id} onClick={() => setMode(id)}>{label}</button>)}
              </div>

              {mode === "position" && (
                <div className="mt-6 grid gap-6">
                  <p className="text-muted">Drag the photo until your face is centered and your chin is about two thirds of the way down.</p>
                  <Slider label="Zoom" min={1} max={4} step={0.05} value={view.zoom} text={`${view.zoom.toFixed(1)}x`} onChange={(zoom) => setView((v) => clampView(photo, FRAME, { ...v, zoom }))} />
                  <div className="flex flex-wrap gap-3">
                    <button type="button" className="btn-primary" onClick={() => setMode("drape")}>Try colors</button>
                    <button type="button" className="btn-secondary" onClick={() => setView(START)}>Reset position</button>
                  </div>
                </div>
              )}

              {mode === "drape" && (
                <div className="mt-6 grid gap-6">
                  <div className="grid grid-cols-2 gap-3">
                    <SeasonSelect label="Main palette" value={primary.id} onChange={(id) => { setChosen({ primary: id }); setPicked([null, null]); }} />
                    <SeasonSelect label="Compare with" value={runnerUp.id} onChange={(id) => { setChosen((c) => ({ primary: c.primary ?? primary.id, runnerUp: id })); setPicked((p) => [p[0], null]); }} />
                  </div>
                  <Slider label="Fabric height" min={0.45} max={0.92} step={0.01} value={neckline} text={neckline < 0.6 ? "near the face" : neckline > 0.78 ? "low" : "under the chin"} onChange={setNeckline} />
                  <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" className="size-6 accent-berry" checked={compare} onChange={(e) => { setCompare(e.target.checked); setSlot(0); }} /> Compare A and B</label>
                  {compare && (
                    <div role="group" aria-label="Color to change" className="flex gap-2">
                      {([0, 1] as const).map((i) => <button key={i} type="button" className="filter-chip flex-1" aria-pressed={slot === i} onClick={() => setSlot(i)}>Change {i === 0 ? "A" : "B"}</button>)}
                    </div>
                  )}
                  <div role="group" aria-label="Color group" className="flex flex-wrap gap-2">
                    {(Object.keys(groups) as Group[]).map((id) => <button key={id} type="button" className="filter-chip" aria-pressed={group === id} onClick={() => setGroup(id)}>{groups[id].label}</button>)}
                  </div>
                  <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4" data-testid="drape-colors">
                    {groups[group].swatches.map((s) => {
                      const on = (compare && slot === 1 ? drapeB : drapeA)?.hex === s.hex;
                      return (
                        <li key={s.hex}>
                          <button type="button" aria-pressed={on} onClick={() => setPicked((p) => (compare && slot === 1 ? [p[0], s] : [s, p[1]]))}
                            className={`flex h-full w-full flex-col rounded-2xl border border-black/10 bg-white p-1.5 text-left ${on ? "ring-3 ring-berry" : ""}`}>
                            <span className="block h-12 w-full rounded-xl border border-black/10" style={{ backgroundColor: s.hex }} />
                            <span className="mt-1.5 text-xs leading-tight font-semibold">{s.name}</span><span className="mt-auto font-mono text-[0.7rem] text-muted">{s.hex}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {mode === "points" && (
                <div className="mt-6 grid gap-6">
                  <p className="text-muted">Choose a point, then tap that spot on the photo. Avoid shine, shadow and blush. Skip hair if it is covered or dyed.</p>
                  <div role="group" aria-label="Sample points" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {SAMPLE_POINTS.map((id) => {
                      const rgb = samples[id];
                      const shown = rgb && id !== "paper" && gains ? applyGains(rgb, gains) : rgb;
                      return (
                        <button key={id} type="button" aria-pressed={activePoint === id} onClick={() => setActivePoint(id)}
                          className={`flex min-h-14 items-center gap-3 rounded-2xl border border-black/10 bg-white p-2 text-left ${activePoint === id ? "ring-3 ring-berry" : ""}`}>
                          <span className={`size-10 shrink-0 rounded-xl ${shown ? "border border-black/10" : "border-2 border-dashed border-black/25"}`} style={shown && { backgroundColor: rgbToHex(shown) }} />
                          <span className="min-w-0 text-sm leading-tight font-semibold">{POINT_LABEL[id]}<span className="block font-mono text-[0.7rem] font-normal text-muted">{shown ? rgbToHex(shown) : "not set"}</span></span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="rounded-card border border-line bg-white p-5">
                    <h2 className="text-xl">White paper correction</h2>
                    <p className="mt-1.5 text-muted">White paper shows the color of the light. If the paper looks yellow, the whole photo is too yellow, and this shifts it back to neutral.</p>
                    {samples.paper && !gains && <p role="alert" className="mt-3 font-semibold text-warning">This spot is too dark, too bright or too tinted to be white paper. Try another spot.</p>}
                    <label className="mt-3 flex min-h-11 items-center gap-3 font-semibold aria-disabled:text-muted" aria-disabled={!gains}><input type="checkbox" className="size-6 accent-berry" disabled={!gains} checked={corrected && gains !== null} onChange={(e) => setCorrected(e.target.checked)} /> Show the corrected photo</label>
                  </div>
                  {Object.keys(samples).length > 0 && (
                    <table className="w-full text-left text-sm">
                      <caption className="pb-2 text-left font-semibold">CIELAB values</caption>
                      <thead className="text-muted"><tr><th className="py-1 font-medium">Point</th><th className="font-medium">L* light</th><th className="font-medium">a* red</th><th className="font-medium">b* yellow</th></tr></thead>
                      <tbody className="font-mono text-xs">
                        {SAMPLE_POINTS.filter((id) => id !== "paper" && samples[id]).map((id) => {
                          const lab = rgbToLab(gains ? applyGains(samples[id]!, gains) : samples[id]!);
                          return <tr key={id} className="border-t border-line"><th className="py-2 font-sans text-sm font-semibold">{POINT_LABEL[id]}</th><td>{lab.L.toFixed(0)}</td><td>{lab.a.toFixed(0)}</td><td>{lab.b.toFixed(0)}</td></tr>;
                        })}
                      </tbody>
                    </table>
                  )}
                  <div>
                    <p className="text-muted">{saved?.scan ? "Your result already comes from your photo, so these samples are for comparison only." : "Samples can only shift your result slightly. Mark at least two skin points to include temperature. We save two numbers and nothing from the photo itself."}</p>
                    {result ? (
                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        {!saved?.scan && <button type="button" className="btn-primary" disabled={!hasSignal} onClick={addSignal}>Add to my result</button>}
                        <Link href="/result" className="btn-secondary">See my result</Link>
                      </div>
                    ) : <Link href="/analysis" className="btn-secondary mt-4">Take the test first</Link>}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Slider({ label, text, onChange, ...input }: { label: string; text: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="flex justify-between gap-3"><span className="font-semibold">{label}</span><span className="text-muted">{text}</span></span>
      <input type="range" {...input} aria-valuetext={text} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 h-11 w-full cursor-pointer accent-primary" />
    </label>
  );
}

function SeasonSelect({ label, value, onChange }: { label: string; value: SeasonId; onChange: (id: SeasonId) => void }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as SeasonId)} className="min-h-12 w-full rounded-2xl border border-line bg-white px-3 font-medium">
        {SEASON_LIST.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
    </label>
  );
}
