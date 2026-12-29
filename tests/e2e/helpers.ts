import type { Page } from "@playwright/test";
import type { Answers } from "../../lib/color/types";

export async function seedResult(page: Page, answers: Answers) {
  await page.goto("/robots.txt");
  await page.evaluate((value) => {
    localStorage.setItem("rona:result:v1", JSON.stringify({ answers: value, photo: null, savedAt: "2026-01-01T00:00:00.000Z" }));
    localStorage.setItem("rona:quiz:v1", JSON.stringify({ answers: value, step: "review" }));
  }, answers);
}

/** Stand-in for a webcam: a live stream of the given picture, through the real getUserMedia call site. */
export async function fakeWebcam(page: Page, picture: Buffer) {
  await page.addInitScript((base64) => {
    navigator.mediaDevices.getUserMedia = async () => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d")!;
      const draw = () => { ctx.fillStyle = "#d9d5cb"; ctx.fillRect(0, 0, 1280, 720); ctx.drawImage(image, 352, 0, 576, 720); };
      draw();
      setInterval(draw, 50);
      const stream = canvas.captureStream(20);
      (window as unknown as { testStream: MediaStream }).testStream = stream;
      return stream;
    };
  }, picture.toString("base64"));
}

export async function seedQuiz(page: Page, answers: Answers, step: string) {
  await page.goto("/robots.txt");
  await page.evaluate((value) => localStorage.setItem("rona:quiz:v1", JSON.stringify(value)), { answers, step });
}

/** A drawn stand-in portrait with a sheet of slightly yellow paper. No real person involved. */
export async function fakePortrait(page: Page): Promise<Buffer> {
  const other = await page.context().newPage();
  await other.setViewportSize({ width: 600, height: 750 });
  await other.setContent(`<meta name="viewport" content="width=600"><body style="margin:0"><svg width="600" height="750" viewBox="0 0 600 750">
    <rect width="600" height="750" fill="#d9d5cb"/><path d="M300 90c-120 0-165 90-165 200v170h330V290c0-110-45-200-165-200z" fill="#2a1f1b"/>
    <path d="M245 430h110v120H245z" fill="#a87650"/><path d="M40 750c10-150 120-190 205-205 20 40 90 40 110 0 85 15 195 55 205 205z" fill="#c9c9cc"/>
    <ellipse cx="300" cy="320" rx="115" ry="150" fill="#bf8963"/><path d="M185 290c10-90 60-120 115-120s105 30 115 120c-40-50-75-70-115-70s-75 20-115 70z" fill="#2a1f1b"/>
    <path d="M228 288c14-9 36-9 50 0M322 288c14-9 36-9 50 0" stroke="#2a1f1b" stroke-width="10" fill="none"/>
    <circle cx="255" cy="315" r="13" fill="#43291d"/><circle cx="345" cy="315" r="13" fill="#43291d"/><path d="M265 400c20 16 50 16 70 0" stroke="#8d4a40" stroke-width="9" fill="none"/>
    <rect x="455" y="560" width="130" height="170" fill="#f0e6cc"/></svg></body>`);
  const buffer = await other.screenshot({ type: "png" });
  await other.close();
  return buffer;
}
