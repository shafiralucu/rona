import { activeQuestions, type Option, type Question } from "@/data/questions";
import { CENTROIDS } from "@/data/centroids";
import { confidenceLevel } from "./confidence";
import { PHOTO_WEIGHT } from "./photo-signal";
import {
  AXES, SEASON_AXES,
  type AnalysisResult, type Answers, type Axis, type Centroid, type Contribution,
  type OliveFlag, type PhotoSignal, type Profile, type SeasonDistance, type SeasonId,
} from "./types";

/** "Same / not sure" is mild evidence for the middle of an axis, not missing data. */
const UNSURE_WEIGHT = 0.5;
const SLIGHT_FACTOR = 0.5;
export const NEUTRAL_LIMIT = 0.22;

type Tally = { sum: number; weight: number; absolute: number };

export function distance(profile: Centroid, centroid: Centroid): number {
  return Math.hypot(...SEASON_AXES.map((axis) => profile[axis] - centroid[axis]));
}

export function rankSeasons(profile: Centroid): SeasonDistance[] {
  return (Object.keys(CENTROIDS) as SeasonId[])
    .map((id) => ({ id, distance: distance(profile, CENTROIDS[id]) }))
    .sort((a, b) => a.distance - b.distance);
}

function answered(answers: Answers): Array<{ question: Question; option: Option; factor: number }> {
  return activeQuestions(answers).flatMap((question) => {
    const answer = answers[question.id];
    const option = question.options.find((o) => o.id === answer?.option);
    if (!option) return [];
    return [{ question, option, factor: answer?.strength === "slight" ? SLIGHT_FACTOR : 1 }];
  });
}

export function analyze(answers: Answers, photo: PhotoSignal | null = null): AnalysisResult {
  const tally = Object.fromEntries(
    AXES.map((axis) => [axis, { sum: 0, weight: 0, absolute: 0 }]),
  ) as Record<Axis, Tally>;
  const contributions: Contribution[] = [];
  let oliveScore = 0;
  let scored = 0;
  let unsureCount = 0;

  const add = (axis: Axis, value: number, weight: number) => {
    tally[axis].sum += value * weight;
    tally[axis].weight += weight;
    tally[axis].absolute += Math.abs(value) * weight;
  };

  for (const { question, option, factor } of answered(answers)) {
    oliveScore += option.olive ?? 0;
    if (Object.keys(question.weights).length === 0) continue;
    scored += 1;
    if (option.unsure) unsureCount += 1;
    for (const axis of AXES) {
      const weight = question.weights[axis];
      if (weight === undefined) continue;
      const value = (option.effects[axis] ?? 0) * factor;
      add(axis, value, option.unsure ? weight * UNSURE_WEIGHT : weight);
      if (value !== 0) {
        contributions.push({
          questionId: question.id, axis, amount: value * weight,
          reason: option.reason, drape: question.kind === "drape", weak: question.weak ?? false,
        });
      }
    }
  }

  if (photo) {
    const both: Array<["temperature" | "contrast", number | null, string]> = [
      ["temperature", photo.temperature, "the skin samples from your photo lean the same way"],
      ["contrast", photo.contrast, "the light and dark areas in your photo point the same way"],
    ];
    for (const [axis, value, reason] of both) {
      if (value === null) continue;
      add(axis, value, PHOTO_WEIGHT);
      contributions.push({ questionId: "photo", axis, amount: value * PHOTO_WEIGHT, reason, drape: false, weak: true });
    }
  }

  const profile = Object.fromEntries(
    AXES.map((axis) => [axis, tally[axis].weight > 0 ? tally[axis].sum / tally[axis].weight : 0]),
  ) as Profile;

  const ranking = rankSeasons(profile);
  const [first, second] = ranking as [SeasonDistance, SeasonDistance];
  const margin = second.distance - first.distance;

  // Agreement: 1 when every signal on an axis points the same way, 0 when they cancel out.
  const agreement =
    SEASON_AXES.reduce((total, axis) => {
      const { sum, absolute } = tally[axis];
      return total + (absolute > 0 ? Math.abs(sum) / absolute : 0);
    }, 0) / SEASON_AXES.length;
  const coverage = scored > 0 ? 1 - unsureCount / scored : 0;
  const consistency = agreement * (0.4 + 0.6 * coverage);

  const olive: OliveFlag = oliveScore >= 1 ? "likely" : oliveScore >= 0.5 ? "possible" : "none";

  return {
    profile, ranking, margin, consistency, olive, contributions, unsureCount,
    primary: first.id,
    runnerUp: second.id,
    confidence: confidenceLevel(margin, consistency),
    neutral: Math.abs(profile.temperature) < NEUTRAL_LIMIT,
  };
}
