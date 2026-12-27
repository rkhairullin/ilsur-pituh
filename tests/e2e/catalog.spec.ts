import { expect, test, type Page } from "@playwright/test";

async function openCatalog(page: Page) {
  await page.request.post("/login", {
    form: { nickname: "Игрок каталога", password: "browser-test-password" },
  });
  await page.goto("/");
}

for (const [name, selector] of [
  ["preview image", "Открыть игру Ильсур ловит члены"],
  ["Play button", "К игре"],
] as const) {
  test(`catalog ${name} opens instructions and then the game in the same session`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await openCatalog(page);
    await page.getByRole("link", { name: selector }).first().click();
    await expect(page).toHaveURL(/\/ilsur-lovit-chleny\/instructions$/);
    await page.getByRole("link", { name: "Начать петушить" }).click();
    await expect(page).toHaveURL(/\/ilsur-lovit-chleny\/$/);
    await expect(page.getByRole("button", { name: "Пауза" })).toBeVisible();
    expect(await (await page.request.get("/api/session")).json()).toMatchObject(
      {
        nickname: "Игрок каталога",
      },
    );
  });
}

test("catalog opens the second game's instructions and then Packman", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openCatalog(page);
  await expect(page.locator(".library-count")).toContainText("06");
  await expect(
    page.getByRole("heading", { name: "Ильсур-Пакман-Членоед" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Открыть игру Ильсур-Пакман-Членоед" })
    .click();
  await expect(page).toHaveURL(/\/packman\/instructions$/);
  await page.getByRole("link", { name: "В каталог" }).click();
  await page
    .locator(".game-card")
    .nth(1)
    .getByRole("link", { name: "К игре" })
    .click();
  await expect(page).toHaveURL(/\/packman\/instructions$/);
  await page.getByRole("link", { name: "Начать петушить" }).click();
  await expect(page).toHaveURL(/\/packman\/$/);
  await expect(page.locator("#field .tile")).toHaveCount(165);
});

test("catalog opens platformer instructions before the in-game intro and play", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openCatalog(page);
  await page.getByRole("link", { name: "Открыть игру Питушарио" }).click();
  await expect(page).toHaveURL(/\/ilsur-platformer\/instructions$/);
  await expect(
    page.getByRole("heading", { name: "Питушарио", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Посмотреть предысторию" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Начать петушить" }).click();
  await expect(page).toHaveURL(/\/ilsur-platformer\/$/);
  await expect(page.getByRole("button", { name: "Пауза" })).toBeVisible();
});

test("mobile catalog loads the optimized Pitushario cover", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openCatalog(page);
  const cover = page.getByRole("img", {
    name: "Обложка «Питушарио»: Ильсур и Жених перед королём-волком и врагами",
  });
  await cover.scrollIntoViewIfNeeded();
  await expect(cover).toHaveJSProperty("naturalWidth", 1200);
  await expect(cover).toHaveJSProperty("naturalHeight", 675);
  const response = await page.request.get("/catalog/platformer-cover.webp");
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("image/webp");
});

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 844, height: 390 },
  { width: 390, height: 844 },
]) {
  test(`@visual catalog ${viewport.width}x${viewport.height}`, async ({
    browser,
  }) => {
    const builtApp = new URL("../../dist/server/app.js", import.meta.url);
    const { createApp } = (await import(
      builtApp.href
    )) as typeof import("../../server/app.js");
    const server = createApp({
      password: "browser-test-password",
      databasePath: ":memory:",
      secureCookie: false,
    });
    const baseURL = await server.listen({ host: "127.0.0.1", port: 0 });
    const context = await browser.newContext({ baseURL, viewport });
    const page = await context.newPage();
    try {
      await openCatalog(page);
      await expect(
        page.getByRole("heading", { name: "Ильсур - пИтух" }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", {
          name: "Игры, где можно отпетушить Ильсура",
        }),
      ).toBeVisible();
      await expect(
        page.getByRole("img", {
          name: "Ильсур в красных перьях ловит бананы из диско-пушки",
        }),
      ).toHaveJSProperty("naturalWidth", 1200);
      await expect(
        page.getByRole("img", {
          name: "Ильсур и радужные петухи в лабиринте",
        }),
      ).toHaveJSProperty("naturalWidth", 1200);
      await expect(
        page.getByRole("img", {
          name: "Обложка «Питушарио»: Ильсур и Жених перед королём-волком и врагами",
        }),
      ).toHaveJSProperty("naturalWidth", 1200);
      await expect(
        page.getByRole("img", {
          name: "Обложка «Питушарио»: Ильсур и Жених перед королём-волком и врагами",
        }),
      ).toHaveJSProperty("naturalHeight", 675);
      await expect(
        page.locator(".game-card").first().getByText("Пока нет результатов"),
      ).toBeVisible();
      expect(
        await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]),
      ).toEqual([viewport.width, viewport.width]);
      // Full-page capture includes cards below the initial WebKit viewport.
      await page.mouse.move(0, 0);
      await page.evaluate(async () => {
        await document.fonts.ready;
        for (const image of document.images) image.loading = "eager";
        await Promise.all(
          Array.from(document.images, (image) => image.decode()),
        );
      });
      await expect(page).toHaveScreenshot(
        `catalog-${viewport.width}x${viewport.height}.png`,
        { fullPage: true, animations: "disabled", timeout: 15000 },
      );
    } finally {
      await context.close();
      await server.close();
    }
  });
}
