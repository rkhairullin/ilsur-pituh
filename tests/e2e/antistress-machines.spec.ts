import { test, expect } from "@playwright/test";
import { items } from "../../client/games/antistress/items.js";
import { groups } from "../../client/games/antistress/arsenal.js";
test.use({ viewport: { width: 740, height: 360 }, hasTouch: true });
for (const scenario of [
  "acidBath",
  "mixer",
  "mudBath",
  "bathHits",
  "bathElements",
  "press",
  "washer",
  "cryo",
  "grinder",
])
  test(scenario + " @visual", async ({ page }) => {
    const id = scenario.startsWith("bath") ? "mudBath" : scenario;
    await page.request.post("/login", {
      form: {
        nickname:
          test.info().testId.slice(-20) + "-" + test.info().project.name,
        password: "browser-test-password",
      },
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
    if (scenario === "bathElements")
      await page.addInitScript(() =>
        localStorage.setItem("antistress.hints", "true"),
      );
    await page.goto("/antistress/");
    await expect(page.locator("nav > button")).toBeEnabled();
    const tool = items.find((t) => t.id === id)!;
    const pick = (name: string) => page.getByTitle(name, { exact: true }).tap();
    const pickTool = async (tool: (typeof items)[number]) => {
      await pick(groups[tool.category!][0]);
      for (
        let i = 0;
        i < 2 &&
        !(await page.getByTitle(tool.name, { exact: true }).isVisible());
        i++
      )
        await pick("Следующая страница");
      await pick(tool.name);
    };
    await pickTool(tool);
    if (id === "mixer") {
      await page.mouse.move(350, 190);
      await page.mouse.down();
    } else await page.touchscreen.tap(350, 190);
    const advance = async (ms: number) =>
      page.evaluate(async (delay) => {
        const c = window as unknown as { sceneTime: number };
        c.sceneTime += delay;
        await new Promise<void>((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done())),
        );
      }, ms);
    await advance(id === "cryo" ? 2380 : id === "grinder" ? 2820 : 1920);
    const canvas = page.locator("canvas").first();
    if (scenario === "bathElements") {
      await pick("Каталог");
      await pick("Лёд");
      await pick("Заморозка");
      await expect(page.locator("aside")).toContainText("Заморозит жижу");
      await page.touchscreen.tap(312, 142);
      await advance(550);
      await expect(canvas).toHaveAttribute("data-machine", "mudBath");
      await expect(canvas).toHaveAttribute("data-motion", "ice");
      await pick("Каталог");
      await pick("Огонь");
      await pick("Факел");
      await page.touchscreen.tap(312, 142);
      await advance(350);
      await advance(300);
      await expect(canvas).toHaveAttribute("data-motion", "torch");
      await expect(canvas).toHaveAttribute("data-machine", "mudBath");
      await expect(canvas).toHaveAttribute("data-effects", /mud/);
      await advance(2200);
      await expect(canvas).toHaveAttribute("data-motion", "mudBath");
      await pick("Каталог");
      await pickTool(items.find((t) => t.id === "press")!);
      await expect(page.locator("aside")).toContainText("Разобьёт ванну");
      await page.touchscreen.tap(409, 226);
      await advance(290);
      await expect(canvas).toHaveAttribute("data-machine", "press");
      await expect(canvas).toHaveAttribute("data-effects", /shard/);
      await expect(page.locator("aside")).not.toContainText("Разобьёт ванну");
      return;
    }
    if (scenario === "bathHits") {
      for (const [group, name] of [
        ["Рукопашные", "Кулак"],
        ["Ближний бой", "Тапок"],
      ] as const) {
        await pick("Каталог");
        await pick(group);
        await pick(name);
        await advance(0);
        await page.touchscreen.tap(312, 142);
        if (name === "Тапок") await advance(260);
        await advance(158);
        await expect(canvas).toHaveAttribute("data-machine", "mudBath");
        await expect(canvas).toHaveAttribute("data-effects", /mud/);
        await expect(canvas).not.toHaveAttribute("data-effects", /shard/);
        if (name === "Кулак")
          await expect(page).toHaveScreenshot("bath-hit.png", {
            timeout: 12000,
          });
        await advance(1000);
        await expect(canvas).not.toHaveAttribute("data-effects", /mud/);
      }
      await pick("Каталог");
      await pick("Огнестрельные");
      await pick("Пистолет");
      await page.touchscreen.tap(409, 226);
      await advance(300);
      await expect(canvas).toHaveAttribute("data-machine", "");
      await expect(canvas).toHaveAttribute("data-effects", /shard/);
      return;
    }
    await expect(canvas).toHaveAttribute("data-machine", id);
    await expect(page).toHaveScreenshot(id + ".png", { timeout: 12000 });
    await page.evaluate(() => {
      (window as unknown as { sceneTime: number }).sceneTime += 3200;
    });
    if (id === "mixer") {
      await advance(5000);
      await expect(canvas).toHaveAttribute("data-machine", id);
      await page.mouse.up();
      await advance(1500);
      await expect(canvas).toHaveAttribute("data-machine", id);
      await advance(600);
    }
    if (id === "mudBath") {
      await expect(canvas).toHaveAttribute("data-machine", id);
      await pick("Каталог");
      await pick("Огнестрельные");
      await pick("Пистолет");
      await expect(canvas).toHaveAttribute("data-machine", id);
      await page.touchscreen.tap(409, 226);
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
