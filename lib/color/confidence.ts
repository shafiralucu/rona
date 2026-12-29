import type { ConfidenceLevel } from "./types";

export const CONFIDENCE = {
  high: { margin: 0.14, consistency: 0.62 },
  low: { margin: 0.05, consistency: 0.42 },
} as const;

/** Margin and consistency both have to be good for "high"; either being poor means "redrape". */
export function confidenceLevel(margin: number, consistency: number): ConfidenceLevel {
  if (margin < CONFIDENCE.low.margin || consistency < CONFIDENCE.low.consistency) return "redrape";
  if (margin >= CONFIDENCE.high.margin && consistency >= CONFIDENCE.high.consistency) return "high";
  return "medium";
}

export const CONFIDENCE_LABEL: Record<ConfidenceLevel, string> = {
  high: "High",
  medium: "Medium",
  redrape: "Needs another drape",
};
