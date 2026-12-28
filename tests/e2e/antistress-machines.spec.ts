import { test, expect } from "@playwright/test";
import { items } from "../../client/games/antistress/items.js";
import { groups } from "../../client/games/antistress/arsenal.js";
test.use({ viewport: { width: 740, height: 360 }, hasTouch: true });
for (const id of [
  "acidBath",
  "mixer",
  "mudBath",
  "press",
  "washer",
  "cryo",
  "grinder",
])
  test(id + " @visual", async ({ page }) => {
    await page.request.post("/login", {
      form: { nickname: "Проверка игры", password: "browser-test-password" },
    });
    await page.addInitScript(() => {
      localStorage.setItem(
        "antistress.catalog.v1",
        JSON.stringify({ free: true }),
      );
      const clock = Object.assign(window, { sceneTime: 1000 }),
        frame = requestAnimationFrame;
      Object.defineProperty(performance, "now", {
        value: () => clock.sceneTime,
      });
      window.requestAnimationFrame = (fn) => frame(() => fn(clock.sceneTime));
    });
    await page.goto("/antistress/");
    await expect(page.locator("nav > button")).toBeEnabled();
    const tool = items.find((t) => t.id === id)!;
    const pick = (name: string) => page.getByTitle(name, { exact: true }).tap();
    await pick(groups[tool.category!][0]);
    for (
      let i = 0;
      i < 2 && !(await page.getByTitle(tool.name, { exact: true }).isVisible());
      i++
    )
      await pick("Следующая страница");
    await pick(tool.name);
    await page.touchscreen.tap(350, 190);
    await page.evaluate(
      async (delay) => {
        (window as unknown as { sceneTime: number }).sceneTime += delay;
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        );
      },
      id === "cryo" ? 2380 : id === "grinder" ? 2820 : 1920,
    );
    const canvas = page.locator("canvas").first();
    await expect(canvas).toHaveAttribute("data-machine", id);
    await expect(page).toHaveScreenshot(id + ".png", { timeout: 12000 });
    await page.evaluate(() => {
      (window as unknown as { sceneTime: number }).sceneTime += 3200;
    });
    if (id === "mudBath") {
      await expect(canvas).toHaveAttribute("data-machine", id);
      await pick("Каталог");
      await pick("Огнестрельные");
      await pick("Пистолет");
      await expect(canvas).toHaveAttribute("data-machine", id);
      await page.touchscreen.tap(409, 226);
      const advance = async (ms: number) =>
        page.evaluate(async (delay) => {
          const c = window as unknown as { sceneTime: number };
          c.sceneTime += delay;
          await new Promise<void>((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done())),
          );
        }, ms);
      await advance(300);
      await expect(canvas).toHaveAttribute("data-machine", "");
      await advance(270);
      await expect(canvas).toHaveAttribute("data-effects", /shard/);
      await expect(canvas).toHaveAttribute("data-effects", /mud/);
      await expect(page).toHaveScreenshot("bath-break.png", { timeout: 12000 });
      await advance(1400);
      await expect(page).toHaveScreenshot("bath-aftermath.png", {
        timeout: 12000,
      });
    }
    await expect(canvas).toHaveAttribute("data-machine", "");
  });
