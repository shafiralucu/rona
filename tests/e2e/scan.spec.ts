import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fakePortrait, fakeWebcam } from "./helpers";

// Sample photo shipped with the face detection package: a real face, in uneven indoor light.
const REAL_FACE = readFileSync("node_modules/@vladmandic/face-api/demo/sample2.jpg");

// Face detection runs without a graphics card here, which takes far longer than on a phone.
test.describe.configure({ timeout: 120_000 });

const NO_CAMERA = "Playwright's WebKit has no camera API on Windows. Real Safari does.";

async function audit(page: Page) {
  await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}

test("webcam to result: reminders, capture, measured colors, studio, no photo leaves", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", NO_CAMERA);
  await fakeWebcam(page, await fakePortrait(page));
  await page.goto("/analysis");
  await expect(page.getByText("Use daylight", { exact: true })).toBeVisible();
  await expect(page.getByText("Wear a plain white or light grey top")).toBeVisible();

  const requests: Array<{ method: string; url: string; body: number }> = [];
  page.on("request", (r) => requests.push({ method: r.method(), url: r.url(), body: r.postDataBuffer()?.length ?? 0 }));
  await page.getByRole("button", { name: "Open camera" }).click();
  await expect(page.getByText("Face the window. Fit your face")).toBeVisible();
  await audit(page);
  await expect(page.getByRole("button", { name: "Take photo" })).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Take photo" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Check your photo" })).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(() => (window as unknown as { testStream: MediaStream }).testStream.getTracks().every((t) => t.readyState === "ended"))).toBe(true);
  await expect(page.getByTestId("scan-ok")).toBeVisible();
  const skin = (await page.getByTestId("scan-colors").getByRole("listitem").first().innerText()).match(/#([0-9A-F]{6})/)![1]!;
  for (const [i, want] of [0xbf, 0x89, 0x63].entries()) expect(Math.abs(parseInt(skin.slice(i * 2, i * 2 + 2), 16) - want), skin).toBeLessThan(12);
  await audit(page);
  await page.getByRole("button", { name: "Move the dots" }).click();
  await page.getByRole("button", { name: "Forehead" }).click();
  await audit(page);

  await page.getByRole("button", { name: "See my result" }).click();
  await expect(page).toHaveURL(/\/result$/);
  await expect(page.getByTestId("primary-season")).toBeInViewport();
  await expect(page.getByTestId("base-shades").getByRole("listitem")).toHaveCount(3);
  await expect(page.getByTestId("base-shades")).toContainText("Tan");
  await expect(page.getByRole("main").getByText("They are not a professional color analysis or medical advice.")).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.getByTestId("confidence")).not.toHaveText("High");
  await expect(page.getByTestId("explanation")).toContainText("What we measured in your photo");
  await audit(page);
  const season = await page.getByTestId("primary-season").innerText();

  const stored = await page.evaluate(() => JSON.stringify(localStorage));
  expect(stored.length).toBeLessThan(500);
  expect(stored).not.toMatch(/data:image|base64|blob:/);
  const origin = new URL(page.url()).origin;
  for (const r of requests) {
    expect(r.method, r.url).toBe("GET");
    expect(r.body, r.url).toBe(0);
    expect(r.url.startsWith(origin) || /^(data|blob):/.test(r.url), r.url).toBe(true);
  }

  // The studio opens the same photo without asking again. A reload forgets it.
  await page.getByRole("link", { name: "Try both in the photo studio" }).click();
  await expect(page.getByTestId("stage")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Choose photo" })).toBeVisible();
  await page.goto("/result");
  await expect(page.getByTestId("primary-season")).toHaveText(season);
  await page.getByRole("button", { name: "Use another photo" }).click();
  await expect(page.getByRole("button", { name: "Open camera" })).toBeVisible();
});

test("uploaded photo of a real face is found, and poor light is reported", async ({ page }) => {
  await page.goto("/analysis");
  await page.getByLabel("Photo file").setInputFiles({ name: "face.jpg", mimeType: "image/jpeg", buffer: REAL_FACE });
  await expect(page.getByRole("heading", { level: 1, name: "Check your photo" })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("scan-warnings")).toBeVisible();
  await expect(page.getByTestId("scan-colors")).toContainText("#");
});

test("no face, wrong file and blocked camera all explain what to do", async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: async () => { throw new DOMException("no", "NotAllowedError"); } } }); });
  await page.goto("/analysis");
  await page.getByRole("button", { name: "Open camera" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Camera access is blocked" })).toBeVisible();
  await page.getByLabel("Photo file").setInputFiles({ name: "a.txt", mimeType: "text/plain", buffer: Buffer.from("hi") });
  await expect(page.getByRole("alert").filter({ hasText: "not an image" })).toBeVisible();

  const blank = await page.context().newPage();
  await blank.setContent("<body style='background:#cdd3d6'>");
  const wall = await blank.screenshot();
  await blank.close();
  await page.getByLabel("Photo file").setInputFiles({ name: "wall.png", mimeType: "image/png", buffer: wall });
  await expect(page.getByRole("heading", { level: 1, name: "We could not find a face" })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("button", { name: "See my result" })).toHaveCount(0);
  await audit(page);
  await page.getByRole("button", { name: "Use another photo" }).click();
  await expect(page.getByRole("button", { name: "Open camera" })).toBeVisible();
});

test("without live camera support the phone camera app opens instead", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "mediaDevices", { value: undefined }));
  await page.goto("/analysis");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Open camera" }).click();
  expect(await (await chooser).element().getAttribute("capture")).toBe("user");
});

test("the shutter button fits on a small laptop screen", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", NO_CAMERA);
  await page.setViewportSize({ width: 1366, height: 640 });
  await fakeWebcam(page, await fakePortrait(page));
  await page.goto("/analysis");
  await page.getByRole("button", { name: "Open camera" }).click();
  const button = page.getByRole("button", { name: "Take photo" });
  await expect(button).toBeEnabled();
  const box = (await button.boundingBox())!;
  expect(box.y + box.height).toBeLessThan(640 - 8);
});
