import { expect, test, type Page } from "@playwright/test";
import { PERSONAS } from "../unit/personas";
import { readFileSync } from "node:fs";
import { fakePortrait, fakeWebcam, seedQuiz, seedResult } from "./helpers";

const SIZES = { mobile: { width: 390, height: 844 }, desktop: { width: 1440, height: 900 } };

for (const [size, viewport] of Object.entries(SIZES)) {
  const shoot = async (page: Page, name: string, fullPage = true) => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    await page.screenshot({ path: `screenshots/${size}-${name}.png`, fullPage });
  };
  test.describe(size, () => {
    test.use({ viewport });
    for (const [name, path] of [["home", "/"], ["seasons", "/seasons"], ["season-detail", "/seasons/deep-autumn"], ["guide", "/guide"], ["analysis", "/analysis"], ["questions", "/analysis/questions"], ["photo-empty", "/analysis/photo"]] as const) {
      test(name, async ({ page }) => { await page.goto(path); await shoot(page, name); });
    }
    test("quiz", async ({ page }) => {
      for (const step of ["skin-depth", "contrast", "drape-coral", "review"]) {
        await seedQuiz(page, PERSONAS.warmLight, step);
        await page.goto("/analysis/questions");
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await shoot(page, `quiz-${step}`, step === "review");
      }
    });
    test("result", async ({ page }) => {
      await seedResult(page, PERSONAS.coolSoft);
      await page.goto("/result");
      await shoot(page, "result");
      await seedResult(page, PERSONAS.neutralSoft);
      await page.goto("/result");
      await shoot(page, "result-low", false);
    });
    test("scan", async ({ page }) => {
      await fakeWebcam(page, await fakePortrait(page));
      await page.goto("/analysis");
      await page.getByRole("button", { name: "Open camera" }).click();
      await expect(page.getByText("Face the window. Fit your face")).toBeVisible();
      await shoot(page, "scan-camera", false);
      await page.getByRole("button", { name: "Take photo" }).click();
      await expect(page.getByTestId("scan-colors")).toBeVisible({ timeout: 30_000 });
      await shoot(page, "scan-check");
      await page.getByRole("button", { name: "See my result" }).click();
      await expect(page.getByTestId("explanation")).toBeVisible();
      await shoot(page, "scan-result");
      await page.goto("/analysis");
      await page.getByLabel("Photo file").setInputFiles({ name: "face.jpg", mimeType: "image/jpeg", buffer: readFileSync("node_modules/@vladmandic/face-api/demo/sample2.jpg") });
      await expect(page.getByTestId("scan-colors")).toBeVisible({ timeout: 30_000 });
      await shoot(page, "scan-real-face");
    });
    test("studio", async ({ page }) => {
      await seedResult(page, PERSONAS.warmDeepOlive);
      await page.goto("/analysis/photo");
      await page.getByLabel("Photo file").setInputFiles({ name: "a.png", mimeType: "image/png", buffer: await fakePortrait(page) });
      await page.getByRole("button", { name: "Try colors" }).first().click();
      await shoot(page, "studio-drape");
      await page.getByLabel("Compare A and B").check();
      await shoot(page, "studio-ab", false);
      await page.getByRole("button", { name: "Samples" }).click();
      const stage = page.getByTestId("stage");
      const box = (await stage.boundingBox())!;
      await stage.click({ position: { x: box.width * 0.4, y: box.height * 0.5 } });
      await shoot(page, "studio-points");
    });
  });
}
test("cards", async ({ page }) => {
  await seedResult(page, PERSONAS.coolSoft);
  await page.goto("/result");
  for (const [name, file] of [["Download Story card", "card-story"], ["Download palette card", "card-palette"]] as const) {
    const waiting = page.waitForEvent("download");
    await page.getByRole("button", { name }).click();
    await (await waiting).saveAs(`screenshots/${file}.png`);
  }
});
