import { test, expect } from "@playwright/test";
test.use({
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 3,
  reducedMotion: "reduce",
  viewport: { width: 390, height: 844 },
});
test("Durak portrait match from catalog through saved rating", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.endsWith("/durak/lounge.mp3")) {
        this.onplaying = () => (document.body.dataset.lounge = "playing");
        this.onpause = () => (document.body.dataset.lounge = "paused");
      }
      return play.call(this);
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args);
      if (
        this.buffer?.getChannelData(0).some((sample) => Math.abs(sample) > 0.01)
      ) {
        const data = document.body.dataset;
        data.slides = String(Number(data.slides ?? 0) + 1);
      }
    };
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.request.post("/login", {
    form: { nickname: "Валет", password: "browser-test-password" },
  });
  await page.goto("/");
  await page.getByRole("link", { name: "Открыть игру Ильсур — Дурак" }).click();
  await page.getByText("К столу").click();
  await page.locator("#go").tap();
  await expect(page.locator("#hand button")).toHaveCount(6);
  // With reduced motion the bot may already have played the first card.
  await expect(page.locator("body")).toHaveAttribute("data-slides", /^1[23]$/);
  await expect(page.locator("body")).toHaveAttribute("data-lounge", "playing");
  for (const [width, height] of [
    [320, 568],
    [430, 932],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(() =>
        page.locator("#hand button").evaluateAll((items) =>
          items.every((item) => {
            const box = item.getBoundingClientRect();
            return (
              box.left >= 0 &&
              box.right <= innerWidth &&
              box.bottom <= innerHeight
            );
          }),
        ),
      )
      .toBe(true);
  }
  await page.locator("#music").tap();
  await expect(page.locator("#music")).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("body")).toHaveAttribute("data-lounge", "paused");
  const mutedCount = await page.locator("body").getAttribute("data-slides");
  await page.locator("#help").tap();
  await page.locator("#close").tap();
  await page.locator("#menu").tap();
  await page.locator("#close").tap();
  await page.waitForFunction(() =>
    document.querySelector("#hand button:enabled,#action:enabled"),
  );
  const card = page.locator("#hand button:enabled").first();
  if (await card.count()) {
    await card.tap({ position: { x: 12, y: 16 } });
    await expect(page.locator(".selected")).toHaveCount(1);
    await page.locator("#action").tap();
  }
  await page.evaluate(async () => {
    for (let i = 0; i < 1200; i++) {
      if (document.getElementById("saved")) return;
      const button =
        document.querySelector<HTMLButtonElement>(
          "#hand button.selected:enabled",
        ) ??
        document.querySelector<HTMLButtonElement>("#hand button:enabled") ??
        document.querySelector<HTMLButtonElement>("#action:enabled");
      button?.click();
      await new Promise((done) => setTimeout(done, 12));
    }
  });
  expect(errors).toEqual([]);
  expect(await page.locator("body").getAttribute("data-slides")).toBe(
    mutedCount,
  );
  await expect(page.locator("#saved")).toHaveText("Партия сохранена");
  await page.goto("/durak/rating");
  await expect(page.locator("body")).toContainText("из 10 партий завершено");
});
test("loading recovery, animated deal, drag, defense and discard", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    Math.random = () => 0.9999;
  });
  await page.request.post("/login", {
    form: { nickname: "Дама", password: "browser-test-password" },
  });
  await page.route("**/hearts-6.webp", (route) => route.abort(), { times: 1 });
  await page.goto("/durak/");
  await page.locator("#retry").click();
  await page.locator("#go").click();
  await expect(page.locator("body > img").first()).toBeAttached();
  const first = page.locator("#hand button").first();
  await expect(first).toBeEnabled();
  const box = (await first.boundingBox())!;
  await page.mouse.move(box.x + 15, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 55, box.y - 100, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator("#table img")).toHaveCount(2);
  await page.locator("#action").click();
  await expect(page.locator("#discard")).toContainText("Бито · 2");
  await expect(page.locator("#stock")).toContainText("22");
  await expect(page.locator("#table img")).toHaveCount(1);
  await page.locator("#action").click();
  await expect(page.locator("#hand button").nth(6)).toBeAttached();
});

test("hand stays aligned through throw-in, defense and pass", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0.9999;
  });
  await page.request.post("/login", {
    form: { nickname: "Дубль", password: "browser-test-password" },
  });
  const action = page.locator("#action");
  const color = () =>
    action.evaluate((el) => getComputedStyle(el).backgroundImage);
  async function attack(c: number) {
    await page.goto("/durak/");
    await page.locator("#go").tap();
    await page
      .locator('[data-c="' + c + '"]')
      .tap({ position: { x: 12, y: 18 } });
    await action.tap();
  }
  async function checkHand(count: number) {
    const hand = page.locator("#hand button");
    await expect(hand).toHaveCount(count);
    await expect(page.locator("body > img")).toHaveCount(0);
    const cards = await hand.evaluateAll((nodes) =>
      nodes.map((el) => {
        const r = el.getBoundingClientRect(),
          area = el.parentElement!.getBoundingClientRect();
        return {
          id: el.getAttribute("data-c"),
          inside:
            r.bottom <= area.bottom + 1 &&
            r.top >= area.top - 1 &&
            r.left >= area.left - 1 &&
            r.right <= area.right + 1,
          visible: el.contains(
            document.elementFromPoint(r.left + 11, r.top + 15),
          ),
          nestedFilters:
            getComputedStyle(el).filter !== "none" &&
            [...el.querySelectorAll("img")].some(
              (img) => getComputedStyle(img).filter !== "none",
            ),
        };
      }),
    );
    expect(new Set(cards.map((c) => c.id)).size).toBe(count);
    expect(cards.every((c) => c.inside && c.visible)).toBe(true);
    expect(cards.some((c) => c.nestedFilters)).toBe(false);
  }
  await attack(0);
  await expect(action).toHaveText("Бито");
  await expect(action).toBeEnabled();
  await checkHand(5);
  await page
    .locator("#hand button:enabled")
    .first()
    .tap({ position: { x: 12, y: 18 } });
  await expect(action).toHaveText("Подкинуть");
  const add = await color();
  await page.locator("#bubble").tap();
  await action.tap();
  await expect(action).toHaveText("Взять");
  await expect(action).toBeEnabled();
  await checkHand(6);
  await page
    .locator("#hand button:enabled")
    .first()
    .tap({ position: { x: 12, y: 18 } });
  await expect(action).toHaveText("Побить");
  await expect
    .poll(() =>
      page.locator("#hand button").evaluateAll((nodes) =>
        nodes.every((el) => {
          const r = el.getBoundingClientRect();
          return el.contains(
            document.elementFromPoint(r.left + 11, r.top + 15),
          );
        }),
      ),
    )
    .toBe(true);
  await page.locator("#bubble").tap();
  const take = await color();
  await attack(8);
  await expect(action).toHaveText("Пас");
  await expect(action).toBeEnabled();
  expect(new Set([take, add, await color()]).size).toBe(3);
});

test("text-only opponent and music toggle with a legacy voice preference", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("durak-voice", "on");
    Object.defineProperty(window, "speechSynthesis", {
      get() {
        document.documentElement.dataset.speech = "used";
        return undefined;
      },
    });
  });
  await page.request.post("/login", {
    form: { nickname: "Нота", password: "browser-test-password" },
  });
  await page.goto("/durak/");
  await page.locator("#go").tap();
  await expect(page.locator("#bubble")).toHaveText(/\S/);
  const music = page.locator("#music");
  await expect(music).toHaveAttribute("aria-pressed", "true");
  await expect(music.locator(".waves")).toBeVisible();
  await music.tap();
  await expect(music.locator(".mute")).toBeVisible();
  await expect(music.locator(".waves")).toBeHidden();
  await music.tap();
  await expect(music.locator(".mute")).toBeHidden();
  await expect(music.locator(".waves")).toBeVisible();
  await page.locator("#menu").tap();
  await expect(page.locator("#how")).toBeVisible();
  await expect(page.locator("#modal")).not.toContainText("Голос");
  await expect(page.locator("html")).not.toHaveAttribute("data-speech", "used");
});

test("mobile startup requests only the 36 playable cards and back within the image budget", async ({
  page,
}) => {
  const images = new Map<string, number>();
  page.on("response", (response) => {
    const path = new URL(response.url()).pathname;
    if (path.endsWith(".webp"))
      images.set(path, Number(response.headers()["content-length"]));
  });
  await page.request.post("/login", {
    form: { nickname: "Колода", password: "browser-test-password" },
  });
  await page.goto("/durak/");
  await expect(page.locator("#go")).toBeVisible();
  const expected = ["hearts", "clubs", "diamonds", "spades"].flatMap((s) =>
    ["6", "7", "8", "9", "10", "J", "Q", "K", "A"].map(
      (r) => `/cards/ilsur-v2/${s}-${r}.webp`,
    ),
  );
  expect([...images.keys()].sort()).toEqual(
    [...expected, "/cards/ilsur-v2/back.webp", "/durak/opponent.webp"].sort(),
  );
  expect([...images.values()].every((size) => size > 0)).toBe(true);
  expect([...images.values()].reduce((a, b) => a + b, 0)).toBeLessThan(750_000);
});

test("Durak shows the same qualifying record in catalog and rating", async ({
  page,
  browserName,
}) => {
  const nickname = browserName === "webkit" ? "Бубны" : "Трефы";
  await page.request.post("/login", {
    form: { nickname, password: "browser-test-password" },
  });
  for (let i = 0; i < 10; i++) {
    const url = "/api/games/durak/rounds/" + crypto.randomUUID();
    for (const data of [
      {},
      i < 7 ? { caught: 5, score: 150 } : { caught: 0, score: 50 },
    ])
      expect((await page.request.post(url, { data })).status()).toBe(204);
  }
  for (const url of ["/durak/rating", "/"]) {
    await page.goto(url);
    await expect(
      page.locator("li").filter({ hasText: nickname }),
    ).toContainText("70% побед (7 из 10) · Рекорд: 150");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("Durak personal progress before qualification @visual", async ({
  page,
  browserName,
}) => {
  await page.request.post("/login", {
    form: {
      nickname: browserName === "webkit" ? "Пики" : "Червы",
      password: "browser-test-password",
    },
  });
  const url = "/api/games/durak/rounds/" + crypto.randomUUID();
  for (const data of [{}, { caught: 5, score: 150 }])
    expect((await page.request.post(url, { data })).status()).toBe(204);
  await page.goto("/durak/rating");
  await expect(
    page.locator("section").filter({ hasText: "Твоё место" }),
  ).toHaveScreenshot("durak-progress.png");
});
