import { describe, expect, it } from "vitest";
import { hexToRgb, isHex, labHue, rgbToHex, rgbToLab, toLinear, toSrgb } from "@/lib/color/convert";
import { applyGains, averagePixels, photoSignal, whiteBalanceGains } from "@/lib/color/photo-signal";

describe("HEX", () => {
  it("accepts only uppercase six-digit HEX", () => {
    expect(isHex("#D94F73")).toBe(true);
    for (const bad of ["#d94f73", "D94F73", "#FFF", "#GGGGGG", "#D94F7300", ""]) expect(isHex(bad), bad).toBe(false);
  });
  it("round-trips and rejects bad input", () => {
    expect(rgbToHex(hexToRgb("#1F3157"))).toBe("#1F3157");
    expect(() => hexToRgb("#12")).toThrow();
  });
});

describe("RGB to CIELAB (D65 reference values)", () => {
  it.each([
    ["white", { r: 255, g: 255, b: 255 }, [100, 0, 0]],
    ["black", { r: 0, g: 0, b: 0 }, [0, 0, 0]],
    ["red", { r: 255, g: 0, b: 0 }, [53.24, 80.09, 67.2]],
    ["green", { r: 0, g: 255, b: 0 }, [87.73, -86.18, 83.18]],
    ["blue", { r: 0, g: 0, b: 255 }, [32.3, 79.19, -107.86]],
    ["mid grey", { r: 119, g: 119, b: 119 }, [50.03, 0, 0]],
  ] as const)("%s", (_name, rgb, [L, a, b]) => {
    const lab = rgbToLab(rgb);
    expect(lab.L).toBeCloseTo(L, 1);
    expect(lab.a).toBeCloseTo(a, 1);
    expect(lab.b).toBeCloseTo(b, 1);
  });
  it("round-trips linear light and reports hue", () => {
    expect(toSrgb(toLinear(137))).toBeCloseTo(137, 6);
    expect(labHue({ L: 50, a: 0, b: -10 })).toBeCloseTo(270);
  });
});

describe("photo sampling", () => {
  it("ignores shine and transparent pixels when averaging", () => {
    const skin = [180, 130, 100, 255];
    const data = [...Array(8).fill(skin).flat(), 255, 255, 255, 255, 0, 0, 0, 255, 9, 9, 9, 0];
    expect(averagePixels(data)).toEqual({ r: 180, g: 130, b: 100 });
    expect(averagePixels([1, 1, 1, 0])).toBeNull();
  });
  it("neutralizes a warm cast from white paper", () => {
    const gains = whiteBalanceGains({ r: 240, g: 220, b: 180 });
    expect(gains).not.toBeNull();
    const fixed = applyGains({ r: 240, g: 220, b: 180 }, gains!);
    expect(Math.max(fixed.r, fixed.g, fixed.b) - Math.min(fixed.r, fixed.g, fixed.b)).toBeLessThan(0.01);
  });
  it("refuses paper samples that cannot be white paper", () => {
    expect(whiteBalanceGains({ r: 40, g: 40, b: 40 })).toBeNull();
    expect(whiteBalanceGains({ r: 230, g: 60, b: 60 })).toBeNull();
    expect(whiteBalanceGains({ r: 255, g: 255, b: 255 })).toBeNull();
  });
  it("does not read temperature from one skin point, or from skin depth", () => {
    expect(photoSignal({ cheek: { r: 200, g: 150, b: 120 } }, null).temperature).toBeNull();
    const tone = (k: number) => ({ r: toSrgb(0.5 * k), g: toSrgb(0.3 * k), b: toSrgb(0.19 * k) });
    const light = photoSignal({ cheek: tone(1), jaw: tone(1) }, null).temperature!;
    const deep = photoSignal({ cheek: tone(0.25), jaw: tone(0.25) }, null).temperature!;
    expect(Math.abs(light - deep)).toBeLessThan(0.05);
  });
});
