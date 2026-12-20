import { test, expect } from "@playwright/test";

test("private admin page and every admin API deny unauthenticated requests", async ({
  context,
  page,
  request,
}) => {
  await context.addCookies([
    {
      name: "app_lang",
      value: "en",
      domain: "127.0.0.1",
      path: "/",
    },
  ]);

  const pageResponse = await page.goto("/admin");
  if (!pageResponse) throw new Error("The admin page did not return a response.");
  await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();

  const sessionResponse = await request.get("/api/admin/session");
  expect(sessionResponse.ok()).toBeTruthy();
  expect(await sessionResponse.json()).toEqual({ isAdmin: false });

  const protectedRequests = [
    () => request.get("/api/admin/questions"),
    () => request.post("/api/admin/questions", { data: {} }),
    () => request.put("/api/admin/questions", { data: {} }),
    () => request.delete("/api/admin/questions"),
    () => request.post("/api/admin/questions/bulk", { data: {} }),
    () => request.get("/api/admin/topics"),
    () => request.post("/api/admin/topics", { data: {} }),
    () => request.delete("/api/admin/topics"),
    () => request.get("/api/admin/users"),
    () => request.patch("/api/admin/users", { data: {} }),
    () => request.post("/api/admin/seed", { data: {} }),
  ];

  for (const sendRequest of protectedRequests) {
    const response = await sendRequest();
    expect(response.status()).toBe(401);
    expect(await response.json()).toEqual({ error: "Access denied" });
  }
});
