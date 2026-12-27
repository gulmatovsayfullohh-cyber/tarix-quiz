import { test, expect } from "@playwright/test";

test("the first page follows the language from the request cookie", async ({
  context,
  page,
}) => {
  await context.addCookies([
    {
      name: "app_lang",
      value: "ru",
      domain: "127.0.0.1",
      path: "/",
    },
  ]);

  const response = await page.goto("/");
  if (!response) throw new Error("The landing page did not return a response.");
  const html = await response.text();
  expect(html).toContain("Продолжить");
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  expect(html).not.toContain(">Guest<");
});
