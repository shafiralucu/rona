import { BASE, BLUSH, LIPS, type BaseShade, type Product, type ProductShade, type Undertone } from "@/data/products";
import type { Season, Swatch } from "@/data/season-types";
import { hexToLab, labHue, type Lab } from "./convert";
import { analyzeScan } from "./scan";
import type { PhotoScan } from "./types";

/** Swatch lightness per Make Over depth digit, smoothed so each step is darker. An estimate, not a measurement. */
const LEVEL_L = [94, 88, 83, 76, 70, 60, 50, 43];
/** Past this distance a shade is no longer the same kind of color, so it is not suggested. */
export const MAX_DISTANCE = 20;
export const BLUSH_ALLOWANCE = 8;

const deltaE = (a: Lab, b: Lab) => Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b);

export type BaseMatch = { start: BaseShade; lighter: BaseShade | null; darker: BaseShade | null; undertone: Undertone; reason: string };

/** Depth comes from skin lightness and undertone from the light-corrected hue. Depth never changes the undertone. */
export function matchBase(scan: PhotoScan): BaseMatch {
  const skin = hexToLab(scan.skin);
  const { profile, neutral, olive } = analyzeScan(scan);
  const undertone: Undertone = !scan.whiteBalanced || olive !== "none" || neutral ? "N" : profile.temperature > 0 ? "W" : "C";
  const reason = !scan.whiteBalanced ? "The light was not corrected, so we start with neutral (N)."
    : olive !== "none" ? "Your skin may be olive, so we start with neutral (N)."
    : undertone === "N" ? "Your skin measured close to neutral (N)."
    : undertone === "W" ? "Your skin measured warm (W)." : "Your skin measured cool (C).";
  const level = LEVEL_L.reduce((best, L, i) => (Math.abs(L - skin.L) < Math.abs(LEVEL_L[best]! - skin.L) ? i : best), 0);
  const pick = (at: number): BaseShade | null => {
    const options = BASE.shades.filter((s) => s.level === at);
    // Not every depth has every undertone. Neutral is the closest neighbor of both warm and cool.
    const order: Undertone[] = undertone === "N" ? ["N", profile.temperature >= 0 ? "W" : "C"] : [undertone, "N"];
    const same = order.map((u) => options.filter((s) => s.undertone === u)).find((list) => list.length > 0) ?? [];
    // The brand's swatches are not perfectly ordered, so skip ones that look lighter or darker than their code.
    const gap = (s: BaseShade) => Math.abs(labHue(s.lab) - labHue(skin)) + 2 * Math.abs(s.lab.L - LEVEL_L[at]!);
    return [...same].sort((a, b) => gap(a) - gap(b))[0] ?? null;
  };
  return { start: pick(level)!, lighter: pick(level - 1), darker: pick(level + 1), undertone, reason };
}

export type ColorMatch = { product: Product; shade: ProductShade; near: Swatch };

/** Closest shades to the season's own shade families, at most `perBrand` for each brand. */
function matchColor(products: Product[], targets: Swatch[], perBrand: number, maxL: number): ColorMatch[] {
  const all = products.flatMap((product) => product.shades.map((shade) => {
    const ranked = targets.map((near) => ({ near, distance: deltaE(shade.lab, hexToLab(near.hex)) })).sort((a, b) => a.distance - b.distance);
    return { product, shade, ...ranked[0]! };
  }))
    .filter((m) => m.distance <= MAX_DISTANCE)
    .filter((m) => m.shade.lab.L < maxL)
    .sort((a, b) => a.distance - b.distance);
  const picked: typeof all = [];
  for (const m of all) {
    const sameBrand = picked.filter((p) => p.product.brand === m.product.brand);
    // A second pick from a brand should be a different kind of color, not a near copy.
    if (sameBrand.length < perBrand && !sameBrand.some((p) => p.near === m.near || deltaE(p.shade.lab, m.shade.lab) < 8)) picked.push(m);
  }
  return picked.map(({ product, shade, near }) => ({ product, shade, near }));
}

export function matchMakeup(season: Season, scan: PhotoScan | null) {
  // Color lighter than the skin around it looks chalky. Blush goes on sheer, so it may be a little lighter.
  const skinL = scan ? hexToLab(scan.skin).L : 100;
  return {
    base: scan ? matchBase(scan) : null,
    lips: matchColor(LIPS, season.makeup.lipstick.shades, 2, skinL),
    blush: matchColor(BLUSH, season.makeup.blush.shades, 2, skinL + BLUSH_ALLOWANCE),
  };
}
