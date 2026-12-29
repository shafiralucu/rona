import { expect, test } from "@playwright/test";
import { PERSONAS } from "../unit/personas";
import { fakePortrait, seedResult } from "./helpers";

test("photo stays in the browser through draping, sampling and deletion", async ({ page }) => {
  await seedResult(page, PERSONAS.warmDeepOlive);
  await page.goto("/analysis/photo");
  await page.waitForLoadState("networkidle");

  const requests: Array<{ method: string; url: string; body: number }> = [];
  page.on("request", (r) => requests.push({ method: r.method(), url: r.url(), body: r.postDataBuffer()?.length ?? 0 }));
  const portrait = await fakePortrait(page);
  await page.getByLabel("Photo file").setInputFiles({ name: "face.png", mimeType: "image/png", buffer: portrait });

  const stage = page.getByTestId("stage");
  await expect(stage).toBeVisible();
  await stage.focus();
  await page.getByRole("slider", { name: "Zoom" }).fill("1.5");
  await page.keyboard.press("ArrowLeft");

  await page.getByRole("button", { name: "Try colors" }).first().click();
  await expect(page.getByRole("img", { name: "Your photo with Warm maroon" })).toBeVisible();
  await page.getByRole("button", { name: "Careful colors" }).click();
  await page.getByTestId("drape-colors").getByRole("button", { name: /Pastel blue/ }).click();
  await expect(page.getByRole("img", { name: "Your photo with Pastel blue" })).toBeVisible();
  await page.getByLabel("Compare A and B").check();
  await page.getByRole("button", { name: "Change B" }).click();
  await page.getByRole("button", { name: "Warm Autumn palette" }).click();
  await page.getByTestId("drape-colors").getByRole("button", { name: /Terracotta/ }).click();
  await expect(page.getByRole("img", { name: "Your photo with Terracotta" })).toBeVisible();
  // The face has to stay on screen while colors are being picked, on phones too.
  await page.getByTestId("drape-colors").getByRole("button").last().scrollIntoViewIfNeeded();
  await expect(page.getByRole("img", { name: "Your photo with Pastel blue" })).toBeInViewport({ ratio: 0.95 });
  await expect(page.getByRole("img", { name: "Your photo with Terracotta" })).toBeInViewport({ ratio: 0.95 });

  await page.getByRole("button", { name: "Position", exact: true }).click();
  await page.getByRole("button", { name: "Reset position" }).click();
  await page.getByRole("button", { name: "Samples" }).click();
  const box = (await stage.boundingBox())!;
  const tap = async (name: RegExp, x: number, y: number) => {
    await page.getByRole("group", { name: "Sample points" }).getByRole("button", { name }).click();
    await stage.click({ position: { x: box.width * x, y: box.height * y } });
  };
  await tap(/^Cheek/, 0.4, 0.5);
  await expect(page.getByRole("button", { name: /^Cheek/ })).toContainText("#BF8963");
  await expect(page.getByRole("button", { name: "Add to my result" })).toBeDisabled();
  await tap(/^Forehead/, 0.5, 0.36);
  await tap(/^Natural hair/, 0.26, 0.5);
  await tap(/^White paper/, 0.86, 0.86);
  await expect(page.getByRole("button", { name: /^Cheek/ })).not.toContainText("#BF8963");
  await page.getByLabel("Show the corrected photo").check();
  await expect(page.getByText("CIELAB values")).toBeVisible();
  await page.getByRole("button", { name: "Add to my result" }).click();

  const stored = await page.evaluate(() => JSON.stringify(localStorage));
  expect(stored.length).toBeLessThan(6000);
  expect(stored).not.toMatch(/data:image|base64|blob:/);

  await page.getByRole("button", { name: "Delete photo" }).click();
  await expect(page.getByRole("button", { name: "Choose photo" })).toBeVisible();

  const origin = new URL(page.url()).origin;
  for (const r of requests) {
    expect(r.method, r.url).toBe("GET");
    expect(r.body, r.url).toBe(0);
    expect(r.url.startsWith(origin) || r.url.startsWith("data:"), r.url).toBe(true);
    expect(r.url.length).toBeLessThan(400);
  }
  await page.goto("/result");
  await expect(page.getByText("Color samples from your photo were included")).toBeVisible();
  await expect(page.getByTestId("primary-season")).toHaveText("Deep Autumn");
});

test("a non-image gets a clear error, and the CSP refuses other origins", async ({ page }) => {
  await page.goto("/analysis/photo");
  await page.getByLabel("Photo file").setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
  await expect(page.getByRole("alert").filter({ hasText: "not an image" })).toBeVisible();
  const blocked = await page.evaluate(async () => {
    const violation = new Promise<string>((resolve) => document.addEventListener("securitypolicyviolation", (e) => resolve(e.effectiveDirective), { once: true }));
    await fetch("https://example.com/", { method: "POST", body: "x" }).catch(() => null);
    return violation;
  });
  expect(blocked).toBe("connect-src");
});
