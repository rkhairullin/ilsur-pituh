import { test, expect } from "@playwright/test";
test.use({ hasTouch: true, viewport: { width: 740, height: 360 } });
test.beforeEach(async ({ page }) => {
  await page.request.post("/login", {
    form: {
      nickname: test.info().testId.slice(-20) + "-" + test.info().project.name,
      password: "browser-test-password",
    },
  });
  await page.goto("/antistress/");
  await page.evaluate((machines) => {
    localStorage.setItem("other.game", "safe");
    localStorage.setItem(
      "antistress.catalog.v1",
      JSON.stringify({ coins: machines ? 165000 : 3500, stars: ["pan"] }),
    );
  }, test.info().title.includes("seven machines"));
  await page.reload();
  await page.locator("summary").tap();
  await page.locator(".wallet").tap();
});
test("antistress shop: buy, reload, switch modes and restore locks", async ({
  page,
}) => {
  test.slow();
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const free = page.getByRole("button", { name: /Свободная игра/ });
  const wallet = page.locator(".wallet");
  const balance = page.locator("dialog b");
  const counter = page.locator(".coin-counter");
  await expect(counter).toHaveText(/3\s?500/);
  await expect(page.locator(".goods button")).toHaveCount(10);
  await expect(page.getByText("Прайд пера").locator("..")).toBeDisabled();
  await page.getByText("Смокинг").tap();
  await expect(balance).toHaveText("🪙 1500");
  await expect(counter).toHaveText(/1\s?500/);
  await button("Арсенал").tap();
  await page.getByText("Кубик", { exact: true }).tap();
  await expect(balance).toHaveText("🪙 0");
  await button("Достижения").tap();
  await expect(page.locator(".goods article")).toHaveCount(10);
  const rewards = page.locator(".goods article em");
  await expect(rewards).toHaveText(
    [500, 750, 1000, 750, 1500, 2000, 2500, 3000, 3500, 5000].map(
      (amount) => "+" + amount + " 🪙",
    ),
  );
  await expect(page.getByText("Пробило полночь")).toBeVisible();
  await expect(page.getByText("Секретное достижение")).toHaveCount(2);
  await free.tap();
  await expect(page.locator("section .locked")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator("summary")).toBeFocused();
  await expect(counter).toHaveText("0");
  await expect(counter).toBeVisible();
  await page.reload();
  await page.locator("summary").tap();
  await wallet.press("Enter");
  await expect(free).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Снять")).toBeVisible();
  await free.tap();
  await button("Закрыть").tap();
  await expect(page.locator("section .locked")).toHaveCount(24);
  await page.getByTitle("Петушиные", { exact: true }).tap();
  await page.getByTitle("Стая", { exact: true }).tap();
  await expect(page.locator("dialog .featured")).toContainText("Стая");
  await expect(balance).toHaveText("🪙 0");
  expect(await page.evaluate(() => localStorage.getItem("other.game"))).toBe(
    "safe",
  );
});
test("antistress shop: narrow landscape layout", async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.getByText("Прайд пера").scrollIntoViewIfNeeded();
  await expect(page.getByText("Прайд пера")).toBeInViewport();
  expect(
    await page
      .locator("dialog")
      .evaluate((d) => d.scrollWidth <= d.clientWidth),
  ).toBe(true);
});
test("antistress shop @visual", async ({ page }) => {
  await expect(page.locator("dialog")).toHaveScreenshot("wardrobe.png", {
    timeout: 20000,
  });
});
test("purchase all seven machines with exact balance", async ({ page }) => {
  await page.getByRole("button", { name: "Арсенал", exact: true }).tap();
  for (const label of [
    "Кислотная ванна · Купить за 15000 монет",
    "Фекальная ванна · Купить за 17500 монет",
    "Миксер · Купить за 22500 монет",
    "Стиральная машина · Купить за 20000 монет",
    "Гидравлический пресс · Купить за 25000 монет",
    "Криокамера · Купить за 30000 монет",
    "Промышленная мясорубка · Купить за 35000 монет",
  ])
    await page.getByRole("button", { name: label }).tap();
  await expect(page.locator("dialog b")).toHaveText("🪙 0");
  await page.reload();
  await expect(page.locator("section .locked")).toHaveCount(18);
});

test("shop cards have distinct illustrations, aligned labels and descriptions", async ({
  page,
}) => {
  test.slow();
  const all = new Set<string>();
  for (const [tab, count] of [
    ["Костюмы", 10],
    ["Арсенал", 25],
  ] as const) {
    await page.getByText(tab, { exact: true }).tap();
    const cards = page.locator(".goods button");
    await expect(cards).toHaveCount(count);
    for (const [width, height] of [
      [320, 640],
      [376, 812],
      [390, 844],
      [740, 360],
      [1280, 800],
    ] as const) {
      await page.setViewportSize({ width, height });
      const layout = await cards.evaluateAll(async (buttons) =>
        Promise.all(
          buttons.map(async (b) => {
            const img = b.querySelector("img")!;
            await img.decode();
            const label = b.querySelector("em")!;
            return {
              icon: img.src,
              description: b.querySelector("span")!.textContent,
              height: b.clientHeight,
              price: Math.round(
                label.getBoundingClientRect().top -
                  b.getBoundingClientRect().top,
              ),
              fits:
                b.querySelector("span")!.getBoundingClientRect().bottom <=
                  label.getBoundingClientRect().top + 1 &&
                b.scrollWidth <= b.clientWidth + 1 &&
                b.scrollHeight <= b.clientHeight + 1,
            };
          }),
        ),
      );
      expect(
        layout.every(
          (x) => x.fits && x.description && x.description !== "undefined",
        ),
      ).toBe(true);
      expect(new Set(layout.map((x) => x.height)).size).toBe(1);
      expect(
        [...new Set(layout.map((x) => x.price))],
        tab + width,
      ).toHaveLength(1);
      layout.forEach((x) => all.add(x.icon));
    }
  }
  expect(all.size).toBe(35);
});
