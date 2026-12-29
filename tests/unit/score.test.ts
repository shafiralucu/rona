import { describe, expect, it } from "vitest";
import { CENTROIDS } from "@/data/centroids";
import { QUESTIONS, activeQuestions, isComplete } from "@/data/questions";
import { confidenceLevel } from "@/lib/color/confidence";
import { explainAxes, explainRunnerUp } from "@/lib/color/explain";
import { analyze, rankSeasons } from "@/lib/color/score";
import type { Answers, SeasonId } from "@/lib/color/types";
import { PERSONAS } from "./personas";

const SOFT: SeasonId[] = ["soft-summer", "soft-autumn"];

describe("personas", () => {
  it("warm light → Light Spring", () => expect(analyze(PERSONAS.warmLight).primary).toBe("light-spring"));
  it("cool soft → Soft Summer", () => expect(analyze(PERSONAS.coolSoft).primary).toBe("soft-summer"));
  it("warm deep olive → Deep Autumn with the olive flag", () => {
    const result = analyze(PERSONAS.warmDeepOlive);
    expect(result.primary).toBe("deep-autumn");
    expect(result.olive).toBe("likely");
  });
  it("cool bright high contrast → Bright Winter", () => {
    const result = analyze(PERSONAS.coolBrightHighContrast);
    expect(result.primary).toBe("bright-winter");
    expect(result.profile.contrast).toBeGreaterThan(0.5);
  });
  it("neutral soft → the two soft seasons, flagged neutral and not overconfident", () => {
    const result = analyze(PERSONAS.neutralSoft);
    expect(SOFT).toContain(result.primary);
    expect(SOFT).toContain(result.runnerUp);
    expect(result.neutral).toBe(true);
    expect(result.confidence).not.toBe("high");
  });
  it("deep cool → Deep Winter", () => expect(analyze(PERSONAS.deepCool).primary).toBe("deep-winter"));
});

describe("domain rules", () => {
  it("never moves temperature because of skin depth", () => {
    const temps = ["very-light", "light", "light-medium", "medium", "tan", "deep"].map(
      (option) => analyze({ ...PERSONAS.warmLight, "skin-depth": { option } }).profile.temperature,
    );
    expect(new Set(temps).size).toBe(1);
  });
  it("never moves the season profile because of olive", () => {
    const profiles = ["yes", "sometimes", "no"].map((option) => analyze({ ...PERSONAS.coolSoft, olive: { option } }));
    expect(new Set(profiles.map((p) => JSON.stringify(p.profile))).size).toBe(1);
    expect(profiles.map((p) => p.olive)).toEqual(["likely", "possible", "none"]);
  });
  it("gives jewelry too little weight to flip a clear result", () => {
    for (const option of ["gold", "silver", "unsure"])
      expect(analyze({ ...PERSONAS.warmDeepOlive, jewelry: { option } }).primary).toBe("deep-autumn");
  });
  it("skips hair for hijab users and still completes", () => {
    expect(activeQuestions(PERSONAS.warmDeepOlive).some((q) => q.id === "hair")).toBe(false);
    expect(isComplete(PERSONAS.warmDeepOlive)).toBe(true);
    const stale: Answers = { ...PERSONAS.warmDeepOlive, hair: { option: "light" } };
    expect(analyze(stale).profile).toEqual(analyze(PERSONAS.warmDeepOlive).profile);
  });
  it("offers an unsure option on every scored question", () => {
    for (const q of QUESTIONS.filter((x) => x.kind !== "context"))
      expect(q.options.some((o) => o.unsure), q.id).toBe(true);
  });
  it("caps how far a photo can move the profile", () => {
    for (const answers of Object.values(PERSONAS)) {
      const base = analyze(answers);
      for (const v of [-1, 1]) {
        const moved = analyze(answers, { temperature: v, contrast: v, whiteBalanced: true });
        expect(Math.abs(moved.profile.temperature - base.profile.temperature)).toBeLessThan(0.13);
        expect(moved.profile.value).toBe(base.profile.value);
      }
    }
  });
});

describe("ranking and confidence", () => {
  it("ranks every centroid as its own nearest season", () => {
    for (const [id, centroid] of Object.entries(CENTROIDS)) {
      const ranking = rankSeasons(centroid);
      expect(ranking[0]).toEqual({ id, distance: 0 });
      expect(ranking).toHaveLength(12);
    }
  });
  it("puts a midpoint between its two seasons", () => {
    const [a, b] = rankSeasons({ temperature: 0, value: 0, chroma: -0.85 });
    expect([a?.id, b?.id].sort()).toEqual(["soft-autumn", "soft-summer"]);
    expect(b!.distance - a!.distance).toBeCloseTo(0, 10);
  });
  it("needs both margin and consistency for high", () => {
    expect(confidenceLevel(0.3, 0.9)).toBe("high");
    expect(confidenceLevel(0.3, 0.5)).toBe("medium");
    expect(confidenceLevel(0.1, 0.9)).toBe("medium");
    expect(confidenceLevel(0.01, 0.9)).toBe("redrape");
    expect(confidenceLevel(0.3, 0.2)).toBe("redrape");
  });
  it("asks for redraping when everything is unsure", () => {
    const answers: Answers = Object.fromEntries(QUESTIONS.map((q) => [q.id, { option: q.options.at(-1)!.id }]));
    expect(analyze(answers).confidence).toBe("redrape");
  });
  it("gives clear personas at least medium and always a different runner-up", () => {
    for (const [name, answers] of Object.entries(PERSONAS)) {
      const result = analyze(answers);
      expect(result.runnerUp, name).not.toBe(result.primary);
      if (name !== "neutralSoft") expect(result.confidence, name).not.toBe("redrape");
    }
  });
  it("can reach all 12 seasons through answers", () => {
    const seen = new Set<SeasonId>();
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 6000; i++) {
      // A simulated person has a stable leaning on each axis; answers follow it with some noise.
      const lean = { temperature: random() * 2 - 1, value: random() * 2 - 1, chroma: random() * 2 - 1, contrast: random() * 2 - 1 };
      const answers: Answers = {};
      for (const q of QUESTIONS) {
        const scored = q.options.map((o) => ({
          o, s: Object.entries(lean).reduce((t, [k, v]) => t + v * (o.effects[k as keyof typeof lean] ?? 0), 0) + random() * 0.4,
        }));
        const best = scored.sort((a, b) => b.s - a.s)[0]!;
        answers[q.id] = { option: best.o.id, strength: random() > 0.5 ? "clear" : "slight" };
      }
      seen.add(analyze(answers).primary);
    }
    expect([...seen].sort()).toEqual(Object.keys(CENTROIDS).sort());
  });
});

describe("explanation", () => {
  it("quotes the user's own answers and changes with them", () => {
    const text = explainAxes(analyze(PERSONAS.warmDeepOlive)).map((e) => e.body).join(" ");
    expect(text).toContain("coral over fuchsia");
    const other = explainAxes(analyze(PERSONAS.deepCool)).map((e) => e.body).join(" ");
    expect(other).toContain("fuchsia over coral");
  });
  it("names both seasons in the runner-up text", () => {
    const result = analyze(PERSONAS.neutralSoft);
    const text = explainRunnerUp({ ...result, margin: 0.01 });
    expect(text).toContain("Soft Summer");
    expect(text).toContain("Soft Autumn");
  });
});
