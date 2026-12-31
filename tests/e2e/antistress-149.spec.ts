import { checkInput } from "./arsenal-input.js";
import { test, expect } from "@playwright/test";
import { profiles } from "../../client/games/antistress/studio/pack149.js";
import { items } from "../../client/games/antistress/items.js";
import { groups } from "../../client/games/antistress/arsenal.js";
test.use({ viewport: { width: 740, height: 360 }, hasTouch: true });
checkInput(149, profiles);
test("antistress: cake @visual", async ({ page }) => {
  await page.request.post("/login", {
    form: { nickname: "Проверка игры", password: "browser-test-password" },
  });
  await page.addInitScript(() => {
    const clock = Object.assign(window, { sceneTime: 1000 }),
      frame = requestAnimationFrame;
    Object.defineProperty(performance, "now", { value: () => clock.sceneTime });
    window.requestAnimationFrame = (fn) => frame(() => fn(clock.sceneTime));
  });
  await page.goto("/antistress/");
  await expect(page.locator("nav > button")).toBeEnabled();
  const tool = items.find((t) => t.id === "cake")!;
  const pick = (name: string) => page.getByTitle(name, { exact: true }).tap();
  await pick("Следующая страница");
  await pick(groups[tool.category!][0]);
  if (!(await page.getByTitle(tool.name, { exact: true }).isVisible()))
    await pick("Следующая страница");
  await pick(tool.name);
  await page.touchscreen.tap(350, 190);
  await page.evaluate(async () => {
    (window as unknown as { sceneTime: number }).sceneTime += 195;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
  });
  await expect(page).toHaveScreenshot("cake.png", { timeout: 12000 });
});
