import { expect, test } from "@playwright/test";
import { SEASON_LIST } from "../../data/seasons";

test("filters combine, clear and have an empty state", async ({ page }) => {
  await page.goto("/seasons");
  const cards = page.getByTestId("season-list").getByRole("listitem");
  await expect(cards).toHaveCount(12);
  await page.getByRole("button", { name: "Warm", exact: true }).click();
  await expect(cards).toHaveCount(6);
  await page.getByRole("button", { name: "Soft", exact: true }).click();
  await expect(cards).toHaveCount(2);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(cards.first()).toContainText("Autumn");
  await page.getByRole("button", { name: "Light", exact: true }).click();
  await expect(page.getByText("No season matches these filters")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).first().click();
  await expect(cards).toHaveCount(12);
  await cards.filter({ hasText: "Soft Summer" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Soft Summer");
});

test("every season page is served as static HTML with its own metadata", async ({ request }) => {
  const pages = await Promise.all(SEASON_LIST.map(async (s) => ({ s, res: await request.get(`/seasons/${s.slug}`) })));
  for (const { s, res } of pages) {
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(html).toContain(`<title>${s.name}: palette`);
    for (const c of [...s.palette.main, ...s.careful]) expect(html).toContain(c.hex);
  }
  expect((await request.get("/seasons/missing")).status()).toBe(404);
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/seasons/soft-summer");
  const image = (await (await request.get("/")).text()).match(/property="og:image" content="https?:\/\/[^/]+([^"]+)"/)![1]!;
  expect((await request.get(image)).headers()["content-type"]).toBe("image/png");
});
