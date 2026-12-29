import { expect, test } from "@playwright/test";
import { PERSONAS } from "../unit/personas";
import { seedResult } from "./helpers";

test("every page opens at the top, also when the last one was scrolled down", async ({ page }) => {
  await seedResult(page, PERSONAS.coolSoft);
  await page.goto("/");
  for (const [name, path] of [["My result", "/result"], ["Guide", "/guide"], ["12 seasons", "/seasons"], ["Photo studio", "/analysis/photo"], ["Start the test", "/analysis"], ["My result", "/result"]] as const) {
    await page.getByRole("contentinfo").getByRole("link", { name }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => window.scrollY), path).toBe(0);
  }
  await page.goto("/seasons");
  await page.getByRole("link", { name: /Bright Winter/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bright Winter");
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("the footer links to Instagram and Threads", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "@shfrly on Instagram" })).toHaveAttribute("href", "https://www.instagram.com/shfrly");
  await expect(footer.getByRole("link", { name: "@shfrly on Threads" })).toHaveAttribute("href", "https://www.threads.com/@shfrly");
});
