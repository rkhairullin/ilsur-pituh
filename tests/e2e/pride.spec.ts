import { test, expect } from "@playwright/test";
test.use({ hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
test("portrait pride controls, pause, restart and ranking", async ({
  page,
}) => {
  await page.request.post("/login", {
    form: { nickname: "Прайд", password: "browser-test-password" },
  });
  await page.goto("/");
  await page.getByRole("link", { name: "Открыть игру Прайд-блоки" }).click();
  await expect(page).toHaveTitle("Прайд-блоки");
  await expect(page.locator("h1")).toHaveText("Прайд-блоки");
  await page.getByText("На танцпол!").click();
  await page.locator(".play").tap();
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [430, 932],
  ] as const) {
    await page.setViewportSize({ width, height });
    const buttons = page.locator("footer button");
    await expect(buttons).toHaveText(["←", "↓", "↻", "→"]);
    const rects = await buttons.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().toJSON()),
    );
    for (let i = 1; i < rects.length; i++) {
      expect(rects[i].left).toBeGreaterThanOrEqual(rects[i - 1].right);
    }
    expect(new Set(rects.map((r) => r.top)).size).toBe(1);
    for (const r of rects) {
      expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(56);
      expect(r.bottom).toBeLessThanOrEqual(height);
      expect(r.right).toBeLessThanOrEqual(width);
    }
    const field = await page.locator("#field").boundingBox();
    expect(field!.height).toBeGreaterThan(390);
    expect(field!.y + field!.height).toBeLessThan(rects[0].top);
    for (const button of await buttons.all()) await button.tap();
  }
  await page.locator("#pause").tap();
  await page.getByText("Продолжить").tap();
  for (let i = 0; i < 24; i++) await page.keyboard.press("Space");
  await expect(page.locator("#status")).toHaveText("Результат в рейтинге!");
  await page.getByText("Ещё партию").tap();
  await page.locator("#pause").tap();
  await page.getByText("Рейтинг").tap();
  await expect(page.locator("ol")).toContainText("Прайд · Очков:");
  await expect(page.locator("ol")).toContainText("Линий:");
});
