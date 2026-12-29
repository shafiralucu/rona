import { bestColors } from "@/data/seasons";
import type { Season, Swatch } from "@/data/season-types";
import { axisReading } from "@/lib/color/explain";
import type { Profile } from "@/lib/color/types";
import { BRAND } from "@/lib/site";

const INK = "#3B1D28";
const MUTED = "#7A5A66";
const PINK = "#FBDCE3";
const LINE = "#F1D3DB";

type Fonts = { display: string; sans: string; mono: string };

async function loadFonts(): Promise<Fonts> {
  const css = getComputedStyle(document.documentElement);
  const family = (name: string, fallback: string) => `${css.getPropertyValue(name).trim() || fallback}, ${fallback}`;
  const fonts = { display: family("--font-fraunces", "serif"), sans: family("--font-jakarta", "sans-serif"), mono: family("--font-plex", "monospace") };
  await Promise.all([`500 80px ${fonts.display}`, `600 30px ${fonts.sans}`, `400 30px ${fonts.sans}`, `400 24px ${fonts.mono}`].map((f) => document.fonts.load(f)));
  return fonts;
}

function canvas(width: number, height: number) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  const ctx = el.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  return { el, ctx };
}

/** Draw text, stepping the size down until it fits. */
function fit(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, size: number, font: (px: number) => string) {
  let px = size;
  do { ctx.font = font(px); px -= 1; } while (ctx.measureText(text).width > maxWidth && px > 12);
  ctx.fillText(text, x, y);
}

function arch(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const r = w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + h - 28);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, 0);
  ctx.lineTo(x + w, y + h - 28);
  ctx.arcTo(x + w, y + h, x + w - 28, y + h, 28);
  ctx.lineTo(x + 28, y + h);
  ctx.arcTo(x, y + h, x, y + h - 28, 28);
  ctx.closePath();
}

function block(ctx: CanvasRenderingContext2D, swatch: Swatch, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = swatch.hex;
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.12)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function brandMark(ctx: CanvasRenderingContext2D, fonts: Fonts, x: number, y: number) {
  ctx.fillStyle = "#9E2A4B";
  ctx.font = `600 52px ${fonts.display}`;
  ctx.fillText(BRAND, x, y);
}

export async function drawShareCard(season: Season, profile: Profile): Promise<HTMLCanvasElement> {
  const fonts = await loadFonts();
  const W = 1080;
  const { el, ctx } = canvas(W, 1920);
  ctx.fillStyle = PINK;
  ctx.fillRect(0, 0, W, 1920);
  ctx.textAlign = "center";

  ctx.fillStyle = INK;
  ctx.font = `600 42px ${fonts.sans}`;
  ctx.fillText("My personal color", W / 2, 190);

  arch(ctx, 90, 250, 900, 1370);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = season.accent.hex;
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = INK;
  fit(ctx, season.name, W / 2, 600, 760, 128, (px) => `500 ${px}px ${fonts.display}`);
  ctx.fillStyle = "#BE365B";
  fit(ctx, season.tagline, W / 2, 676, 740, 40, (px) => `600 ${px}px ${fonts.sans}`);

  const picks = [...season.palette.main.slice(0, 8), ...season.palette.accents.slice(0, 2), ...season.palette.neutrals.slice(3, 5)];
  picks.forEach((swatch, i) => {
    const x = 152 + (i % 4) * 200;
    const y = 750 + Math.floor(i / 4) * 236;
    block(ctx, swatch, x, y, 176, 176, 26);
    ctx.fillStyle = MUTED;
    ctx.font = `400 24px ${fonts.mono}`;
    ctx.fillText(swatch.hex, x + 88, y + 210);
  });

  ctx.fillStyle = INK;
  const reading = `Temperature ${axisReading("temperature", profile.temperature)}, depth ${axisReading("value", profile.value)}, clarity ${axisReading("chroma", profile.chroma)}`;
  fit(ctx, reading, W / 2, 1540, 780, 32, (px) => `600 ${px}px ${fonts.sans}`);

  brandMark(ctx, fonts, W / 2, 1745);
  ctx.fillStyle = MUTED;
  ctx.font = `400 30px ${fonts.sans}`;
  ctx.fillText("Personal color test for Indonesian skin", W / 2, 1798);
  return el;
}

export async function drawPaletteCard(season: Season): Promise<HTMLCanvasElement> {
  const fonts = await loadFonts();
  const { el, ctx } = canvas(1200, 1640);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, 1200, 1640);
  ctx.fillStyle = PINK;
  ctx.fillRect(0, 0, 1200, 20);

  ctx.fillStyle = INK;
  ctx.font = `500 88px ${fonts.display}`;
  ctx.fillText(season.name, 70, 150);
  ctx.fillStyle = MUTED;
  ctx.font = `400 32px ${fonts.sans}`;
  ctx.fillText(season.axisDescription, 72, 205);

  bestColors(season).forEach((swatch, i) => {
    const x = 70 + (i % 4) * 270;
    const y = 255 + Math.floor(i / 4) * 212;
    block(ctx, swatch, x, y, 250, 124, 20);
    ctx.fillStyle = INK;
    fit(ctx, swatch.name, x + 4, y + 158, 242, 25, (px) => `600 ${px}px ${fonts.sans}`);
    ctx.fillStyle = MUTED;
    ctx.font = `400 22px ${fonts.mono}`;
    ctx.fillText(swatch.hex, x + 4, y + 187);
  });

  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(70, 1540);
  ctx.lineTo(1130, 1540);
  ctx.stroke();
  brandMark(ctx, fonts, 70, 1600);
  ctx.textAlign = "right";
  ctx.fillStyle = MUTED;
  ctx.font = `400 26px ${fonts.sans}`;
  ctx.fillText("Check with real fabric in daylight", 1130, 1596);
  return el;
}

export async function downloadCanvas(el: HTMLCanvasElement, filename: string): Promise<void> {
  const blob = await new Promise<Blob | null>((resolve) => el.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("PNG export failed");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
