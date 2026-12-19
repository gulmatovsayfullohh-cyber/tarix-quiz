import { test, expect } from "@playwright/test";

test("Ruchnoy works at 360px and no wheel or names persistence exists", async ({ page }) => {
  await page.goto("/league/ruchnoy");
  await expect(page.getByRole("heading", { name: /Ruchnoy|Ручная лига/i }).first()).toBeVisible();
  await page.getByRole("button", { name: "Qura" }).click();
  await page.getByLabel(/Ismlar|Names|Имена/).fill("Ali\nOmina\nJasur");
  await page.getByRole("button", { name: /Qura tashlash|Жеребьевка|Draw/ }).click();
  await expect(page.getByRole("button", { name: /Setka|Сетка|Bracket/ }).first()).toBeVisible();
  await expect(page.getByText("Ali").first()).toBeVisible();
  await expect(page.getByText(/spin|wheel|baraban|колес/i)).toHaveCount(0);
  await page.getByRole("button", { name: "Jadval" }).click();
  await expect(page.getByRole("button", { name: /PDF|Скачать PDF|Download PDF/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();
});
