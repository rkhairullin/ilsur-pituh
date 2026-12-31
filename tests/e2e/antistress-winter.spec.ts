import { test, expect } from "@playwright/test";
import { winter } from "../../client/games/antistress/winter.js";
import { items } from "../../client/games/antistress/items.js";
test.use({ hasTouch: true, viewport: { width: 740, height: 360 } });
test.beforeEach(async ({ page }) => {
  await page.request.post("/login", {
    form: {
      nickname: test.info().testId.slice(-20) + "-" + test.info().project.name,
      password: "browser-test-password",
    },
  });
});
test("winter purchases and costume persist on narrow screens", async ({
  page,
}) => {
  test.slow();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/antistress/");
  await page.evaluate(() =>
    localStorage.setItem(
      "antistress.catalog.v1",
      JSON.stringify({ coins: 19000 }),
    ),
  );
  await page.reload();
  const pick = (s: string) => page.getByTitle(s, { exact: true });
  await pick("Следующая страница").tap();
  await expect(pick("Новый год")).toBeInViewport({ ratio: 1 });
  await pick("Новый год").tap();
  await expect(page.locator("section .locked:visible")).toHaveCount(12);
  await pick("Шампанское").tap();
  await expect(page.locator(".featured")).toContainText("Шампанское");
  await page.locator(".featured").tap();
  const bought = page
    .locator(".goods button")
    .filter({ hasText: /^Шампанское/ });
  await expect(bought).toContainText("Открыто");
  await expect(bought).toHaveCSS("background-image", "none");
  await expect(
    page.locator(".goods button").filter({ hasText: "Снегопад" }),
  ).not.toHaveCSS("background-image", "none");
  await page.getByText("Костюмы", { exact: true }).tap();
  await page.getByText("Дед Мороз", { exact: true }).tap();
  await expect(page.locator("dialog b")).toHaveText("🪙 0");
  await page.reload();
  await pick("Следующая страница").press("Enter");
  await pick("Новый год").press("Enter");
  await expect(page.locator("section .locked:visible")).toHaveCount(11);
  await pick("Шампанское").tap();
  await expect(pick("Шампанское")).toHaveAttribute("aria-pressed", "true");
  await page.locator("summary").tap();
  await page.locator(".wallet").tap();
  await expect(page.locator(".featured")).toContainText("Снять");
  await page.locator(".featured").tap();
  await expect(page.getByText("Надеть", { exact: true })).toBeVisible();
});
test("winter launches, collisions, follow-up effects and scene reset", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.setItem(
      "antistress.catalog.v1",
      JSON.stringify({ free: true }),
    );
    const clock = Object.assign(window, { sceneTime: 1000 }),
      frame = requestAnimationFrame;
    Object.defineProperty(performance, "now", { value: () => clock.sceneTime });
    window.requestAnimationFrame = (fn) => frame(() => fn(clock.sceneTime));
  });
  await page.goto("/antistress/");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-broken", "0", { timeout: 15000 });
  const step = (ms: number) =>
    page.evaluate(async (ms) => {
      (window as unknown as { sceneTime: number }).sceneTime += ms;
      await new Promise<void>((r) =>
        requestAnimationFrame(() => requestAnimationFrame(() => r())),
      );
    }, ms);
  const pick = (name: string) => page.getByTitle(name, { exact: true }).tap();
  const impacts: Record<string, string> = {
    mandarin: "peel",
    fireGoat: "coal",
    cork: "foamPearl",
    snowfall: "drift",
    shuba: "beet",
    fir: "garland",
    fairyLights: "fairyLights",
    sparklers: "sparklers",
    salute: "sparkBlue",
    skyRocket: "sparkPink",
    snowRoll: "powder",
    snowman: "snowman",
  };
  for (const [id, [, delay]] of Object.entries(winter)) {
    await pick("Следующая страница");
    await pick("Новый год");
    await pick(items.find((t) => t.id === id)!.name);
    await page.touchscreen.tap(350, 190);
    await step(145);
    await expect(canvas).toHaveAttribute("data-effects", new RegExp(id));
    await step(delay - 125);
    await expect(canvas).toHaveAttribute(
      "data-effects",
      new RegExp(impacts[id]!),
    );
    if (id === "fairyLights") {
      await step(1100);
      await expect(canvas).toHaveAttribute("data-effects", /wireArc/);
    }
    if (id === "snowfall") {
      await pick("Снежный ком");
      await page.mouse.click(350, 190);
      await step(620);
      await expect(page.locator(".absurdity")).toContainText(
        "Лавина! Абсурд · 30%",
      );
      await expect(
        page.getByText("Это уже лавина!", { exact: true }),
      ).toBeVisible();
    }
    await page.evaluate(() =>
      document.querySelector<HTMLButtonElement>("nav > button")!.click(),
    );
    await step(100);
    await expect(canvas).toHaveAttribute("data-effects", "");
  }
  expect(errors).toEqual([]);
});
test("winter arsenal @visual", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/antistress/");
  await page.getByTitle("Следующая страница").tap();
  await page.getByTitle("Новый год", { exact: true }).tap();
  await page.getByTitle("Шампанское", { exact: true }).tap();
  await expect(page.locator(".goods .festive img")).toHaveCount(12);
  await expect(page.locator("dialog")).toHaveScreenshot("winter-shop.png", {
    timeout: 15000,
  });
});

test("catalog pages keep shortcuts in place and restore the pack", async ({
  page,
}) => {
  test.slow();
  await page.goto("/antistress/");
  const pick = (s: string) => page.getByTitle(s, { exact: true });
  const next = pick("Следующая страница");
  const pinned = [pick("Избранное"), pick("Купленные"), next];
  for (const [width, height] of [
    [390, 844],
    [740, 360],
    [1280, 720],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(next).toHaveText("1/2 ›");
    await expect(page.locator("section button:visible")).toHaveCount(16);
    await expect(pick("Новый год")).toBeHidden();
    await expect(pick("Еда")).toBeHidden();
    await expect(pick("Радужные")).toBeVisible();
    const boxes = () => Promise.all(pinned.map((b) => b.boundingBox()));
    const before = await boxes();
    await next.tap();
    await expect(next).toHaveText("2/2 ›");
    await expect(pick("Новый год")).toBeVisible();
    await expect(pick("Радужные")).toBeHidden();
    await expect(pick("Еда")).toBeVisible();
    await expect(pick("Рукопашные")).toBeHidden();
    expect(await boxes()).toEqual(before);
    await next.press("Enter");
  }
  await next.tap();
  for (const title of ["Избранное", "Купленные", "Новый год", "Еда"]) {
    await pick(title).tap();
    await expect(pick("Рука")).toBeVisible();
    await pick("Каталог").press("Enter");
    await expect(pick(title)).toBeFocused();
    await expect(next).toHaveText("2/2 ›");
  }
});

test("winter shop keeps old purchases and only charges for the two new tools", async ({
  page,
}) => {
  test.slow();
  await page.goto("/antistress/");
  await page.evaluate(() =>
    localStorage.setItem(
      "antistress.catalog.v1",
      JSON.stringify({ coins: 40000, owned: ["tux", "dice"], wearing: "tux" }),
    ),
  );
  await page.reload();
  const shop = async () => {
    await page.locator("summary").tap();
    await page.locator(".wallet").tap();
    await expect(page.locator(".featured")).toContainText("Смокинг");
    await page.getByText("Арсенал", { exact: true }).tap();
    await expect(
      page.getByText("Кубик", { exact: true }).locator(".."),
    ).toContainText("Открыто");
  };
  await shop();
  await page
    .getByRole("button", { name: "Огненная коза · Купить за 20270 монет" })
    .tap();
  await expect(page.locator("dialog b")).toHaveText("🪙 19730");
  await page
    .getByRole("button", { name: "Мандариновый дождь · Купить за 7500 монет" })
    .tap();
  await page.reload();
  await shop();
  await expect(page.locator("dialog b")).toHaveText("🪙 12230");
  for (const title of ["Мандариновый дождь", "Огненная коза"])
    await expect(
      page.getByText(title, { exact: true }).locator(".."),
    ).toContainText("Открыто");
  await expect(
    page.getByRole("button", { name: /Полночный салют · Купить/ }),
  ).toBeDisabled();
});
