import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { PERSONAS } from "../unit/personas";
import { fakePortrait, seedQuiz, seedResult } from "./helpers";

async function audit(page: Page) {
  await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => `${n.target} ${n.failureSummary?.split("\n")[1] ?? ""}`).join(" | ")}`)).toEqual([]);
  for (const width of [page.viewportSize()!.width, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(0);
  }
}

for (const path of ["/", "/seasons", "/seasons/soft-summer", "/seasons/bright-winter", "/guide", "/analysis", "/analysis/questions", "/analysis/photo", "/result", "/missing"]) {
  test(`accessible and no overflow: ${path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("404")) errors.push(m.text()); });
    await page.goto(path);
    await audit(page);
    expect(errors).toEqual([]);
  });
}
for (const step of ["skin-depth", "contrast", "jewelry", "drape-white", "drape-dark", "review"]) {
  test(`accessible quiz step: ${step}`, async ({ page }) => {
    await seedQuiz(page, PERSONAS.warmLight, step);
    await page.goto("/analysis/questions");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await audit(page);
  });
}
for (const [name, answers] of Object.entries(PERSONAS)) {
  test(`accessible result: ${name}`, async ({ page }) => {
    await seedResult(page, answers);
    await page.goto("/result");
    await expect(page.getByTestId("primary-season")).toBeVisible();
    await audit(page);
  });
}
test("accessible studio with a photo", async ({ page }) => {
  await page.goto("/analysis/photo");
  await page.getByLabel("Photo file").setInputFiles({ name: "a.png", mimeType: "image/png", buffer: await fakePortrait(page) });
  for (const mode of ["Position", "Try colors", "Samples"]) {
    await page.getByRole("group", { name: "Studio mode" }).getByRole("button", { name: mode }).click();
    await audit(page);
  }
});
