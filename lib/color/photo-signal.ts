import { labHue, rgbToLab, toLinear, toSrgb, type Lab, type Rgb } from "./convert";
import type { PhotoSignal } from "./types";

export const SAMPLE_POINTS = ["forehead", "cheek", "jaw", "hair", "iris", "paper"] as const;
export type SamplePoint = (typeof SAMPLE_POINTS)[number];
export type Samples = Partial<Record<SamplePoint, Rgb>>;
export type Gains = Rgb;

export const NO_GAINS: Gains = { r: 1, g: 1, b: 1 };

/**
 * Photo evidence is capped at this weight per axis. The quiz carries roughly
 * 7 points of temperature weight, so a photo can nudge a result but not decide it.
 */
export const PHOTO_WEIGHT = 0.4;

const clamp = (v: number, min = -1, max = 1) => Math.min(max, Math.max(min, v));

/** Average RGBA pixels after dropping a share of the darkest and lightest (shine, stray hairs). */
export function averagePixels(data: ArrayLike<number>, dropDark = 0.2, dropLight = 0.2): Rgb | null {
  const pixels: Array<[number, number, number, number]> = [];
  for (let i = 0; i + 3 < data.length; i += 4) {
    if ((data[i + 3] ?? 0) < 250) continue;
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    pixels.push([0.2126 * r + 0.7152 * g + 0.0722 * b, r, g, b]);
  }
  if (pixels.length === 0) return null;
  pixels.sort((p, q) => p[0] - q[0]);
  const kept = pixels.slice(Math.floor(pixels.length * dropDark), pixels.length - Math.floor(pixels.length * dropLight));
  const sum = kept.reduce((acc, [, r, g, b]) => ({ r: acc.r + r, g: acc.g + g, b: acc.b + b }), { r: 0, g: 0, b: 0 });
  return { r: sum.r / kept.length, g: sum.g / kept.length, b: sum.b / kept.length };
}

/**
 * Gains that make the sampled paper neutral. Returns null if the sample cannot be
 * white paper: too dark, clipped, or so tinted that correction would be a guess.
 */
export function whiteBalanceGains(paper: Rgb): Gains | null {
  const lin = { r: toLinear(paper.r), g: toLinear(paper.g), b: toLinear(paper.b) };
  const max = Math.max(lin.r, lin.g, lin.b);
  const min = Math.min(lin.r, lin.g, lin.b);
  if (max < 0.18 || min >= 0.99 || min / max < 0.35) return null;
  const mean = (lin.r + lin.g + lin.b) / 3;
  return { r: mean / lin.r, g: mean / lin.g, b: mean / lin.b };
}

export function applyGains(rgb: Rgb, gains: Gains): Rgb {
  return {
    r: toSrgb(toLinear(rgb.r) * gains.r),
    g: toSrgb(toLinear(rgb.g) * gains.g),
    b: toSrgb(toLinear(rgb.b) * gains.b),
  };
}

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** Turn sampled colors into a small signal. Skin lightness is deliberately not used for temperature. */
export function photoSignal(samples: Samples, gains: Gains | null): PhotoSignal {
  const lab = (point: SamplePoint): Lab | null => {
    const rgb = samples[point];
    return rgb ? rgbToLab(applyGains(rgb, gains ?? NO_GAINS)) : null;
  };
  const skin = (["forehead", "cheek", "jaw"] as const).map(lab).filter((v): v is Lab => v !== null);
  const dark = (["hair", "iris"] as const).map(lab).filter((v): v is Lab => v !== null);

  // One skin point is mostly blush, shadow or shine; require two before saying anything.
  const temperature =
    skin.length >= 2
      ? clamp((labHue({ L: 0, a: mean(skin.map((s) => s.a)), b: mean(skin.map((s) => s.b)) }) - 58) / 16)
      : null;
  const contrast =
    skin.length >= 1 && dark.length >= 1
      ? clamp((mean(skin.map((s) => s.L)) - mean(dark.map((d) => d.L)) - 38) / 24)
      : null;
  return { temperature, contrast, whiteBalanced: gains !== null };
}
