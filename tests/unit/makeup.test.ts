import { describe, expect, it } from "vitest";
import { DISCLAIMER } from "@/data/disclaimer";
import { BASE, BLUSH, LIPS, PRODUCTS_CHECKED } from "@/data/products";
import { SEASON_LIST, SEASONS } from "@/data/seasons";
import { hexToLab } from "@/lib/color/convert";
import { BLUSH_ALLOWANCE, matchBase, matchMakeup, MAX_DISTANCE } from "@/lib/color/match-makeup";
import type { PhotoScan } from "@/lib/color/types";

const scan = (skin: string, extra: Partial<PhotoScan> = {}): PhotoScan => ({ skin, brow: "#2A1F1B", eye: "#43291D", whiteBalanced: true, warnings: [], ...extra });
const dE = (a: string, b: string) => { const x = hexToLab(a), y = hexToLab(b); return Math.hypot(x.L - y.L, x.a - y.a, x.b - y.b); };

describe("product data", () => {
  it("links every product to the brand's own site and has a check date", () => {
    for (const p of [BASE, ...LIPS, ...BLUSH]) {
      expect(new URL(p.url).hostname).toBe(p.brand === "Make Over" ? "www.makeoverforall.com" : "www.somethinc.com");
      expect(new Set(p.shades.map((s) => s.name)).size).toBe(p.shades.length);
      expect(new Set(p.shades.map((s) => s.hex)).size, p.name).toBe(p.shades.length);
    }
    expect(PRODUCTS_CHECKED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("covers every depth, from porcelain to ebony", () => {
    expect([...new Set(BASE.shades.map((s) => s.level))].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(BASE.shades).toHaveLength(25);
  });
});

describe("base match", () => {
  it("gets darker as skin gets darker and offers a step either side", () => {
    const skins = ["#F0D2BE", "#E3B796", "#D6A27C", "#BE8964", "#A8714F", "#8A5A40", "#4A2E22"];
    const levels = skins.map((s) => matchBase(scan(s)).start.level);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
    expect(new Set(levels).size).toBeGreaterThanOrEqual(6);
    for (const s of skins) {
      const m = matchBase(scan(s));
      if (m.lighter) expect(m.lighter.level).toBe(m.start.level - 1);
      if (m.darker) expect(m.darker.level).toBe(m.start.level + 1);
      expect(m.lighter ?? m.darker).not.toBeNull();
    }
  });
  it("follows the measured undertone", () => {
    expect(matchBase(scan("#B98D5E")).start.undertone).toBe("W");
    expect(matchBase(scan("#C98F78")).start.undertone).toBe("C");
  });
  it("uses neutral when the light was not corrected", () => {
    const m = matchBase(scan("#B98D5E", { whiteBalanced: false, warnings: ["noWhite"] }));
    expect(m.undertone).toBe("N");
    expect(m.reason).toContain("not corrected");
  });
});

describe("lipstick and blush", () => {
  it("finds lipstick for every season, close to that season's colors", () => {
    for (const season of SEASON_LIST) {
      const { lips, blush, base } = matchMakeup(season, null);
      expect(base).toBeNull();
      expect(lips.length, season.name).toBeGreaterThanOrEqual(2);
      for (const m of [...lips, ...blush]) expect(dE(m.shade.hex, m.near.hex)).toBeLessThanOrEqual(MAX_DISTANCE);
      for (const brand of ["Make Over", "Somethinc"]) expect(lips.filter((m) => m.product.brand === brand).length).toBeLessThanOrEqual(2);
    }
  });
  it("leaves out colors that would look chalky on the skin", () => {
    for (const skin of ["#6B4430", "#A8714F"]) {
      const { L } = hexToLab(skin);
      for (const season of SEASON_LIST) {
        const { lips, blush } = matchMakeup(season, scan(skin));
        for (const m of lips) expect(hexToLab(m.shade.hex).L).toBeLessThan(L);
        for (const m of blush) expect(hexToLab(m.shade.hex).L).toBeLessThan(L + BLUSH_ALLOWANCE);
      }
    }
    expect(matchMakeup(SEASONS["deep-autumn"], scan("#6B4430")).lips.length).toBeGreaterThan(0);
  });
  it("gives sawo matang skin a warm blush", () => {
    expect(matchMakeup(SEASONS["warm-spring"], scan("#B98D5E")).blush.map((m) => m.shade.name)).toContain("05 Sun-Baked");
  });
});

it("the disclaimer covers accuracy, health, buying and brands", () => {
  const text = DISCLAIMER.join(" ");
  for (const part of ["can be wrong", "not medical advice", "before you buy", "allergies", "not affiliated"]) expect(text).toContain(part);
});
