import { test, expect, type Page } from "@playwright/test";

// Software WebGL on shared Linux runners can exceed the default 30s.
test.describe.configure({ timeout: 60000 });
test.use({ viewport: { width: 740, height: 360 }, hasTouch: true });
test.beforeEach(async ({ page }) => {
  await page.request.post("/login", {
    form: {
      nickname: test.info().testId.slice(-20) + "-" + test.info().project.name,
      password: "browser-test-password",
    },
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
  const button = page.locator("nav > button");
  await expect(button).toBeEnabled();
  await page.mouse.move(100, 120);
  await page.touchscreen.tap(510, 175);
  await page.locator("summary").tap();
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
  await page.locator("summary").tap();
  await page.getByRole("link").tap();
  await expect(page).toHaveURL("/");
});

test("antistress: menu remains available without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/antistress/");
  await expect(page.getByRole("status")).toContainText("WebGL");
  await expect(page.locator("nav > button")).toBeDisabled();
  await page.locator("summary").tap();
  await page.getByRole("link").click();
  await expect(page).toHaveURL("/");
});

test("antistress: initial scene @visual", async ({ page }) => {
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (fn) => request(() => fn(0));
  });
  await page.goto("/antistress/");
  await expect(page.locator("nav > button")).toBeEnabled();
  await expect(page).toHaveScreenshot("scene.png", { timeout: 12000 });
});

test("antistress: filtered catalog @visual", async ({ page }) => {
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (fn) => request(() => fn(0));
  });
  await page.goto("/antistress/");
  await page.getByTitle("Ближний бой", { exact: true }).click();
  await page.getByTitle("Сковорода").tap();
  await page.locator("summary").tap();
  await page.getByTitle("В избранное").tap();
  await page.getByTitle("Только избранное").tap();
  await page.getByTitle("Замедление").tap();
  await expect(page).toHaveScreenshot("favorites.png", { timeout: 12000 });
});

test("antistress: failed model download leaves menu accessible", async ({
  page,
}) => {
  await page.route("**/*.glb", (route) => route.abort());
  await page.goto("/antistress/");
  await expect(page.getByRole("status")).toContainText("загрузку модели");
  await expect(page.locator("nav > button")).toBeDisabled();
  await page.locator("summary").tap();
  await page.getByRole("link").click();
  await expect(page).toHaveURL("/");
});

test("antistress: mouse hits and touch double tap", async ({ page }) => {
  // Software WebGL on CI can take several hundred milliseconds per frame.
  test.slow();
  await page.clock.install();
  await page.goto("/antistress/");
  await expect(page.locator("nav > button")).toBeEnabled();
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
  await expect(page.locator("nav > button")).toBeEnabled();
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
  await expect(page.locator("nav > button")).toBeEnabled();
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
  await page.locator("summary").tap();
  await page.locator("nav > button").tap();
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
  const button = page.locator("nav > button");
  await expect(button).toBeEnabled();
  for (const surface of [
    page.locator("body"),
    page.locator("canvas"),
    page.locator("nav a"),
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
  await page.locator("summary").tap();
  await button.tap();
  await page.locator("summary").tap();
  await page.getByRole("link").tap();
  await expect(page).toHaveURL("/");
});
for (const touch of [true, false])
  test(
    "antistress: item panel " + (touch ? "touch" : "mouse"),
    async ({ page }) => {
      // Software WebGL at desktop resolution can take several seconds per interaction.
      test.setTimeout(135000);
      const advance = await controlTime(page);
      if (!touch) await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto("/antistress/");
      const canvas = page.locator("canvas");
      const pick = async (name: string) => {
        const button = page.getByRole("button", { name, exact: true });
        await expect(button).toBeInViewport({ ratio: 1 });
        if (touch) await button.tap();
        else await button.click();
      };
      await expect(page.locator("section button:visible")).toHaveCount(16);
      await page.getByTitle("Приколы", { exact: true }).click();
      await pick("Диско-шар");
      await page.getByTitle("Каталог").click();
      await page.getByTitle("Лёд", { exact: true }).click();
      await pick("Заморозка");
      await expect(canvas).toHaveAttribute("data-uses", "0");
      if (touch) await page.touchscreen.tap(350, 190);
      else {
        await page.mouse.move(600, 380);
        await page.mouse.down();
        await advance(760);
        await expect(canvas).toHaveAttribute("data-uses", /^[2-9]/);
        await page.mouse.up();
      }
      await advance(400);
      await expect(canvas).toHaveAttribute("data-motion", "ice");
      await page.getByTitle("Каталог").click();
      await page.getByTitle("Рукопашные", { exact: true }).click();
      await pick("Кулак");
      await expect(canvas).not.toHaveAttribute("data-motion", "ice");
      await page.locator("summary").click();
      await pick("Сбросить сцену");
      await expect(page.getByTitle("Рука", { exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(canvas).toHaveAttribute("data-motion", "idle");
      await page.getByTitle("Рукопашные", { exact: true }).click();
      await page.getByRole("button", { name: "Кулак" }).focus();
      await page.keyboard.press("Space");
      await expect(page.getByRole("button", { name: "Кулак" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    },
  );

async function controlTime(page: Page) {
  // Let the game clock advance independently of software WebGL frame times.
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    const clock = Object.assign(window, { sceneTime: 1000 });
    Object.defineProperty(performance, "now", { value: () => clock.sceneTime });
    window.requestAnimationFrame = (fn) => request(() => fn(clock.sceneTime));
  });
  const advance = (ms: number) =>
    page.evaluate((amount) => {
      (window as unknown as { sceneTime: number }).sceneTime += amount;
      return new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
    }, ms);
  return advance;
}
test("antistress: opaque mobile impacts and a delayed floor explosion", async ({
  page,
}) => {
  test.setTimeout(75000);
  const advance = await controlTime(page);
  await page.goto("/antistress/");
  await page.getByTitle("Ближний бой", { exact: true }).click();
  await page.getByTitle("Сковорода").tap();
  await page.touchscreen.tap(350, 190);
  const canvas = page.locator("canvas");
  await advance(130);
  await expect(canvas).toHaveAttribute("data-effects", /pan/);
  await expect(canvas).toHaveAttribute("data-motion", "pan");
  await page.locator("summary").tap();
  await page.locator("nav > button").tap();
  await page.getByTitle("Взрывчатка", { exact: true }).click();
  await page.getByTitle("Граната").tap();
  await page.touchscreen.tap(442, 260);
  await expect(canvas).toHaveAttribute("data-effects", /grenade/);
  await expect(page.locator("canvas")).toHaveAttribute("data-motion", "idle");
  await page.getByTitle("Каталог").click();
  await page.getByTitle("Рукопашные", { exact: true }).click();
  await page.getByTitle("Кулак").tap();
  await advance(1499);
  await expect(canvas).toHaveAttribute("data-effects", /grenade/);
  await advance(1);
  await expect(canvas).toHaveAttribute("data-effects", /flame/);
  await expect(canvas).not.toHaveAttribute("data-effects", /grenade/);
  await expect(page.locator("canvas")).not.toHaveAttribute("data-broken", "0");
  await page.getByTitle("Каталог").click();
  await page.getByTitle("Взрывчатка", { exact: true }).click();
  await page.getByTitle("Граната").click();
  await page.mouse.click(442, 260);
  await expect(canvas).toHaveAttribute("data-effects", /grenade/);
  await page.locator("summary").tap();
  await page.locator("nav > button").click();
  await expect(canvas).toHaveAttribute("data-effects", "");
  await expect(page.locator("canvas")).toHaveAttribute("data-broken", "0");
});

test("antistress: move the funnel, place a trampoline and hold the disco ball", async ({
  page,
}) => {
  test.slow();
  await page.goto("/antistress/");
  const canvas = page.locator("canvas");
  await page.getByTitle("Стихии", { exact: true }).click();
  await page.getByTitle("Торнадо", { exact: true }).tap();
  await page.mouse.move(350, 190);
  await page.mouse.down();
  await page.mouse.move(492, 236);
  await expect(canvas).toHaveAttribute("data-effects", /storm/);
  await expect(canvas).not.toHaveAttribute("data-broken", "0");
  await page.mouse.up();
  await page.locator("summary").tap();
  await page.locator("nav > button").tap();
  await page.getByTitle("Приколы", { exact: true }).click();
  await page.getByTitle("Батут").tap();
  await page.touchscreen.tap(350, 254);
  await expect(canvas).toHaveAttribute("data-motion", "spring");
  await page.getByTitle("Диско-шар").tap();
  await page.mouse.move(350, 190);
  await page.mouse.down();
  await page.waitForTimeout(350);
  await expect(canvas).toHaveAttribute("data-party", "true");
  await expect(canvas).toHaveAttribute("data-effects", /spring/);
  await page.mouse.up();
  await expect(canvas).toHaveAttribute("data-party", "false");
  await page.touchscreen.tap(350, 190);
  await expect(canvas).toHaveAttribute("data-party", "true");
});
test("antistress: aim before launching a watermelon and clear marks", async ({
  page,
}) => {
  await page.goto("/antistress/");
  const canvas = page.locator("canvas");
  await page.getByTitle("Следующая страница").tap();
  await page.getByTitle("Еда", { exact: true }).click();
  await page.getByTitle("Арбуз").click();
  await page.mouse.move(350, 190);
  await page.mouse.down();
  await expect(canvas).toHaveAttribute("data-effects", /melon/);
  await expect(canvas).toHaveAttribute("data-uses", "0");
  await page.mouse.move(487, 230);
  await page.mouse.up();
  await expect(canvas).toHaveAttribute("data-effects", /slice/);
  await expect(canvas).not.toHaveAttribute("data-broken", "0");
  await page.getByTitle("Каталог").click();
  await page.getByTitle("Следующая страница").tap();
  await page.getByTitle("Огнестрельные", { exact: true }).click();
  await page.getByTitle("Пистолет").tap();
  await expect(canvas).toHaveAttribute("data-effects", /slice/);
  await page.locator("summary").tap();
  await page.locator("nav > button").tap();
  await expect(canvas).toHaveAttribute("data-effects", "");
});

for (const [name, id] of [
  ["Торнадо", "storm"],
  ["Молния", "bolt"],
] as const) {
  test("antistress: mobile scale " + id + " @visual", async ({ page }) => {
    await page.addInitScript(() => {
      const request = window.requestAnimationFrame.bind(window);
      Object.defineProperty(performance, "now", { value: () => 1000 });
      window.requestAnimationFrame = (fn) => request(() => fn(1000));
    });
    await page.goto("/antistress/");
    await page
      .getByTitle(id === "bolt" ? "Электричество" : "Стихии", { exact: true })
      .tap();
    await page.getByTitle(name, { exact: true }).tap();
    await page.touchscreen.tap(350, 190);
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-effects",
      new RegExp(id),
    );
    await expect(page).toHaveScreenshot(id + ".png", { timeout: 12000 });
  });
}

test("antistress: catalog favorites, controls and coins", async ({ page }) => {
  test.slow();
  await page.goto("/antistress/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const score = page.locator("nav span");
  const reset = page.locator("nav > button");
  const toggle = page.locator("summary");
  await toggle.tap();
  await expect(reset).toBeEnabled();
  await expect(button("Только избранное")).toBeDisabled();
  await toggle.tap();
  await page.getByTitle("Ближний бой", { exact: true }).click();
  await button("Сковорода").tap();
  await toggle.tap();
  await page.getByLabel("Показывать подсказки").tap();
  await expect(page.locator("aside img")).toHaveJSProperty("naturalWidth", 96);
  await button("В избранное").tap();
  await button("Только избранное").tap();
  await expect(page.locator("section button:visible")).toHaveCount(3);
  await button("Скрыть панель").tap();
  await expect(page.locator("section")).toBeHidden();
  await button("Показать панель").tap();
  await button("Звук").tap();
  await button("Замедление").tap();
  await expect(button("Замедление")).toHaveAttribute("aria-pressed", "true");
  await expect(button("Звук")).toHaveAttribute("aria-pressed", "false");
  for (let i = 0; i < 5; i++) await button("Камера вправо").tap();
  await expect(button("Камера вправо")).toBeDisabled();
  await button("Камера влево").tap();
  await expect(button("Камера вправо")).toBeEnabled();
  await expect(score).toHaveText("🪙 0 ×0");
  await expect(page.locator("canvas")).toHaveAttribute("data-uses", "0");
  await reset.tap();
  await toggle.tap();
  await expect(button("Замедление")).toHaveAttribute("aria-pressed", "false");
  await toggle.tap();
  await page.touchscreen.tap(350, 190);
  await expect(score).toHaveText("🪙 1 ×1");
  await expect(page.locator(".coin-counter")).toHaveText("1");
  await expect(score).toHaveText("🪙 1 ×0");
  await page.reload();
  await toggle.tap();
  await button("Только избранное").tap();
  await expect(button("Сковорода")).toHaveAttribute("aria-pressed", "true");
  await expect(score).toHaveText("🪙 1 ×0");
  await button("В избранное").tap();
  await expect(button("Только избранное")).toBeDisabled();
  await expect(page.locator("section button:visible")).toHaveCount(15);
  for (const width of [568, 640, 1280]) {
    await page.setViewportSize({ width, height: width === 1280 ? 590 : 320 });
    await expect(reset).toBeInViewport({ ratio: 1 });
    await expect(button("Скрыть панель")).toBeInViewport({ ratio: 1 });
  }
});

for (const portrait of [false, true]) {
  test(
    "antistress: delayed rotation from " +
      (portrait ? "portrait" : "landscape"),
    async ({ page }) => {
      const sizes = [
        { width: 844, height: 390 },
        { width: 390, height: 844 },
      ];
      if (portrait) sizes.reverse();
      await page.setViewportSize(sizes[0]!);
      await page.goto("/antistress/");
      const canvas = page.locator("canvas");
      await expect(page.locator("nav > button")).toBeEnabled();
      await page.getByTitle("Рукопашные", { exact: true }).click();
      await page.getByTitle("Кулак").tap();
      for (const size of [sizes[1]!, sizes[0]!]) {
        // Mobile browsers can finish laying out dynamic viewport units after resize.
        await canvas.evaluate((el) => {
          el.style.width = el.clientWidth + "px";
          el.style.height = el.clientHeight + "px";
        });
        await page.setViewportSize(size);
        await page.evaluate(
          () =>
            new Promise<void>((resolve) =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => resolve()),
              ),
            ),
        );
        await canvas.evaluate((el) => el.removeAttribute("style"));
        await expect(canvas).toHaveJSProperty("width", size.width, {
          timeout: 2500,
        });
        await expect(canvas).toHaveJSProperty("height", size.height);
        await expect(page.getByTitle("Кулак")).toHaveAttribute(
          "aria-pressed",
          "true",
        );
      }
    },
  );
}

test("antistress: dismiss menu without firing and restore keyboard focus", async ({
  page,
}) => {
  await page.goto("/antistress/");
  const menu = page.locator("nav");
  const toggle = page.locator("summary");
  const canvas = page.locator("canvas");
  await page.getByTitle("Рукопашные", { exact: true }).click();
  await page.getByTitle("Кулак").tap();
  await expect(menu).toBeHidden();
  await toggle.tap();
  await expect(menu).toBeVisible();
  await page.touchscreen.tap(395, 190);
  await expect(menu).toBeHidden();
  await expect(canvas).toHaveAttribute("data-uses", "0");
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(menu).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();
  await page.touchscreen.tap(395, 190);
  await expect(canvas).not.toHaveAttribute("data-uses", "0");
});
test("antistress: rainbow pages and touch", async ({ page }) => {
  test.slow();
  await page.goto("/antistress/");
  const pick = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await pick("Радужные").tap();
  const visible = page.locator("section button:visible");
  await expect(visible).toHaveCount(15);
  await expect(pick("Стрела Купидона")).toBeVisible();
  await expect(visible.nth(2)).toHaveAccessibleName("Член");
  await expect(visible.nth(3)).toHaveAccessibleName("Дилдо");
  for (const width of [568, 740, 1280]) {
    await page.setViewportSize({ width, height: width === 568 ? 320 : 360 });
    await expect(pick("Следующая страница")).toBeInViewport({ ratio: 1 });
    await expect(pick("Каталог")).toBeInViewport({ ratio: 1 });
  }
  await page.setViewportSize({ width: 740, height: 360 });
  await pick("Следующая страница").tap();
  await expect(visible).toHaveCount(15);
  await pick("Следующая страница").press("Enter");
  await expect(visible).toHaveCount(8);

  await pick("Любовный апокалипсис").tap();
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-uses", "0");
  await page.touchscreen.tap(350, 190);
  await expect(canvas).toHaveAttribute("data-motion", "apocalypse");
  await pick("Следующая страница").press("Enter");

  await pick("Баклажан").tap();
  await pick("Каталог").tap();
  await expect(pick("Радужные")).toBeFocused();
  await page.getByTitle("Рукопашные", { exact: true }).click();
  await expect(pick("Кулак")).toBeVisible();
});

test("antistress: rainbow catalog @visual", async ({ page }) => {
  await page.goto("/antistress/");
  await page.getByTitle("Радужные", { exact: true }).tap();
  await expect(page.locator("section")).toHaveScreenshot("rainbow.png", {
    timeout: 15000,
  });
});

test("antistress: landscape hints", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 852, height: 393 });
  await page.goto("/antistress/");
  const hint = page.locator("aside");
  const menu = page.locator("summary");
  const setting = page.getByLabel("Показывать подсказки");
  await page.getByTitle("Ближний бой", { exact: true }).click();
  await page.getByRole("button", { name: "Сковорода" }).tap();
  await expect(hint).toBeHidden();
  await menu.tap();
  await setting.tap();
  await menu.tap();
  await expect(hint).toBeVisible();
  await expect(hint).toContainText("Сковорода");
  await page.reload();
  await expect(hint).toBeVisible();
  await menu.tap();
  await setting.tap();
  await expect(hint).toBeHidden();
  await page.setViewportSize({ width: 393, height: 852 });
  await page.setViewportSize({ width: 852, height: 340 });
  await expect(page.locator("canvas")).toHaveCSS("height", "340px");
  await expect(setting).toBeInViewport();
});

test("antistress: egg reaction, sound switch and cleanup", async ({ page }) => {
  test.slow();
  const advance = await controlTime(page);
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (args.length === 0)
        document.documentElement.dataset.tones = String(
          Number(document.documentElement.dataset.tones ?? 0) + 1,
        );
      start.apply(this, args);
    };
  });
  await page.goto("/antistress/");
  const menu = page.locator("summary");
  const sound = page.getByTitle("Звук");
  await page.getByTitle("Следующая страница").tap();
  await page.getByTitle("Еда", { exact: true }).click();
  await page.getByTitle("Яйцо").tap();
  await menu.tap();
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await menu.tap();
  await page.touchscreen.tap(350, 190);
  await advance(250);
  const bubble = page.locator("output");
  await expect(bubble).toBeInViewport({ ratio: 1 });
  await expect(bubble).toHaveText("Мам, это ты?!");
  await expect(page.locator("html")).toHaveAttribute("data-tones", "1");
  await menu.tap();
  await sound.tap();
  await page.locator("nav > button").tap();
  await expect(bubble).toBeHidden();
  await page.getByTitle("Следующая страница").tap();
  await page.getByTitle("Еда", { exact: true }).click();
  await page.getByTitle("Арбуз").tap();
  await page.touchscreen.tap(350, 190);
  await advance(400);
  await expect(bubble).toHaveText("Я косточку проглотил!");
  await expect(page.locator("html")).toHaveAttribute("data-tones", "1");
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await expect(bubble).toHaveCount(0);
});

test("antistress: first slap, punch and continuous wind", async ({ page }) => {
  test.slow();
  const advance = await controlTime(page);
  await page.addInitScript(() => {
    const stats = { hits: 0, started: 0, stopped: 0 };
    Object.assign(window, { stats });
    const start = AudioBufferSourceNode.prototype.start;
    const stop = AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) stats.started++;
      else if (!args.length) stats.hits++;
      start.apply(this, args);
    };
    AudioBufferSourceNode.prototype.stop = function (t) {
      if (this.loop) stats.stopped++;
      stop.call(this, t);
    };
  });
  await page.goto("/antistress/");
  const canvas = page.locator("canvas");
  await expect(page.locator("nav > button")).toBeEnabled();
  const stats = () =>
    page.evaluate(
      () =>
        (
          window as unknown as {
            stats: { hits: number; started: number; stopped: number };
          }
        ).stats,
    );
  await page.touchscreen.tap(350, 190);
  await expect(canvas).toHaveAttribute("data-effects", /hand/);
  await expect.poll(async () => (await stats()).hits).toBe(1);
  await page.getByTitle("Рукопашные", { exact: true }).click();
  await page.getByTitle("Кулак").tap();
  await page.touchscreen.tap(350, 190);
  await expect(canvas).toHaveAttribute("data-effects", /fist/);
  await expect.poll(async () => (await stats()).hits).toBeGreaterThanOrEqual(2);
  await page.getByTitle("Каталог").click();
  await page.getByTitle("Стихии", { exact: true }).click();
  await page.getByTitle("Торнадо", { exact: true }).tap();
  await page.touchscreen.tap(350, 190);
  await expect(canvas).toHaveAttribute("data-effects", /storm/);
  await advance(800);
  await expect.poll(stats).toMatchObject({ started: 1, stopped: 0 });
  await advance(1500);
  await expect(canvas).not.toHaveAttribute("data-effects", /storm/);
  expect(await stats()).toMatchObject({ started: 1, stopped: 1 });
});

test("antistress: first page projectiles and stream", async ({ page }) => {
  test.slow();
  const advance = await controlTime(page);
  await page.goto("/antistress/");
  const canvas = page.locator("canvas");
  for (const [name, id] of [
    ["Член", "penis"],
    ["Дилдо", "dildo"],
    ["Какашка", "poop"],
    ["Моча", "pee"],
  ] as const) {
    await page.getByTitle("Радужные", { exact: true }).tap();

    await page.getByTitle(name, { exact: true }).tap();
    await page.touchscreen.tap(350, 190);
    await advance(425);
    await expect(canvas).toHaveAttribute("data-motion", id);
    await expect(page.locator("output")).toBeVisible();
    if (id === "penis")
      await expect(canvas).toHaveAttribute("data-effects", /whiteSplash/);
    if (id === "dildo")
      await expect(canvas).not.toHaveAttribute("data-effects", /whiteSplash/);
    await expect(canvas).toHaveAttribute(
      "data-effects",
      new RegExp(id === "poop" ? "mud" : id === "pee" ? "puddle" : id),
    );
    await page.locator("summary").tap();
    await page.locator("nav > button").tap();
    await expect(canvas).toHaveAttribute("data-effects", "");
  }
});

test("antistress: catalog @visual", async ({ page }) => {
  await page.goto("/antistress/");
  await expect(page.locator(".category:visible")).toHaveCount(15);
  await expect(page.locator("section")).toHaveScreenshot("catalog.png", {
    timeout: 15000,
  });
  await page.getByTitle("Следующая страница").tap();
  await expect(page.locator("section")).toHaveScreenshot("catalog-more.png", {
    timeout: 15000,
  });
});
test("antistress: nested attacks, return focus and reset", async ({ page }) => {
  test.slow();
  const advance = await controlTime(page);
  await page.goto("/antistress/");
  const pick = (name: string) => page.getByTitle(name, { exact: true });
  const canvas = page.locator("canvas");
  for (const [category, item, effect] of [
    ["Транспорт", "КамАЗ", /tread/],
    ["Фантастика", "НЛО", /tractorLight/],
    ["Фантастика", "Клонирование", /double/],
  ] as const) {
    await pick(category).tap();
    await expect(pick("Каталог")).toBeInViewport({ ratio: 1 });
    await pick(item).tap();
    await page.touchscreen.tap(350, 190);
    await advance(550);
    await expect(canvas).toHaveAttribute("data-effects", effect);
    await pick("Каталог").press("Enter");
    await expect(pick(category)).toBeFocused();
    await page.locator("summary").tap();
    await page.locator("nav > button").tap();
    await expect(canvas).toHaveAttribute("data-effects", "");
  }
});

const vehicles = [
  ["КамАЗ", "kamaz"],
  ["Велосипед", "bike"],
  ["Мотоцикл", "moto"],
  ["Такси", "taxi"],
  ["Поезд", "train"],
  ["Трактор", "tractor"],
  ["Танк", "tank"],
  ["Скорая", "ambulance"],
  ["Вертолёт", "chopper"],
  ["Скейт", "skate"],
].map(([name, id]) => ["Транспорт", name!, id!] as const);
const weights = [
  ["Ближний бой", "Наковальня", "anvil"],
  ["Лёд", "Айсберг", "iceberg"],
  ["Фантастика", "Мех", "robot"],
  ["Стихии", "Валун", "rock"],
  ["Приколы", "Рояль", "piano"],
] as const;
for (const [group, tools] of [
  ["vehicles", vehicles],
  ["weights", weights],
] as const) {
  for (const touch of [true, false]) {
    test(
      "antistress: heavy " + group + (touch ? " touch" : " mouse"),
      async ({ page }) => {
        test.setTimeout(48000 * tools.length);
        const advance = await controlTime(page);
        await page.goto("/antistress/");
        const canvas = page.locator("canvas");
        const pick = (name: string) => page.getByTitle(name, { exact: true });
        await expect(canvas).toHaveAttribute("data-broken", "0", {
          timeout: 15000,
        });
        // Avoid waiting for multiple layout frames on each menu interaction.
        // Canvas input below still comes from the Playwright mouse and touchscreen APIs.
        const choose = (name: string) =>
          pick(name).evaluate((button: HTMLElement) => button.click());
        for (const [category, name, id] of tools) {
          await choose(category);
          if (!(await pick(name).isVisible()))
            await choose("Следующая страница");
          await expect(pick(name)).toBeInViewport({ ratio: 1 });
          await choose(name);
          if (touch) await page.touchscreen.tap(350, 190);
          else await page.mouse.click(350, 190);
          await advance(315);
          await expect(canvas).toHaveAttribute("data-effects", new RegExp(id));
          await advance(215);
          await expect(canvas).toHaveAttribute("data-motion", id);
          await expect(page.locator("output")).toBeVisible();
          await advance(200);
          if (group === "weights" || id === "tank")
            await expect(canvas).toHaveAttribute("data-effects", /dustPuff/);
          if (id === "piano" || id === "rock")
            await expect(canvas).toHaveAttribute(
              "data-effects",
              id === "piano" ? /keyChip/ : /rubble/,
            );
          await page
            .locator("summary")
            .evaluate((el: HTMLElement) => el.click());
          await page
            .locator("nav > button")
            .evaluate((el: HTMLElement) => el.click());
          await advance(5);
          await expect(canvas).toHaveAttribute("data-effects", "");
          await expect(canvas).toHaveAttribute("data-motion", "idle");
        }
      },
    );
  }
}

test("antistress: transport and pancake silhouette @visual", async ({
  page,
}) => {
  test.slow();
  const advance = await controlTime(page);
  await page.goto("/antistress/");
  const pick = (name: string) => page.getByTitle(name, { exact: true }).tap();
  for (const [category, name, file, flight, after] of [
    ["Транспорт", "КамАЗ", "truck", 520, 30],
    ["Ближний бой", "Наковальня", "pancake", 485, 575],
  ] as const) {
    await pick(category);
    await pick(name);
    await page.touchscreen.tap(350, 190);
    await advance(flight);
    await advance(after);
    const meter = await page.locator(".absurdity").boundingBox();
    const reply = await page.locator("output").boundingBox();
    expect(reply!.y).toBeGreaterThan(meter!.y + meter!.height);
    await expect.soft(page).toHaveScreenshot(file + ".png", { timeout: 12000 });
    await page.locator("summary").tap();
    await page.locator("nav > button").tap();
    await advance(30);
  }
});

test("antistress: absurdity combinations and event timer", async ({ page }) => {
  test.slow();
  const advance = await controlTime(page);
  await page.goto("/antistress/");
  const gauge = page.locator(".absurdity");
  const choose = async (name: string) =>
    page.getByTitle(name, { exact: true }).tap();
  await choose("Лёд");
  await choose("Заморозка");
  await page.touchscreen.tap(350, 190);
  await advance(600);
  await expect(gauge).toHaveText("Абсурд · 5%");
  await choose("Каталог");
  await choose("Ближний бой");
  await choose("Молоток");
  await page.mouse.click(350, 190);
  await advance(400);
  await expect(gauge).toHaveText("Ледокол! Абсурд · 30%");
  expect((await gauge.boundingBox())!.x).toBeGreaterThan(52);
  const reset = async () => {
    await page.locator("summary").tap();
    await page.locator("nav > button").tap();
    await expect(gauge).toBeHidden();
  };
  await reset();
  for (let i = 0; i < 20; i++) await page.mouse.click(350, 190);
  await advance(0);
  await expect(gauge).toHaveText(/ · 15 с$/);
  await advance(14999);
  await expect(gauge).toHaveText(/ · 1 с$/);
  await advance(1);
  await expect(gauge).toBeHidden();
});

test("antistress: location action keeps the gauge at the top", async ({
  page,
}) => {
  await page.goto("/antistress/");
  const gauge = page.locator(".absurdity");
  await gauge.waitFor({ state: "attached" });
  for (const width of [852, 740, 568, 375, 320]) {
    await page.setViewportSize({ width, height: 360 });
    const boxes = await page.evaluate(() => {
      const meter = document.querySelector<HTMLElement>(".absurdity")!;
      const action = document.querySelector<HTMLButtonElement>("#special")!;
      meter.hidden = false;
      meter.textContent = "Абсурд · 30%";
      action.hidden = true;
      const counter = document.querySelector<HTMLElement>(".coin-counter")!;
      counter.textContent = "40 000";
      const bounds = counter.getBoundingClientRect();
      const top = meter.offsetTop;
      action.textContent = "Разжечь пламя";
      action.hidden = false;
      return {
        top,
        after: meter.offsetTop,
        coinsLeft: bounds.left,
        coinsRight: bounds.right,
        coinsTop: bounds.top,
        gap: Math.max(
          meter.getBoundingClientRect().left -
            action.getBoundingClientRect().right,
          action.getBoundingClientRect().top -
            meter.getBoundingClientRect().bottom,
        ),
        right: meter.getBoundingClientRect().right,
      };
    });
    expect(boxes.after).toBe(boxes.top);
    expect(boxes.gap).toBeGreaterThanOrEqual(4);
    expect(boxes.right + 4).toBeLessThanOrEqual(boxes.coinsLeft);
    expect(boxes.coinsRight).toBeLessThan(width);
    expect(boxes.coinsTop).toBe(boxes.top);
  }
});

test("antistress: broken wing after a tap @visual", async ({ page }) => {
  await page.addInitScript(() => {
    let now = 1000;
    const frame = window.requestAnimationFrame.bind(window);
    Object.defineProperty(performance, "now", { value: () => now });
    window.requestAnimationFrame = (fn) => frame(() => fn(now));
    window.addEventListener("advance", () => (now += 2000));
  });
  await page.goto("/antistress/");
  await expect(page.locator("nav > button")).toBeEnabled();
  await page.touchscreen.tap(403, 193);
  await expect(page.locator("canvas")).toHaveAttribute("data-part", "WingR");
  await page.evaluate(() => window.dispatchEvent(new Event("advance")));
  await expect(page).toHaveScreenshot("broken-wing.png", { timeout: 12000 });
});

test("antistress: freeze then shatter with buckshot @visual", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let now = 1000;
    const frame = window.requestAnimationFrame.bind(window);
    Object.defineProperty(performance, "now", { value: () => now });
    window.requestAnimationFrame = (fn) => frame(() => fn(now));
    window.addEventListener("advance", () => (now += 2000));
  });
  await page.goto("/antistress/");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-broken", "0");
  const pick = (title: string) => page.getByTitle(title, { exact: true }).tap();
  await pick("Лёд");
  await pick("Заморозка");
  await page.touchscreen.tap(350, 190);
  await expect(canvas).toHaveAttribute("data-effects", /crystal/);
  await page.evaluate(() => window.dispatchEvent(new Event("advance")));
  await expect(canvas).not.toHaveAttribute("data-effects", /crystal/);
  await page.evaluate(() => window.dispatchEvent(new Event("advance")));
  await expect(canvas).not.toHaveAttribute("data-effects", /shard/);
  await pick("Каталог");
  await pick("Огнестрельные");
  await pick("Дробовик");
  await page.touchscreen.tap(350, 190);
  await page.evaluate(() => window.dispatchEvent(new Event("advance")));
  await expect(canvas).toHaveAttribute("data-effects", /shard/);
  await page.evaluate(() => window.dispatchEvent(new Event("advance")));
  await expect(page).toHaveScreenshot("ice-shotgun.png", { timeout: 12000 });
});

test("antistress: preload all audio before input and reuse on selection", async ({
  page,
}) => {
  const urls: string[] = [];
  page.on("request", (request) => {
    if (/\.(mp3|wav)(\?|$)/.test(request.url())) urls.push(request.url());
  });
  await page.addInitScript(() => {
    const decode = AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData = async function (...args) {
      const buffer = await decode.apply(this, args);
      document.documentElement.dataset.decoded = String(
        Number(document.documentElement.dataset.decoded ?? 0) + 1,
      );
      return buffer;
    };
  });
  await page.goto("/antistress/");
  await expect(page.locator("nav > button")).toBeEnabled();
  await expect(page.locator("html")).toHaveAttribute("data-decoded", "235", {
    timeout: 30000,
  });
  expect(new Set(urls).size).toBe(235);
  await page.getByTitle("Рукопашные", { exact: true }).click();
  await page.getByTitle("Кулак").tap();
  await page.touchscreen.tap(350, 190);
  await expect(page.locator("canvas")).toHaveAttribute("data-effects", /fist/);
  expect(urls).toHaveLength(235);
});

test("antistress: quick collections and shop", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "antistress.catalog.v1",
      JSON.stringify({ coins: 1500, owned: ["tux"] }),
    ),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/antistress/");
  const pick = (name: string) => page.getByTitle(name, { exact: true });
  await expect(pick("Рука")).toBeHidden();
  await expect(page.locator("section button:visible")).toHaveCount(16);
  await expect(pick("Купленные")).toBeInViewport({ ratio: 1 });
  await pick("Избранное").tap();
  await expect(page.locator("section .empty")).toContainText("☆");
  await pick("Каталог").press("Enter");
  await expect(pick("Избранное")).toBeFocused();
  await pick("Купленные").tap();
  await expect(page.locator("section .empty")).toHaveText("Покупок пока нет");
  await pick("Магазин").tap();
  await page.getByRole("button", { name: /Кубик · Купить/ }).tap();
  await page.getByRole("button", { name: "Закрыть", exact: true }).tap();
  await expect(pick("Магазин")).toBeFocused();
  await pick("Кубик").tap();
  await page.locator("summary").tap();
  await pick("В избранное").tap();
  await page.locator("summary").tap();
  await pick("Рука").tap();
  await expect(pick("Рука")).toHaveAttribute("aria-pressed", "true");
  await pick("Каталог").tap();
  for (const name of ["Купленные", "Избранное"])
    await expect(pick(name)).toHaveAttribute("data-count", "1");
  await pick("Избранное").tap();
  await pick("Кубик").tap();
  await expect(pick("Магазин")).toBeHidden();
  await expect(pick("Рука")).toBeVisible();
});
