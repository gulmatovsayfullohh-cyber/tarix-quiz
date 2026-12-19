import { test, expect } from "@playwright/test";

test("server renders the first page in the language from the request cookie", async ({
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
  expect(html).toContain('<html lang="ru"');
  expect(html).toContain("Продолжить");
  expect(html).not.toContain(">Guest<");
});
