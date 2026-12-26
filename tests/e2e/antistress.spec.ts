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
  const button = page.getByRole("button", { name: "Сбросить сцену" });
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
  await expect(
    page.getByRole("button", { name: "Сбросить сцену" }),
  ).toBeDisabled();
  await page.getByRole("link").click();
  await expect(page).toHaveURL("/");
});

test("antistress: initial scene @visual", async ({ page }) => {
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (fn) => request(() => fn(0));
  });
  await page.goto("/antistress/");
  await expect(
    page.getByRole("button", { name: "Сбросить сцену" }),
  ).toBeEnabled();
  await expect(page).toHaveScreenshot("scene.png", { timeout: 12000 });
});

test("antistress: failed model download leaves menu accessible", async ({
  page,
}) => {
  await page.route("**/*.glb", (route) => route.abort());
  await page.goto("/antistress/");
  await expect(page.getByRole("status")).toContainText("загрузку модели");
  await expect(
    page.getByRole("button", { name: "Сбросить сцену" }),
  ).toBeDisabled();
  await page.getByRole("link").click();
  await expect(page).toHaveURL("/");
});

test("antistress: mouse hits and touch double tap", async ({ page }) => {
  // Software WebGL on CI can take several hundred milliseconds per frame.
  test.slow();
  await page.clock.install();
  await page.goto("/antistress/");
  await expect(
    page.getByRole("button", { name: "Сбросить сцену" }),
  ).toBeEnabled();
  const canvas = page.locator("canvas");
  const motion = (name: string) =>
    expect(canvas).toHaveAttribute("data-motion", name, {
      timeout: name === "idle" ? 35000 : 8000,
    });
  await page.mouse.click(350, 190);
  await motion("tap");
  await motion("idle");
  // Keep the two native taps 120 ms apart regardless of WebGL latency on CI.
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  await canvas.evaluate((element) => {
    let start = performance.now();
    for (const type of ["pointerdown", "pointerup"]) {
      element.addEventListener(
        type,
        (event) => {
          Object.defineProperty(event, "timeStamp", { value: start });
          start += 60;
        },
        true,
      );
    }
  });
  await page.touchscreen.tap(350, 190);
  await page.touchscreen.tap(350, 190);
  await motion("double");
  await page.clock.resume();
  await motion("idle");
});

test("antistress: grab head, ignore second pointer, cancel and throw", async ({
  page,
}) => {
  await page.goto("/antistress/");
  await expect(
    page.getByRole("button", { name: "Сбросить сцену" }),
  ).toBeEnabled();
  const canvas = page.locator("canvas");
  const motion = (name: string) =>
    expect(canvas).toHaveAttribute("data-motion", name, { timeout: 8000 });
  await page.mouse.move(325, 120);
  await page.mouse.down();
  await motion("grab");
  await expect(canvas).toHaveAttribute("data-part", "Head");
  await canvas.dispatchEvent("pointercancel", {
    pointerId: 9,
    pointerType: "touch",
  });
  await motion("grab");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.mouse.up();
  await motion("idle");
  await page.mouse.move(350, 190);
  await page.mouse.down();
  await motion("grab");
  await page.mouse.move(410, 120);
  await page.mouse.up();
  await motion("throw");
  await motion("idle");
});

test("antistress: fast swipe", async ({ page }) => {
  // Software WebGL on CI can take several hundred milliseconds per frame.
  test.slow();
  await page.goto("/antistress/");
  await expect(
    page.getByRole("button", { name: "Сбросить сцену" }),
  ).toBeEnabled();
  // Dispatch the move and release in the same task as the native press.
  await page.locator("canvas").evaluate((canvas) =>
    canvas.addEventListener(
      "pointerdown",
      (e) => {
        const pointerId = (e as PointerEvent).pointerId;
        for (const type of ["pointermove", "pointerup"])
          canvas.dispatchEvent(
            Object.defineProperty(
              new PointerEvent(type, { pointerId, clientX: 240, clientY: 150 }),
              "timeStamp",
              { value: e.timeStamp + (type === "pointermove" ? 30 : 50) },
            ),
          );
      },
      { once: true },
    ),
  );
  await page.mouse.click(350, 190);
  await expect(page.locator("canvas")).toHaveAttribute("data-motion", "swipe");
  await expect(page.locator("canvas")).toHaveAttribute("data-motion", "idle", {
    timeout: 35000,
  });
});

test("antistress: break the coop and reset during play", async ({ page }) => {
  await page.goto("/antistress/");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-broken", "0");
  await page.mouse.move(350, 190);
  await page.mouse.down();
  await expect(canvas).toHaveAttribute("data-motion", "grab");
  await page.mouse.move(700, 190);
  await expect(canvas).toHaveAttribute("data-broken", /^[2-9]/);
  await page.mouse.up();
  await page.getByRole("button", { name: "Сбросить сцену" }).tap();
  await expect(canvas).toHaveAttribute("data-broken", "0");
  await expect(canvas).toHaveAttribute("data-motion", "idle");
  await page.mouse.click(350, 190);
  await expect(canvas).toHaveAttribute("data-motion", "tap");
});

test("antistress: long press cannot select the page or open browser menus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto("/antistress/");
  const button = page.getByRole("button", { name: "Сбросить сцену" });
  await expect(button).toBeEnabled();
  for (const surface of [
    page.locator("body"),
    page.locator("canvas"),
    page.getByRole("link"),
    button,
  ]) {
    await expect(surface).toHaveCSS("user-select", "none", { timeout: 1200 });
    expect(
      await surface.evaluate((el) =>
        [
          "selectstart",
          "contextmenu",
          "gesturestart",
          "gesturechange",
          "dragstart",
        ].every(
          (type) =>
            !el.dispatchEvent(
              new Event(type, { cancelable: true, bubbles: true }),
            ),
        ),
      ),
    ).toBe(true);
  }
  await page.mouse.move(185, 415);
  await page.mouse.down();
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-motion", "grab");
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
  await page.mouse.up();
  await expect(canvas).toHaveAttribute("data-motion", "idle");
  expect(await page.evaluate(() => getSelection()?.toString())).toBe("");
  await button.tap();
  await page.getByRole("link").tap();
  await expect(page).toHaveURL("/");
});
for (const touch of [true, false])
  test(
    "antistress: item panel " + (touch ? "touch" : "mouse"),
    async ({ page }) => {
      if (!touch) await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto("/antistress/");
      const canvas = page.locator("canvas");
      const pick = async (name: string) => {
        const button = page.getByRole("button", { name, exact: true });
        await expect(button).toBeInViewport({ ratio: 1 });
        if (touch) await button.tap();
        else await button.click();
      };
      await expect(page.locator("section button")).toHaveCount(16);
      await pick("Диско-шар");
      await pick("Заморозка");
      await expect(canvas).toHaveAttribute("data-uses", "0");
      if (touch) await page.touchscreen.tap(350, 190);
      else {
        await page.mouse.move(600, 380);
        await page.mouse.down();
        await expect(canvas).toHaveAttribute("data-uses", /^[2-9]/);
        await page.mouse.up();
      }
      await expect(canvas).toHaveAttribute("data-motion", "ice");
      await pick("Кулак");
      await expect(canvas).not.toHaveAttribute("data-motion", "ice");
      await pick("Сбросить сцену");
      await expect(page.getByRole("button", { name: "Рука" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(canvas).toHaveAttribute("data-motion", "idle");
      await page.getByRole("button", { name: "Кулак" }).focus();
      await page.keyboard.press("Space");
      await expect(page.getByRole("button", { name: "Кулак" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    },
  );
