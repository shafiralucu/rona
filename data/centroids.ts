import type { Centroid, SeasonId } from "@/lib/color/types";

const c = (temperature: number, value: number, chroma: number): Centroid => ({ temperature, value, chroma });

/**
 * Initial engineering model, not an official Sci/ART measurement.
 * Calibrate against real draping outcomes before treating as settled (docs/color-system.md).
 */
export const CENTROIDS: Record<SeasonId, Centroid> = {
  "light-spring": c(0.4, 0.8, 0.2),
  "warm-spring": c(0.85, 0.25, 0.45),
  "bright-spring": c(0.35, 0.1, 0.9),
  "light-summer": c(-0.4, 0.8, -0.2),
  "cool-summer": c(-0.85, 0.25, -0.35),
  "soft-summer": c(-0.3, 0, -0.85),
  "soft-autumn": c(0.3, 0, -0.85),
  "warm-autumn": c(0.85, -0.25, -0.35),
  "deep-autumn": c(0.4, -0.8, -0.1),
  "deep-winter": c(-0.4, -0.8, 0.2),
  "cool-winter": c(-0.85, -0.25, 0.5),
  "bright-winter": c(-0.35, 0, 0.9),
};
