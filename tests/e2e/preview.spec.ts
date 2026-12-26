import { test, expect } from "@playwright/test";
test("private preview opens after login and stays out of catalog", async ({
  page,
}) => {
  const key = "a".repeat(64);
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.goto("/preview/#" + key);
  await page.locator('[name="nickname"]').fill("Предпросмотр");
  await page.locator('[name="password"]').fill("browser-test-password");
  await page.getByRole("button").click();
  await expect(page).toHaveURL("/preview/game/");
  await expect(page.getByRole("button")).toBeEnabled();
  await page.getByRole("link").click();
  await expect(page).toHaveURL("/");
  await expect(
    page.locator('a[href*="preview/game"],a[href*="antistress"]'),
  ).toHaveCount(0);
  await page.goto("/preview/#" + key);
  await expect(
    page.getByRole("button", { name: "Сбросить сцену" }),
  ).toBeEnabled();
  expect(requests.join(" ")).not.toContain(key);
  await page.context().clearCookies({ name: "preview" });
  expect((await page.request.get("/preview/game/")).status()).toBe(404);
});
