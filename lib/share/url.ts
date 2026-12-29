import { rankSeasons } from "@/lib/color/score";
import { AXES, type Profile, type SeasonId } from "@/lib/color/types";

export type SharedResult = { primary: SeasonId; runnerUp: SeasonId; margin: number; profile: Profile };

/**
 * Season and four rounded axis scores, nothing else. It goes in the hash,
 * which browsers do not send to the server.
 */
export function encodeShare(primary: SeasonId, profile: Profile): string {
  return `#s=${primary}&a=${AXES.map((axis) => Math.round(profile[axis] * 100)).join(",")}`;
}

/** The season is recomputed from the scores, so an edited link cannot show a mismatch. */
export function decodeShare(hash: string): SharedResult | null {
  const raw = new URLSearchParams(hash.replace(/^#/, "")).get("a");
  if (!raw || !/^-?\d{1,3}(,-?\d{1,3}){3}$/.test(raw)) return null;
  const scores = raw.split(",").map((n) => Number(n) / 100);
  if (scores.some((n) => Math.abs(n) > 1)) return null;
  const profile = Object.fromEntries(AXES.map((axis, i) => [axis, scores[i]])) as Profile;
  const [first, second] = rankSeasons(profile);
  if (!first || !second) return null;
  return { primary: first.id, runnerUp: second.id, margin: second.distance - first.distance, profile };
}
