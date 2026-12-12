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
    await expect(page.getByRole("button", { name: "Прыжок" })).toBeVisible();
    await expect(page.locator("#game-state")).toHaveAttribute(
      "data-status",
      "playing",
    );
  });
}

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
