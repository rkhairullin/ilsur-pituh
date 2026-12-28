import { expect, test } from "@playwright/test";

test("desktop catalog shows every cover in full", async ({ page }) => {
  await page.request.post("/login", {
    form: { nickname: "Обложки", password: "browser-test-password" },
  });
  await page.goto("/");
  const covers = page.locator(".game-card__preview img");
  await expect(covers.first()).toBeVisible();
  for (const width of [1440, 800]) {
    await page.setViewportSize({ width, height: 900 });
    for (const cover of await covers.all()) {
      await cover.hover();
      await cover.evaluate((img: HTMLImageElement) => img.decode());
      await expect(cover).toHaveCSS("object-fit", "contain");
      await expect(cover).toHaveCSS("transform", "none");
    }
  }
});
