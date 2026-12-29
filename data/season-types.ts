import type { Centroid, SeasonId } from "@/lib/color/types";

export type Swatch = { name: string; hex: string };
export type Family = "spring" | "summer" | "autumn" | "winter";

export const MAKEUP_CATEGORIES = [
  "foundation", "lipstick", "blush", "eyeshadow", "eyeliner", "bronzer", "highlighter",
] as const;
export type MakeupCategory = (typeof MAKEUP_CATEGORIES)[number];

export const MAKEUP_LABEL: Record<MakeupCategory, string> = {
  foundation: "Foundation", lipstick: "Lipstick", blush: "Blush", eyeshadow: "Eyeshadow",
  eyeliner: "Eyeliner", bronzer: "Bronzer and contour", highlighter: "Highlighter",
};

/** A shade family, never a branded product. `id` is the join key for a future product table. */
export type ShadeFamily = Swatch & { id: string };
export type MakeupGuide = { note: string; shades: ShadeFamily[] };

/**
 * Not used by the MVP. Fixes the shape a verified product must have so shades can be
 * mapped later without touching season data.
 */
export type VerifiedProduct = {
  id: string;
  shadeFamilyIds: string[];
  brand: string;
  productName: string;
  shadeName: string;
  measuredHex: string;
  verifiedAt: string;
  verificationSource: string;
};

export type Outfit = { name: string; colors: Swatch[]; note: string };

export type Season = {
  id: SeasonId;
  slug: string;
  name: string;
  alternateName?: string;
  family: Family;
  tagline: string;
  axisDescription: string;
  description: string;
  explanation: string;
  centroid: Centroid;
  neighbors: [SeasonId, SeasonId];
  palette: { neutrals: Swatch[]; main: Swatch[]; accents: Swatch[] };
  alternatives: { white: Swatch; black: Swatch; brown: Swatch };
  careful: Swatch[];
  wearCareful: string[];
  makeup: Record<MakeupCategory, MakeupGuide>;
  hair: { note: string; best: Swatch[]; avoid: Swatch[] };
  metals: { note: string; best: Swatch[]; careful: string };
  outfits: Outfit[];
  shopping: string[];
  /** One palette color that small result-page accents may borrow. */
  accent: Swatch;
};

export type SeasonDraft = Omit<
  Season,
  "slug" | "centroid" | "palette" | "alternatives" | "careful" | "makeup" | "hair" | "metals" | "outfits" | "accent"
> & {
  neutrals: string;
  main: string;
  accents: string;
  alternatives: string;
  careful: string;
  makeup: Record<MakeupCategory, [note: string, shades: string]>;
  hair: [note: string, best: string, avoid: string];
  metals: [note: string, best: string, careful: string];
  /** Color names must exist in this season's palette. */
  outfits: Array<[name: string, colors: string, note: string]>;
  accent: string;
};

/** Representative foundation directions at three depths, because depth is not undertone. */
export const FOUNDATION = {
  warm: "Light warm #F2D2A9, Medium warm #CB9863, Deep warm #7C4C2A",
  neutralWarm: "Light neutral-warm #F1D2B2, Medium neutral-warm #C8966B, Deep neutral-warm #784B30",
  neutralCool: "Light neutral-cool #F0D0BC, Medium neutral-cool #C49277, Deep neutral-cool #734838",
  cool: "Light cool #F0CDC0, Medium cool #C18D79, Deep cool #6F453A",
} as const;
