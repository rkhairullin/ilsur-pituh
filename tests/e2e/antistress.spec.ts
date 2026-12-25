import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 740, height: 360 }, hasTouch: true });
test.beforeEach(async ({ page }) => {
  await page.request.post("/login", {
    form: { nickname: "Проверка игры", password: "browser-test-password" },
  });
});

test("antistress: landscape and lifecycle", async ({ page }) => {
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    const cancel = window.cancelAnimationFrame.bind(window);
    const pendingFrames = new Set<number>();
    window.requestAnimationFrame = (fn) => {
      const id = request((time) => {
        pendingFrames.delete(id);
        fn(time);
      });
      pendingFrames.add(id);
      return id;
    };
    window.cancelAnimationFrame = (id) => {
      pendingFrames.delete(id);
      cancel(id);
    };
    Object.assign(window, { pendingFrames });
  });
  await page.goto("/antistress/");
  const button = page.getByRole("button");
  await expect(button).toBeEnabled();
  await page.mouse.move(100, 120);
  await page.touchscreen.tap(510, 175);
  await button.tap();
  await page.setViewportSize({ width: 640, height: 320 });
  await expect(page.locator("canvas")).toHaveJSProperty("width", 640);
  const count = () =>
    page.evaluate(
      () =>
        (window as unknown as Window & { pendingFrames: Set<number> })
          .pendingFrames.size,
    );
  for (let i = 0; i < 3; i++) {
    expect(await count()).toBe(1);
    await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
    expect(await count()).toBe(0);
    await page.evaluate(() => {
      window.dispatchEvent(new Event("pageshow"));
      window.dispatchEvent(new Event("pageshow"));
    });
    await expect(button).toBeEnabled();
  }
  expect(await count()).toBe(1);
  await page.getByRole("link").tap();
  await expect(page).toHaveURL("/");
});

test("antistress: menu remains available without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/antistress/");
  await expect(page.getByRole("status")).toContainText("WebGL");
  await expect(page.getByRole("button")).toBeDisabled();
  await page.getByRole("link").click();
  await expect(page).toHaveURL("/");
});

test("antistress: initial scene @visual", async ({ page }) => {
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (fn) => request(() => fn(0));
  });
  await page.goto("/antistress/");
  await expect(page.getByRole("button")).toBeEnabled();
  await expect(page).toHaveScreenshot("scene.png", { timeout: 12000 });
});

test("antistress: failed model download leaves menu accessible", async ({
  page,
}) => {
  await page.route("**/*.glb", (route) => route.abort());
  await page.goto("/antistress/");
  await expect(page.getByRole("status")).toContainText("загрузку модели");
  await expect(page.getByRole("button")).toBeDisabled();
  await page.getByRole("link").click();
  await expect(page).toHaveURL("/");
});
