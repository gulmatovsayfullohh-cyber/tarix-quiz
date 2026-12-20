import { test, expect } from "@playwright/test";

const topic = {
  id: "topic-1",
  grade: 8,
  subject: "History",
  title: "Test topic",
  questionCount: 3,
};

const questions = [
  {
    id: "question-1",
    fan: "History",
    mavzu: "Test topic",
    savol: "Which answer is correct?",
    variantlar: ["Answer one", "Answer two", "Answer three", "Answer four"],
    sinf: 8,
    lang: "en",
  },
];

test("team projector stage supports physical keys and responsive layouts", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.route("**/api/topics*", (route) =>
    route.fulfill({ json: [topic] })
  );
  await page.route("**/api/questions*", (route) =>
    route.fulfill({ json: { questions, total: questions.length } })
  );
  await page.route("**/api/quiz/check", async (route) => {
    const body = route.request().postDataJSON() as {
      selectedOriginalIndex: number;
    };
    await route.fulfill({
      json: { correctOriginalIndex: body.selectedOriginalIndex },
    });
  });
  await page.route("**/api/league-matches", (route) =>
    route.fulfill({ json: { success: true, stored: true } })
  );

  await page.goto("/league/free");
  await page.getByRole("button", { name: /Test topic/ }).click();
  await expect(
    page.getByText("We recommend Bamboozle", { exact: true })
  ).toHaveCount(1);
  await page.getByRole("button", { name: /Our site itself/ }).click();
  await page.getByLabel("Team name (optional)").nth(0).fill("Historians A");
  await page.getByLabel("Team name (optional)").nth(1).fill("Historians B");
  await expect(page.getByRole("button", { name: "5", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "All", exact: true })).toBeVisible();
  await page.getByLabel("Answer time limit").selectOption("10");
  await page.getByRole("button", { name: "Start 2-Team Match" }).click();
  await expect(page.getByText("Which answer is correct?")).toBeVisible();

  const teamPanels = page.locator(".team-stage-panel");
  await expect(teamPanels).toHaveCount(2);
  await expect(teamPanels.nth(0)).toContainText("Historians A");
  await expect(teamPanels.nth(1)).toContainText("Historians B");
  const answersA = await teamPanels
    .nth(0)
    .locator("button span:nth-child(2)")
    .allTextContents();
  const answersB = await teamPanels
    .nth(1)
    .locator("button span:nth-child(2)")
    .allTextContents();
  expect([...answersA].sort()).toEqual([...answersB].sort());
  expect(answersA).not.toEqual(answersB);

  await page.setViewportSize({ width: 1920, height: 1080 });
  expect(
    await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)
  ).toBeTruthy();
  await page.screenshot({
    path: "fix-evidence/team-stage-1920x1080.png",
    scale: "css",
  });

  await page.setViewportSize({ width: 1366, height: 768 });
  expect(
    await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)
  ).toBeTruthy();
  await page.screenshot({
    path: "fix-evidence/team-stage-1366x768.png",
    scale: "css",
  });

  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  ).toBeTruthy();
  await expect(page.locator(".team-stage-divider")).toHaveCSS("height", "3px");
  await page.screenshot({
    path: "fix-evidence/team-stage-390x844.png",
    scale: "css",
  });

  await page.keyboard.press("a");
  const selectedAnswer = teamPanels
    .nth(0)
    .locator(".team-answer-selected span")
    .nth(1);
  await expect(selectedAnswer).toBeVisible();
  await expect(teamPanels.nth(0)).toContainText("Answer accepted");
  await expect(teamPanels.locator(".answer-correct")).toHaveCount(0);
  const answerText = await selectedAnswer.textContent();
  const secondTeamButtons = teamPanels.nth(1).getByRole("button");
  let matchingButton = -1;
  for (let index = 0; index < (await secondTeamButtons.count()); index += 1) {
    if (
      (await secondTeamButtons.nth(index).locator("span").nth(1).textContent()) ===
      answerText
    ) {
      matchingButton = index;
      break;
    }
  }
  expect(matchingButton).toBeGreaterThanOrEqual(0);
  await secondTeamButtons.nth(matchingButton).click();

  await expect(teamPanels.locator(".answer-correct")).toHaveCount(2);
  await expect(page.getByText("+2", { exact: true })).toBeVisible();
  await expect(page.getByText("+1", { exact: true })).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.getByRole("heading", { name: /Match Finished/ })).toBeVisible();
  await expect(page.locator(".team-celebration")).toBeVisible();
  await expect(page.getByRole("button", { name: "Play Again" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Back to Leagues" })).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test("the configured timeout reveals missed answers and applies penalties", async ({
  page,
}) => {
  await page.route("**/api/topics*", (route) =>
    route.fulfill({ json: [topic] })
  );
  await page.route("**/api/questions*", (route) =>
    route.fulfill({ json: { questions, total: questions.length } })
  );
  await page.route("**/api/quiz/check", (route) =>
    route.fulfill({ json: { correctOriginalIndex: 0 } })
  );

  await page.goto("/league/free");
  await page.getByRole("button", { name: /Test topic/ }).click();
  await page.getByRole("button", { name: /Our site itself/ }).click();
  await page.getByLabel("Answer time limit").selectOption("10");
  await page.clock.install();
  await page.getByRole("button", { name: "Start 2-Team Match" }).click();
  await expect(page.getByText("Which answer is correct?")).toBeVisible();
  await page.clock.fastForward(10_100);

  await expect(page.locator(".team-stage-panel .answer-correct")).toHaveCount(2);
  await expect(page.getByText("-1", { exact: true })).toHaveCount(2);
});
