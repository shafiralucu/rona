import { describe, expect, it } from "vitest";
import { hexToRgb, rgbToHex } from "@/lib/color/convert";
import { explainScan } from "@/lib/color/explain-scan";
import { analyzeScan, pickTop, readScan, scanProfile, topGains, type ScanSamples } from "@/lib/color/scan";
import { SCAN_WARNINGS, type PhotoScan } from "@/lib/color/types";
import { faceGeometry } from "@/lib/face-points";
import { toLinear, toSrgb, type Rgb } from "@/lib/color/convert";

const LIGHT = { highlights: 220, facePixels: 400 };
const samples = (skin = "#BF8963", over: Partial<ScanSamples> = {}): ScanSamples => {
  const s = hexToRgb(skin);
  return { forehead: s, cheekLeft: s, cheekRight: s, chin: s, brows: [hexToRgb("#2E221C")], eyes: [hexToRgb("#2A1C16")], top: hexToRgb("#E8E8E8"), ...over };
};
const scan = (over: Partial<PhotoScan> = {}): PhotoScan => ({ skin: "#BF8963", brow: "#2E221C", eye: "#2A1C16", whiteBalanced: true, warnings: [], ...over });
/** A household lamp the camera only half corrected. */
const lamp = (c: Rgb): Rgb => ({ r: toSrgb(toLinear(c.r) * 1.05), g: c.g, b: toSrgb(toLinear(c.b) * 0.65) });
const lit = (s: ScanSamples): ScanSamples => ({
  forehead: s.forehead && lamp(s.forehead), cheekLeft: s.cheekLeft && lamp(s.cheekLeft), cheekRight: s.cheekRight && lamp(s.cheekRight),
  chin: s.chin && lamp(s.chin), brows: s.brows.map(lamp), eyes: s.eyes.map(lamp), top: s.top && lamp(s.top),
});

describe("reading a photo", () => {
  it("has no warnings in good light", () => {
    expect(readScan(samples(), LIGHT, true)).toEqual(scan());
  });
  it("uses the white top to undo yellow light", () => {
    const plain = scanProfile(readScan(samples(), LIGHT, true)!).temperature;
    const fixed = scanProfile(readScan(lit(samples()), LIGHT, true)!).temperature;
    const raw = scanProfile({ ...readScan(lit(samples()), LIGHT, false)!, whiteBalanced: true }).temperature;
    expect(raw - plain).toBeGreaterThan(0.15);
    expect(Math.abs(fixed - plain)).toBeLessThan((raw - plain) / 5);
  });
  it("refuses skin, dark or colorful fabric as a light reference", () => {
    const skin = hexToRgb("#E9C4A6");
    for (const top of ["#E9C4A6", "#E2B998", "#202020", "#CC2F85"]) expect(topGains(hexToRgb(top), skin), top).toBeNull();
    expect(topGains(hexToRgb("#F0F0EE"), skin)).not.toBeNull();
  });
  it("needs three matching spots, so a wall or a strap over skin is not taken for a white top", () => {
    const skin = hexToRgb("#BF8963");
    const pick = (list: string[]) => pickTop(list.map(hexToRgb), skin);
    expect(pick(["#BF8963", "#D8D8D8", "#202020", "#DCDCDB", "#D2D3D4"])).not.toBeNull();
    expect(pick(["#BF8963", "#858B88", "#202020", "#151515"])).toBeNull();
    // Bare shoulders in purple light, which washes skin out to near grey.
    expect(pickTop(["#B6B0A6", "#B7B0A6", "#AFA396", "#BEB4AA"].map(hexToRgb), hexToRgb("#AD9491"))).toBeNull();
    expect(pick(["#A69BC5", "#A69BC5", "#A89DC6", "#A59AC4"])).toBeNull();
  });
  it("names each light problem", () => {
    const has = (s: ScanSamples, l = LIGHT, neutral = true) => readScan(s, l, neutral)!.warnings;
    expect(has(samples(), { ...LIGHT, highlights: 80 })).toEqual(["dark"]);
    expect(has(samples(), { ...LIGHT, facePixels: 60 })).toEqual(["small"]);
    expect(has(samples(), LIGHT, false)).toEqual(["noWhite"]);
    expect(has(samples("#BF8963", { cheekLeft: hexToRgb("#7E563A") }))).toContain("uneven");
    expect(has(samples("#FFE9DC"))).toContain("bright");
    expect(has(samples("#BF8963", { top: hexToRgb("#F0DEC8") }))).toContain("tinted");
    expect(has(samples("#BF8963", { brows: [], eyes: [hexToRgb("#BF8963")] }))).toEqual(["features"]);
  });
  it("does not call deep skin a dark photo", () => {
    expect(readScan(samples("#4A2C1D", { brows: [hexToRgb("#17100D")], eyes: [hexToRgb("#17100D")] }), LIGHT, true)!.warnings).toEqual([]);
  });
  it("ignores a forehead covered by a hijab or hair", () => {
    expect(readScan(samples("#BF8963", { forehead: hexToRgb("#F2F2F2"), chin: hexToRgb("#2A1F1B") }), LIGHT, true)!.skin).toBe("#BF8963");
  });
});

describe("photo result", () => {
  it("keeps skin depth out of temperature", () => {
    // Exactly the same color reflecting less and less light.
    const base = hexToRgb("#E0AE8A");
    const at = (k: number) => scanProfile(scan({ skin: rgbToHex({ r: toSrgb(toLinear(base.r) * k), g: toSrgb(toLinear(base.g) * k), b: toSrgb(toLinear(base.b) * k) }) }));
    expect(at(1).value - at(0.2).value).toBeGreaterThan(1);
    for (const k of [0.7, 0.4, 0.2]) expect(Math.abs(at(k).temperature - at(1).temperature)).toBeLessThan(0.1); // CIELAB bends slightly near black
  });
  it("is never High, always has a runner-up, and drops with bad light", () => {
    expect(analyzeScan(scan()).confidence).not.toBe("high");
    expect(analyzeScan(scan({ warnings: ["dark", "small"] })).confidence).toBe("redrape");
    expect(analyzeScan(scan({ whiteBalanced: false, warnings: ["noWhite"] })).confidence).toBe("redrape");
    expect(analyzeScan(scan()).primary).not.toBe(analyzeScan(scan()).runnerUp);
  });
  it("can reach all twelve seasons", () => {
    const found = new Set<string>();
    for (let r = 70; r <= 250; r += 12) for (let g = 0.55; g <= 0.88; g += 0.03) for (let b = 0.35; b <= 0.85; b += 0.04)
      for (const dark of ["#17100D", "#3A2C25", "#6B5648"]) {
        if (b >= g) continue;
        const hex = `#${[r, r * g, r * b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
        found.add(analyzeScan(scan({ skin: hex, brow: dark, eye: dark })).primary);
      }
    expect(found.size).toBe(12);
  });
  it("pulls temperature to the middle without a light reference", () => {
    const skin = "#D9A25C";
    expect(Math.abs(scanProfile(scan({ skin, whiteBalanced: false })).temperature)).toBeLessThan(Math.abs(scanProfile(scan({ skin })).temperature));
  });
  it("explains all four axes, with and without brows and eyes", () => {
    for (const s of [scan(), scan({ brow: null, eye: null, whiteBalanced: false, warnings: [...SCAN_WARNINGS] })]) {
      const text = explainScan(s, analyzeScan(s));
      expect(text).toHaveLength(4);
      for (const t of text) expect(t.body).not.toMatch(/NaN|undefined|null/);
    }
  });
});

it("places sampling points from landmarks, also when the head is tilted", () => {
  const landmarks = Array.from({ length: 68 }, () => ({ x: 100, y: 100 }));
  const set = (i: number, x: number, y: number) => { landmarks[i] = { x, y }; };
  set(0, 40, 90); set(16, 160, 90); set(8, 100, 180); set(27, 100, 90); set(21, 90, 80); set(22, 110, 80); set(57, 100, 155);
  const flat = faceGeometry(landmarks, { width: 200, height: 300 });
  expect(flat.points.forehead.v).toBeLessThan(80 / 300);
  expect(flat.points.top.v).toBeGreaterThan(180 / 300);
  expect(flat.width).toBeCloseTo(0.6);
  const tilted = faceGeometry(landmarks.map((p) => ({ x: 200 - p.y, y: p.x })), { width: 200, height: 300 });
  expect(tilted.points.top.u).toBeLessThan(20 / 200 + 0.01);
  expect(() => faceGeometry([], { width: 1, height: 1 })).toThrow();
});
