import type { PhotoPoint } from "@/lib/photo";

/** Where colors are read. `top` is the shirt or hijab under the chin, used to judge the light. */
export const SCAN_POINTS = ["forehead", "cheekLeft", "cheekRight", "chin", "browLeft", "browRight", "eyeLeft", "eyeRight", "top"] as const;
export type ScanPoint = (typeof SCAN_POINTS)[number];
export type ScanPoints = Record<ScanPoint, PhotoPoint>;

type XY = { x: number; y: number };
/** `width` is jaw to jaw as a fraction of the photo width. */
export type FaceGeometry = { points: ScanPoints; topOptions: PhotoPoint[]; width: number };

const mix = (a: XY, b: XY, t: number): XY => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const middle = (list: XY[]): XY => ({ x: list.reduce((s, p) => s + p.x, 0) / list.length, y: list.reduce((s, p) => s + p.y, 0) / list.length });

/** Turn the standard 68 face landmarks into sampling points, as fractions of the photo. */
export function faceGeometry(landmarks: XY[], size: { width: number; height: number }): FaceGeometry {
  if (landmarks.length !== 68) throw new Error("Expected 68 landmarks");
  const at = (i: number) => landmarks[i]!;
  const range = (from: number, to: number) => middle(landmarks.slice(from, to + 1));
  // The face's own "down" direction, so a tilted head still works.
  const bridge = at(27);
  const chin = at(8);
  const down = { x: chin.x - bridge.x, y: chin.y - bridge.y };
  const side = { x: down.y, y: -down.x };
  const move = (p: XY, d: number, s = 0): XY => ({ x: p.x + down.x * d + side.x * s, y: p.y + down.y * d + side.y * s });
  const norm = (p: XY): PhotoPoint => ({ u: Math.min(1, Math.max(0, p.x / size.width)), v: Math.min(1, Math.max(0, p.y / size.height)) });

  const points = {
    forehead: move(mix(at(21), at(22), 0.5), -0.25),
    cheekLeft: mix(at(2), at(31), 0.5),
    cheekRight: mix(at(14), at(35), 0.5),
    chin: mix(at(57), at(8), 0.6),
    browLeft: range(18, 20),
    browRight: range(23, 25),
    eyeLeft: range(36, 41),
    eyeRight: range(42, 47),
    top: move(chin, 0.75),
  };
  const topOptions = [0.55, 0.75, 0.95, 1.15].flatMap((d) => [0, -0.45, 0.45].map((s) => move(chin, d, s)))
    .filter((p) => p.x > 0 && p.y > 0 && p.x < size.width && p.y < size.height).map(norm);
  return {
    points: Object.fromEntries(Object.entries(points).map(([id, p]) => [id, norm(p)])) as ScanPoints,
    topOptions,
    width: Math.hypot(at(16).x - at(0).x, at(16).y - at(0).y) / size.width,
  };
}

/** Starting points for a photo framed like the on-screen guide, when no face was found. */
export const GUIDE_GEOMETRY: FaceGeometry = {
  points: {
    forehead: { u: 0.5, v: 0.26 }, cheekLeft: { u: 0.39, v: 0.46 }, cheekRight: { u: 0.61, v: 0.46 }, chin: { u: 0.5, v: 0.6 },
    browLeft: { u: 0.41, v: 0.35 }, browRight: { u: 0.59, v: 0.35 }, eyeLeft: { u: 0.42, v: 0.39 }, eyeRight: { u: 0.58, v: 0.39 },
    top: { u: 0.5, v: 0.9 },
  },
  topOptions: [{ u: 0.5, v: 0.9 }, { u: 0.3, v: 0.9 }, { u: 0.7, v: 0.9 }],
  width: 0.4,
};
