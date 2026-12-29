import { confidenceLevel } from "./confidence";
import { hexToLab, labChroma, labHue, rgbToHex, rgbToLab, toLinear, type Lab, type Rgb } from "./convert";
import { applyGains, NO_GAINS, whiteBalanceGains, type Gains } from "./photo-signal";
import { NEUTRAL_LIMIT, rankSeasons } from "./score";
import type { AnalysisResult, PhotoScan, Profile, ScanWarning, SeasonDistance } from "./types";

/** Average colors read from one photo, before any light correction. */
export type ScanSamples = {
  forehead: Rgb | null; cheekLeft: Rgb | null; cheekRight: Rgb | null; chin: Rgb | null;
  brows: Rgb[]; eyes: Rgb[]; top: Rgb | null;
};
export type ScanLight = {
  /** Brightness of the lightest parts of the whole photo, 0-255. Never judged from skin, which would penalize deep skin. */
  highlights: number;
  /** Jaw-to-jaw width in original photo pixels. */
  facePixels: number;
};

const clamp = (v: number) => Math.min(1, Math.max(-1, v));
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
const meanRgb = (list: Rgb[]): Rgb | null => list.length === 0 ? null : { r: mean(list.map((c) => c.r)), g: mean(list.map((c) => c.g)), b: mean(list.map((c) => c.b)) };
const deltaE = (a: Lab, b: Lab) => Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b);

/** Forehead and chin count only if they match the cheeks, which drops hair, hijab edges and beards. */
function skinColor(samples: ScanSamples): Rgb | null {
  const cheeks = [samples.cheekLeft, samples.cheekRight].filter((c) => c !== null);
  const base = meanRgb(cheeks);
  if (!base) return null;
  const extra = [samples.forehead, samples.chin].filter((c) => c !== null && deltaE(rgbToLab(c), rgbToLab(base)) < 16) as Rgb[];
  return meanRgb([...cheeks, ...extra]);
}

/** Lamps and daylight turn white yellow or blue. Purple, pink or green means colored fabric or party lights. */
const looksLikeLitWhite = ({ L, a, b }: Lab) => L >= 45 && Math.abs(a) < 10 && b > -18 && b < 32;

/**
 * Light correction from a white or grey top. The top must be clearly less colorful than the skin,
 * otherwise bare skin in washed-out light would pass as grey fabric.
 */
export function topGains(top: Rgb | null, skin: Rgb | null): Gains | null {
  if (!top || !skin) return null;
  const topLab = rgbToLab(top);
  const skinChroma = labChroma(rgbToLab(skin));
  if (!looksLikeLitWhite(topLab) || labChroma(topLab) > Math.min(skinChroma * 0.7, skinChroma - 8)) return null;
  return whiteBalanceGains(top);
}

/**
 * Pick the spot that shows a white or grey top. At least three spots under the chin must agree,
 * because a single patch can be a wall, or a strap and skin that happen to average to grey.
 */
export function pickTop(options: Rgb[], skin: Rgb): number | null {
  const usable = options.map((c, i) => ({ i, c, lab: rgbToLab(c) })).filter(({ c }) => topGains(c, skin) !== null);
  const ranked = usable
    .map((o) => {
      const alike = usable.map((other) => deltaE(o.lab, other.lab)).filter((d) => d < 12);
      return { ...o, agree: alike.length, spread: mean(alike) };
    })
    // The most typical patch, so not one that straddles the edge of the fabric.
    .sort((x, y) => y.agree - x.agree || x.spread - y.spread);
  const best = ranked[0];
  return best && best.agree >= 3 ? best.i : null;
}

/** Reduce a photo to three colors and a list of light problems. Returns null without usable skin. */
export function readScan(samples: ScanSamples, light: ScanLight, topIsNeutral: boolean): PhotoScan | null {
  const rawSkin = skinColor(samples);
  if (!rawSkin) return null;
  const gains = topIsNeutral ? topGains(samples.top, rawSkin) : null;
  const fix = (c: Rgb) => applyGains(c, gains ?? NO_GAINS);
  const skin = fix(rawSkin);
  const skinL = rgbToLab(skin).L;
  // A closed eye, sunglasses glare or a very sparse brow reads as skin and says nothing.
  const feature = (list: Rgb[]) => { const c = meanRgb(list); if (!c) return null; const fixed = fix(c); return rgbToLab(fixed).L < skinL - 8 ? rgbToHex(fixed) : null; };
  const brow = feature(samples.brows);
  const eye = feature(samples.eyes);

  const warnings: ScanWarning[] = [];
  if (light.highlights < 120) warnings.push("dark");
  const skinSpots = [samples.cheekLeft, samples.cheekRight].filter((c) => c !== null);
  if (skinSpots.some((c) => Math.max(c.r, c.g, c.b) > 251)) warnings.push("bright");
  if (samples.cheekLeft && samples.cheekRight && Math.abs(rgbToLab(samples.cheekLeft).L - rgbToLab(samples.cheekRight).L) > 12) warnings.push("uneven");
  if (!gains) warnings.push("noWhite");
  else if (samples.top) {
    const lin = [toLinear(samples.top.r), toLinear(samples.top.g), toLinear(samples.top.b)];
    if (Math.max(...lin) / Math.min(...lin) > 1.45) warnings.push("tinted");
  }
  if (light.facePixels < 110) warnings.push("small");
  if (!brow && !eye) warnings.push("features");
  return { skin: rgbToHex(skin), brow, eye, whiteBalanced: gains !== null, warnings };
}

/**
 * Four axis scores from the three colors. The centers and ranges are estimates, not calibrated
 * values (docs/color-system.md). Temperature uses skin hue only, never skin lightness.
 */
export function scanProfile(scan: PhotoScan): Profile {
  const skin = hexToLab(scan.skin);
  const dark = [scan.brow, scan.eye].filter((c) => c !== null).map((c) => hexToLab(c).L);
  const darkL = dark.length > 0 ? mean(dark) : null;
  const contrast = darkL === null ? 0 : clamp((skin.L - darkL - 36) / 20);
  // Without a white reference a yellow lamp looks like warm skin, so the reading is pulled to the middle.
  const temperature = clamp((labHue(skin) - 58) / 13) * (scan.whiteBalanced ? 1 : 0.6);
  // Dark brows and eyes are the local baseline, so they move depth only a little.
  const depth = clamp((skin.L - 58) / 18);
  return {
    temperature,
    value: darkL === null ? depth : clamp(depth * 0.8 + clamp((darkL - 26) / 14) * 0.2),
    chroma: clamp(contrast * 0.6 + clamp((labChroma(skin) - 24) / 8) * 0.4),
    contrast,
  };
}

/** A photo result is never "high": one picture cannot confirm itself. */
export function analyzeScan(scan: PhotoScan): AnalysisResult {
  const profile = scanProfile(scan);
  const ranking = rankSeasons(profile);
  const [first, second] = ranking as [SeasonDistance, SeasonDistance];
  const margin = second.distance - first.distance;
  // Without a light reference the temperature score is close to a guess, so that alone asks for a new photo.
  const problems = scan.warnings.length + (scan.whiteBalanced ? 0 : 1);
  const consistency = Math.max(0, 0.6 - 0.1 * problems);
  const skin = hexToLab(scan.skin);
  return {
    profile, ranking, margin, consistency,
    primary: first.id,
    runnerUp: second.id,
    confidence: confidenceLevel(margin, consistency),
    olive: scan.whiteBalanced && skin.a < 9 && skin.b > 16 ? "possible" : "none",
    neutral: Math.abs(profile.temperature) < NEUTRAL_LIMIT,
    contributions: [],
    unsureCount: 0,
  };
}
