import { CENTROIDS } from "@/data/centroids";
import { SEASONS } from "@/data/seasons";
import { SEASON_AXES, type AnalysisResult, type Axis, type Contribution, type SeasonAxis } from "./types";

type AxisCopy = { name: string; low: string; high: string; lowWord: string; highWord: string; midWord: string; lower: string; higher: string };

export const AXIS_COPY: Record<Axis, AxisCopy> = {
  temperature: { name: "Temperature", low: "Cool", high: "Warm", lowWord: "cool", highWord: "warm", midWord: "neutral", lower: "cooler", higher: "warmer" },
  value: { name: "Depth", low: "Deep", high: "Light", lowWord: "deep", highWord: "light", midWord: "medium", lower: "deeper", higher: "lighter" },
  chroma: { name: "Clarity", low: "Soft", high: "Bright", lowWord: "soft", highWord: "bright", midWord: "medium", lower: "softer", higher: "brighter" },
  contrast: { name: "Contrast", low: "Low", high: "High", lowWord: "low", highWord: "high", midWord: "medium", lower: "lower", higher: "higher" },
};

/** Plain-language reading of an axis score. */
export function axisReading(axis: Axis, score: number): string {
  const copy = AXIS_COPY[axis];
  const size = Math.abs(score);
  if (size < 0.15) return copy.midWord;
  const word = score > 0 ? copy.highWord : copy.lowWord;
  return size < 0.45 ? `slightly ${word}` : word;
}

export type AxisExplanation = { axis: Axis; title: string; body: string };

const joinReasons = (reasons: string[]): string =>
  reasons.length < 2 ? (reasons[0] ?? "") : `${reasons.slice(0, -1).join(", ")} and ${reasons.at(-1)}`;

/** Drapes share one verb, so three of them read as one sentence. Features get their own. */
function evidence(items: Contribution[], verb: string): string {
  const drapes = items.filter((c) => c.drape).map((c) => c.reason);
  const features = items.filter((c) => !c.drape).map((c) => c.reason);
  return [drapes.length > 0 ? `${verb} ${joinReasons(drapes)}` : "", joinReasons(features)].filter(Boolean).join(", and ");
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** One paragraph per axis, quoting the user's own answers for and against the reading. */
export function explainAxes(result: AnalysisResult): AxisExplanation[] {
  return (["temperature", "value", "chroma", "contrast"] as const).map((axis) => {
    const score = result.profile[axis];
    const sorted = result.contributions
      .filter((c) => c.axis === axis)
      .sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
    const sign = score < 0 ? -1 : 1;
    const pros = sorted.filter((c) => Math.sign(c.amount) === sign).slice(0, 3);
    const cons = sorted.filter((c) => Math.sign(c.amount) === -sign).slice(0, 2);
    const { name, lower, higher } = AXIS_COPY[axis];

    let body: string;
    if (sorted.length === 0) {
      body = "Your answers did not point either way, so this score stays in the middle.";
    } else if (pros.length === 0) {
      body = `Your answers cancel each other out: ${evidence(cons, "you picked")}.`;
    } else {
      body = `${capitalize(evidence(pros, "you picked"))}.`;
      if (cons.length > 0) body += ` ${capitalize(evidence(cons, "you also picked"))}, which makes the score a little ${sign > 0 ? lower : higher}.`;
    }
    return { axis, title: `${name}: ${axisReading(axis, score)}`, body };
  });
}

type Ranked = Pick<AnalysisResult, "primary" | "runnerUp" | "margin">;

/** The axis on which the two nearest seasons differ most. */
export function decidingAxis(result: Ranked): SeasonAxis {
  const a = CENTROIDS[result.primary];
  const b = CENTROIDS[result.runnerUp];
  return [...SEASON_AXES].sort((x, y) => Math.abs(a[y] - b[y]) - Math.abs(a[x] - b[x]))[0] ?? "temperature";
}

export function explainRunnerUp(result: Ranked): string {
  const primary = SEASONS[result.primary].name;
  const runner = SEASONS[result.runnerUp].name;
  const axis = decidingAxis(result);
  const word = CENTROIDS[result.runnerUp][axis] > CENTROIDS[result.primary][axis] ? AXIS_COPY[axis].higher : AXIS_COPY[axis].lower;
  const lead =
    result.margin < 0.05
      ? `You are almost exactly between ${primary} and ${runner}.`
      : result.margin < 0.14
        ? `${runner} is close to your scores.`
        : `${runner} came second, with a clear gap.`;
  return `${lead} The main difference is that ${runner} is ${word}. If ${word} colors look better on you in person, use the ${runner} palette.`;
}
