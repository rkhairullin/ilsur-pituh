import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 740, height: 360 }, hasTouch: true });
// Bound the number of WebGL interactions per test on software-rendered CI.
for (const first of [1, 4, 7, 10]) {
  test(`location actions and reset from room ${first}`, async ({ page }) => {
    test.setTimeout(150000);
    await page.request.post("/login", {
      form: { nickname: "Проверка игры", password: "browser-test-password" },
    });
    await page.goto("/antistress/");
    const menu = page.locator("summary"),
      picker = page.getByRole("combobox"),
      action = page.locator("#special");
    await expect(page.locator("nav > button")).toBeEnabled();
    for (let i = first; i < first + 3 && i <= 11; i++) {
      await menu.tap();
      await expect(picker.locator("option")).toHaveCount(11);
      await expect(picker).toBeInViewport();
      await picker.selectOption({ index: i % 11 });
      await expect(picker).toBeHidden();
      await expect(page.locator("canvas")).toHaveAttribute(
        "data-location",
        (await page.locator("option:checked").textContent())!,
      );
      if (i === 11) {
        await expect(action).toBeHidden();
        break;
      }
      await expect(action).toBeInViewport();

      await action.tap();
      await expect(page.locator("canvas")).toHaveAttribute(
        "data-motion",
        "impact",
        { timeout: 10000 },
      );
      await menu.tap();
      await expect(picker).toHaveJSProperty("selectedIndex", i);
      await page.locator("nav > button").tap();
      await expect(action).toBeVisible();
    }
  });
}

test("secret club @visual", async ({ page }) => {
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (fn) => request(() => fn(0));
  });
  await page.request.post("/login", {
    form: { nickname: "Проверка игры", password: "browser-test-password" },
  });
  await page.goto("/antistress/");
  await expect(page.locator("nav > button")).toBeEnabled();
  await page.locator("summary").tap();
  const picker = page.getByRole("combobox");
  await expect(picker.locator("option").last()).toHaveText("Секретная локация");
  await picker.selectOption({ index: 10 });
  await expect(page.locator("option").last()).toHaveText("Голубая устрица");
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-location",
    "Голубая устрица",
  );
  await expect(page).toHaveScreenshot("club.png", { timeout: 15000 });
});
