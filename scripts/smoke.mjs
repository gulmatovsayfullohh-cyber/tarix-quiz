import { chromium } from "@playwright/test";

const baseUrl = process.env.SMOKE_BASE_URL || "http://127.0.0.1:3000";

async function fetchStatus(path, options) {
  const response = await fetch(`${baseUrl}${path}`, options);
  if (!response.ok) throw new Error(`${path} returned ${response.status}`);
  return response;
}

async function main() {
  for (const path of [
    "/",
    "/grades",
    "/grades/8",
    "/grades/8/O%27zbekiston%20tarixi",
    "/league",
  ]) {
    await fetchStatus(path);
  }

  const webhook = await fetch(`${baseUrl}/api/telegram`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-telegram-bot-api-secret-token": "definitely-wrong-secret",
    },
    body: JSON.stringify({ message: { text: "/start" } }),
  });
  if (webhook.status !== 401) {
    throw new Error(`/api/telegram wrong-secret returned ${webhook.status}`);
  }

  let browser;
  try {
    browser = await chromium.launch({
      executablePath:
        process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
        "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      headless: true,
    });
    const context = await browser.newContext({
      locale: "en-US",
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();

    await page.route("**/api/topics*", (route) =>
    route.fulfill({
      json: [
        {
          id: "smoke-topic",
          grade: 8,
          subject: "History",
          title: "Smoke topic",
          questionCount: 1,
        },
      ],
    })
  );
    await page.route("**/api/questions*", (route) =>
    route.fulfill({
      json: {
        questions: [
          {
            id: "smoke-question",
            fan: "History",
            mavzu: "Smoke topic",
            savol: "Smoke answer?",
            variantlar: ["One", "Two", "Three", "Four"],
            sinf: 8,
            lang: "en",
          },
        ],
        total: 1,
      },
    })
  );
    await page.route("**/api/quiz/check", (route) =>
    route.fulfill({
      json: {
        correct: true,
        correctOriginalIndex: 0,
        correctText: "One",
        explanation: "Smoke explanation",
      },
    })
  );
    await page.route("**/api/results", (route) =>
    route.fulfill({ json: { success: true, stored: false } })
  );
    await page.route("**/api/league-matches", (route) =>
    route.fulfill({ json: { success: true, stored: true } })
  );

    await page.goto(`${baseUrl}/`);
    await page.goto(`${baseUrl}/grades/8`);
    await page.goto(
      `${baseUrl}/grades/8/O%27zbekiston%20tarixi/Smoke%20topic`
    );
    const startButton = page.locator("button").filter({ hasText: "All" }).first();
    await startButton.click();
    await page.getByRole("heading", { name: "Smoke answer?" }).waitFor();
    await page.getByRole("button", { name: /One/ }).click();
    await page.waitForURL("**/natija", { timeout: 5000 });

    await page.goto(`${baseUrl}/league`);
    await page.getByText("2-Group", { exact: false }).waitFor();
    await page.goto(`${baseUrl}/league/free`);
    await page.getByRole("button", { name: /Smoke topic/ }).click();
    await page.getByRole("button", { name: /Our site itself/ }).click();
    await page.getByRole("button", { name: "Start 2-Team Match" }).click();
    await page.keyboard.press("a");
    await page.keyboard.press("j");
    await page.waitForTimeout(300);
    await page.keyboard.press("Space");

    await context.clearCookies();
    await page.goto(`${baseUrl}/admin`);
    await page.getByRole("heading", { name: "Access denied" }).waitFor();
  } finally {
    if (browser) await browser.close();
  }
  console.log("Smoke test passed.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
