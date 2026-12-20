import { test, expect } from "@playwright/test";

test("registration league requires a topic before platform selection", async ({
  page,
}) => {
  const topic = {
    id: "history-topic",
    grade: 8,
    subject: "History",
    title: "Test topic",
    questionCount: 3,
    kahoot_url: "https://example.com/kahoot",
  };
  await page.route("**/api/topics*", (route) =>
    route.fulfill({ json: [topic] })
  );

  await page.goto("/league/pro");
  await expect(page.getByRole("button", { name: "Kahoot" })).toHaveCount(0);
  await page.getByRole("button", { name: /Test topic/ }).click();
  await expect(page.getByRole("button", { name: "Kahoot" })).toBeVisible();
  await page.getByRole("button", { name: "Kahoot" }).click();
  await expect(page.getByRole("heading", { name: "Test topic" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Open Quiz Link/ })
  ).toHaveAttribute("href", "https://example.com/kahoot");
});

test("Ruchnoy shows its teacher-led description and localized Duel tab", async ({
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

  await page.goto("/league/ruchnoy");
  await expect(page.getByRole("heading", { name: "Ручная лига" })).toBeVisible();
  await expect(page.locator("aside")).toContainText(
    "Учитель проводит жеребьёвку, ведёт турнирную сетку и таблицу результатов."
  );
  await expect(page.getByRole("button", { name: "Дуэль" })).toBeVisible();
  await expect(page.locator("aside")).not.toContainText("2 Groups");
});
