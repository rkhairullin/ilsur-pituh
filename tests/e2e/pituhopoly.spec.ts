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
  await expect(page.locator("header")).toContainText("2300");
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
test("slots and two safe choices settle once and return to board", async ({
  page,
}) => {
  await page.request.post("/login", {
    form: { nickname: "Ильсур04", password: "browser-test-password" },
  });
  await page.goto("/pituhopoly/");
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 2000));
  const roll = page.locator("#roll");
  for (const round of [1, 2]) {
    await page.evaluate(() => {
      const dice = [0.5, 0.7];
      Math.random = () => dice.shift() ?? 0.99;
    });
    await roll.tap();
    await page.clock.runFor(1200);
    if (round === 1) await page.getByText("Крутить за 20").tap();
    else {
      await page.getByText("Сейф 1").tap();
      await expect(page.getByText(/Первый символ/)).toBeVisible();
      await expect(page.getByText("Сейф 1")).toHaveCount(0);
      await page.getByText("Сейф 2").tap();
    }
    await expect(page.locator("article")).toContainText(
      round === 1 ? "+180" : "+100",
    );
    await page.clock.runFor(12000);
    await expect(roll).toBeEnabled();
    await expect(page.locator("header")).toContainText(
      round === 1 ? "1680" : "1780",
    );
  }
});
test("silent start, fast turns and portrait layout", async ({ page }) => {
  await page.request.post("/login", {
    form: { nickname: "Ильсур05", password: "browser-test-password" },
  });
  await page.addInitScript(() => {
    Math.random = () => 0.99;
  });
  await page.goto("/pituhopoly/");
  await expect(page.locator("#music")).toHaveJSProperty("paused", true);
  await page.locator("#sound").tap();
  await expect(page.locator("#sound")).toHaveAttribute("aria-pressed", "true");
  await page.locator("#sound").tap();
  await expect(page.locator("#music")).toHaveJSProperty("paused", true);
  await page.locator("#speed").tap();
  await expect(page.locator("#speed")).toHaveText("×4");
  for (const [width, height] of [
    [320, 568],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(page.locator("#roll")).toBeInViewport({ ratio: 1 });
    await expect(page.locator("header")).toBeInViewport({ ratio: 1 });
  }
  await page.locator("#roll").tap();
  await expect(page.locator("#roll")).toBeEnabled({ timeout: 10000 });
  await expect(page.locator("header")).toContainText("Раунд 2");
});
test("@visual portrait board, purchase and building", async ({ page }) => {
  await page.request.post("/login", {
    form: { nickname: "Поле05", password: "browser-test-password" },
  });
  await page.setViewportSize({ width: 360, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    Math.random = () => 0.99;
  });
  await page.goto("/pituhopoly/");
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      ["figure", ".pawn", ".cell b"].map(async (selector) => {
        const image = new Image();
        image.src = getComputedStyle(
          document.querySelector(selector)!,
        ).backgroundImage.slice(5, -2);
        await image.decode();
      }),
    );
  });
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 2000));
  await expect.soft(page).toHaveScreenshot("turn.png");
  for (const [a, b, buy] of [
    [3, 4, true],
    [6, 6, false],
    [5, 5, false],
    [1, 2, true],
  ] as const) {
    await page.evaluate(
      ([a, b]) => {
        const dice = [(a! - 0.5) / 6, (b! - 0.5) / 6];
        Math.random = () => dice.shift() ?? 0.99;
      },
      [a, b],
    );
    await page.locator("#roll").tap();
    await page.clock.runFor(1500);
    await expect(page.locator("dialog")).toBeVisible();
    if (a === 3) await expect.soft(page).toHaveScreenshot("purchase.png");
    await page.getByRole("button", { name: buy ? /Купить/ : /Закрыть/ }).tap();
    await expect(page.locator("article")).toContainText(
      buy ? "Купить" : "Пропуск",
    );
    await page.clock.runFor(12000);
    await expect(page.locator("#roll")).toBeEnabled();
  }
  await page.locator("#manage").tap();
  await expect(page.getByText(/Улучшить/)).toHaveCount(2);
  await expect.soft(page).toHaveScreenshot("upgrade.png");
  await page
    .getByText(/Улучшить/)
    .first()
    .tap();
  await expect(page.locator("header")).toContainText("1300");
});
test("catalog, rules, continue after reload and one ranked finish", async ({
  page,
  browserName,
}) => {
  await page.request.post("/login", {
    form: {
      nickname: "Финал06" + browserName,
      password: "browser-test-password",
    },
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Math.random = () => 0.99;
  });
  await page.goto("/");
  await expect(page.locator('a[href^="/pituhopoly"]')).toHaveCount(0);
  await page.goto("/pituhopoly/instructions");
  await page.getByText("К столу").click();
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 2000));
  const roll = page.locator("#roll");
  for (let i = 0; i < 20; i++) {
    await roll.tap();
    await page.clock.runFor(12000);
    if (i === 0) {
      await page.reload();
      await expect(roll).toHaveText("Продолжить");
      await expect(page.locator("header")).toContainText("1700");
    }
  }
  await expect(page.locator("#rating")).toHaveText("Рейтинг");
  await page.reload();
  await roll.tap();
  await expect(page.locator("#rating")).toHaveText("Рейтинг");
  await page.locator("#rating").tap();
  await expect(page.getByText(/Партий — 1 · Побед — 0/)).toBeVisible();
  await page.getByText("Классика", { exact: true }).click();
  await expect(page.getByText(/Партий — 0 · Побед — 0/)).toBeVisible();
});
test("career unlocks Orenburg with its own save and costume", async ({
  page,
}) => {
  await page.request.post("/login", {
    form: { nickname: "Сюжет07", password: "browser-test-password" },
  });
  await page.setViewportSize({ width: 360, height: 640 });
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto("/pituhopoly/instructions");
  await page.getByText("Карьера").click();
  await page.getByText("К игре", { exact: true }).tap();
  await page.locator("#speed").tap();
  await page.locator("#roll").tap();
  await page.getByText(/Купить · -80/).tap();
  await page.getByText("🍌", { exact: true }).tap();
  await page.getByText("Дальше", { exact: true }).tap();
  await expect(page.locator("dialog")).toContainText("Голубой Оренбург");
  await page.reload();
  await expect(page.locator("dialog")).toContainText("Голубой Оренбург");
  await expect(page.locator("header .suit")).toBeVisible();
  await page.goto("/pituhopoly/");
  await expect(page.locator("figcaption")).toHaveText("Родной курятник");
  await expect(page.locator("select")).toBeEnabled();
});
