import { test, expect, type Page } from "@playwright/test";
test("shop follows the login on a second device", async ({
  page,
  browser,
  baseURL,
}) => {
  test.slow();
  const nickname = "cloud-" + test.info().project.name;
  const login = async (p: Page) => {
    await p.request.post("/login", {
      form: { nickname, password: "browser-test-password" },
    });
    await p.goto("/antistress/");
  };
  await page.addInitScript(() =>
    localStorage.setItem("antistress.catalog.v1", '{"coins":3500}'),
  );
  await login(page);
  await page.getByTitle("Ближний бой", { exact: true }).click();
  await page.getByTitle("Сковорода").click();
  await page.locator("summary").click();
  await page.getByTitle("В избранное").click();
  await page.locator(".wallet").click();
  await page.getByText("Смокинг").click();
  await expect
    .poll(
      async () =>
        (
          await (
            await page.request.get("/api/games/antistress/progress")
          ).json()
        ).data?.coins,
    )
    .toBe(1500);
  const other = await browser.newPage({ baseURL });
  try {
    await login(other);
    await expect(other.locator(".coin-counter")).toHaveText(/1\s?500/);
    await expect(
      other.getByTitle("Избранное", { exact: true }),
    ).toHaveAttribute("data-count", "1");
    await other.locator("summary").click();
    await other.locator(".wallet").click();
    await expect(other.getByText("Снять")).toBeVisible();
  } finally {
    await other.close();
  }
});
test("unavailable progress does not start an empty store", async ({ page }) => {
  await page.request.post("/login", {
    form: { nickname: "offline", password: "browser-test-password" },
  });
  await page.route("**/api/games/antistress/progress", (route) =>
    route.fulfill({ status: 503 }),
  );
  await page.goto("/antistress/");
  await expect(page.getByText(/Не удалось загрузить прогресс/)).toBeVisible({
    timeout: 15000,
  });
  await expect(page.locator(".wallet")).toHaveCount(0);
});
