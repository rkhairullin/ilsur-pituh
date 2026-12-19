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
  const button = page.getByRole("button");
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
