import { isComplete } from "@/data/questions";
import { analyzeScan } from "@/lib/color/scan";
import { analyze } from "@/lib/color/score";
import type { AnalysisResult } from "@/lib/color/types";
import type { SavedResult } from "@/lib/storage";

/** The latest test wins: a photo result if there is one, otherwise the answered questions. */
export function resolveResult(saved: SavedResult | null): AnalysisResult | null {
  if (!saved) return null;
  if (saved.scan) return analyzeScan(saved.scan);
  return isComplete(saved.answers) ? analyze(saved.answers, saved.photo) : null;
}
