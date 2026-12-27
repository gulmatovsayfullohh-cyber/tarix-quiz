import { test, expect } from "@playwright/test";

test.beforeEach(async ({ context }) => {
  await context.addCookies([
    {
      name: "app_lang",
      value: "en",
      domain: "127.0.0.1",
      path: "/",
    },
  ]);
});

test("language, mobile navigation, and Continue controls respond", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Select language" }).click();
  await page.getByRole("button", { name: /Русский/ }).click();
  await expect(
    page.getByRole("button", { name: "Select language" })
  ).toContainText("RU");

  const menuButton = page.getByRole("button", { name: "Toggle menu" });
  await menuButton.click();
  const mobileNavigation = page.getByRole("navigation", {
    name: "Mobile navigation",
  });
  await expect(mobileNavigation).toBeVisible();
  await mobileNavigation.getByRole("link", { name: "Тест" }).click();
  await expect(page).toHaveURL(/\/ru#quiz$/);
  await expect(mobileNavigation).toHaveCount(0);

  await page.locator("header").getByRole("link", { name: "Продолжить" }).click();
  await expect(page).toHaveURL(/\/grades$/);
});

test("solo test opens the selected admin-managed difficulty link without showing question totals", async ({
  page,
}) => {
  const soloTopic = {
    id: "solo-test-topic",
    grade: 8,
    subject: "O'zbekiston tarixi",
    title: "Button test",
    links: [
      { platform: "solo", difficulty: "easy", variant: 1, url: "https://example.com/easy" },
      { platform: "solo", difficulty: "medium", variant: 1, url: "https://example.com/medium" },
      { platform: "solo", difficulty: "hard", variant: 1, url: "https://example.com/hard" },
    ],
  };
  await page.route("**/api/topics*", (route) => route.fulfill({ json: [soloTopic] }));

  await page.goto(
    `/grades/8/${encodeURIComponent("O'zbekiston tarixi")}/${encodeURIComponent("Button test")}`
  );
  await page.getByRole("button", { name: "Medium" }).click();
  await expect(
    page.getByRole("link", { name: /Open Quiz Link/ })
  ).toHaveAttribute("href", "https://example.com/medium");
  await expect(page.getByText(/questions? total/i)).toHaveCount(0);
});

test("topic loading controls recover after a request failure", async ({
  page,
}) => {
  let topicRequests = 0;
  await page.route("**/api/topics*", async (route) => {
    topicRequests += 1;
    if (topicRequests <= 2) {
      await route.fulfill({ status: 503, json: { error: "Unavailable" } });
      return;
    }
    await route.fulfill({
      json: [
        {
          id: "retry-topic",
          grade: 8,
          subject: "History",
          title: "Retry topic",
          links: [
            { platform: "bamboozle", difficulty: "easy", variant: 1, url: "https://example.com/game" },
            { platform: "solo", difficulty: "easy", variant: 1, url: "https://example.com/solo" },
          ],
        },
      ],
    });
  });

  await page.goto("/league/free");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: /Retry topic/ })).toBeVisible();
  expect(topicRequests).toBe(3);

});
