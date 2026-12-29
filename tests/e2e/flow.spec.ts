import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { QUESTIONS } from "../../data/questions";
import type { Answers } from "../../lib/color/types";
import { PERSONAS } from "../unit/personas";
import { seedResult } from "./helpers";

async function answer(page: Page, id: string, answers: Answers) {
  const question = QUESTIONS.find((q) => q.id === id)!;
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(question.title);
  await page.locator(`input[name="${id}"][value="${answers[id]!.option}"]`).check({ force: true });
  if (answers[id]!.strength === "slight") await page.getByRole("button", { name: "Slight" }).click();
}
const next = (page: Page) => page.getByRole("button", { name: /^(Next|Finish)$/ }).click();
const pngSize = (path: string) => { const b = readFileSync(path); return [b.subarray(1, 4).toString(), b.readUInt32BE(16), b.readUInt32BE(20)]; };

test("quiz to result: refresh, back, edit, result, retake", async ({ page }) => {
  const persona = PERSONAS.warmDeepOlive;
  await page.goto("/");
  await page.getByRole("link", { name: "Start the test" }).first().click();
  await page.getByRole("link", { name: "Answer questions instead" }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();

  const ids = QUESTIONS.map((q) => q.id).filter((id) => persona[id]);
  await expect(page.getByRole("button", { name: "Next", exact: true })).toBeDisabled();
  for (const [i, id] of ids.entries()) {
    await answer(page, id, persona);
    if (i === 4) {
      await page.waitForTimeout(300); // WebKit writes localStorage to disk a moment later.
      await page.reload();
      await expect(page.locator(`input[name="${id}"][value="${persona[id]!.option}"]`)).toBeChecked();
      await page.getByRole("button", { name: "Back", exact: true }).click();
      await expect(page.locator(`input[name="${ids[3]}"]:checked`)).toHaveValue(persona[ids[3]!]!.option);
      await next(page);
    }
    await next(page);
  }

  await expect(page.getByRole("heading", { name: "Check your answers" })).toBeVisible();
  await expect(page.getByText("What color is your natural hair")).toHaveCount(0);
  await page.getByRole("button", { name: "Change answer: Coral or fuchsia?" }).click();
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await page.getByRole("button", { name: "Back to summary" }).click();
  await page.getByRole("button", { name: "See my result" }).click();

  await expect(page).toHaveURL(/\/result$/);
  await expect(page.getByTestId("primary-season")).toHaveText("Deep Autumn");
  await expect(page.getByTestId("runner-up")).toHaveText("Warm Autumn");
  await expect(page.getByTestId("confidence")).toHaveText("High");
  await expect(page.getByTestId("olive")).toBeVisible();
  await expect(page.getByTestId("explanation")).toContainText("coral over fuchsia");
  await page.reload();
  await expect(page.getByTestId("primary-season")).toHaveText("Deep Autumn");

  await page.getByRole("button", { name: "Retake the test" }).click();
  await expect(page.getByRole("button", { name: "Start", exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("rona:quiz:v1"))).toBeNull();
});

test("copy HEX, download both cards, open a shared link", async ({ page, context, browserName }) => {
  test.skip(browserName === "webkit", "Reading the clipboard back needs a permission only Chrome has.");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await seedResult(page, PERSONAS.coolSoft);
  await page.goto("/result");
  await page.getByRole("button", { name: "Copy HEX Dusty rose, #BC8F98" }).click();
  await expect(page.getByRole("status").filter({ hasText: "HEX copied: #BC8F98" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("#BC8F98");

  for (const [name, w, h] of [["Download Story card", 1080, 1920], ["Download palette card", 1200, 1640]] as const) {
    const waiting = page.waitForEvent("download");
    await page.getByRole("button", { name }).click();
    expect(pngSize(await (await waiting).path())).toEqual(["PNG", w, h]);
  }

  await page.getByRole("button", { name: "Copy result link" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Result link copied" })).toBeVisible();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toMatch(/\/result#s=soft-summer&a=-?\d+,-?\d+,-?\d+,-?\d+$/);
  const other = await context.browser()!.newContext();
  const guest = await other.newPage();
  await guest.goto(url);
  await expect(guest.getByTestId("primary-season")).toHaveText("Soft Summer");
  await expect(guest.getByText("Someone shared this result with you.")).toBeVisible();
  await expect(guest.getByTestId("confidence")).toHaveCount(0);
  await other.close();
});

test("low confidence points to the studio, empty and broken results explain themselves", async ({ page }) => {
  await page.goto("/result");
  await expect(page.getByRole("heading", { name: "No result yet" })).toBeVisible();
  await page.goto("/result#s=soft-autumn&a=oops");
  await page.reload();
  await expect(page.getByRole("heading", { name: "This result link does not work" })).toBeVisible();
  await seedResult(page, PERSONAS.neutralSoft);
  await page.goto("/result");
  await expect(page.getByTestId("confidence")).toHaveText("Needs another drape");
  await page.getByRole("link", { name: "Compare the two palettes" }).click();
  await expect(page).toHaveURL(/\/analysis\/photo$/);
  await expect(page.getByText("Your palettes are loaded: Soft Autumn and Soft Summer.")).toBeVisible();
});

test("quiz works by keyboard, including the full-screen color", async ({ page }) => {
  await page.goto("/robots.txt");
  await page.evaluate(() => localStorage.setItem("rona:quiz:v1", JSON.stringify({ answers: {}, step: "drape-coral" })));
  await page.goto("/analysis/questions");
  await page.locator('input[value="a"]').focus();
  await page.keyboard.press("Space");
  await expect(page.locator('input[value="a"]')).toBeChecked();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator('input[value="b"]')).toBeChecked();
  await page.getByRole("button", { name: "Fill the screen with this color" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Coral");
  await dialog.getByRole("button", { name: "Switch color" }).click();
  await expect(dialog).toContainText("Fuchsia");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});
