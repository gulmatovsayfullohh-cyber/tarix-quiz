import { test, expect } from "@playwright/test";

const question = {
  id: "button-test-question",
  fan: "History",
  mavzu: "Button test",
  savol: "Which answer should be selected?",
  variantlar: ["Correct answer", "Wrong answer one", "Wrong answer two", "Wrong answer three"],
  sinf: 8,
  lang: "en",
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

test("question count, quiz answer, progress animation, and retry controls work", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.route("**/api/questions*", (route) =>
    route.fulfill({ json: { questions: [question], total: 1 } })
  );
  await page.route("**/api/quiz/check", async (route) => {
    const body = route.request().postDataJSON() as {
      selectedOriginalIndex: number;
    };
    await route.fulfill({
      json: {
        correct: true,
        correctOriginalIndex: body.selectedOriginalIndex,
        correctText: "Correct answer",
        explanation: "Answer checked.",
      },
    });
  });
  await page.route("**/api/results", (route) =>
    route.fulfill({ json: { success: true } })
  );

  await page.goto(
    `/grades/8/${encodeURIComponent("O'zbekiston tarixi")}/${encodeURIComponent("Button test")}`
  );
  await page.locator(".grid button").first().click();
  await expect(page).toHaveURL(/\/quiz$/);
  await expect(page.getByText(question.savol)).toBeVisible();
  await expect(page.locator(".progress-track")).toBeVisible();
  await expect
    .poll(() =>
      page.locator(".brutal-card.animate-fade-in").first().evaluate(
        (element) => getComputedStyle(element).animationName
      )
    )
    .toBe("fade-in-up");

  await page.locator(".quiz-opt-btn").first().click();
  await expect(page.locator(".quiz-opt-btn.answer-correct")).toBeVisible();
  await expect(page.getByRole("button", { name: /See results/ })).toBeVisible();
  await page.waitForURL(/\/natija$/);
  await expect(page.getByRole("heading", { name: "Quiz completed!" })).toBeVisible();

  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page).toHaveURL(/\/quiz$/);
  expect(pageErrors).toEqual([]);
});

test("topic and question loading controls recover after a request failure", async ({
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
          questionCount: 1,
          bamboozle_url: "https://example.com/game",
        },
      ],
    });
  });

  await page.goto("/league/free");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: /Retry topic/ })).toBeVisible();
  expect(topicRequests).toBe(3);

  let questionRequests = 0;
  await page.route("**/api/questions*", async (route) => {
    questionRequests += 1;
    if (questionRequests <= 2) {
      await route.fulfill({ status: 503, json: { error: "Unavailable" } });
      return;
    }
    await route.fulfill({ json: { questions: [question], total: 1 } });
  });

  await page.goto(
    `/grades/8/${encodeURIComponent("O'zbekiston tarixi")}/${encodeURIComponent("Button test")}`
  );
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.locator(".grid button").first()).toBeVisible();
  expect(questionRequests).toBe(3);
});
