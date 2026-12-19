import { test, expect } from "@playwright/test";
test.use({ hasTouch: true });
test("mobile turns and keyboard through two laps", async ({ page }) => {
  await page.request.post("/login", {
    form: { nickname: "Ильсур02", password: "browser-test-password" },
  });
  await page.addInitScript(() => {
    Math.random = () => 0.99;
  });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/pituhopoly/");
  const button = page.locator("#roll");
  await expect(page.locator(".cell")).toHaveCount(24);
  await expect(page.locator(".pieces span")).toHaveCount(4);
  await expect(button).toBeInViewport({ ratio: 1 });
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 2000));
  await button.tap();
  await page.touchscreen.tap(220, 520);
  await expect(button).toBeDisabled();
  await page.clock.runFor(10000);
  await expect(page.locator("header")).toContainText("Раунд 2");
  await page.setViewportSize({ width: 1280, height: 800 });
  for (let i = 0; i < 3; i++) {
    await button.press("Enter");
    await page.clock.runFor(10000);
  }
  await expect(page.locator("header")).toContainText("1900");
  await expect(page.locator("article")).toContainText("+200");
  await page.getByRole("link").click();
  await expect(page).toHaveURL("/");
});
test("classic purchase, pledge, redemption and sale", async ({ page }) => {
  await page.request.post("/login", {
    form: { nickname: "Ильсур03", password: "browser-test-password" },
  });
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/pituhopoly/");
  await page.locator("select").selectOption("classic");
  await page.locator("#roll").tap();
  await page.getByText(/Купить · -80/).tap();
  await expect(page.locator("#roll")).toBeEnabled({ timeout: 12000 });
  await expect(page.locator("header")).toContainText("1444");
  for (const [action, money] of [
    ["Заложить", "1484"],
    ["Выкупить", "1444"],
    ["Продать", "1484"],
  ] as const) {
    await page.locator("#manage").tap();
    await page.getByRole("button", { name: new RegExp(action) }).tap();
    await expect(page.locator("header")).toContainText(money);
  }
  await page.locator("#manage").tap();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).not.toBeVisible();
});
