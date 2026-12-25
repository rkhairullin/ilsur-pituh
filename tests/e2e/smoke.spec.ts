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
