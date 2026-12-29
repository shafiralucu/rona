"use client";

import { DISCLAIMER_SHORT } from "@/data/disclaimer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { FRAME, PhotoFrame, type Marker } from "@/components/studio/photo-frame";
import { rgbToHex } from "@/lib/color/convert";
import { pickTop, readScan, topGains } from "@/lib/color/scan";
import type { PhotoScan } from "@/lib/color/types";
import { findFace, loadFaceEngine } from "@/lib/face";
import { GUIDE_GEOMETRY, SCAN_POINTS, type ScanPoint, type ScanPoints } from "@/lib/face-points";
import { brightness, cropToFace, cropToFrame, decodePhoto, holdPhoto, placement, samplePhoto, sampleScan, type PhotoPoint } from "@/lib/photo";
import { resultStore, useHydrated } from "@/lib/storage";
import { Camera, type CameraProblem } from "./camera";
import { ScanColors, WARNING_TEXT } from "./scan-notes";

const REMINDERS = [
  { title: "Use daylight", note: "Stand facing a window, or outside in the shade. Harsh direct sun and lamps change your skin color in the photo." },
  { title: "Wear a plain white or light grey top", note: "Same for your hijab. We use it to measure the light, and bright clothes reflect onto your face." },
  { title: "Bare face, no filter", note: "Remove makeup, colored contact lenses and tinted glasses. Turn off beauty mode." },
  { title: "Look straight at the camera", note: "Keep your brows, both cheeks and the top of your shirt or hijab visible." },
];
const PROBLEM: Record<CameraProblem, string> = {
  denied: "Camera access is blocked. Allow it in your browser's site settings, or upload a photo.",
  missing: "No camera was found on this device. Upload a photo.",
  busy: "The camera could not start. Close other apps that use it and try again, or upload a photo.",
};
const FILE_ERROR: Record<string, string> = {
  "not-image": "This file is not an image. Choose a JPG, PNG or WebP photo.",
  "too-large": "This photo is over 30 MB. Choose a smaller version.",
};
const POINT_LABEL: Record<ScanPoint, string> = {
  forehead: "Forehead", cheekLeft: "Left cheek", cheekRight: "Right cheek", chin: "Chin", browLeft: "Left brow", browRight: "Right brow",
  eyeLeft: "Left eye", eyeRight: "Right eye", top: "Top or hijab",
};
const VIEW = { x: 0, y: 0, zoom: 1 };

type Reading = { photo: HTMLCanvasElement; points: ScanPoints; faceWidth: number; facePixels: number; faceFound: boolean; topFound: boolean };
type Stage = { name: "start" } | { name: "camera" } | { name: "reading" } | { name: "check"; reading: Reading };

/** Crop around the face, then look again in the crop, where the landmarks are more precise. */
async function readPhoto(source: HTMLCanvasElement): Promise<Reading> {
  const first = await findFace(source);
  if (!first) {
    const photo = cropToFrame(source);
    return { photo, points: GUIDE_GEOMETRY.points, faceWidth: GUIDE_GEOMETRY.width, facePixels: GUIDE_GEOMETRY.width * photo.width, faceFound: false, topFound: false };
  }
  const { photo, face: moved } = cropToFace(source, first);
  const face = (await findFace(photo)) ?? moved;
  const options = face.topOptions.flatMap((p) => { const c = samplePhoto(photo, p, face.width * 0.05); return c ? [{ p, c }] : []; });
  const cheek = samplePhoto(photo, face.points.cheekLeft, face.width * 0.05);
  const picked = cheek && pickTop(options.map((o) => o.c), cheek);
  const top = picked === null ? undefined : options[picked]?.p;
  return { photo, points: { ...face.points, top: top ?? face.points.top }, faceWidth: face.width, facePixels: first.width * source.width, faceFound: true, topFound: top !== undefined };
}

export function Scan() {
  const hydrated = useHydrated();
  const router = useRouter();
  const [stage, setStage] = useState<Stage>({ name: "start" });
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!moved.current) { moved.current = true; return; }
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [stage.name]);

  const read = async (source: HTMLCanvasElement) => {
    setError(null);
    setStage({ name: "reading" });
    try {
      setStage({ name: "check", reading: await readPhoto(source) });
    } catch {
      setError("The photo reader could not load. Check your connection and try again.");
      setStage({ name: "start" });
    }
  };
  const openFile = async (file: File | undefined) => {
    if (!file) return;
    try { await read(await decodePhoto(file)); }
    catch (e) { setError(FILE_ERROR[e instanceof Error ? e.message : ""] ?? "Your browser cannot open this photo. Save it as a JPG and try again."); setStage({ name: "start" }); }
  };
  const openCamera = () => {
    setError(null);
    // Browsers allow a live camera on https and localhost only. Elsewhere the phone's own camera app still works.
    if (!navigator.mediaDevices?.getUserMedia) return cameraInput.current?.click();
    void loadFaceEngine().catch(() => {});
    setStage({ name: "camera" });
  };
  const again = () => { holdPhoto(null); setStage({ name: "start" }); };
  const finish = (scan: PhotoScan, photo: HTMLCanvasElement) => {
    holdPhoto(photo);
    resultStore.set({ answers: {}, photo: null, scan, savedAt: new Date().toISOString() });
    router.push("/result");
  };

  return (
    <div className="shell py-8 lg:py-14">
      <input ref={fileInput} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label="Photo file" onChange={(e) => { void openFile(e.target.files?.[0]); e.target.value = ""; }} />
      <input ref={cameraInput} type="file" accept="image/*" capture="user" className="sr-only" tabIndex={-1} aria-label="Camera file" onChange={(e) => { void openFile(e.target.files?.[0]); e.target.value = ""; }} />
      {error && <p role="alert" className="mb-6 max-w-2xl rounded-2xl bg-error-bg px-4 py-3 font-semibold text-error">{error}</p>}

      {stage.name === "start" && (
        <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div>
            <h1 ref={heading} tabIndex={-1} className="text-[2.6rem] outline-none sm:text-6xl">Take a photo of your face</h1>
            <p className="mt-5 max-w-lg text-lg text-muted">We read the colors of your skin, brows and eyes from the photo and match them to a season. The photo stays on this device.</p>
          </div>
          <div>
            <h2 className="text-2xl">Before you take it</h2>
            <ol className="card mt-4 divide-y divide-line px-5 sm:px-6">
              {REMINDERS.map((item, i) => (
                <li key={item.title} className="flex gap-4 py-4"><span className="w-5 shrink-0 font-display text-2xl leading-none text-berry" aria-hidden="true">{i + 1}</span><span><span className="block font-semibold">{item.title}</span><span className="block text-sm text-muted">{item.note}</span></span></li>
              ))}
            </ol>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" className="btn-primary" disabled={!hydrated} onClick={openCamera}>Open camera</button>
              <button type="button" className="btn-secondary" disabled={!hydrated} onClick={() => fileInput.current?.click()}>Upload a photo</button>
            </div>
            <p className="mt-5 text-muted">No camera? <Link href="/analysis/questions" className="prose-link">Answer questions instead</Link></p>
            <p className="mt-3 text-sm text-muted">{DISCLAIMER_SHORT} <Link href="/guide#disclaimer" className="prose-link">Read the disclaimer</Link></p>
          </div>
        </div>
      )}

      {stage.name === "camera" && (
        <>
          <h1 ref={heading} tabIndex={-1} className="mb-5 text-center text-3xl outline-none sm:text-4xl">Line up your face</h1>
          <Camera onPhoto={read} onClose={() => setStage({ name: "start" })} onProblem={(p) => { setError(PROBLEM[p]); setStage({ name: "start" }); }} />
        </>
      )}

      {stage.name === "reading" && (
        <div className="flex min-h-[60svh] flex-col items-center justify-center text-center" aria-busy="true">
          <h1 ref={heading} tabIndex={-1} className="text-4xl outline-none">Reading your photo</h1>
          <p role="status" className="mt-3 text-muted">This can take a few seconds the first time.</p>
        </div>
      )}

      {stage.name === "check" && <Check key={stage.reading.photo.width + stage.reading.points.chin.v} reading={stage.reading} heading={heading} onAgain={again} onFinish={finish} />}
    </div>
  );
}

type CheckProps = { reading: Reading; heading: React.RefObject<HTMLHeadingElement | null>; onAgain: () => void; onFinish: (scan: PhotoScan, photo: HTMLCanvasElement) => void };

function Check({ reading, heading, onAgain, onFinish }: CheckProps) {
  const { photo, faceWidth, facePixels, faceFound, topFound } = reading;
  const [points, setPoints] = useState(reading.points);
  const [adjust, setAdjust] = useState(false);
  const [active, setActive] = useState<ScanPoint>("cheekLeft");
  const samples = useMemo(() => sampleScan(photo, points, faceWidth), [photo, points, faceWidth]);
  const light = useMemo(() => ({ highlights: brightness(photo).highlights, facePixels }), [photo, facePixels]);
  // If the spots under the chin did not agree, trust the top only after the user has placed that dot.
  const usable = (topFound || points.top !== reading.points.top) && topGains(samples.top, samples.cheekLeft) !== null;
  const [neutralTop, setNeutralTop] = useState(true);
  const scan = readScan(samples, light, neutralTop && usable);
  const ready = scan !== null && (faceFound || adjust);

  const setPoint = (id: ScanPoint, p: PhotoPoint) => setPoints((all) => ({ ...all, [id]: { u: Math.min(1, Math.max(0, p.u)), v: Math.min(1, Math.max(0, p.v)) } }));
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!adjust) return;
    const box = e.currentTarget.getBoundingClientRect();
    const place = placement(photo, FRAME, VIEW);
    setPoint(active, {
      u: (((e.clientX - box.left) / box.width) * FRAME.width - place.left) / place.w,
      v: (((e.clientY - box.top) / box.height) * FRAME.height - place.top) / place.h,
    });
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step || !adjust) return;
    e.preventDefault();
    setPoint(active, { u: points[active].u + (step[0] ?? 0) * 0.01, v: points[active].v + (step[1] ?? 0) * 0.01 });
  };
  const markers: Marker[] = faceFound || adjust
    ? SCAN_POINTS.map((id) => ({ id, small: true, active: adjust && id === active, label: adjust && id === active ? POINT_LABEL[id] : "", ...points[id] }))
    : [];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14">
      <div className="rounded-[28px] bg-stage p-3 sm:p-6 lg:self-start">
        <div className={`mx-auto max-w-md rounded-t-[50%] select-none ${adjust ? "cursor-crosshair" : ""}`} data-testid="scan-photo"
          {...(adjust ? { role: "application", tabIndex: 0, "aria-label": `Move the ${POINT_LABEL[active]} point with the arrow keys` } : {})}
          onPointerDown={onPointerDown} onKeyDown={onKeyDown}>
          <PhotoFrame id="scan" source={photo} view={VIEW} drape={null} neckline={0.7} markers={markers} label="Your photo with the measured spots" />
        </div>
      </div>
      <div className="min-w-0">
        <h1 ref={heading} tabIndex={-1} className="text-[2.2rem] outline-none sm:text-5xl">{faceFound ? "Check your photo" : "We could not find a face"}</h1>
        {!faceFound && !adjust && <p className="mt-3 text-lg text-muted">Use a photo where you look straight at the camera with your whole face visible. You can also mark the spots yourself.</p>}

        {ready && (
          <>
            <p className="mt-3 text-muted">These are the colors we measured at the dots.</p>
            <div className="mt-5"><ScanColors scan={scan} top={samples.top ? rgbToHex(samples.top) : null} /></div>
            <label className="mt-5 flex items-start gap-3">
              <input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-berry" checked={neutralTop && usable} disabled={!usable} onChange={(e) => setNeutralTop(e.target.checked)} />
              <span><span className="block font-semibold">My top or hijab is plain white or grey</span><span className="block text-sm text-muted">{usable ? "Untick this if it is cream, beige or any other color. We use it to correct the light." : "We could not find a plain white or grey top in this photo. If you hold white paper, move the Top dot onto it."}</span></span>
            </label>
            {scan.warnings.length > 0 ? (
              <div className="mt-6 rounded-card bg-warning-bg p-5" data-testid="scan-warnings">
                <h2 className="text-xl text-warning">{scan.warnings.length > 1 || !scan.whiteBalanced ? "A new photo would be more reliable" : "One thing to improve"}</h2>
                <ul className="mt-2 grid list-disc gap-1.5 pl-5">{scan.warnings.map((w) => <li key={w}>{WARNING_TEXT[w]}</li>)}</ul>
              </div>
            ) : <p className="mt-6 rounded-card bg-success-bg px-5 py-4 font-semibold text-success" data-testid="scan-ok">The light in this photo looks good.</p>}
          </>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {ready && <button type="button" className="btn-primary" onClick={() => onFinish(scan, photo)}>See my result</button>}
          <button type="button" className={ready ? "btn-secondary" : "btn-primary"} onClick={onAgain}>Use another photo</button>
          <button type="button" className="btn-quiet" aria-expanded={adjust} onClick={() => setAdjust((v) => !v)}>{adjust ? "Done moving dots" : faceFound ? "Move the dots" : "Mark the spots myself"}</button>
        </div>

        {adjust && (
          <div className="mt-6">
            <p className="text-muted">Choose a spot, then tap where it belongs on the photo. Avoid shine, shadow and hair.</p>
            <div role="group" aria-label="Measured spots" className="mt-3 flex flex-wrap gap-2">
              {SCAN_POINTS.map((id) => <button key={id} type="button" className="filter-chip" aria-pressed={active === id} onClick={() => setActive(id)}>{POINT_LABEL[id]}</button>)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
