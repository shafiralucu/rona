import { averagePixels, type Gains } from "@/lib/color/photo-signal";
import { toLinear, toSrgb, type Rgb } from "@/lib/color/convert";
import type { ScanLight, ScanSamples } from "@/lib/color/scan";
import { SCAN_POINTS, type FaceGeometry, type ScanPoints } from "@/lib/face-points";

/**
 * Everything here works on canvases in memory. This module must never gain a network call,
 * storage write or image serialization: tests/unit/privacy.test.ts fails if it does.
 */
const MAX_SIDE = 1400;
const MAX_BYTES = 30 * 1024 * 1024;

export type View = { x: number; y: number; zoom: number };
/** Position in the photo itself, 0-1, so points stay put while the user pans or zooms. */
export type PhotoPoint = { u: number; v: number };

function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas is not available");
  return ctx;
}

export async function decodePhoto(file: File): Promise<HTMLCanvasElement> {
  if (!file.type.startsWith("image/")) throw new Error("not-image");
  if (file.size > MAX_BYTES) throw new Error("too-large");
  // Older Safari versions reject this option but already apply the photo's rotation.
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => createImageBitmap(file));
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  context(canvas).drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

/** Cover the frame, then keep the photo from being dragged past its own edge. */
export function placement(source: { width: number; height: number }, frame: { width: number; height: number }, view: View) {
  const scale = Math.max(frame.width / source.width, frame.height / source.height) * view.zoom;
  const w = source.width * scale;
  const h = source.height * scale;
  const keep = (v: number, size: number, full: number) => Math.min(0, Math.max(full - size, v));
  return {
    w, h,
    left: keep((frame.width - w) / 2 + view.x * frame.width, w, frame.width),
    top: keep((frame.height - h) / 2 + view.y * frame.height, h, frame.height),
  };
}

/** Pan limits as fractions of the frame, so stored values never drift past what is visible. */
export function clampView(source: { width: number; height: number }, frame: { width: number; height: number }, view: View): View {
  const { w, h } = placement(source, frame, view);
  const limit = (size: number, full: number) => Math.max(0, (size - full) / 2 / full);
  const lx = limit(w, frame.width);
  const ly = limit(h, frame.height);
  return { zoom: view.zoom, x: Math.min(lx, Math.max(-lx, view.x)), y: Math.min(ly, Math.max(-ly, view.y)) };
}

export function samplePhoto(source: HTMLCanvasElement, point: PhotoPoint, size = 0.01, dropDark?: number, dropLight?: number): Rgb | null {
  const radius = Math.max(2, Math.round(source.width * size));
  const cx = Math.round(point.u * source.width);
  const cy = Math.round(point.v * source.height);
  const x = Math.min(source.width - 1, Math.max(0, cx - radius));
  const y = Math.min(source.height - 1, Math.max(0, cy - radius));
  const w = Math.min(radius * 2 + 1, source.width - x);
  const h = Math.min(radius * 2 + 1, source.height - y);
  return averagePixels(context(source).getImageData(x, y, w, h).data, dropDark, dropLight);
}

/** The test photo, kept for this visit so the studio can open it. Reloading the page clears it. */
let held: HTMLCanvasElement | null = null;
export const heldPhoto = () => held;
export const holdPhoto = (photo: HTMLCanvasElement | null) => { held = photo; };

function crop(source: CanvasImageSource, x: number, y: number, w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  context(canvas).drawImage(source, x, y, w, h, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** The part of the camera picture shown inside the 4:5 frame. */
export function captureFrame(video: HTMLVideoElement): HTMLCanvasElement {
  const w = Math.min(video.videoWidth, video.videoHeight * 0.8);
  const h = w / 0.8;
  return crop(video, (video.videoWidth - w) / 2, (video.videoHeight - h) / 2, w, h);
}

/** The middle 4:5 part, matching what the frame shows. */
export function cropToFrame(source: HTMLCanvasElement): HTMLCanvasElement {
  const w = Math.min(source.width, source.height * 0.8);
  return crop(source, (source.width - w) / 2, (source.height - w / 0.8) / 2, w, w / 0.8);
}

/** A 4:5 crop with the face in the upper middle and room for the top below it, plus the face moved into it. */
export function cropToFace(source: HTMLCanvasElement, face: FaceGeometry): { photo: HTMLCanvasElement; face: FaceGeometry } {
  const { eyeLeft, eyeRight, chin } = face.points;
  const cx = ((eyeLeft.u + eyeRight.u + chin.u) / 3) * source.width;
  const cy = ((eyeLeft.v + eyeRight.v + chin.v) / 3) * source.height;
  const w = Math.min(face.width * source.width * 2.5, source.width, source.height * 0.8);
  const h = w / 0.8;
  const x = Math.min(source.width - w, Math.max(0, cx - w / 2));
  const y = Math.min(source.height - h, Math.max(0, cy - h * 0.42));
  const shift = (p: PhotoPoint): PhotoPoint => ({ u: (p.u * source.width - x) / w, v: (p.v * source.height - y) / h });
  const inside = (p: PhotoPoint) => p.u > 0 && p.v > 0 && p.u < 1 && p.v < 1;
  return {
    photo: crop(source, x, y, w, h),
    face: {
      points: Object.fromEntries(SCAN_POINTS.map((id) => [id, shift(face.points[id])])) as ScanPoints,
      topOptions: face.topOptions.map(shift).filter(inside),
      width: (face.width * source.width) / w,
    },
  };
}

/** Read the colors for one photo. Brows and eyes drop their lighter pixels: skin, eye white, reflections. */
export function sampleScan(photo: HTMLCanvasElement, points: ScanPoints, faceWidth: number): ScanSamples {
  const skin = (p: PhotoPoint) => samplePhoto(photo, p, faceWidth * 0.05);
  const some = (list: Array<Rgb | null>) => list.filter((c) => c !== null);
  return {
    forehead: skin(points.forehead), cheekLeft: skin(points.cheekLeft), cheekRight: skin(points.cheekRight), chin: skin(points.chin),
    brows: some([points.browLeft, points.browRight].map((p) => samplePhoto(photo, p, faceWidth * 0.035, 0.05, 0.6))),
    eyes: some([points.eyeLeft, points.eyeRight].map((p) => samplePhoto(photo, p, faceWidth * 0.03, 0.05, 0.45))),
    top: skin(points.top),
  };
}

/** Mean brightness and the brightness of the lightest twentieth, 0-255, from a tiny copy. */
export function brightness(source: CanvasImageSource): Pick<ScanLight, "highlights"> & { mean: number } {
  const canvas = document.createElement("canvas");
  canvas.width = 40;
  canvas.height = 50;
  const ctx = context(canvas);
  ctx.drawImage(source, 0, 0, 40, 50);
  const { data } = ctx.getImageData(0, 0, 40, 50);
  const luma = Array.from({ length: 2000 }, (_, i) => 0.2126 * data[i * 4]! + 0.7152 * data[i * 4 + 1]! + 0.0722 * data[i * 4 + 2]!).sort((a, b) => a - b);
  return { mean: luma.reduce((a, b) => a + b, 0) / luma.length, highlights: luma[1900] ?? 0 };
}

export function balancedCopy(source: HTMLCanvasElement, gains: Gains): HTMLCanvasElement {
  const copy = document.createElement("canvas");
  copy.width = source.width;
  copy.height = source.height;
  const ctx = context(copy);
  ctx.drawImage(source, 0, 0);
  const image = ctx.getImageData(0, 0, copy.width, copy.height);
  const table = (gain: number) => Uint8ClampedArray.from({ length: 256 }, (_, i) => toSrgb(toLinear(i) * gain));
  const [r, g, b] = [table(gains.r), table(gains.g), table(gains.b)];
  const { data } = image;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r[data[i] ?? 0] ?? 0;
    data[i + 1] = g[data[i + 1] ?? 0] ?? 0;
    data[i + 2] = b[data[i + 2] ?? 0] ?? 0;
  }
  ctx.putImageData(image, 0, 0);
  return copy;
}
