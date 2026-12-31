import { checkInput } from "./arsenal-input.js";
import { test, expect } from "@playwright/test";
import { profiles } from "../../client/games/antistress/studio/pack150.js";
import { items } from "../../client/games/antistress/items.js";
import { groups } from "../../client/games/antistress/arsenal.js";
test.use({ viewport: { width: 740, height: 360 }, hasTouch: true });
checkInput(150, profiles);
test("antistress: hen @visual", async ({ page }) => {
  await page.request.post("/login", {
    form: {
      nickname: test.info().testId.slice(-20) + "-" + test.info().project.name,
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
    Object.defineProperty(performance, "now", { value: () => clock.sceneTime });
    window.requestAnimationFrame = (fn) => frame(() => fn(clock.sceneTime));
  });
  await page.goto("/antistress/");
  await expect(page.locator("nav > button")).toBeEnabled();
  const tool = items.find((t) => t.id === "hen")!;
  const pick = (name: string) => page.getByTitle(name, { exact: true }).tap();
  await pick(groups[tool.category!][0]);
  if (!(await page.getByTitle(tool.name, { exact: true }).isVisible()))
    await pick("Следующая страница");
  await pick(tool.name);
  await page.touchscreen.tap(350, 190);
  await page.evaluate(async () => {
    (window as unknown as { sceneTime: number }).sceneTime += 182;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
  });
  await expect(page).toHaveScreenshot("hen.png", { timeout: 12000 });
});
