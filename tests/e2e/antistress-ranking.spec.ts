import { test, expect, type Browser, type Page } from "@playwright/test";

async function withRanking(
  browser: Browser,
  run: (page: Page) => Promise<void>,
) {
  const builtApp = new URL("../../dist/server/app.js", import.meta.url);
  const { createApp } = (await import(
    builtApp.href
  )) as typeof import("../../server/app.js");
  const app = createApp({
    password: "rating",
    databasePath: ":memory:",
    secureCookie: false,
  });
  const baseURL = await app.listen({ host: "127.0.0.1", port: 0 });
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 740, height: 360 },
    hasTouch: true,
  });
  try {
    await login(page, "Ильсур");
    await run(page);
  } finally {
    await page.close();
    await app.close();
  }
}
async function login(page: Page, nickname: string) {
  await page.request.post("/login", { form: { nickname, password: "rating" } });
}

test("antistress: checkpoints, reset, menu exit and reload count each hit once", async ({
  browser,
}) => {
  test.setTimeout(90000);
  await withRanking(browser, async (page) => {
    await page.clock.install();
    await page.goto("/antistress/");
    const reset = page.locator("nav > button");
    await expect(reset).toBeEnabled({ timeout: 20000 });
    const hit = async () => {
      await page.touchscreen.tap(350, 190);
      await expect(page.locator(".absurdity")).toHaveText("Абсурд · 5%");
    };
    await hit();
    const checkpoint = page.waitForResponse((r) =>
      r.url().includes("/antistress/sessions/"),
    );
    await page.clock.fastForward(30000);
    expect((await checkpoint).status()).toBe(204);
    await page.locator("summary").tap();
    await reset.tap();
    await hit();
    await page.locator("summary").tap();
    await page.getByRole("link", { name: "В меню" }).tap();
    await expect(page).toHaveURL("/");
    const card = page.locator(".game-card").last();
    await expect(card).toContainText("Ильсур · Очков: 2 · Ударов: 2");
    await card.getByText("Полный рейтинг").click();
    await expect(page.locator("section").first()).toContainText(
      "Место: 1 · Очков: 2 · Ударов: 2 · Комбо: ×1",
    );
    await page.getByRole("link", { name: "Играть" }).click();
    await page.getByText("Начать петушить").click();
    await expect(reset).toBeEnabled({ timeout: 20000 });
    await hit();
    await page.reload();
    await expect(reset).toBeEnabled({ timeout: 20000 });
    await expect
      .poll(async () => (await page.request.get("/antistress/rating")).text())
      .toContain("Очков: 3 · Ударов: 3");
  });
});

for (const width of [390, 1280]) {
  test(`@visual antistress rating ${width}`, async ({ browser }) => {
    await withRanking(browser, async (page) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 720 });
      for (const [index, name] of [
        "Ильсур",
        "Радужный десант",
        "Валера",
        "Саша",
      ].entries()) {
        await login(page, name);
        const n = index + 1;
        const response = await page.request.post(
          "/api/games/antistress/sessions/" + String(n).padStart(32, "0"),
          {
            data: {
              player: n,
              hits: n * 25,
              points: n === 1 ? 125 : n * 31,
              meters: n,
              combo: n === 1 ? 10 : 4,
              badges: ["mix"],
            },
          },
        );
        expect(response.status()).toBe(204);
      }
      await login(page, "Ильсур");
      await page.goto("/antistress/rating");
      await expect(page.locator("section").first()).toContainText(
        "Место: 1 · Очков: 125 · Ударов: 25",
      );
      await expect(page.locator("ol li").first()).toContainText("🥇 Ильсур");
      expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
      await expect(page).toHaveScreenshot(`rating-${width}.png`, {
        fullPage: true,
      });
    });
  });
}

test("antistress: interrupted exit retries on the next visit without duplicating the hit", async ({
  browser,
}) => {
  test.setTimeout(60000);
  await withRanking(browser, async (page) => {
    const route = "**/api/games/antistress/sessions/*";
    await page.route(route, async (request) => {
      await request.fulfill({ status: 503 });
    });
    await page.goto("/antistress/");
    await expect(page.locator("nav > button")).toBeEnabled({ timeout: 15000 });
    await page.touchscreen.tap(350, 190);
    await expect(page.locator(".absurdity")).toHaveText("Абсурд · 5%");
    await page.locator("summary").tap();
    await page.getByRole("link", { name: "В меню" }).tap();
    await expect(page).toHaveURL("/");
    const queued = () =>
      page.evaluate(
        () =>
          Object.keys(localStorage).filter((k) =>
            k.startsWith("antistress.pending."),
          ).length,
      );
    expect(await queued()).toBe(1);
    await page.unroute(route);
    await page.goto("/antistress/");
    await expect.poll(queued, { timeout: 15000 }).toBe(0);
    await page.goto("/antistress/rating");
    await expect(page.locator("section").first()).toContainText(
      "Очков: 1 · Ударов: 1",
    );
  });
});
