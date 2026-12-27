import { test, expect } from "@playwright/test";

test("registration league requires a topic before platform selection", async ({
  page,
}) => {
  const topic = {
    id: "history-topic",
    grade: 8,
    subject: "History",
    title: "Test topic",
    links: [
      {
        platform: "kahoot",
        difficulty: "easy",
        variant: 1,
        url: "https://example.com/kahoot-easy",
      },
      {
        platform: "kahoot",
        difficulty: "medium",
        variant: 1,
        url: "https://example.com/kahoot-medium",
      },
    ],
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
  ).toHaveAttribute("href", "https://example.com/kahoot-easy");
  await page.getByRole("button", { name: "Medium" }).click();
  await expect(
    page.getByRole("link", { name: /Open Quiz Link/ })
  ).toHaveAttribute("href", "https://example.com/kahoot-medium");
});
