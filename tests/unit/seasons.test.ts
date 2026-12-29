import { describe, expect, it } from "vitest";
import { CENTROIDS } from "@/data/centroids";
import { bestColors, SEASON_LIST, SEASONS } from "@/data/seasons";
import { MAKEUP_CATEGORIES, type Swatch } from "@/data/season-types";
import { hexToLab, isHex, labChroma } from "@/lib/color/convert";
import type { SeasonId } from "@/lib/color/types";

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
const stats = (id: SeasonId) => {
  const labs = bestColors(SEASONS[id]).map((s) => hexToLab(s.hex));
  return { L: mean(labs.map((l) => l.L)), C: mean(labs.map(labChroma)), b: mean(labs.map((l) => l.b)) };
};

function expectValidGroup(group: Swatch[]) {
  for (const swatch of group) {
    expect(isHex(swatch.hex), swatch.hex).toBe(true);
    expect(swatch.name.trim().length).toBeGreaterThan(1);
  }
  expect(new Set(group.map((s) => s.hex)).size).toBe(group.length);
}

it("has exactly the 12 seasons", () => {
  expect(SEASON_LIST).toHaveLength(12);
  expect(new Set(SEASON_LIST.map((s) => s.id))).toEqual(new Set(Object.keys(CENTROIDS)));
});

describe.each(SEASON_LIST.map((s) => [s.name, s] as const))("%s data", (_name, season) => {
  it("has 24 unique best colors in three groups and 8 careful colors", () => {
    expect(season.palette.neutrals).toHaveLength(8);
    expect(season.palette.main).toHaveLength(10);
    expect(season.palette.accents).toHaveLength(6);
    expect(season.careful).toHaveLength(8);
    [...Object.values(season.palette), season.careful, bestColors(season)].forEach(expectValidGroup);
    expect(new Set(bestColors(season).map((s) => s.name)).size).toBe(24);
    const best = new Set(bestColors(season).map((s) => s.hex));
    expect(season.careful.filter((s) => best.has(s.hex))).toEqual([]);
  });

  it("has complete makeup, hair and metal guidance", () => {
    for (const category of MAKEUP_CATEGORIES) {
      const guide = season.makeup[category];
      expect(guide.note.length, category).toBeGreaterThan(10);
      expect(guide.shades.length, category).toBeGreaterThanOrEqual(2);
      expectValidGroup(guide.shades);
    }
    for (const group of [season.hair.best, season.hair.avoid, season.metals.best]) {
      expect(group).toHaveLength(3);
      expectValidGroup(group);
    }
    expect(season.hair.note && season.metals.note && season.metals.careful).toBeTruthy();
    expectValidGroup(Object.values(season.alternatives));
  });

  it("has outfits, shopping help and copy", () => {
    expect(season.outfits).toHaveLength(3);
    season.outfits.forEach((o) => expect(o.colors).toHaveLength(3));
    expect(season.shopping.length).toBeGreaterThanOrEqual(4);
    expect(season.wearCareful.length).toBeGreaterThanOrEqual(3);
    expect(season.description.length).toBeGreaterThan(60);
    expect(season.explanation.length).toBeGreaterThan(60);
  });

  it("lists neighbors that list it back", () => {
    for (const id of season.neighbors) expect(SEASONS[id].neighbors).toContain(season.id);
  });
});

describe("palettes follow their axes", () => {
  it("orders lightness: light > middle > deep", () => {
    for (const light of ["light-spring", "light-summer"] as const)
      for (const mid of ["warm-spring", "cool-summer", "soft-summer", "soft-autumn", "warm-autumn"] as const)
        for (const deep of ["deep-autumn", "deep-winter"] as const) {
          expect(stats(light).L).toBeGreaterThan(stats(mid).L + 5);
          expect(stats(mid).L).toBeGreaterThan(stats(deep).L + 5);
        }
  });
  it("orders chroma: bright clearly above soft", () => {
    for (const bright of ["bright-spring", "bright-winter"] as const)
      for (const soft of ["soft-summer", "soft-autumn"] as const)
        expect(stats(bright).C).toBeGreaterThan(stats(soft).C * 2);
  });
  it("orders temperature: each warm season is yellower than its cool counterpart", () => {
    const pairs: Array<[SeasonId, SeasonId]> = [
      ["light-spring", "light-summer"], ["warm-spring", "cool-summer"], ["bright-spring", "bright-winter"],
      ["soft-autumn", "soft-summer"], ["warm-autumn", "cool-winter"], ["deep-autumn", "deep-winter"],
    ];
    for (const [warm, cool] of pairs) expect(stats(warm).b, `${warm} vs ${cool}`).toBeGreaterThan(stats(cool).b + 8);
  });
  it("shares almost no colors between any two seasons", () => {
    for (const a of SEASON_LIST) for (const b of SEASON_LIST) {
      if (a.id === b.id) continue;
      const other = new Set(bestColors(b).map((s) => s.hex));
      expect(bestColors(a).filter((s) => other.has(s.hex)).length, `${a.id}/${b.id}`).toBeLessThanOrEqual(1);
    }
  });
});
