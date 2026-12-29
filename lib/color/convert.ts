export type Rgb = { r: number; g: number; b: number };
export type Lab = { L: number; a: number; b: number };

export const HEX_PATTERN = /^#[0-9A-F]{6}$/;

export const isHex = (value: string): boolean => HEX_PATTERN.test(value);

export function hexToRgb(hex: string): Rgb {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`Invalid HEX: ${hex}`);
  const n = parseInt(hex.slice(1), 16);
  return { r: n >> 16, g: (n >> 8) & 255, b: n & 255 };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const part = (v: number) =>
    Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase();
}

/** sRGB 0-255 channel to linear light 0-1. */
export function toLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Linear light 0-1 to sRGB 0-255 channel. */
export function toSrgb(linear: number): number {
  const c = Math.min(1, Math.max(0, linear));
  return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
}

/** sRGB (D65) to CIELAB with the D65 reference white. */
export function rgbToLab(rgb: Rgb): Lab {
  const r = toLinear(rgb.r);
  const g = toLinear(rgb.g);
  const b = toLinear(rgb.b);
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
  const z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return { L: 116 * y - 16, a: 500 * (x - y), b: 200 * (y - z) };
}

export const hexToLab = (hex: string): Lab => rgbToLab(hexToRgb(hex));

export const labChroma = ({ a, b }: Lab): number => Math.hypot(a, b);

/** Hue angle in degrees, 0-360. */
export const labHue = ({ a, b }: Lab): number => ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;

/** Black or white, whichever reads better on the given color. */
export function readableOn(hex: string): "#FFFFFF" | "#3B1D28" {
  return hexToLab(hex).L > 62 ? "#3B1D28" : "#FFFFFF";
}
