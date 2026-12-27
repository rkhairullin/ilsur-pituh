import { expect, test } from "@playwright/test";

for (const game of [
  "ilsur-lovit-chleny",
  "packman",
  "ilsur-platformer",
  "pride",
  "durak",
  "pituhopoly",
]) {
  test(`launch, interact and return to catalog: ${game}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.request.post("/login", {
      form: { nickname: "Проверка игры", password: "browser-test-password" },
    });
    if (game === "ilsur-platformer") {
      await page.goto("/ilsur-platformer/?intro=1");
      await page.getByRole("button", { name: "Пропустить" }).click();
    } else {
      await page.goto(`/${game}/`);
    }
    switch (game) {
      case "durak":
        await page.locator("#go").click();
        await expect(page.locator("#hand button")).toHaveCount(6);
        break;
      case "packman":
      case "pituhopoly":
        await page.locator("#sound").click();
        await expect(page.locator("#sound")).toHaveAttribute(
          "aria-pressed",
          game === "packman" ? "false" : "true",
        );
        break;
      default:
        await page.locator("#pause").click();
    }
    await page.locator('a[href="/"]:visible').first().click();
    await expect(page).toHaveURL("/");
    await expect(
      page.getByRole("link", { name: /Открыть игру/ }).first(),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("antistress: launch, reset, exit and re-enter", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/antistress/");
  await expect(page).toHaveURL(/login\?returnTo=%2Fantistress%2F/);
  await page.request.post("/login", {
    form: { nickname: "Проверка игры", password: "browser-test-password" },
  });
  await page.goto("/");
  await page
    .getByRole("link", { name: "Открыть игру Ильсур — Антистресс" })
    .click();
  await expect(page).toHaveURL("/antistress/instructions");
  await page.getByRole("link", { name: "Начать петушить" }).click();
  await expect(page).toHaveURL("/antistress/");
  const reset = page.locator("nav > button");
  await expect(reset).toBeEnabled();
  await page.locator("summary").click();
  await reset.click();
  await page.locator("summary").click();
  await page.getByRole("link", { name: "В меню" }).click();
  await expect(page).toHaveURL("/");
  await page.goBack();
  await expect(reset).toBeEnabled();
  await expect(page.locator("canvas")).toHaveCount(1);
  expect(errors).toEqual([]);
});
