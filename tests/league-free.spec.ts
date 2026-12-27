import { test, expect } from "@playwright/test";

const topic = {
  id: "topic-1",
  grade: 8,
  subject: "History",
  title: "Test topic",
  links: [
    {
      platform: "bamboozle",
      difficulty: "easy",
      variant: 1,
      url: "https://www.bamboozle.com/game/123",
    },
  ],
};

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

test("free league selects a grade/topic and opens its Bamboozle link", async ({
  page,
}) => {
  await page.route("**/api/topics*", (route) =>
    route.fulfill({ json: [topic] })
  );

  await page.goto("/league/free");
  await expect(page.locator("select").first()).toBeVisible();
  await page.getByRole("button", { name: /Test topic/ }).click();

  const bamboozleLink = page.getByRole("link", {
    name: "Open Bamboozle Link",
  });
  await expect(bamboozleLink).toHaveAttribute("href", topic.links[0].url);
  await expect(page.getByText("Our site itself")).toHaveCount(0);
});

test("free league explains when a topic has no Bamboozle link", async ({
  page,
}) => {
  await page.route("**/api/topics*", (route) =>
    route.fulfill({ json: [{ ...topic, links: [] }] })
  );

  await page.goto("/league/free");
  await page.getByRole("button", { name: /Test topic/ }).click();
  await expect(
    page.getByText("No link has been added for this topic yet.")
  ).toBeVisible();
});

test("registered league offers Bamboozle alongside the other platforms", async ({
  page,
}) => {
  const topicWithVariants = {
    ...topic,
    links: [
      ...topic.links,
      {
        platform: "bamboozle",
        difficulty: "easy",
        variant: 2,
        url: "https://www.bamboozle.com/game/456",
      },
    ],
  };
  await page.route("**/api/topics*", (route) =>
    route.fulfill({ json: [topicWithVariants] })
  );

  await page.goto("/league/pro");
  await page.getByRole("button", { name: /Test topic/ }).click();
  await page.getByRole("button", { name: /Bamboozle/ }).click();

  await expect(page.getByRole("button", { name: "Easy" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Medium" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Hard" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "1" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await page.getByRole("button", { name: "2" }).click();
  await expect(page.getByRole("link", { name: "Open Quiz Link" })).toHaveAttribute(
    "href",
    topicWithVariants.links[1].url
  );
});
