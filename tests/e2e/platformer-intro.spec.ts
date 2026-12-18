import { expect, test } from "@playwright/test";

async function openIntro(
  page: import("@playwright/test").Page,
  viewport: { width: number; height: number },
) {
  await page.setViewportSize(viewport);
  await page.request.post("/login", {
    form: {
      nickname: "Проверка вступления",
      password: "browser-test-password",
    },
  });
  await page.goto("/ilsur-platformer/?intro=1");
  await expect(page.locator("#story-intro")).toBeVisible();
}

async function expectIntroTailToPointAt(
  page: import("@playwright/test").Page,
  targetSelector: string,
  tolerance: number,
) {
  await page.waitForTimeout(250);
  const positions = await page
    .locator(".intro-dialogue")
    .evaluate((dialogue, selector) => {
      const target = document.querySelector(selector)!.getBoundingClientRect();
      const tail = getComputedStyle(dialogue, "::after");
      const marker = document.createElement("span");
      marker.style.position = "absolute";
      marker.style.left = tail.left;
      marker.style.right = tail.right;
      marker.style.bottom = tail.bottom;
      marker.style.width = tail.width;
      marker.style.height = tail.height;
      marker.style.transform = tail.transform;
      dialogue.append(marker);
      const markerBounds = marker.getBoundingClientRect();
      marker.remove();
      return {
        tailCenter: markerBounds.left + markerBounds.width / 2,
        targetCenter: target.left + target.width / 2,
      };
    }, targetSelector);
  expect(
    Math.abs(positions.tailCenter - positions.targetCenter),
    `${targetSelector}: ${JSON.stringify(positions)}`,
  ).toBeLessThan(tolerance);
}

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 844, height: 390 },
]) {
  test(`platformer intro fills ${viewport.width}x${viewport.height} and can be skipped`, async ({
    page,
  }) => {
    await openIntro(page, viewport);
    const intro = page.locator("#story-intro");
    const bounds = await intro.boundingBox();
    expect(bounds).not.toBeNull();
    expect(Math.round(bounds!.width)).toBe(viewport.width);
    expect(Math.round(bounds!.height)).toBe(viewport.height);
    await expect(
      page.getByRole("button", { name: "Пропустить" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Дальше" })).toBeVisible();
    expect(
      await page
        .locator(".intro-hero--ilsur img")
        .evaluate((image) => (image as HTMLImageElement).naturalWidth),
    ).toBeGreaterThan(0);
    await expect
      .poll(() => page.locator("#intro-line").textContent())
      .not.toBe("");
    const firstLine = await page.locator("#intro-line").textContent();
    expect(firstLine!.length).toBeLessThan(
      "Смотри, наша тропинка уходит прямо за радугу!".length,
    );

    await page.getByRole("button", { name: "Пропустить" }).click();
    await expect(intro).toBeHidden();
    await expect(page.locator("#game-state")).toHaveAttribute(
      "data-scene-artwork-loaded",
      "true",
    );
    await expect(page.getByRole("button", { name: "Прыжок" })).toBeVisible();
    await expect(page.locator("#game-state")).toHaveAttribute(
      "data-status",
      "playing",
    );
  });
}

test("loads the opening scene first and requests boss poses near their arena", async ({
  page,
}) => {
  const requestedArt: string[] = [];
  page.on("request", (request) => {
    requestedArt.push(new URL(request.url()).pathname.split("/").at(-1) ?? "");
  });
  await openIntro(page, { width: 1280, height: 720 });
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-scene-artwork-loaded",
    "true",
  );

  for (const sprite of [
    "meadow",
    "ground-meadow",
    "sun",
    "final",
    "player-atlas",
    "player-walk-atlas",
  ]) {
    expect(
      requestedArt.some(
        (path) => path.startsWith(`${sprite}-`) && path.endsWith(".webp"),
      ),
      `${sprite} was not requested: ${requestedArt.join(", ")}`,
    ).toBe(true);
  }
  const poses = () =>
    requestedArt.filter((name) =>
      /-(attack|dive|hurt|defeated|windup)-/.test(name),
    );
  expect(poses()).toEqual([]);
  expect(
    requestedArt.filter((name) => /^(dungeon|water|mountains|sky)-/.test(name)),
  ).toEqual([]);
  await page.getByRole("button", { name: "Пропустить" }).click();
  await page.evaluate(() => window.__ilsurE2E!.startAtBossCheckpoint(1, true));
  await expect.poll(poses).toHaveLength(5);
  expect(poses().every((name) => name.startsWith("dungeon-"))).toBe(true);
});

test("plays the walk, wedding, storm and rescue dialogue in order", async ({
  page,
}) => {
  const requestedIntroArt: string[] = [];
  page.on("request", (request) => {
    const pathname = new URL(request.url()).pathname;
    if (
      /(?:wedding|guest-(?:rainbow|trans|pride|bi)|pastor)(?:-[^/]+)?\.webp$/.test(
        pathname,
      )
    ) {
      requestedIntroArt.push(pathname);
    }
  });
  await openIntro(page, { width: 844, height: 390 });
  expect(
    requestedIntroArt.some((path) =>
      /wedding|guest-|pastor/.test(path.split("/").at(-1) ?? ""),
    ),
  ).toBe(false);
  const intro = page.locator("#story-intro");
  const next = page.getByRole("button", { name: /Дальше/ });
  const scene = () => intro.getAttribute("data-scene");

  expect(await scene()).toBe("meadow");
  await next.click();
  await next.click();
  await next.click();
  await next.click();
  expect(await scene()).toBe("wedding");
  await expect
    .poll(
      () =>
        requestedIntroArt.filter((path) =>
          /wedding|guest-|pastor/.test(path.split("/").at(-1) ?? ""),
        ).length,
    )
    .toBe(6);
  await expect(page.locator(".wedding-guest--friend")).toHaveCount(4);
  await expect(page.locator(".wedding-guest")).toHaveCount(5);
  await expect(page.locator(".intro-background__wedding")).toBeVisible();
  await expect
    .poll(() =>
      page
        .locator(".wedding-guest")
        .evaluateAll((images) =>
          images.every((image) => (image as HTMLImageElement).naturalWidth > 0),
        ),
    )
    .toBe(true);
  const coupleHeight = (await page.locator(".intro-hero--ilsur").boundingBox())!
    .height;
  const viewportHeight = 390;
  for (const hero of await page.locator(".intro-hero").all()) {
    const bounds = await hero.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(viewportHeight);
  }
  for (const guest of await page.locator(".wedding-guest").all()) {
    const bounds = await guest.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.height).toBeGreaterThanOrEqual(coupleHeight * 0.9);
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(viewportHeight);
    expect(
      await guest.evaluate((image) => (image as HTMLImageElement).naturalWidth),
    ).toBeGreaterThan(0);
  }
  await expect(page.locator("#intro-speaker")).toContainText("Пастор Петропев");
  await next.click();
  await next.click();
  await expect(page.locator("#intro-speaker")).toContainText("Друзья");
  await next.click();
  await next.click();
  await expect(page.locator("#intro-speaker")).toContainText("Петух-жених");

  for (let beat = 0; beat < 2; beat += 1) {
    await next.click();
    await next.click();
  }
  expect(await scene()).toBe("threat");
  expect(
    await page
      .locator(".intro-villain img")
      .evaluate((image) => (image as HTMLImageElement).naturalWidth),
  ).toBeGreaterThan(0);
  await expect(page.locator("#game-state")).toHaveAttribute(
    "data-music-track",
    "lair",
  );

  await next.click();
  await next.click();
  expect(await scene()).toBe("storm");
  await expect(page.locator(".intro-lightning img")).toHaveAttribute(
    "src",
    /lightning-strike.*\.webp$/,
  );
  await expect(page.locator("#intro-line")).toContainText("Я найду тебя");
  await page.getByRole("button", { name: "В игру" }).click();
  await expect(intro).toBeHidden();
  await expect(page.getByRole("button", { name: "Пауза" })).toBeVisible();
});

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 844, height: 390 },
  { width: 1920, height: 1080 },
]) {
  test(`keeps every intro speaker in frame and points the dialogue tail at them at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    // Keep the typewriter active until the first of the two clicks completes it.
    await page.clock.install();
    await page.clock.pauseAt(new Date(Date.now() + 1000));
    await openIntro(page, viewport);
    const intro = page.locator("#story-intro");
    const next = page.getByRole("button", { name: /Дальше/ });
    await expect(page.locator("canvas")).toHaveCSS("visibility", "hidden");

    const beats = [
      { scene: "meadow", speaker: "ilsur", target: ".intro-hero--ilsur" },
      { scene: "meadow", speaker: "groom", target: ".intro-hero--groom" },
      { scene: "wedding", speaker: "pastor", target: ".wedding-guest--pastor" },
      { scene: "wedding", speaker: "friend", target: ".intro-wedding-guests" },
      { scene: "wedding", speaker: "groom", target: ".intro-hero--groom" },
      { scene: "wedding", speaker: "ilsur", target: ".intro-hero--ilsur" },
      { scene: "threat", speaker: "villain", target: ".intro-villain" },
      { scene: "storm", speaker: "ilsur", target: ".intro-fallen" },
    ];

    for (const [index, beat] of beats.entries()) {
      if (index > 0) {
        await next.click();
        await next.click();
      }
      await expect(intro).toHaveAttribute("data-scene", beat.scene);
      await expect(intro.locator(".intro-dialogue")).toHaveAttribute(
        "data-speaker",
        beat.speaker,
      );
      if (beat.scene === "wedding") {
        const skip = (await intro.locator("#intro-skip").boundingBox())!;
        const guest = (await intro
          .locator(".wedding-guest--bi")
          .boundingBox())!;
        expect(guest.y + guest.height).toBeLessThanOrEqual(skip.y);
        const groom = (await intro
          .locator(".intro-hero--groom img")
          .boundingBox())!;
        expect(groom.y + groom.height).toBeLessThan(viewport.height);
      }
      if (beat.scene === "threat" || beat.scene === "storm") {
        await expect(intro.locator(".intro-background__wedding")).toHaveCSS(
          "opacity",
          "1",
        );
        await expect(intro.locator(".intro-mouth")).toHaveCount(0);
        if (viewport.width >= 1280) {
          const boss = intro.locator(".intro-villain img");
          await expect
            .poll(async () => (await boss.boundingBox())!.height)
            .toBeGreaterThan(viewport.height * 0.4);
        }
      }
      if (beat.scene === "storm") {
        await expect(intro.locator(".intro-hero--ilsur")).toHaveCSS(
          "visibility",
          "hidden",
        );
        const fallen = await intro.locator(".intro-fallen img").boundingBox();
        expect(fallen!.width).toBeGreaterThan(fallen!.height * 1.8);
      }
      const targetBounds = await page.locator(beat.target).boundingBox();
      expect(targetBounds).not.toBeNull();
      expect(targetBounds!.x).toBeGreaterThanOrEqual(0);
      expect(targetBounds!.y).toBeGreaterThanOrEqual(0);
      expect(targetBounds!.x + targetBounds!.width).toBeLessThanOrEqual(
        viewport.width,
      );
      expect(targetBounds!.y + targetBounds!.height).toBeLessThanOrEqual(
        viewport.height,
      );
      await expectIntroTailToPointAt(page, beat.target, 60);
      for (const character of await intro
        .locator(".intro-hero, .intro-villain, .intro-fallen, .wedding-guest")
        .all()) {
        const bounds = await character.boundingBox();
        expect(bounds).not.toBeNull();
        expect(bounds!.x).toBeGreaterThanOrEqual(0);
        expect(bounds!.y).toBeGreaterThanOrEqual(0);
        expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(viewport.width);
        expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(viewport.height);
      }
    }
  });
}

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 844, height: 390 },
]) {
  test(`@visual stages the illustrated wedding at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await openIntro(page, viewport);
    const next = page.getByRole("button", { name: /Дальше/ });
    await next.click();
    await next.click();
    await next.click();
    await next.click();
    await expect(page.locator("#story-intro")).toHaveAttribute(
      "data-scene",
      "wedding",
    );
    await expect(page.locator("#intro-line")).toHaveText(
      "Пусть ваш дом будет таким же ярким, как эта площадь!",
    );
    await page.waitForTimeout(1100);
    const suffix = `${viewport.width}x${viewport.height}`;
    await expect(page.locator("#story-intro")).toHaveScreenshot(
      `wedding-scene-${suffix}.png`,
      { animations: "disabled" },
    );
  });
}

test("intro requests music before any input", async ({ page }) => {
  await page.addInitScript(() => {
    window.AudioContext = class extends AudioContext {
      override get state(): AudioContextState {
        return "running";
      }
      override createOscillator() {
        document.documentElement.dataset.audioRequested = "true";
        return super.createOscillator();
      }
    };
  });
  await openIntro(page, { width: 844, height: 390 });
  await expect(page.locator("html")).toHaveAttribute(
    "data-audio-requested",
    "true",
  );
});

test.describe("mobile audio", () => {
  test.use({ hasTouch: true });
  test("intro retries blocked autoplay on touch release", async ({ page }) => {
    await page.addInitScript(() => {
      let unlocked = false;
      window.addEventListener(
        "touchend",
        () => {
          unlocked = true;
        },
        true,
      );
      window.AudioContext = class extends AudioContext {
        override get state(): AudioContextState {
          return unlocked ? "running" : "suspended";
        }
        override async resume() {
          throw new Error("gesture required");
        }
        override createOscillator() {
          document.documentElement.dataset.introNotes = "scheduled";
          return super.createOscillator();
        }
      };
    });
    await openIntro(page, { width: 844, height: 390 });
    const root = page.locator("html");
    await root.dispatchEvent("pointerdown");
    await expect(root).not.toHaveAttribute("data-intro-notes", "scheduled");
    await page.touchscreen.tap(120, 120);
    await expect(root).toHaveAttribute("data-intro-notes", "scheduled");
  });
});
