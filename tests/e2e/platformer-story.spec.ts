import { expect, test } from "@playwright/test";

const viewports = [
  { name: "desktop", width: 1280, height: 720 },
  { name: "mobile", width: 390, height: 844 },
];

for (const viewport of viewports) {
  test(`@visual platformer instructions and story fit ${viewport.name}`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await page.request.post("/login", {
      form: {
        nickname: "Проверка предыстории",
        password: "browser-test-password",
      },
    });
    await page.goto("/ilsur-platformer/instructions");
    await expect(
      page.getByRole("heading", { name: "Ильсур — Питушарио" }),
    ).toBeVisible();
    const instructionWidth = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      page: document.documentElement.scrollWidth,
    }));
    expect(instructionWidth.page).toBe(instructionWidth.viewport);
    await expect(page).toHaveScreenshot(
      `platformer-instructions-${viewport.name}.png`,
      {
        fullPage: true,
        animations: "disabled",
      },
    );

    await page.getByRole("link", { name: "Посмотреть предысторию" }).click();
    await expect(
      page.getByRole("heading", { name: "С чего началась погоня" }),
    ).toBeVisible();
    for (const [chapter, title, number] of [
      ["1 · Дорога", "Она сказала «да»", 1],
      ["2 · Свадьба", "Обещание под радугой", 2],
      ["3 · Похищение", "Громослав наносит удар", 3],
      ["4 · Спасение", "Клятва Ильсура", 4],
    ] as const) {
      await page.getByRole("radio", { name: chapter }).check();
      await page.evaluate(() => (document.activeElement as HTMLElement).blur());
      await expect(page.getByRole("heading", { name: title })).toBeVisible();
      if (number === 3) {
        await expect(page.locator(".villain strong")).toHaveCount(0);
        await expect(page.locator(".ilsur--fallen img")).toHaveAttribute(
          "src",
          /story-ilsur-fallen.*\.webp$/,
        );
      }
      await expect(page.locator(".bride img").first()).toHaveJSProperty(
        "naturalWidth",
        1141,
      );
      const storyWidth = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        page: document.documentElement.scrollWidth,
      }));
      expect(storyWidth.page).toBe(storyWidth.viewport);
      await expect(page).toHaveScreenshot(
        `platformer-story-${viewport.name}-${number}.png`,
        { fullPage: true, animations: "disabled" },
      );
    }
    const sizes = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      page: document.documentElement.scrollWidth,
    }));
    expect(sizes.page).toBe(sizes.viewport);
  });
}
